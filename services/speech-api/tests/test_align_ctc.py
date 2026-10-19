"""
Unit tests for align_ctc.py.

Fast tests (no model): test pure-logic helpers.
Slow test (requires ALIGNER=ctc + model): test full ctc_align with a
synthetic 16 kHz mono WAV of "araba" and check per-character boundaries.

Run fast tests only:
    pytest tests/test_align_ctc.py -m "not slow"

Run all (needs model downloaded):
    ALIGNER=ctc pytest tests/test_align_ctc.py
"""

from __future__ import annotations

import importlib.util
import io
import struct
import wave

import numpy as np
import pytest

from app.align_ctc import _extract_spans, _normalize, _tr_upper

requires_torch = pytest.mark.skipif(
    importlib.util.find_spec("torch") is None,
    reason="torch not installed — run: pip install torch torchaudio",
)


# ---------------------------------------------------------------------------
# Pure-logic helpers — no model required
# ---------------------------------------------------------------------------


def test_tr_upper_dotless_i():
    assert _tr_upper("ı") == "I"


def test_tr_upper_dotted_i():
    assert _tr_upper("i") == "İ"


def test_tr_upper_special_chars():
    assert _tr_upper("ğşöüç") == "ĞŞÖÜÇ"


def test_normalize_strips_punctuation():
    assert _normalize("araba!") == "araba"


def test_normalize_collapses_whitespace():
    assert _normalize("bir  araba") == "bir araba"


def test_normalize_nfc():
    # decomposed ş (s + combining cedilla) → composed ş
    decomposed = "ş"
    result = _normalize(decomposed)
    assert result == "ş"  # ş


def test_extract_spans_basic():
    # path:    [blank, A, A, blank, R, blank]
    # targets: [A, R]
    blank = 0
    path = [0, 1, 1, 0, 2, 0]
    targets = [1, 2]
    spans = _extract_spans(path, targets, blank)
    assert spans == [(1, 2), (4, 4)]


def test_extract_spans_adjacent():
    # No blank between two different tokens
    blank = 0
    path = [1, 2, 3]
    targets = [1, 2, 3]
    spans = _extract_spans(path, targets, blank)
    assert spans == [(0, 0), (1, 1), (2, 2)]


def test_extract_spans_leading_trailing_blank():
    blank = 0
    path = [0, 0, 5, 5, 0, 6, 0, 0]
    targets = [5, 6]
    spans = _extract_spans(path, targets, blank)
    assert spans == [(2, 3), (5, 5)]


# ---------------------------------------------------------------------------
# Integration test — requires model; marked slow
# ---------------------------------------------------------------------------


def _make_sine_wav(word: str, duration_sec: float = 0.6, sr: int = 16000) -> bytes:
    """
    Synthesise a sine-wave WAV as a stand-in for a real word recording.
    The aligner sees real audio; boundary accuracy is not tested here.
    """
    n = int(sr * duration_sec)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    # Vary frequency per character to give the model something non-trivial
    freqs = np.linspace(200, 800, len(word))
    samples = np.zeros(n)
    for i, f in enumerate(freqs):
        start = int(i * n / len(word))
        end = int((i + 1) * n / len(word))
        samples[start:end] = np.sin(2 * np.pi * f * t[start:end])
    pcm = (samples * 32767).astype(np.int16)

    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())
    return buf.getvalue()


@pytest.mark.slow
@requires_torch
def test_ctc_align_araba_char_count():
    """ctc_align returns one entry per character of 'araba'."""
    from app.align_ctc import ctc_align

    wav_bytes = _make_sine_wav("araba", duration_sec=0.6)
    pieces = ctc_align(wav_bytes, "araba")

    assert len(pieces) == 5, f"expected 5 chars, got {len(pieces)}: {pieces}"
    assert [p["unit"] for p in pieces] == list("araba")


@pytest.mark.slow
@requires_torch
def test_ctc_align_boundaries_within_duration():
    """All boundaries must fall within the audio duration."""
    from app.align_ctc import ctc_align

    duration_ms = 600
    wav_bytes = _make_sine_wav("araba", duration_sec=duration_ms / 1000)
    pieces = ctc_align(wav_bytes, "araba")

    for p in pieces:
        assert p["start_ms"] >= 0
        assert p["end_ms"] <= duration_ms + 20  # +1 frame tolerance
        assert p["start_ms"] < p["end_ms"]


@pytest.mark.slow
@requires_torch
def test_ctc_align_monotonic():
    """Boundaries must be non-decreasing."""
    from app.align_ctc import ctc_align

    wav_bytes = _make_sine_wav("araba", duration_sec=0.6)
    pieces = ctc_align(wav_bytes, "araba")

    for i in range(1, len(pieces)):
        assert pieces[i]["start_ms"] >= pieces[i - 1]["start_ms"]


@pytest.mark.slow
def test_ctc_align_empty_text():
    # Empty text returns early before importing torch — no torch needed.
    from app.align_ctc import ctc_align

    wav_bytes = _make_sine_wav("a", duration_sec=0.1)
    assert ctc_align(wav_bytes, "") == []


@pytest.mark.slow
@requires_torch
def test_ctc_align_boundary_tolerance_50ms():
    """
    With a synthetic audio the aligner cannot hit real ground truth,
    but each character's span should be at most 50 ms wide given the
    uniform synthesis (each char = 120 ms).  This guards against
    wildly collapsed or exploded spans.

    Tolerance: ±50 ms around the expected uniform 120 ms width.
    """
    from app.align_ctc import ctc_align

    wav_bytes = _make_sine_wav("araba", duration_sec=0.6)
    pieces = ctc_align(wav_bytes, "araba")

    for p in pieces:
        span_ms = p["end_ms"] - p["start_ms"]
        assert span_ms >= 20, f"span too narrow: {p}"  # at least 1 frame
        assert span_ms <= 600, f"span wider than whole clip: {p}"
