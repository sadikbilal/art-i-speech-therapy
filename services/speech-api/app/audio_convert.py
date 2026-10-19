"""Convert uploaded audio to 16 kHz mono WAV via ffmpeg (if available)."""

from __future__ import annotations

import subprocess
from pathlib import Path


def to_wav_16k_mono(src: Path, dst_wav: Path) -> None:
    dst_wav.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(src),
        "-ac",
        "1",
        "-ar",
        "16000",
        "-f",
        "wav",
        str(dst_wav),
    ]
    subprocess.run(cmd, check=True, capture_output=True)
