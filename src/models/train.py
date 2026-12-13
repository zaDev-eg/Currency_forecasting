
import json
import random
from pathlib import Path

import numpy as np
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
    f1_score,
)

from .cnn_model import build_model


# =====================================
# 1. Hyperparameters
# =====================================

EPOCHS = 50
BATCH_SIZE = 16

LEARNING_RATE = 3e-4
WEIGHT_DECAY = 1e-4

DROPOUT_RATE = 0.35
LABEL_SMOOTHING = 0.03

IMAGE_SIZE = (300, 300)

NUM_WORKERS = 0
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

SEED = 42
EARLY_STOPPING_PATIENCE = 10

random.seed(SEED)
np.random.seed(SEED)
torch.manual_seed(SEED)


# =====================================
# 2. Project Paths
# =====================================

def resolve_project_root() -> Path:
    """Find the project root containing dataset/."""

    current = Path(__file__).resolve()

    for candidate in current.parents:
        if (candidate / "dataset").is_dir():
            return candidate

    raise FileNotFoundError(
        "Could not locate the project root containing dataset/."
    )


PROJECT_ROOT = resolve_project_root()

DATA_DIR = PROJECT_ROOT / "dataset"
ARTIFACTS_DIR = PROJECT_ROOT / "artifacts"

ARTIFACTS_DIR.mkdir(
    parents=True,
    exist_ok=True,
)


# =====================================
# 3. Preprocessing
# =====================================

def convert_to_rgb(image: Image.Image) -> Image.Image:
    """Convert image to RGB."""

    return image.convert("RGB")


def calculate_training_stats():
    """Calculate RGB mean and std using training images only."""

    stats_transform = transforms.Compose([
        transforms.Lambda(convert_to_rgb),
        transforms.Resize(IMAGE_SIZE),
        transforms.ToTensor(),
    ])

    stats_dataset = ImageFolder(
        root=str(DATA_DIR / "train"),
        transform=stats_transform,
    )

    if len(stats_dataset) == 0:
        raise ValueError("Training dataset is empty.")

    stats_loader = DataLoader(
        stats_dataset,
        batch_size=BATCH_SIZE,
        shuffle=False,
        num_workers=NUM_WORKERS,
    )

    channel_sum = torch.zeros(3)
    channel_squared_sum = torch.zeros(3)
    total_pixels = 0

    for images, _ in stats_loader:

        channel_sum += images.sum(dim=(0, 2, 3))

        channel_squared_sum += (
            images ** 2
        ).sum(dim=(0, 2, 3))

        total_pixels += (
            images.size(0)
            * images.size(2)
            * images.size(3)
        )

    mean = channel_sum / total_pixels

    variance = (
        channel_squared_sum / total_pixels
        - mean ** 2
    )

    std = torch.sqrt(
        torch.clamp(variance, min=1e-8)
    )

    return mean.tolist(), std.tolist()


def build_transforms(mean, std):
    """Build train, validation, and test transformations."""

    base_steps = [
        transforms.Lambda(convert_to_rgb),
        transforms.Resize(IMAGE_SIZE),
    ]

    # Mild augmentation to preserve important currency details.
    augmentation_steps = [
        transforms.RandomRotation(degrees=7),

        transforms.ColorJitter(
            brightness=0.07,
            contrast=0.10,
            saturation=0.05,
        ),
    ]

    normalization_steps = [
        transforms.ToTensor(),

        transforms.Normalize(
            mean=mean,
            std=std,
        ),
    ]

    train_transform = transforms.Compose(
        base_steps
        + augmentation_steps
        + normalization_steps
    )

    eval_transform = transforms.Compose(
        base_steps
        + normalization_steps
    )

    return {
        "train": train_transform,
        "valid": eval_transform,
        "test": eval_transform,
    }


# =====================================
# 4. Weighted Sampler
# =====================================

def build_weighted_sampler(targets, num_classes):
    """Balance class sampling during training."""

    targets = torch.tensor(
        targets,
        dtype=torch.long,
    )

    class_counts = torch.bincount(
        targets,
        minlength=num_classes,
    )

    if torch.any(class_counts == 0):
        raise ValueError(
            "At least one training class has no images."
        )

    class_weights = 1.0 / class_counts.float()

    sample_weights = class_weights[targets]

    generator = torch.Generator()
    generator.manual_seed(SEED)

    return WeightedRandomSampler(
        weights=sample_weights,
        num_samples=len(sample_weights),
        replacement=True,
        generator=generator,
    )


