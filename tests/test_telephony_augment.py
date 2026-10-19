"""Unit tests for TelephonyAugment (ML-002).

Acceptance criteria:
  - Augmented waveform has same duration as input (within rounding tolerance)
  - No NaN values in output
  - recording_condition tags match expected values
  - Backward-compat telephony_chain still works
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).parent.parent / "ml"))

from augmentation.telephony_augment import (
    TelephonyAugment,
    mulaw_codec,
    telephony_chain,
)

SR = 16_000
DURATION_S = 1.0
N_SAMPLES = int(SR * DURATION_S)


@pytest.fixture
def audio() -> np.ndarray:
    rng = np.random.default_rng(42)
    return rng.standard_normal(N_SAMPLES).astype(np.float32) * 0.1


# ---------------------------------------------------------------------------
# narrowband
# ---------------------------------------------------------------------------

def test_narrowband_duration(audio):
    aug = TelephonyAugment(sample_rate=SR)
    out, out_sr, cond = aug.narrowband(audio)
    expected_len = int(DURATION_S * out_sr)
    assert abs(len(out) - expected_len) <= 2, (
        f"narrowband length {len(out)} differs from expected {expected_len}"
    )


def test_narrowband_sample_rate(audio):
    aug = TelephonyAugment(sample_rate=SR)
    _, out_sr, _ = aug.narrowband(audio)
    assert out_sr == 8000


def test_narrowband_condition_tag(audio):
    aug = TelephonyAugment(sample_rate=SR)
    _, _, cond = aug.narrowband(audio)
    assert cond == "phone_narrowband_sim"


def test_narrowband_no_nan(audio):
    aug = TelephonyAugment(sample_rate=SR)
    out, _, _ = aug.narrowband(audio)
    assert not np.isnan(out).any(), "NaN values found in narrowband output"


# ---------------------------------------------------------------------------
# wideband noise
# ---------------------------------------------------------------------------

def test_wideband_noise_shape(audio):
    aug = TelephonyAugment(sample_rate=SR)
    out, out_sr, cond = aug.wideband_noise(audio)
    assert len(out) == N_SAMPLES
    assert out_sr == SR
    assert cond == "wideband_noise_sim"


def test_wideband_noise_no_nan(audio):
    aug = TelephonyAugment(sample_rate=SR)
    out, _, _ = aug.wideband_noise(audio)
    assert not np.isnan(out).any(), "NaN values found in wideband_noise output"


# ---------------------------------------------------------------------------
# codec simulation
# ---------------------------------------------------------------------------

def test_codec_sim_shape(audio):
    aug = TelephonyAugment(sample_rate=SR)
    out, out_sr, cond = aug.codec_sim(audio)
    assert len(out) == N_SAMPLES
    assert out_sr == SR
    assert cond == "codec_sim"


def test_codec_sim_no_nan(audio):
    aug = TelephonyAugment(sample_rate=SR)
    out, _, _ = aug.codec_sim(audio)
    assert not np.isnan(out).any(), "NaN values found in codec_sim output"


def test_mulaw_codec_shape(audio):
    out = mulaw_codec(audio)
    assert out.shape == audio.shape
    assert not np.isnan(out).any()


# ---------------------------------------------------------------------------
# __call__ (random dispatch)
# ---------------------------------------------------------------------------

def test_call_returns_valid_condition(audio):
    aug = TelephonyAugment(sample_rate=SR)
    valid = {"phone_narrowband_sim", "wideband_noise_sim", "codec_sim"}
    for _ in range(10):
        _, _, cond = aug(audio)
        assert cond in valid, f"Unexpected condition tag: {cond!r}"


def test_call_explicit_aug_type(audio):
    aug = TelephonyAugment(sample_rate=SR)
    for aug_type, expected_cond in TelephonyAugment.CONDITION_MAP.items():
        out, _, cond = aug(audio, aug_type=aug_type)
        assert cond == expected_cond
        assert not np.isnan(out).any()


def test_call_unknown_type_raises(audio):
    aug = TelephonyAugment(sample_rate=SR)
    with pytest.raises(ValueError, match="Unknown aug_type"):
        aug(audio, aug_type="unknown")


# ---------------------------------------------------------------------------
# snr_range
# ---------------------------------------------------------------------------

def test_custom_snr_range(audio):
    aug = TelephonyAugment(sample_rate=SR, snr_range=(5.0, 5.0))
    out, _, _ = aug.wideband_noise(audio)
    assert not np.isnan(out).any()


# ---------------------------------------------------------------------------
# Backward-compat: telephony_chain
# ---------------------------------------------------------------------------

def test_telephony_chain_phone(audio):
    y, sr = telephony_chain(audio, SR, phone=True)
    assert sr == 8000
    assert not np.isnan(y).any()
    assert abs(len(y) - int(DURATION_S * 8000)) <= 2


def test_telephony_chain_wideband(audio):
    y, sr = telephony_chain(audio, SR, phone=False)
    assert sr == SR
    assert len(y) == N_SAMPLES
    assert not np.isnan(y).any()
