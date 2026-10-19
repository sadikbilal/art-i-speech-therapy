"""
Unit tests for score_gop.py.

Fast tests: pure-logic helpers (_sigmoid, _label, gop_scores_from_emissions
with synthetic tensors) — no model required.

Slow tests (@pytest.mark.slow + @requires_torch): full gop_score() end-to-end.
"""

from __future__ import annotations

import importlib.util
import io
import math
import wave

import numpy as np
import pytest

from app.score_gop import (
    GOP_AMBIGUOUS_THRESHOLD,
    GOP_CORRECT_THRESHOLD,
    GOP_UNCERTAIN_FLOOR,
    PhonemeScore,
    _label,
    _sigmoid,
    gop_scores_from_emissions,
)

requires_torch = pytest.mark.skipif(
    importlib.util.find_spec("torch") is None,
    reason="torch not installed",
)


# ---------------------------------------------------------------------------
# Pure-logic helpers
# ---------------------------------------------------------------------------


def test_sigmoid_zero():
    assert _sigmoid(0.0) == pytest.approx(0.5, abs=1e-6)


def test_sigmoid_large_positive():
    assert _sigmoid(100.0) > 0.99


def test_sigmoid_large_negative():
    assert _sigmoid(-100.0) < 0.01


def test_label_correct():
    assert _label(GOP_CORRECT_THRESHOLD, 1.0) == "correct"


def test_label_ambiguous():
    mid = (GOP_CORRECT_THRESHOLD + GOP_AMBIGUOUS_THRESHOLD) / 2
    assert _label(mid, 1.0) == "ambiguous"


def test_label_incorrect():
    assert _label(0.0, 1.0) == "incorrect"


def test_label_uncertain_overrides_score():
    # High score but low confidence → uncertain
    assert _label(1.0, GOP_UNCERTAIN_FLOOR - 0.01) == "uncertain"


# ---------------------------------------------------------------------------
# gop_scores_from_emissions with synthetic tensors
# ---------------------------------------------------------------------------


@requires_torch
def test_gop_high_target_prob_correct():
    """When target token dominates all frames → correct."""
    import torch

    vocab = 10
    T = 5
    tok_id = 3

    # Make token 3 have near-zero log prob (highest)
    lp = torch.full((1, T, vocab), -10.0)
    lp[0, :, tok_id] = -0.1  # very high probability for target

    spans = [(0, T - 1)]
    chars = ["a"]
    token_ids = [tok_id]

    results = gop_scores_from_emissions(lp, spans, chars, token_ids)

    assert len(results) == 1
    assert results[0].label == "correct"
    assert results[0].score >= GOP_CORRECT_THRESHOLD


@requires_torch
def test_gop_low_target_prob_incorrect():
    """When another token dominates → incorrect."""
    import torch

    vocab = 10
    T = 5
    tok_id = 3

    lp = torch.full((1, T, vocab), -0.1)  # all high
    lp[0, :, tok_id] = -10.0             # target has very low prob

    spans = [(0, T - 1)]
    chars = ["a"]
    token_ids = [tok_id]

    results = gop_scores_from_emissions(lp, spans, chars, token_ids)

    assert results[0].label == "incorrect"
    assert results[0].score < GOP_AMBIGUOUS_THRESHOLD


@requires_torch
def test_gop_flat_distribution_uncertain():
    """Uniform distribution → low confidence → uncertain."""
    import torch

    vocab = 10
    T = 5
    tok_id = 2
    # Uniform: each token gets 1/vocab probability
    lp = torch.full((1, T, vocab), math.log(1.0 / vocab))

    spans = [(0, T - 1)]
    chars = ["b"]
    token_ids = [tok_id]

    results = gop_scores_from_emissions(lp, spans, chars, token_ids)

    assert results[0].label == "uncertain"


@requires_torch
def test_gop_degenerate_span_uncertain():
    """start_f > end_f → uncertain with 0.0 confidence."""
    import torch

    lp = torch.zeros((1, 10, 5))
    spans = [(5, 3)]  # inverted span
    results = gop_scores_from_emissions(lp, spans, ["x"], [1])

    assert results[0].label == "uncertain"
    assert results[0].confidence == 0.0


@requires_torch
def test_gop_scores_length_matches_chars():
    import torch

    vocab = 8
    T = 20
    lp = torch.randn(1, T, vocab)
    spans = [(0, 4), (5, 9), (10, 14), (15, 19)]
    chars = ["a", "r", "a", "b"]
    token_ids = [0, 1, 0, 2]

    results = gop_scores_from_emissions(lp, spans, chars, token_ids)

    assert len(results) == 4
    assert [r.unit for r in results] == chars
    for r in results:
        assert 0.0 <= r.score <= 1.0
        assert 0.0 <= r.confidence <= 1.0
        assert r.label in {"correct", "ambiguous", "incorrect", "uncertain"}


# ---------------------------------------------------------------------------
# Slow integration test — requires model
# ---------------------------------------------------------------------------


def _make_sine_wav(word: str, duration_sec: float = 0.6, sr: int = 16000) -> bytes:
    n = int(sr * duration_sec)
    t = np.linspace(0, duration_sec, n, endpoint=False)
    freqs = np.linspace(200, 800, len(word))
    samples = np.zeros(n)
    for i, f in enumerate(freqs):
        s = int(i * n / len(word))
        e = int((i + 1) * n / len(word))
        samples[s:e] = np.sin(2 * np.pi * f * t[s:e])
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
def test_gop_score_returns_correct_length():
    from app.score_gop import gop_score

    wav_bytes = _make_sine_wav("araba", duration_sec=0.6)
    aligned, scores = gop_score(wav_bytes, "araba")

    assert len(aligned) == len(scores) == 5


@pytest.mark.slow
@requires_torch
def test_gop_score_valid_fields():
    from app.score_gop import gop_score

    wav_bytes = _make_sine_wav("anne", duration_sec=0.4)
    aligned, scores = gop_score(wav_bytes, "anne")

    for s in scores:
        assert isinstance(s, PhonemeScore)
        assert 0.0 <= s.score <= 1.0
        assert 0.0 <= s.confidence <= 1.0
        assert s.label in {"correct", "ambiguous", "incorrect", "uncertain"}


@pytest.mark.slow
@requires_torch
def test_gop_score_empty_text():
    from app.score_gop import gop_score

    wav_bytes = _make_sine_wav("a", duration_sec=0.1)
    aligned, scores = gop_score(wav_bytes, "")

    assert aligned == []
    assert scores == []
