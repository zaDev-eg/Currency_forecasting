from pathlib import Path
from torch.utils.data import DataLoader
from torchvision import datasets, transforms


def get_data_loaders(
    data_dir="data/dataset",
    img_size=224,
    batch_size=32,
    num_workers=0,
):
    base_path = Path(data_dir)

    train_transforms = transforms.Compose([
        transforms.Resize((img_size, img_size)),
        transforms.RandomHorizontalFlip(),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])

    eval_transforms = transforms.Compose([
        transforms.Resize((img_size, img_size)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])

    train_dataset = datasets.ImageFolder(root=base_path / "train", transform=train_transforms)
    valid_dataset = datasets.ImageFolder(root=base_path / "valid", transform=eval_transforms)
    test_dataset = datasets.ImageFolder(root=base_path / "test", transform=eval_transforms)

    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True, num_workers=num_workers)
    valid_loader = DataLoader(valid_dataset, batch_size=batch_size, shuffle=False, num_workers=num_workers)
    test_loader = DataLoader(test_dataset, batch_size=batch_size, shuffle=False, num_workers=num_workers)

    class_names = train_dataset.classes
    return train_loader, valid_loader, test_loader, class_names


if __name__ == "__main__":
    train_loader, valid_loader, test_loader, class_names = get_data_loaders()
    print("Classes:", len(class_names), class_names)
    print("Train images:", len(train_loader.dataset))
    print("Valid images:", len(valid_loader.dataset))
    print("Test images:", len(test_loader.dataset))