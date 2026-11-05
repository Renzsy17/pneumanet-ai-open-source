"""Load either the Keras H5 development model or TFLite production model."""
from __future__ import annotations

import os
from pathlib import Path
from threading import Lock
from typing import Any

import numpy as np
from PIL import Image

BASE_DIR = Path(__file__).resolve().parents[1]
MODELS_DIR = BASE_DIR / "models"
IMAGE_SIZE = (224, 224)

# This order follows flow_from_directory's alphabetical class ordering in the
# supplied notebook: NORMAL=0, PNEUMONIA=1.
CLASS_NAMES = ("NORMAL", "PNEUMONIA")


def preprocess_image(image: Image.Image) -> np.ndarray:
    """Match tf.keras.applications.densenet.preprocess_input (Caffe mode).

    The notebook's ImageDataGenerator applies preprocess_input directly to
    decoded RGB pixels in the 0..255 range. It does NOT divide by 255.
    """
    image = image.convert("RGB").resize(IMAGE_SIZE, Image.Resampling.BILINEAR)
    array = np.asarray(image, dtype=np.float32)
    # DenseNet preprocess_input(mode='caffe'): RGB -> BGR, then channel means.
    array = array[..., ::-1]
    array[..., 0] -= 103.939
    array[..., 1] -= 116.779
    array[..., 2] -= 123.680
    return np.expand_dims(array, axis=0).astype(np.float32, copy=False)


class PneumanetModel:
    def __init__(self, model_format: str | None = None):
        self.model_format = (model_format or os.getenv("MODEL_FORMAT", "tflite")).strip().lower()
        if self.model_format not in {"tflite", "h5"}:
            raise ValueError("MODEL_FORMAT harus 'tflite' atau 'h5'.")

        default_name = "pneumanet_model.tflite" if self.model_format == "tflite" else "pneumanet_densenet169_best.h5"
        configured_path = os.getenv("MODEL_PATH")
        self.model_path = Path(configured_path).expanduser() if configured_path else MODELS_DIR / default_name
        if not self.model_path.is_absolute():
            self.model_path = (Path.cwd() / self.model_path).resolve()
        if not self.model_path.is_file():
            raise FileNotFoundError(f"File model tidak ditemukan: {self.model_path}")

        self._lock = Lock()
        self.model: Any = None
        self.interpreter: Any = None
        self.input_details: Any = None
        self.output_details: Any = None
        self.input_size = IMAGE_SIZE

        if self.model_format == "tflite":
            # Use the public TensorFlow Lite Interpreter API.
            # Use the lightweight Google LiteRT Interpreter.
from ai_edge_litert.interpreter import Interpreter

self.interpreter = Interpreter(
    model_path=str(self.model_path)
)
            self.interpreter.allocate_tensors()
            self.input_details = self.interpreter.get_input_details()[0]
            self.output_details = self.interpreter.get_output_details()[0]
            shape = self.input_details["shape"]
            if len(shape) != 4 or int(shape[-1]) != 3:
                raise ValueError(f"Bentuk input TFLite tidak sesuai: {shape}")
            self.input_size = (int(shape[2]), int(shape[1]))
        else:
            from tensorflow.keras.models import load_model
            self.model = load_model(str(self.model_path), compile=False)
            shape = self.model.input_shape
            if isinstance(shape, list):
                raise ValueError("Model H5 dengan multiple input belum didukung.")
            if len(shape) != 4 or int(shape[-1]) != 3:
                raise ValueError(f"Bentuk input H5 tidak sesuai: {shape}")
            self.input_size = (int(shape[2] or 224), int(shape[1] or 224))

    def predict(self, batch: np.ndarray) -> float:
        with self._lock:
            if self.model_format == "h5":
                output = self.model.predict(batch, verbose=0)
                return float(np.asarray(output).reshape(-1)[0])

            detail = self.input_details
            dtype = detail["dtype"]
            input_tensor = batch
            if np.issubdtype(dtype, np.integer):
                scale, zero_point = detail.get("quantization", (0.0, 0))
                if not scale:
                    raise ValueError("Model TFLite memakai input integer tanpa parameter quantization.")
                input_tensor = np.round(batch / scale + zero_point)
                limits = np.iinfo(dtype)
                input_tensor = np.clip(input_tensor, limits.min, limits.max).astype(dtype)
            else:
                input_tensor = batch.astype(dtype, copy=False)

            self.interpreter.set_tensor(detail["index"], input_tensor)
            self.interpreter.invoke()
            output = self.interpreter.get_tensor(self.output_details["index"])
            output = np.asarray(output, dtype=np.float32)
            if np.issubdtype(self.output_details["dtype"], np.integer):
                scale, zero_point = self.output_details.get("quantization", (0.0, 0))
                if scale:
                    output = (output - zero_point) * scale
            return float(output.reshape(-1)[0])

    def info(self) -> dict:
        return {
            "loaded": True,
            "format": self.model_format,
            "model_file": self.model_path.name,
            "input_size": [self.input_size[0], self.input_size[1]],
            "classes": list(CLASS_NAMES),
            "preprocessing": "DenseNet169 preprocess_input (Caffe: RGB-to-BGR and channel mean subtraction)",
        }
