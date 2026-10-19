#!/usr/bin/env python3
"""
Telephony-style augmentation for robustness (narrowband, band-limit, noise,
codec simulation).

Usage:
  python telephony_augment.py input.wav output.wav [--phone]

Requires: soundfile, numpy, scipy (see ml/requirements-train.txt)
"""

from __future__ import annotations

import argparse
import random
from pathlib import Path

import numpy as np


def load_wav(path: Path) -> tuple[np.ndarray, int]:
    import soundfile as sf

    data, sr = sf.read(str(path), always_2d=False)
    if data.ndim > 1:
        data = data.mean(axis=1)
    return data.astype(np.float32), int(sr)


def save_wav(path: Path, data: np.ndarray, sr: int) -> None:
    import soundfile as sf

    sf.write(str(path), data, sr, subtype="PCM_16")


def resample_audio(x: np.ndarray, orig_sr: int, target_sr: int) -> np.ndarray:
    if orig_sr == target_sr:
        return x
    duration = len(x) / orig_sr
    n_target = int(duration * target_sr)
    t_old = np.linspace(0, duration, num=len(x), endpoint=False)
    t_new = np.linspace(0, duration, num=n_target, endpoint=False)
    return np.interp(t_new, t_old, x).astype(np.float32)


def bandlimit_fft(x: np.ndarray, sr: int, low_hz: float, high_hz: float) -> np.ndarray:
    from scipy import signal

    nyq = sr / 2.0
    low = max(low_hz / nyq, 1e-5)
    high = min(high_hz / nyq, 0.999)
    b, a = signal.butter(4, [low, high], btype="band")
    return signal.filtfilt(b, a, x).astype(np.float32)


def add_noise(x: np.ndarray, snr_db: float = 28.0) -> np.ndarray:
    p_sig = np.mean(x**2) + 1e-12
    p_noise = p_sig / (10 ** (snr_db / 10))
    noise = np.random.randn(len(x)).astype(np.float32) * np.sqrt(p_noise)
    y = x + noise
    peak = np.max(np.abs(y)) + 1e-12
    if peak > 0.99:
        y = y / peak * 0.99
    return y.astype(np.float32)


def mulaw_codec(x: np.ndarray, mu: float = 255.0) -> np.ndarray:
    """G.711-like mu-law encode -> 8-bit quantize -> decode."""
    x_clip = np.clip(x, -1.0, 1.0)
    encoded = np.sign(x_clip) * np.log1p(mu * np.abs(x_clip)) / np.log1p(mu)
    quantized = np.round(encoded * 127.0).astype(np.int8).astype(np.float32) / 127.0
    decoded = np.sign(quantized) * (np.expm1(np.abs(quantized) * np.log1p(mu)) / mu)
    return decoded.astype(np.float32)


def telephony_chain(x: np.ndarray, sr: int, phone: bool) -> tuple[np.ndarray, int]:
    """Return augmented audio and new sample rate (backward-compatible)."""
    if phone:
        x8 = resample_audio(x, sr, 8000)
        x8 = bandlimit_fft(x8, 8000, 300, 3400)
        x8 = add_noise(x8, snr_db=26.0)
        return x8, 8000
    x2 = bandlimit_fft(x, sr, 100, min(7000, sr // 2 - 500))
    x2 = add_noise(x2, snr_db=30.0)
    return x2, sr


class TelephonyAugment:
    """
    Telephony augmentation transform.

    Supported aug_types and their recording_condition tags:
      "narrowband"  -> phone_narrowband_sim  (8 kHz resample + 300-3400 Hz bandlimit + noise)
      "noise"       -> wideband_noise_sim    (wideband bandlimit + additive white noise)
      "codec"       -> codec_sim             (G.711-like mu-law 8-bit quantization)

    Args:
        sample_rate: Input sample rate in Hz (default 16000).
        snr_range:   (min_db, max_db) range for random SNR (default 10-20 dB).
    """

    AUG_TYPES = ("narrowband", "noise", "codec")

    CONDITION_MAP = {
        "narrowband": "phone_narrowband_sim",
        "noise": "wideband_noise_sim",
        "codec": "codec_sim",
    }

    def __init__(
        self,
        sample_rate: int = 16_000,
        snr_range: tuple[float, float] = (10.0, 20.0),
    ) -> None:
        self.sample_rate = sample_rate
        self.snr_range = snr_range

    def _random_snr(self) -> float:
        return random.uniform(*self.snr_range)

    def narrowband(self, x: np.ndarray) -> tuple[np.ndarray, int, str]:
        """Simulate PSTN narrowband: 8 kHz, 300-3400 Hz bandlimit, random SNR."""
        x8 = resample_audio(x, self.sample_rate, 8000)
        x8 = bandlimit_fft(x8, 8000, 300, 3400)
        x8 = add_noise(x8, snr_db=self._random_snr())
        return x8, 8000, self.CONDITION_MAP["narrowband"]

    def wideband_noise(self, x: np.ndarray) -> tuple[np.ndarray, int, str]:
        """Wideband bandlimit + additive white noise at random SNR."""
        x2 = bandlimit_fft(
            x, self.sample_rate, 100, min(7000, self.sample_rate // 2 - 500)
        )
        x2 = add_noise(x2, snr_db=self._random_snr())
        return x2, self.sample_rate, self.CONDITION_MAP["noise"]

    def codec_sim(self, x: np.ndarray) -> tuple[np.ndarray, int, str]:
        """G.711-like mu-law codec simulation (8-bit quantization)."""
        y = mulaw_codec(x)
        return y, self.sample_rate, self.CONDITION_MAP["codec"]

    def __call__(
        self,
        x: np.ndarray,
        aug_type: str | None = None,
    ) -> tuple[np.ndarray, int, str]:
        """
        Apply a random (or specified) augmentation.

        Returns:
            (augmented_audio, output_sample_rate, recording_condition)
        """
        if aug_type is None:
            aug_type = random.choice(self.AUG_TYPES)
        if aug_type == "narrowband":
            return self.narrowband(x)
        if aug_type == "noise":
            return self.wideband_noise(x)
        if aug_type == "codec":
            return self.codec_sim(x)
        raise ValueError(
            f"Unknown aug_type: {aug_type!r}. Choose from {self.AUG_TYPES}"
        )


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("input", type=Path)
    ap.add_argument("output", type=Path)
    ap.add_argument(
        "--phone", action="store_true", help="Apply 8 kHz narrowband chain"
    )
    args = ap.parse_args()

    x, sr = load_wav(args.input)
    y, sr_out = telephony_chain(x, sr, phone=args.phone)
    save_wav(args.output, y, sr_out)
    print(f"Wrote {args.output} sr={sr_out} samples={len(y)}")


if __name__ == "__main__":
    main()
