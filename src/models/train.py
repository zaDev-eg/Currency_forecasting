
import json
from pathlib import Path

import torch
import torch.nn as nn
import torch.optim as optim

from PIL import Image
from torch.utils.data import DataLoader, WeightedRandomSampler
from torchvision import transforms
from torchvision.datasets import ImageFolder

from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    accuracy_score,
)

from src.models.cnn_model import build_model


# =====================================
# 1. Hyperparameters
# =====================================

ARCH = "resnet18"

EPOCHS = 15
BATCH_SIZE = 16

HEAD_LR = 1e-3
BACKBONE_LR = 1e-4

WEIGHT_DECAY = 1e-4
DROPOUT_RATE = 0.3
LABEL_SMOOTHING = 0.05

IMAGE_SIZE = (224, 224)

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]

# CPU ONLY
DEVICE = torch.device("cpu")

# Reproducibility
SEED = 42
torch.manual_seed(SEED)


# =====================================
# 2. Project Paths
# =====================================

def resolve_project_root() -> Path:
    current = Path(__file__).resolve()

    for candidate in current.parents:
        if (candidate / "dataset").exists() or (
            candidate / "notebooks"
        ).exists():
            return candidate

    return current.parents[2]


PROJECT_ROOT = resolve_project_root()

DATA_DIR = PROJECT_ROOT / "dataset"
ARTIFACTS_DIR = PROJECT_ROOT / "artifacts"

ARTIFACTS_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# =====================================
# 3. Preprocessing
# =====================================

def convert_to_rgb(image: Image.Image) -> Image.Image:
    return image.convert("RGB")


def get_default_transforms():

    base_steps = [
        transforms.Lambda(convert_to_rgb),
        transforms.Resize(IMAGE_SIZE),
    ]

    aug_steps = [
        transforms.RandomRotation(degrees=10),
        transforms.ColorJitter(
            brightness=0.15,
            contrast=0.15,
            saturation=0.10,
        ),
    ]

    norm_steps = [
        transforms.ToTensor(),
        transforms.Normalize(
            mean=IMAGENET_MEAN,
            std=IMAGENET_STD,
        ),
    ]

    return {
        "train": transforms.Compose(
            base_steps + aug_steps + norm_steps
        ),

        "valid": transforms.Compose(
            base_steps + norm_steps
        ),

        "test": transforms.Compose(
            base_steps + norm_steps
        ),
    }


# =====================================
# 4. Weighted Sampler
# =====================================

def build_weighted_sampler(targets):

    class_counts = torch.bincount(
        torch.tensor(targets)
    )

    class_weights = 1.0 / class_counts.float()

    sample_weights = [
        class_weights[label].item()
        for label in targets
    ]

    return WeightedRandomSampler(
        weights=sample_weights,
        num_samples=len(sample_weights),
        replacement=True,
    )


# =====================================
# 5. DataLoaders
# =====================================

def load_dataloaders():

    for split in ["train", "valid", "test"]:

        split_dir = DATA_DIR / split

        if not split_dir.exists():
            raise FileNotFoundError(
                f"Missing dataset folder: {split_dir}"
            )

    transform_dict = get_default_transforms()

    train_ds = ImageFolder(
        root=str(DATA_DIR / "train"),
        transform=transform_dict["train"],
    )

    valid_ds = ImageFolder(
        root=str(DATA_DIR / "valid"),
        transform=transform_dict["valid"],
    )

    test_ds = ImageFolder(
        root=str(DATA_DIR / "test"),
        transform=transform_dict["test"],
    )

    if not (
        train_ds.class_to_idx
        == valid_ds.class_to_idx
        == test_ds.class_to_idx
    ):
        raise ValueError(
            "Class mappings are inconsistent between splits."
        )

    train_sampler = build_weighted_sampler(
        train_ds.targets
    )

    loaders = {

        "train": DataLoader(
            train_ds,
            batch_size=BATCH_SIZE,
            sampler=train_sampler,
            num_workers=0,
        ),

        "valid": DataLoader(
            valid_ds,
            batch_size=BATCH_SIZE,
            shuffle=False,
            num_workers=0,
        ),

        "test": DataLoader(
            test_ds,
            batch_size=BATCH_SIZE,
            shuffle=False,
            num_workers=0,
        ),
    }

    class_names = train_ds.classes

    idx_to_class = {
        idx: name
        for idx, name in enumerate(class_names)
    }

    return loaders, class_names, idx_to_class


# =====================================
# 6. Optimizer
# =====================================

def build_optimizer_groups(model):

    if ARCH.lower() == "resnet18":

        backbone_params = [
            p
            for name, p in model.named_parameters()
            if not name.startswith("fc.")
        ]

        head_params = list(model.fc.parameters())

        return optim.AdamW(
            [
                {
                    "params": backbone_params,
                    "lr": BACKBONE_LR,
                },
                {
                    "params": head_params,
                    "lr": HEAD_LR,
                },
            ],
            weight_decay=WEIGHT_DECAY,
        )

    return optim.AdamW(
        model.parameters(),
        lr=3e-4,
        weight_decay=WEIGHT_DECAY,
    )


# =====================================
# 7. Training / Evaluation
# =====================================

