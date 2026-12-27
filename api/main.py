from __future__ import annotations

import importlib.util
import io
import json
import os
import time
from contextlib import asynccontextmanager
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image, ImageOps, UnidentifiedImageError


# Project paths:
# <project-root>/
#   api/main.py
#   artifacts/augmented_model5.pt
#   artifacts/augmented_training_metrics_v2.json
ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "artifacts"
MODEL_PATH = ARTIFACTS / "augmented_model5.pt"
METRICS_PATH = ARTIFACTS / "augmented_training_metrics_v2.json"

MAX_UPLOAD_BYTES = 8 * 1024 * 1024
MIN_DENOMINATION_CONFIDENCE = 0.75
MIN_DENOMINATION_MARGIN = 0.15

DEFAULT_CLASS_NAMES = [
    "1", "10", "10 (new)", "100", "20",
    "20 (new)", "200", "5", "50",
]
DEFAULT_IMAGE_SIZE = [300, 300]
DEFAULT_MEAN = [0.5244134068, 0.4961190224, 0.4794918597]
DEFAULT_STD = [0.2507780492, 0.2482002825, 0.2473608106]
DEFAULT_DROPOUT_RATE = 0.35


def _torch_available() -> bool:
    return importlib.util.find_spec("torch") is not None


def _get_torch():
    if not _torch_available():
        raise RuntimeError(
            "PyTorch is required. Install the backend dependencies from "
            "api/requirements.txt."
        )
    import torch
    import torch.nn as nn

    return torch, nn


def _build_custom_model(num_classes: int, dropout_rate: float):
    """Build the same CustomCurrencyCNN architecture used during training."""
    _, nn = _get_torch()

    class CustomCurrencyCNN(nn.Module):
        def __init__(self):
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

        def forward(self, x):
            if x.ndim != 4 or x.shape[1] != 3:
                raise ValueError("Expected input shape [B, 3, H, W]")
            x = self.features(x)
            return self.classifier(x)

    return CustomCurrencyCNN()


def _read_metrics() -> dict[str, Any]:
    if not METRICS_PATH.is_file():
        return {}
    try:
        data = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, json.JSONDecodeError):
        return {}


@lru_cache(maxsize=1)
def _load_inference_bundle():
    torch, _ = _get_torch()

    if not MODEL_PATH.is_file():
        raise RuntimeError(f"Model checkpoint was not found: {MODEL_PATH}")

    # Only load trusted checkpoints from this project. PyTorch checkpoints
    # may contain pickled Python objects.
    checkpoint = torch.load(
        MODEL_PATH,
        map_location=torch.device("cpu"),
        weights_only=False,
    )

    if not isinstance(checkpoint, dict):
        raise RuntimeError("The model checkpoint must contain a dictionary.")

    metrics = _read_metrics()
    class_names = checkpoint.get("class_names") or metrics.get("class_names")
    if not class_names:
        class_names = DEFAULT_CLASS_NAMES

    class_names = [str(name) for name in class_names]
    if len(class_names) < 2:
        raise RuntimeError("The checkpoint has an invalid class mapping.")

    image_size = checkpoint.get("image_size") or metrics.get("image_size") or DEFAULT_IMAGE_SIZE
    if isinstance(image_size, int):
        image_size = [image_size, image_size]
    if not isinstance(image_size, (list, tuple)) or len(image_size) != 2:
        raise RuntimeError("Invalid image_size in model metadata.")
    image_size = (int(image_size[0]), int(image_size[1]))

    mean = checkpoint.get("mean") or metrics.get("mean") or DEFAULT_MEAN
    std = checkpoint.get("std") or metrics.get("std") or DEFAULT_STD
    if len(mean) != 3 or len(std) != 3 or any(float(value) == 0 for value in std):
        raise RuntimeError("Invalid normalization mean/std in model metadata.")

    dropout_rate = float(
        checkpoint.get("dropout_rate", metrics.get("dropout_rate", DEFAULT_DROPOUT_RATE))
    )

    state_dict = (
        checkpoint.get("model_state_dict")
        or checkpoint.get("state_dict")
    )
    if state_dict is None:
        # Also support checkpoints saved as a bare state_dict.
        state_dict = checkpoint

    # Support DataParallel checkpoints without changing ordinary state_dicts.
    if state_dict and all(str(key).startswith("module.") for key in state_dict):
        state_dict = {str(key)[7:]: value for key, value in state_dict.items()}

    model = _build_custom_model(
        num_classes=len(class_names),
        dropout_rate=dropout_rate,
    )
    try:
        model.load_state_dict(state_dict, strict=True)
    except Exception as exc:
        raise RuntimeError(
            "The checkpoint weights do not match the CustomCurrencyCNN "
            "architecture. Verify that augmented_model5.pt was trained "
            "with the supplied cnn_model.py."
        ) from exc

    device = torch.device("cpu")
    model.to(device)
    model.eval()

    preprocessing = {
        "image_size": image_size,
        "mean": torch.tensor(mean, dtype=torch.float32).view(1, 3, 1, 1),
        "std": torch.tensor(std, dtype=torch.float32).view(1, 3, 1, 1),
    }

    return model, preprocessing, class_names, device


