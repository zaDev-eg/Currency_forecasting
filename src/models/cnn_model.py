
import torch
import torch.nn as nn
from torchvision import models


class CustomCurrencyCNN(nn.Module):
    """Custom CNN architecture for currency classification."""

    def __init__(
        self,
        num_classes: int = 7,
        dropout_rate: float = 0.35
    ):
        super().__init__()

        self.features = nn.Sequential(
            nn.Conv2d(3, 32, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(32),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(kernel_size=2),

            nn.Conv2d(32, 64, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(64),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(kernel_size=2),

            nn.Conv2d(64, 128, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(128),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(kernel_size=2),

            nn.Conv2d(128, 256, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(256),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(kernel_size=2),

            nn.AdaptiveAvgPool2d((1, 1)),
        )

        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Linear(256, 128, bias=False),
            nn.BatchNorm1d(128),
            nn.ReLU(inplace=True),
            nn.Dropout(p=dropout_rate),
            nn.Linear(128, num_classes),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:

        if x.ndim != 4 or x.shape[1] != 3:
            raise ValueError(
                "Expected input shape [B, 3, H, W]"
            )

        x = self.features(x)
        return self.classifier(x)


def build_model(
    num_classes: int,
    arch: str = "resnet18",
    dropout_rate: float = 0.3,
    pretrained: bool = True,
) -> nn.Module:

    arch_normalized = arch.lower()

    if num_classes < 2:
        raise ValueError("num_classes must be at least 2")

    if arch_normalized == "resnet18":

        weights = (
            models.ResNet18_Weights.DEFAULT
            if pretrained else None
        )

        model = models.resnet18(weights=weights)

        in_features = model.fc.in_features

        model.fc = nn.Sequential(
            nn.Dropout(p=dropout_rate),
            nn.Linear(in_features, num_classes),
        )

        return model

    if arch_normalized == "custom_cnn":

        return CustomCurrencyCNN(
            num_classes=num_classes,
            dropout_rate=dropout_rate,
        )

    raise ValueError(
        f"Unsupported architecture: {arch}"
    )


if __name__ == "__main__":

    test_model = build_model(
        num_classes=7,
        arch="resnet18",
        pretrained=False,
    )

    test_input = torch.randn(2, 3, 224, 224)

    test_output = test_model(test_input)

    print("Device: CPU")
    print("Input shape:", test_input.shape)
    print("Output shape:", test_output.shape)

    assert test_output.shape == (2, 7)

    print("Model test passed successfully.")
    