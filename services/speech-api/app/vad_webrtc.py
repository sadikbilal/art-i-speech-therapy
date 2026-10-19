"""Voice activity detection using webrtcvad (frame-based, 16 kHz mono recommended)."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
import webrtcvad


@dataclass
class SpeechSegment:
    start_sec: float
    end_sec: float


def load_wav_mono_16k(path: Path) -> tuple[np.ndarray, int]:
    """Load WAV; convert to mono int16 at native rate (caller may resample)."""
    import soundfile as sf

    data, sr = sf.read(str(path), always_2d=False)
    if data.ndim > 1:
        data = data.mean(axis=1)
    # float [-1,1] or int16
    if data.dtype != np.int16:
        data = np.clip(data, -1.0, 1.0)
        data = (data * 32767.0).astype(np.int16)
    return data, int(sr)


def resample_linear(audio: np.ndarray, orig_sr: int, target_sr: int) -> np.ndarray:
    if orig_sr == target_sr:
        return audio
    duration = len(audio) / orig_sr
    new_len = int(duration * target_sr)
    x_old = np.linspace(0, duration, num=len(audio), endpoint=False)
    x_new = np.linspace(0, duration, num=new_len, endpoint=False)
    # linear interp on float
    f = audio.astype(np.float32) / 32768.0
    f_new = np.interp(x_new, x_old, f)
    return (np.clip(f_new, -1.0, 1.0) * 32767.0).astype(np.int16)


def run_vad_segments(
    pcm_int16: np.ndarray,
    sample_rate: int,
    frame_ms: int = 30,
    aggressiveness: int = 2,
    padding_ms: int = 300,
) -> list[SpeechSegment]:
    """
    Returns speech segments in seconds. Requires sample_rate in (8000, 16000, 32000, 48000).
    """
    if sample_rate not in (8000, 16000, 32000, 48000):
        raise ValueError(f"webrtcvad sample_rate must be 8/16/32/48 kHz, got {sample_rate}")

    vad = webrtcvad.Vad(aggressiveness)
    samples_per_frame = int(sample_rate * frame_ms / 1000)
    if samples_per_frame % 160 != 0 and sample_rate == 16000:
        # 16k: 10,20, 30 ms frames  30 ms => 480 samples
        pass

    bytes_per_sample = 2
    raw = pcm_int16.tobytes()
    n_frames = len(raw) // (samples_per_frame * bytes_per_sample)

    voiced: list[bool] = []
    for i in range(n_frames):
        off = i * samples_per_frame * bytes_per_sample
        frame = raw[off : off + samples_per_frame * bytes_per_sample]
        if len(frame) < samples_per_frame * bytes_per_sample:
            break
        voiced.append(vad.is_speech(frame, sample_rate))

    if not voiced:
        return []

    # Merge with padding
    pad_frames = max(1, padding_ms // frame_ms)
    segments: list[SpeechSegment] = []
    in_speech = False
    start_f = 0
    for i, v in enumerate(voiced):
        if v and not in_speech:
            in_speech = True
            start_f = max(0, i - pad_frames)
        elif not v and in_speech:
            # end if enough consecutive non-voice
            look = voiced[i : i + pad_frames]
            if len(look) == pad_frames and not any(look):
                end_f = i + pad_frames
                t0 = start_f * frame_ms / 1000.0
                t1 = min(end_f * frame_ms / 1000.0, len(pcm_int16) / sample_rate)
                if t1 > t0:
                    segments.append(SpeechSegment(t0, t1))
                in_speech = False
    if in_speech:
        t0 = start_f * frame_ms / 1000.0
        t1 = len(pcm_int16) / sample_rate
        if t1 > t0:
            segments.append(SpeechSegment(t0, t1))

    return merge_segments(segments, gap_merge_sec=0.25)


def merge_segments(segments: list[SpeechSegment], gap_merge_sec: float) -> list[SpeechSegment]:
    if not segments:
        return []
    out: list[SpeechSegment] = []
    cur = segments[0]
    for s in segments[1:]:
        if s.start_sec - cur.end_sec <= gap_merge_sec:
            cur = SpeechSegment(cur.start_sec, max(cur.end_sec, s.end_sec))
        else:
            out.append(cur)
            cur = s
    out.append(cur)
    return out