def _prepare_image(image: Image.Image, preprocessing: dict[str, Any]):
    torch, _ = _get_torch()
    width, height = preprocessing["image_size"]

    resized = image.resize((width, height), Image.Resampling.BILINEAR)
    array = np.asarray(resized, dtype=np.float32) / 255.0
    tensor = torch.from_numpy(array).permute(2, 0, 1).contiguous()
    tensor = tensor.unsqueeze(0)
    tensor = (tensor - preprocessing["mean"]) / preprocessing["std"]
    return tensor.squeeze(0)


def _center_scale_candidates(image: Image.Image) -> list[Image.Image]:
    """Create center crops so a smaller banknote can occupy more image area."""
    width, height = image.size
    candidates = [image]

    for scale in (0.88, 0.72, 0.58, 0.46):
        crop_width = max(1, int(width * scale))
        crop_height = max(1, int(height * scale))
        left = (width - crop_width) // 2
        top = (height - crop_height) // 2
        candidates.append(
            image.crop(
                (left, top, left + crop_width, top + crop_height)
            )
        )

    return candidates


def _warm_inference_model() -> None:
    try:
        torch, _ = _get_torch()
        model, preprocessing, _, device = _load_inference_bundle()
        sample = torch.stack(
            [torch.zeros(3, *preprocessing["image_size"], dtype=torch.float32)]
        ).to(device)

        with torch.inference_mode():
            model(sample)

        app.state.model_ready = True
        app.state.model_error = None
    except Exception as exc:
        app.state.model_ready = False
        app.state.model_error = str(exc)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    _warm_inference_model()
    yield


app = FastAPI(
    title="Currency Vision API",
    description="Image classification API for Egyptian banknote denominations.",
    version="1.0.0",
    lifespan=lifespan,
)

cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_origin_regex=(
        r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"
        if os.getenv("ALLOW_LOCAL_CORS", "true").lower() == "true"
        else None
    ),
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, Any]:
    dependencies_ready = _torch_available()
    weights_ready = MODEL_PATH.is_file()
    model_loaded = bool(getattr(app.state, "model_ready", False))

    return {
        "status": "ok",
        "api_ready": dependencies_ready and weights_ready and model_loaded,
        "model_loaded": model_loaded,
        "weights_available": weights_ready,
        "inference_dependencies_available": dependencies_ready,
        "model_error": getattr(app.state, "model_error", None),
    }


def _model_arch() -> str:
    return "custom_cnn"


@app.get("/api/metrics")
def metrics() -> dict[str, Any]:
    if not METRICS_PATH.is_file():
        raise HTTPException(
            status_code=404,
            detail="Training metrics are unavailable.",
        )
    try:
        return json.loads(METRICS_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise HTTPException(
            status_code=500,
            detail="Training metrics could not be read.",
        ) from exc


@app.post("/api/predict")
def predict(file: UploadFile = File(...)) -> JSONResponse:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=415,
            detail="Please upload a PNG, JPEG, or WEBP image.",
        )

    content = file.file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Image is larger than the 8 MB upload limit.",
        )
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    try:
        with Image.open(io.BytesIO(content)) as opened:
            image = ImageOps.exif_transpose(opened).convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid image.",
        ) from exc

    try:
        torch, _ = _get_torch()
        model, preprocessing, class_names, device = _load_inference_bundle()

        candidate_images = _center_scale_candidates(image)
        tensors = torch.stack(
            [_prepare_image(candidate, preprocessing) for candidate in candidate_images]
        ).to(device)

        start = time.perf_counter()
        with torch.inference_mode():
            logits = model(tensors)
            scale_probabilities = torch.softmax(logits, dim=1)
            best_scale = int(
                scale_probabilities.max(dim=1).values.argmax().item()
            )
            probabilities = scale_probabilities[best_scale]

        elapsed_ms = (time.perf_counter() - start) * 1000

        denomination_scores: dict[str, float] = {}
        for index, score in enumerate(probabilities.tolist()):
            denomination = class_names[index].replace("(new)", "").strip()
            denomination_scores[denomination] = (
                denomination_scores.get(denomination, 0.0) + float(score)
            )

        ranked_denominations = sorted(
            denomination_scores.items(),
            key=lambda item: item[1],
            reverse=True,
        )

        top_predictions = [
            {"class_name": denomination, "confidence": confidence}
            for denomination, confidence in ranked_denominations[:3]
        ]

        best = top_predictions[0]
        runner_up_confidence = (
            top_predictions[1]["confidence"] if len(top_predictions) > 1 else 0.0
        )
        confidence_margin = best["confidence"] - runner_up_confidence

        accepted = (
            best["confidence"] >= MIN_DENOMINATION_CONFIDENCE
            and confidence_margin >= MIN_DENOMINATION_MARGIN
        )

        return JSONResponse(
            {
                "class_name": best["class_name"],
                "confidence": best["confidence"],
                "confidence_margin": confidence_margin,
                "accepted": accepted,
                "top_predictions": top_predictions,
                "inference_ms": round(elapsed_ms, 2),
                "model": _model_arch(),
                "analysis_scales": len(candidate_images),
            }
        )

    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="The image could not be analyzed by the model.",
        ) from exc


# Serve the production-built React app when frontend/dist exists.
FRONTEND_DIST = ROOT / "frontend" / "dist"
if FRONTEND_DIST.is_dir():
    from fastapi.staticfiles import StaticFiles

    app.mount(
        "/",
        StaticFiles(directory=FRONTEND_DIST, html=True),
        name="frontend",
    )
