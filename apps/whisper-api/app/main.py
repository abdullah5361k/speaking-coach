import os
import tempfile
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from faster_whisper import WhisperModel


app = FastAPI(title="Speaking Coach Whisper API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

MODEL_NAME = os.getenv("WHISPER_MODEL", "base.en")
DEVICE = os.getenv("WHISPER_DEVICE", "cpu")
COMPUTE_TYPE = os.getenv("WHISPER_COMPUTE_TYPE", "int8")

model: WhisperModel | None = None


def get_model() -> WhisperModel:
    global model
    if model is None:
        model = WhisperModel(MODEL_NAME, device=DEVICE, compute_type=COMPUTE_TYPE)
    return model


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "model": MODEL_NAME}


@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...)) -> dict[str, Any]:
    if not file.filename:
        raise HTTPException(status_code=400, detail="A file is required.")

    suffix = Path(file.filename).suffix or ".mp4"

    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as upload:
            upload.write(await file.read())
            upload_path = upload.name

        segments, info = get_model().transcribe(
            upload_path,
            beam_size=5,
            vad_filter=True,
        )
        transcript_segments = [
            {
                "start": round(segment.start, 2),
                "end": round(segment.end, 2),
                "text": segment.text.strip(),
            }
            for segment in segments
        ]

        transcript = " ".join(segment["text"] for segment in transcript_segments).strip()

        return {
            "language": info.language,
            "languageProbability": round(info.language_probability, 4),
            "duration": round(info.duration, 2),
            "text": transcript,
            "segments": transcript_segments,
        }
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    finally:
        if "upload_path" in locals():
            Path(upload_path).unlink(missing_ok=True)

