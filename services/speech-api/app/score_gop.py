"""
GOP (Goodness of Pronunciation) scorer.

Reuses the wav2vec2 CTC model from align_ctc — single inference pass for
both forced alignment and per-phoneme scoring. No separate model required.

Activate via SCORER=gop env var.

GOP formula per aligned segment:
    raw = mean_t[log P(target | x_t)] - mean_t[max_{q≠target} log P(q | x_t)]
    score = sigmoid(raw * GOP_SIGMOID_K)        → [0, 1]

Labels (all thresholds configurable via env vars):
    correct    score >= GOP_CORRECT_THRESHOLD   (default 0.65)
    ambiguous  score >= GOP_AMBIGUOUS_THRESHOLD (default 0.35)
    incorrect  score <  GOP_AMBIGUOUS_THRESHOLD
    uncertain  model confidence < GOP_UNCERTAIN_FLOOR (default 0.15)
"""

from __future__ import annotations

import io
import math
import os
from dataclasses import dataclass

GOP_CORRECT_THRESHOLD = float(os.environ.get("GOP_CORRECT_THRESHOLD", "0.65"))
GOP_AMBIGUOUS_THRESHOLD = float(os.environ.get("GOP_AMBIGUOUS_THRESHOLD", "0.35"))
GOP_UNCERTAIN_FLOOR = float(os.environ.get("GOP_UNCERTAIN_FLOOR", "0.15"))
_K = float(os.environ.get("GOP_SIGMOID_K", "0.5"))


@dataclass
class PhonemeScore:
    unit: str
    score: float
    label: str  # "correct" | "ambiguous" | "incorrect" | "uncertain"
    confidence: float


def _sigmoid(x: float) -> float:
    return 1.0 / (1.0 + math.exp(-_K * x))


def _label(score: float, confidence: float) -> str:
    if confidence < GOP_UNCERTAIN_FLOOR:
        return "uncertain"
    if score >= GOP_CORRECT_THRESHOLD:
        return "correct"
    if score >= GOP_AMBIGUOUS_THRESHOLD:
        return "ambiguous"
    return "incorrect"


def gop_scores_from_emissions(
    log_probs,       # torch.Tensor (1, T, C)
    spans: list[tuple[int, int]],
    chars: list[str],
    token_ids: list[int],
) -> list[PhonemeScore]:
    """
    Pure GOP computation given pre-computed log probs and aligned spans.
    Exposed for unit-testing with synthetic tensors.
    """
    results: list[PhonemeScore] = []
    lp = log_probs[0]  # (T, C)

    for (start_f, end_f), ch, tok_id in zip(spans, chars, token_ids):
        if start_f > end_f or end_f >= lp.shape[0]:
            results.append(
                PhonemeScore(unit=ch, score=0.5, label="uncertain", confidence=0.0)
            )
            continue

        seg = lp[start_f : end_f + 1]  # (n_frames, C)

        target_lp = seg[:, tok_id].mean().item()

        # Best competing phoneme averaged over the segment frames
        import torch
        competing = seg.clone()
        competing[:, tok_id] = float("-inf")
        best_other_lp = competing.max(dim=-1).values.mean().item()

        gop_raw = target_lp - best_other_lp

        # Model confidence: mean max-probability over segment frames
        confidence = float(seg.max(dim=-1).values.exp().mean().item())

        score = round(max(0.0, min(1.0, _sigmoid(gop_raw))), 3)
        confidence = round(max(0.0, min(1.0, confidence)), 3)

        results.append(
            PhonemeScore(
                unit=ch,
                score=score,
                label=_label(score, confidence),
                confidence=confidence,
            )
        )

    return results


def gop_score(wav_bytes: bytes, target_text: str) -> tuple[list, list[PhonemeScore]]:
    """
    Single-pass inference: forced alignment + GOP scoring.
    Returns (aligned_pieces, phoneme_scores).

    aligned_pieces are AlignedPiece dataclasses (same as align_stub output)
    so the rest of pipeline.py stays unchanged.
    """
    from .align_ctc import (
        FRAME_MS,
        _extract_spans,
        _load,
        _normalize,
        _text_to_char_tokens,
    )
    from .align_stub import AlignedPiece

    text = _normalize(target_text)
    if not text:
        return [], []

    import soundfile as sf
    import torch
    import torchaudio

    feature_extractor, tokenizer, model = _load()

    chars, token_ids = _text_to_char_tokens(tokenizer, text)
    if not token_ids:
        return [], []

    # soundfile avoids the torchcodec dependency introduced in torchaudio ≥2.6
    audio_np, sr = sf.read(io.BytesIO(wav_bytes), dtype="float32", always_2d=False)
    if audio_np.ndim > 1:
        audio_np = audio_np.mean(axis=1)
    if sr != 16000:
        t = torch.tensor(audio_np).unsqueeze(0)
        audio_np = torchaudio.functional.resample(t, sr, 16000).squeeze(0).numpy()

    inputs = feature_extractor(
        audio_np, sampling_rate=16000, return_tensors="pt", padding=False
    )

    with torch.no_grad():
        logits = model(**inputs).logits  # (1, T, C)

    log_probs = torch.log_softmax(logits, dim=-1)

    blank_id = tokenizer.pad_token_id
    targets_t = torch.tensor([token_ids], dtype=torch.int32)
    input_lengths = torch.tensor([log_probs.shape[1]], dtype=torch.int32)
    target_lengths = torch.tensor([len(token_ids)], dtype=torch.int32)

    paths, _ = torchaudio.functional.forced_align(
        log_probs,
        targets_t,
        input_lengths=input_lengths,
        target_lengths=target_lengths,
        blank=blank_id,
    )

    spans = _extract_spans(paths[0].tolist(), token_ids, blank_id)

    aligned = [
        AlignedPiece(
            symbol=ch,
            start_sec=start_f * FRAME_MS / 1000.0,
            end_sec=(end_f + 1) * FRAME_MS / 1000.0,
        )
        for (start_f, end_f), ch in zip(spans, chars)
    ]

    scores = gop_scores_from_emissions(log_probs, spans, chars, token_ids)

    return aligned, scores