def run_epoch(
    model,
    loader,
    criterion,
    optimizer=None,
):

    is_training = optimizer is not None

    if is_training:
        model.train()
    else:
        model.eval()

    running_loss = 0.0
    correct = 0
    total = 0

    all_predictions = []
    all_labels = []

    context = (
        torch.enable_grad()
        if is_training
        else torch.no_grad()
    )

    with context:

        for images, labels in loader:

            images = images.to(DEVICE)
            labels = labels.to(DEVICE)

            if is_training:
                optimizer.zero_grad()

            outputs = model(images)

            loss = criterion(
                outputs,
                labels,
            )

            if is_training:
                loss.backward()
                optimizer.step()

            predictions = outputs.argmax(dim=1)

            running_loss += (
                loss.item() * images.size(0)
            )

            correct += (
                predictions == labels
            ).sum().item()

            total += images.size(0)

            all_predictions.extend(
                predictions.cpu().tolist()
            )

            all_labels.extend(
                labels.cpu().tolist()
            )

    return (
        running_loss / total,
        correct / total,
        all_labels,
        all_predictions,
    )


# =====================================
# 8. Main
# =====================================

def main():

    print("========== MODEL TRAINING ==========")
    print("Device:", DEVICE)
    print("Architecture:", ARCH)
    print("Project:", PROJECT_ROOT)

    dataloaders, class_names, idx_to_class = (
        load_dataloaders()
    )

    num_classes = len(class_names)

    print("Classes:", class_names)

    print(
        "Train images:",
        len(dataloaders["train"].dataset),
    )

    print(
        "Validation images:",
        len(dataloaders["valid"].dataset),
    )

    print(
        "Test images:",
        len(dataloaders["test"].dataset),
    )

    # Build model
    model = build_model(
        num_classes=num_classes,
        arch=ARCH,
        dropout_rate=DROPOUT_RATE,
        pretrained=True,
    ).to(DEVICE)

    criterion = nn.CrossEntropyLoss(
        label_smoothing=LABEL_SMOOTHING
    )

    optimizer = build_optimizer_groups(model)

    scheduler = optim.lr_scheduler.CosineAnnealingLR(
        optimizer,
        T_max=EPOCHS,
        eta_min=1e-6,
    )

    best_model_path = (
        ARTIFACTS_DIR / "best_model.pt"
    )

    metrics_path = (
        ARTIFACTS_DIR / "training_metrics.json"
    )

    best_val_acc = 0.0
    best_val_loss = float("inf")
    best_epoch = 0

    history = {
        "train_loss": [],
        "train_acc": [],
        "val_loss": [],
        "val_acc": [],
    }

    # Training loop
    for epoch in range(1, EPOCHS + 1):

        train_loss, train_acc, _, _ = run_epoch(
            model,
            dataloaders["train"],
            criterion,
            optimizer,
        )

        val_loss, val_acc, _, _ = run_epoch(
            model,
            dataloaders["valid"],
            criterion,
        )

        scheduler.step()

        history["train_loss"].append(train_loss)
        history["train_acc"].append(train_acc)

        history["val_loss"].append(val_loss)
        history["val_acc"].append(val_acc)

        print(
            f"\nEpoch [{epoch:02d}/{EPOCHS:02d}]"
            f" | Train Loss: {train_loss:.4f}"
            f" | Train Acc: {train_acc:.4f}"
            f" | Val Loss: {val_loss:.4f}"
            f" | Val Acc: {val_acc:.4f}",
            flush=True,
        )

        is_better = (
            val_acc > best_val_acc
            or (
                val_acc == best_val_acc
                and val_loss < best_val_loss
            )
        )

        if is_better:

            best_val_acc = val_acc
            best_val_loss = val_loss
            best_epoch = epoch

            torch.save(
                {
                    "epoch": epoch,
                    "arch": ARCH,
                    "model_state_dict": model.state_dict(),
                    "val_acc": best_val_acc,
                    "val_loss": best_val_loss,
                    "class_names": class_names,
                    "idx_to_class": idx_to_class,
                    "class_to_idx": dataloaders[
                        "train"
                    ].dataset.class_to_idx,
                    "image_size": IMAGE_SIZE,
                    "mean": IMAGENET_MEAN,
                    "std": IMAGENET_STD,
                },
                best_model_path,
            )

            print("Best checkpoint saved.")

    # =================================
    # 9. Final Test Evaluation
    # =================================

    print("\n========== FINAL TEST EVALUATION ==========")

    checkpoint = torch.load(
        best_model_path,
        map_location=DEVICE,
        weights_only=False,
    )

    if checkpoint["class_names"] != class_names:
        raise ValueError(
            "Checkpoint class order does not match dataset."
        )

    model.load_state_dict(
        checkpoint["model_state_dict"]
    )

    test_loss, test_acc, y_true, y_pred = run_epoch(
        model,
        dataloaders["test"],
        criterion,
    )

    print("\nBest Epoch:", best_epoch)
    print("Best Validation Accuracy:", best_val_acc)
    print("Test Loss:", test_loss)
    print("Test Accuracy:", test_acc)

    print("\n========== CLASSIFICATION REPORT ==========")

    print(
        classification_report(
            y_true,
            y_pred,
            labels=list(range(num_classes)),
            target_names=class_names,
            zero_division=0,
        )
    )

    print("\n========== CONFUSION MATRIX ==========")

    print(
        confusion_matrix(
            y_true,
            y_pred,
            labels=list(range(num_classes)),
        )
    )

    # Save metrics
    metrics = {
        "arch": ARCH,
        "device": str(DEVICE),
        "best_epoch": best_epoch,
        "best_val_acc": best_val_acc,
        "best_val_loss": best_val_loss,
        "test_acc": test_acc,
        "test_loss": test_loss,
        "test_accuracy_check": accuracy_score(
            y_true,
            y_pred,
        ),
        "history": history,
        "class_names": class_names,
    }

    with open(
        metrics_path,
        "w",
        encoding="utf-8",
    ) as f:

        json.dump(
            metrics,
            f,
            indent=4,
        )

    print("\nMetrics saved:", metrics_path)
    print("Model saved:", best_model_path)
    print("\n========== TRAINING COMPLETED ==========")


if __name__ == "__main__":
    main()
