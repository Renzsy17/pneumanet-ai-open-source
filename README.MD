# PNEUMANET Backend Integration

Backend FastAPI yang menggunakan model H5 untuk development dan TFLite untuk inference produksi.

## Struktur

```text
backend/
├── app/
│   ├── __init__.py
│   ├── main.py
│   └── model_loader.py
├── models/
│   ├── pneumanet_densenet169_best.h5
│   └── pneumanet_model.tflite
├── scripts/
│   └── compare_models.py
├── .env.example
└── requirements.txt
```

## Penting: preprocessing

Notebook menggunakan `tensorflow.keras.applications.densenet.preprocess_input` melalui `ImageDataGenerator`. Karena itu API melakukan resize 224x224, RGB ke BGR, lalu pengurangan mean channel DenseNet (Caffe mode). API **tidak** membagi piksel dengan 255.

Label berdasarkan urutan alfabet `flow_from_directory`: `NORMAL=0`, `PNEUMONIA=1`. Verifikasi kembali nama folder kelas di dataset sebelum menganggap pemetaan ini final.

## Menjalankan (Python 3.11 disarankan)

Dari folder `backend`:

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# Windows CMD:
.venv\Scripts\activate.bat

python -m pip install --upgrade pip
pip install -r requirements.txt
```

Development memakai H5:

```bash
# PowerShell
$env:MODEL_FORMAT="h5"
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Production memakai TFLite:

```bash
# PowerShell
$env:MODEL_FORMAT="tflite"
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Buka `http://127.0.0.1:8000/docs` untuk menguji endpoint. Health check: `/health`. Model info: `/api/v1/model-info`.

## Endpoint

- `GET /` — status API
- `GET /health` — kesiapan model
- `GET /api/v1/model-info` — format dan metadata model
- `POST /api/v1/predict` — unggah `file` JPEG/PNG/WEBP

Tidak ada fallback simulasi. Jika model gagal dimuat, endpoint prediksi mengembalikan HTTP 503.

## Uji kesesuaian H5 dan TFLite

Dengan TensorFlow terpasang dan satu gambar uji yang boleh digunakan:

```bash
python scripts/compare_models.py path/to/test-image.jpg
```

Bandingkan skor H5 dan TFLite. Perbedaan kecil dapat muncul akibat konversi. Jangan menganggap skor model sebagai probabilitas klinis terkalibrasi.

## Konfigurasi frontend

Set URL API frontend ke `http://127.0.0.1:8000` saat lokal. Untuk deployment, isi `CORS_ORIGINS` dengan origin frontend Vercel yang sebenarnya (contoh `https://nama-project.vercel.app`). Jangan gunakan `*` untuk deployment dengan credentials.

## Batasan deployment

Model berukuran besar (sekitar 50 MB TFLite dan 63 MB H5). Hosting backend harus mendukung file model, memori TensorFlow, dan waktu startup/inference yang memadai. Jangan menaruh file model di bundle frontend Vercel.
