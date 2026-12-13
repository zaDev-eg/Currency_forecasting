import torch
import torch.nn as nn


class CustomCurrencyCNN(nn.Module):
    """Custom CNN architecture for Egyptian currency classification."""

    def __init__(
        self,
        num_classes: int,
        dropout_rate: float = 0.35,
    ):
        super().__init__()

        self.features = nn.Sequential(
            # Block 1
            nn.Conv2d(3, 32, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(32),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(kernel_size=2),

            # Block 2
            nn.Conv2d(32, 64, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(64),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(kernel_size=2),

            # Block 3
            nn.Conv2d(64, 128, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(128),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(kernel_size=2),

            # Block 4
            nn.Conv2d(128, 256, kernel_size=3, padding=1, bias=False),
            nn.BatchNorm2d(256),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(kernel_size=2),

            # Global Feature Aggregation
            nn.AdaptiveAvgPool2d((1, 1)),
        )

        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Linear(256, 128),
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
        x = self.classifier(x)

        return x


def build_model(
    num_classes: int,
    dropout_rate: float = 0.35,
) -> CustomCurrencyCNN:
    """Build the custom CNN from scratch."""

    if num_classes < 2:
        raise ValueError("num_classes must be at least 2")

    if not 0.0 <= dropout_rate < 1.0:
        raise ValueError("dropout_rate must be between 0 and 1")

    return CustomCurrencyCNN(
        num_classes=num_classes,
        dropout_rate=dropout_rate,
    )


if __name__ == "__main__":

    NUM_CLASSES = 9

    test_model = build_model(
        num_classes=NUM_CLASSES,
        dropout_rate=0.35,
    )

    test_input = torch.randn(2, 3, 224, 224)
    
    ## number_of_batches -> 2
    ## number_of_chanels -> 3
    ## height -> 224
    ## width -> 224

    test_output = test_model(test_input)

    print("Architecture: CustomCurrencyCNN")
    print("Training: From Scratch")
    print("Input shape:", test_input.shape)
    print("Output shape:", test_output.shape)

    assert test_output.shape == (2, NUM_CLASSES)

    print("Model test passed successfully.")