# =====================================
# 5. DataLoaders
# =====================================

def load_dataloaders(transform_dict):

    datasets_dict = {}

    for split in ["train", "valid", "test"]:

        split_dir = DATA_DIR / split

        if not split_dir.is_dir():
            raise FileNotFoundError(
                f"Missing dataset folder: {split_dir}"
            )

        datasets_dict[split] = ImageFolder(
            root=str(split_dir),
            transform=transform_dict[split],
        )

        if len(datasets_dict[split]) == 0:
            raise ValueError(
                f"The {split} dataset is empty."
            )

    train_ds = datasets_dict["train"]
    valid_ds = datasets_dict["valid"]
    test_ds = datasets_dict["test"]

    if not (
        train_ds.class_to_idx
        == valid_ds.class_to_idx
        == test_ds.class_to_idx
    ):
        raise ValueError(
            "Class mappings are inconsistent between splits."
        )

    class_names = train_ds.classes
    class_to_idx = train_ds.class_to_idx

    idx_to_class = {
        idx: name
        for name, idx in class_to_idx.items()
    }

    train_sampler = build_weighted_sampler(
        train_ds.targets,
        num_classes=len(class_names),
    )

    loaders = {
        "train": DataLoader(
            train_ds,
            batch_size=BATCH_SIZE,
            sampler=train_sampler,
            num_workers=NUM_WORKERS,
        ),

        "valid": DataLoader(
            valid_ds,
            batch_size=BATCH_SIZE,
            shuffle=False,
            num_workers=NUM_WORKERS,
        ),

        "test": DataLoader(
            test_ds,
            batch_size=BATCH_SIZE,
            shuffle=False,
            num_workers=NUM_WORKERS,
        ),
    }

    return (
        loaders,
        class_names,
        class_to_idx,
        idx_to_class,
    )


# =====================================
# 6. Optimizer
# =====================================

