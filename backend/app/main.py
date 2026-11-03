from __future__ import annotations

import io
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError

from .model_loader import CLASS_NAMES, PneumanetModel, preprocess_image

MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_BYTES", str(15 * 1024 * 1024)))
model_runtime: PneumanetModel | None = None
model_load_error: str | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global model_runtime, model_load_error
    try:
        model_runtime = PneumanetModel()
        model_load_error = None
        print(f"[PNEUMANET] Model loaded: {model_runtime.info()}")
    except Exception as exc:
        model_runtime = None
        model_load_error = str(exc)
        print(f"[PNEUMANET] MODEL LOAD FAILED: {exc}")
    yield
    model_runtime = None


app = FastAPI(
    title="PNEUMANET Research API",
    version="3.0.0",
    description="Research inference API for the PNEUMANET chest X-ray model.",
    lifespan=lifespan,
)

origins = [item.strip() for item in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if item.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/")
def root():
    return {"system": "PNEUMANET Research API", "status": "online", "docs": "/docs"}


@app.get("/health")
def health():
    return {


        "status": "ready" if model_runtime else "degraded",
        "model_loaded": model_runtime is not None,
        "model_error": model_load_error,
    }


@app.get("/api/v1/model-info")
def model_info():
    if model_runtime is None:
        raise HTTPException(status_code=503, detail=f"Model belum siap: {model_load_error or 'unknown error'}")
    return model_runtime.info()


@app.post("/api/v1/predict")
async def predict_xray(file: UploadFile = File(...)):
    if model_runtime is None:
        raise HTTPException(status_code=503, detail="Model inference belum tersedia. Periksa log backend.")

    content_type = (file.content_type or "").lower()
    if content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(status_code=415, detail="Gunakan gambar JPEG, PNG, atau WEBP.")

    contents = await file.read(MAX_UPLOAD_BYTES + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="File gambar kosong.")
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail=f"Ukuran file melebihi batas {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.")

    try:
        with Image.open(io.BytesIO(contents)) as image:
            image.load()
            batch = preprocess_image(image)
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(status_code=400, detail="File tidak dapat dibaca sebagai gambar yang valid.")
    finally:
        await file.close()

    try:
        score = model_runtime.predict(batch)
    except Exception as exc:
        print(f"[PNEUMANET] Inference error: {exc}")
        raise HTTPException(status_code=500, detail="Inference gagal. Periksa log backend.")

    if not 0.0 <= score <= 1.0:
        raise HTTPException(status_code=500, detail="Output model di luar rentang sigmoid 0..1.")

    threshold = float(os.getenv("PNEUMONIA_THRESHOLD", "0.5"))
    predicted_index = 1 if score >= threshold else 0
    label = CLASS_NAMES[predicted_index]
    class_score = score if predicted_index == 1 else 1.0 - score

    return {
        "success": True,
        "prediction": label,
        "class_score_percent": round(class_score * 100, 2),
        "pneumonia_score": round(score, 6),
        "threshold": threshold,
        "model": model_runtime.info(),
        "disclaimer": "Skor model penelitian, bukan probabilitas klinis terkalibrasi dan bukan diagnosis medis. Hasil harus ditinjau tenaga kesehatan.",
    }
