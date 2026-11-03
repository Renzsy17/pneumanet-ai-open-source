"""Compare H5 and TFLite scores on one local X-ray image (sanity check only)."""
import argparse
import os
import sys
from pathlib import Path

# Allow running this script from the backend directory.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import numpy as np
from PIL import Image

from app.model_loader import PneumanetModel, preprocess_image

parser = argparse.ArgumentParser()
parser.add_argument("image", help="Path to a permitted test image")
args = parser.parse_args()

with Image.open(args.image) as img:
    batch = preprocess_image(img)

scores = {}
for fmt in ("h5", "tflite"):
    os.environ["MODEL_FORMAT"] = fmt
    runtime = PneumanetModel(fmt)
    scores[fmt] = runtime.predict(batch)

print(f"H5 score:     {scores['h5']:.8f}")
print(f"TFLite score: {scores['tflite']:.8f}")
print(f"Absolute diff:{abs(scores['h5'] - scores['tflite']):.8f}")