def build_optimizer(model):

    return optim.AdamW(
        model.parameters(),
        lr=LEARNING_RATE,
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

    if total == 0:
        raise ValueError("DataLoader is empty.")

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
    print("Architecture: CustomCurrencyCNN")
    print("Training: From Scratch")
    print("Project:", PROJECT_ROOT)

    # Calculate normalization statistics
    TRAIN_MEAN, TRAIN_STD = calculate_training_stats()

    print("Training Mean:", TRAIN_MEAN)
    print("Training Std:", TRAIN_STD)

    # Build transformations
    transform_dict = build_transforms(
        mean=TRAIN_MEAN,
        std=TRAIN_STD,
    )

    # Load datasets
    (
        dataloaders,
        class_names,
        class_to_idx,
        idx_to_class,
    ) = load_dataloaders(transform_dict)

    num_classes = len(class_names)

    print("\nClasses:", class_names)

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

    # Build CNN from scratch
    model = build_model(
        num_classes=num_classes,
        dropout_rate=DROPOUT_RATE,
    ).to(DEVICE)

    criterion = nn.CrossEntropyLoss(
        label_smoothing=LABEL_SMOOTHING,
    )

    optimizer = build_optimizer(model)

    scheduler = optim.lr_scheduler.CosineAnnealingLR(
        optimizer,
        T_max=EPOCHS,
        eta_min=1e-6,
    )

    # New filenames to preserve previous results
    best_model_path = (
        ARTIFACTS_DIR / "best_model4.pt"
    )

    metrics_path = (
        ARTIFACTS_DIR / "training_metrics4.json"
    )

    best_val_f1 = -1.0
    best_val_acc = -1.0
    best_val_loss = float("inf")

    best_epoch = 0
    epochs_without_improvement = 0

    history = {
        "train_loss": [],
        "train_acc": [],
        "val_loss": [],
        "val_acc": [],
        "val_macro_f1": [],
        "learning_rate": [],
    }

    # =================================
    # Training Loop
    # =================================

    for epoch in range(1, EPOCHS + 1):

        train_loss, train_acc, _, _ = run_epoch(
            model,
            dataloaders["train"],
            criterion,
            optimizer,
        )

        val_loss, val_acc, y_true, y_pred = run_epoch(
            model,
            dataloaders["valid"],
            criterion,
        )

        val_macro_f1 = f1_score(
            y_true,
            y_pred,
            labels=list(range(num_classes)),
            average="macro",
            zero_division=0,
        )

        current_lr = optimizer.param_groups[0]["lr"]

        scheduler.step()

        history["train_loss"].append(train_loss)
        history["train_acc"].append(train_acc)

        history["val_loss"].append(val_loss)
        history["val_acc"].append(val_acc)

        history["val_macro_f1"].append(val_macro_f1)
        history["learning_rate"].append(current_lr)

        print(
            f"\nEpoch [{epoch:02d}/{EPOCHS:02d}]"
            f" | Train Loss: {train_loss:.4f}"
            f" | Train Acc: {train_acc:.4f}"
            f" | Val Loss: {val_loss:.4f}"
            f" | Val Acc: {val_acc:.4f}"
            f" | Val Macro F1: {val_macro_f1:.4f}"
            f" | LR: {current_lr:.6f}",
            flush=True,
        )

        # Select the best model using Macro F1.
        is_better = (
            val_macro_f1 > best_val_f1 + 1e-6
            or (
                abs(val_macro_f1 - best_val_f1) <= 1e-6
                and val_acc > best_val_acc
            )
            or (
                abs(val_macro_f1 - best_val_f1) <= 1e-6
                and val_acc == best_val_acc
                and val_loss < best_val_loss
            )
        )

        if is_better:

            best_val_f1 = val_macro_f1
            best_val_acc = val_acc
            best_val_loss = val_loss
            best_epoch = epoch

            epochs_without_improvement = 0

            torch.save(
                {
                    "epoch": epoch,
                    "arch": "custom_cnn",
                    "model_state_dict": model.state_dict(),

                    "val_acc": best_val_acc,
                    "val_loss": best_val_loss,
                    "val_macro_f1": best_val_f1,

                    "class_names": class_names,
                    "class_to_idx": class_to_idx,
                    "idx_to_class": idx_to_class,

                    "num_classes": num_classes,
                    "image_size": IMAGE_SIZE,
                    "mean": TRAIN_MEAN,
                    "std": TRAIN_STD,
                    "dropout_rate": DROPOUT_RATE,
                },
                best_model_path,
            )

            print("Best checkpoint saved.")

        else:
            epochs_without_improvement += 1

        # Early Stopping
        if epochs_without_improvement >= EARLY_STOPPING_PATIENCE:

            print(
                "\nEarly stopping triggered."
                f" No improvement for {EARLY_STOPPING_PATIENCE} epochs."
            )

            break

    # =================================
    # 9. Final Test Evaluation
    # =================================

    print("\n========== FINAL TEST EVALUATION ==========")

    # Load the best checkpoint saved during training.
    if not best_model_path.is_file():
        raise FileNotFoundError(
            f"Checkpoint not found: {best_model_path}"
        )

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

    print("\nBest Epoch:", checkpoint["epoch"])
    print("Best Validation Accuracy:", checkpoint["val_acc"])
    print("Best Validation Macro F1:", checkpoint["val_macro_f1"])

    print("Test Loss:", test_loss)
    print("Test Accuracy:", test_acc)

    print("\n========== CLASSIFICATION REPORT ==========")

    report = classification_report(
        y_true,
        y_pred,
        labels=list(range(num_classes)),
        target_names=class_names,
        zero_division=0,
        output_dict=True,
    )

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

    cm = confusion_matrix(
        y_true,
        y_pred,
        labels=list(range(num_classes)),
    )

    print(cm)

    # =================================
    # 10. Save Metrics
    # =================================

    metrics = {
        "arch": "custom_cnn",
        "device": str(DEVICE),

        "best_epoch": checkpoint["epoch"],

        "best_val_acc": checkpoint["val_acc"],
        "best_val_loss": checkpoint["val_loss"],
        "best_val_macro_f1": checkpoint["val_macro_f1"],

        "test_acc": test_acc,
        "test_loss": test_loss,

        "history": history,
        "class_names": class_names,

        "classification_report": report,
        "confusion_matrix": cm.tolist(),

        "hyperparameters": {
            "epochs": EPOCHS,
            "batch_size": BATCH_SIZE,
            "learning_rate": LEARNING_RATE,
            "weight_decay": WEIGHT_DECAY,
            "dropout_rate": DROPOUT_RATE,
            "label_smoothing": LABEL_SMOOTHING,
            "image_size": IMAGE_SIZE,
            "early_stopping_patience": EARLY_STOPPING_PATIENCE,
        },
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
