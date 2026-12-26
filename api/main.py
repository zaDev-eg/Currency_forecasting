from __future__ import annotations

import importlib.util
import io
import json
import time
from functools import lru_cache
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image, ImageOps, UnidentifiedImageError

ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "artifacts"
MODEL_PATH = ARTIFACTS / "best_model.pt"
METRICS_PATH = ARTIFACTS / "training_metrics.json"
MAX_UPLOAD_BYTES = 8 * 1024 * 1024
MIN_DENOMINATION_CONFIDENCE = 0.75
MIN_DENOMINATION_MARGIN = 0.15

app = FastAPI(
    title="Currency Vision API",
    description="Image classification API for Egyptian banknote denominations.",
    version="1.0.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def _torch_available() -> bool:
    return importlib.util.find_spec("torch") is not None and importlib.util.find_spec("torchvision") is not None


@lru_cache(maxsize=1)
def _load_inference_bundle() -> tuple[Any, Any, list[str], Any]:
    """Load the repository's saved ResNet checkpoint and matching preprocessing."""
    if not _torch_available():
        raise RuntimeError("PyTorch and torchvision are required. Install api/requirements.txt first.")
    if not MODEL_PATH.is_file():
        raise RuntimeError(f"Model checkpoint was not found: {MODEL_PATH}")

    import torch
    from torchvision import transforms
    from src.models.cnn_model import build_model

    device = torch.device("cpu")
    checkpoint = torch.load(MODEL_PATH, map_location=device, weights_only=False)
    class_names = checkpoint.get("class_names")
    if not class_names:
        mapping_path = ARTIFACTS / "class_mapping.json"
        if mapping_path.is_file():
            class_names = json.loads(mapping_path.read_text(encoding="utf-8"))["class_names"]
    if not class_names:
        raise RuntimeError("No class mapping is available for this model.")

    model = build_model(
        num_classes=len(class_names),
        arch=checkpoint.get("arch", "resnet18"),
        pretrained=False,
    )
    state_dict = checkpoint.get("model_state_dict", checkpoint)
    model.load_state_dict(state_dict)
    model.to(device)
    model.eval()

    image_size = checkpoint.get("image_size", [224, 224])
    mean = checkpoint.get("mean", [0.485, 0.456, 0.406])
    std = checkpoint.get("std", [0.229, 0.224, 0.225])
    preprocessing = transforms.Compose([
        transforms.Resize(tuple(image_size)),
        transforms.ToTensor(),
        transforms.Normalize(mean=mean, std=std),
    ])
    return model, preprocessing, class_names, device


@app.on_event("startup")
def warm_inference_model() -> None:
    """Load and warm the model before accepting the first user prediction."""
    if not _torch_available() or not MODEL_PATH.is_file():
        return
    try:
        model, preprocessing, _, device = _load_inference_bundle()
        import torch

        sample = preprocessing(Image.new("RGB", (224, 224))).unsqueeze(0).to(device)
        with torch.inference_mode():
            model(sample)
    except Exception as exc:
        app.state.model_warmup_error = str(exc)


@app.get("/api/health")
def health() -> dict[str, Any]:
    dependencies_ready = _torch_available()
    weights_ready = MODEL_PATH.is_file()
    model_loaded = _load_inference_bundle.cache_info().currsize > 0
    return {
        "status": "ok",
        "api_ready": dependencies_ready and weights_ready and model_loaded,
        "model_loaded": model_loaded,
        "weights_available": weights_ready,
        "inference_dependencies_available": dependencies_ready,
    }


@app.get("/api/metrics")
def metrics() -> dict[str, Any]:
    if not METRICS_PATH.is_file():
        raise HTTPException(status_code=404, detail="Training metrics are unavailable.")
    try:
        return json.loads(METRICS_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=500, detail="Training metrics could not be read.") from exc


@app.post("/api/predict")
def predict(file: UploadFile = File(...)) -> JSONResponse:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=415, detail="Please upload a PNG, JPEG, or WEBP image.")

    content = file.file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Image is larger than the 8 MB upload limit.")
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    try:
        with Image.open(io.BytesIO(content)) as opened:
            image = ImageOps.exif_transpose(opened).convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise HTTPException(status_code=400, detail="The uploaded file is not a valid image.") from exc

    try:
        model, preprocessing, class_names, device = _load_inference_bundle()
        import torch

        tensor = preprocessing(image).unsqueeze(0).to(device)
        start = time.perf_counter()
        with torch.inference_mode():
            probabilities = torch.softmax(model(tensor), dim=1)[0]
        elapsed_ms = (time.perf_counter() - start) * 1000
        denomination_scores: dict[str, float] = {}
        for index, score in enumerate(probabilities.tolist()):
            denomination = class_names[index].replace("(new)", "").strip()
            denomination_scores[denomination] = denomination_scores.get(denomination, 0.0) + float(score)
        ranked_denominations = sorted(denomination_scores.items(), key=lambda item: item[1], reverse=True)
        top_predictions = [
            {"class_name": denomination, "confidence": confidence}
            for denomination, confidence in ranked_denominations[:3]
        ]
        best = top_predictions[0]
        runner_up_confidence = top_predictions[1]["confidence"] if len(top_predictions) > 1 else 0.0
        confidence_margin = best["confidence"] - runner_up_confidence
        accepted = (
            best["confidence"] >= MIN_DENOMINATION_CONFIDENCE
            and confidence_margin >= MIN_DENOMINATION_MARGIN
        )
        return JSONResponse({
            "class_name": best["class_name"],
            "confidence": best["confidence"],
            "confidence_margin": confidence_margin,
            "accepted": accepted,
            "top_predictions": top_predictions,
            "inference_ms": round(elapsed_ms, 2),
            "model": "resnet18",
        })
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail="The image could not be analyzed by the model.") from exc


# Serve the production-built React app when the frontend has been built.
FRONTEND_DIST = ROOT / "frontend" / "dist"
if FRONTEND_DIST.is_dir():
    from fastapi.staticfiles import StaticFiles

    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")
