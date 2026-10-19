from __future__ import annotations

import subprocess
import tempfile
import uuid
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .audio_convert import to_wav_16k_mono
from .pipeline import analyze_recording

app = FastAPI(title="ART-? Speech MVP", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "service": "art-i-speech-api"}


@app.post("/v1/analyze")
async def analyze(
    audio: UploadFile = File(...),
    target_text: str = Form(...),
    age_band: str = Form(default="4-6"),
    utterance_id: str | None = Form(default=None),
):
    """
    Analyze a recording against target_text (guided exercise).
    Accepts common mobile formats (m4a, caf, wav); normalized to 16 kHz mono WAV via ffmpeg.
    """
    uid = utterance_id or str(uuid.uuid4())
    suffix = Path(audio.filename or "clip.m4a").suffix or ".m4a"

    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp_in:
        tmp_in.write(await audio.read())
        src_path = Path(tmp_in.name)

    wav_path = src_path.with_suffix(".normalized.wav")

    try:
        try:
            to_wav_16k_mono(src_path, wav_path)
        except FileNotFoundError:
            raise HTTPException(
                status_code=500,
                detail="ffmpeg not found on server; required for audio conversion",
            ) from None
        except subprocess.CalledProcessError as e:
            raise HTTPException(status_code=400, detail=f"audio_conversion_failed: {e!s}") from e

        result = analyze_recording(wav_path, target_text=target_text, utterance_id=uid)
        result["meta"] = {"age_band": age_band, "disclaimer": "stub_scores_not_clinical"}
        return result
    finally:
        src_path.unlink(missing_ok=True)
        wav_path.unlink(missing_ok=True)
