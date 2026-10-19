"""
End-to-end pipeline: VAD → alignment → pronunciation scoring.

Env vars:
  ALIGNER=stub|ctc    (default: stub)
  SCORER=stub|gop     (default: stub)

When SCORER=gop the GOP scorer runs its own CTC inference pass and
produces both alignment and scores in one shot — ALIGNER is ignored.
"""

from __future__ import annotations

import os
from dataclasses import asdict
from pathlib import Path

from .align_stub import AlignedPiece, uniform_alignment
from .gop_stub import score_units
from .vad_webrtc import load_wav_mono_16k, resample_linear, run_vad_segments

ALIGNER = os.environ.get("ALIGNER", "stub")
SCORER = os.environ.get("SCORER", "stub")


def analyze_recording(
    wav_path: Path,
    target_text: str,
    utterance_id: str,
) -> dict:
    pcm, sr = load_wav_mono_16k(wav_path)
    if sr != 16000:
        pcm = resample_linear(pcm, sr, 16000)
        sr = 16000

    segments = run_vad_segments(pcm, sr)
    duration = len(pcm) / sr

    if not segments:
        speech_start = 0.0
        speech_end = min(duration, 0.5)
        vad_note = "no_speech_detected_using_full_window"
    else:
        speech_start = segments[0].start_sec
        speech_end = segments[-1].end_sec
        vad_note = "ok"

    if SCORER == "gop":
        from .score_gop import gop_score

        wav_bytes = wav_path.read_bytes()
        aligned, scores = gop_score(wav_bytes, target_text)
        if not aligned:
            # Fallback when GOP returns nothing (empty text, unknown chars, etc.)
            aligned = uniform_alignment(target_text, speech_start, speech_end)
            scores = score_units(aligned, utterance_id, speech_end - speech_start)
        align_model_tag = "wav2vec2_ctc"
        score_model_tag = "wav2vec2_gop"
    else:
        if ALIGNER == "ctc":
            from .align_ctc import ctc_align

            wav_bytes = wav_path.read_bytes()
            ctc_pieces = ctc_align(wav_bytes, target_text)
            aligned = [
                AlignedPiece(
                    symbol=p["unit"],
                    start_sec=p["start_ms"] / 1000.0,
                    end_sec=p["end_ms"] / 1000.0,
                )
                for p in ctc_pieces
            ]
            align_model_tag = "wav2vec2_ctc"
        else:
            aligned = uniform_alignment(target_text, speech_start, speech_end)
            align_model_tag = "uniform_grapheme_stub"

        scores = score_units(aligned, utterance_id, speech_end - speech_start)
        score_model_tag = "deterministic_stub_v1"

    return {
        "utterance_id": utterance_id,
        "sample_rate": sr,
        "duration_sec": round(duration, 3),
        "vad": {
            "status": vad_note,
            "segments": [asdict(s) for s in segments],
        },
        "alignment": {
            "model": align_model_tag,
            "pieces": [asdict(a) for a in aligned],
        },
        "pronunciation": {
            "model": score_model_tag,
            "units": [asdict(p) for p in scores],
        },
    }
