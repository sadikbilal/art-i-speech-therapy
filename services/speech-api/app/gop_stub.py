"""
Goodness-of-pronunciation stub: heuristic scores until acoustic model is wired.

Production: replace with GOP from HMM/DNN posteriors or fine-tuned classifier.
"""

from __future__ import annotations

import hashlib
import math
from dataclasses import dataclass

from .align_stub import AlignedPiece


@dataclass
class PhonemeScore:
    unit: str
    score: float
    label: str  # "correct" | "ambiguous" | "incorrect"
    confidence: float


def _stable_noise(key: str, idx: int) -> float:
    h = hashlib.sha256(f"{key}:{idx}".encode()).digest()
    return int.from_bytes(h[:4], "big") / 2**32


def score_units(
    aligned: list[AlignedPiece],
    utterance_id: str,
    duration_sec: float,
) -> list[PhonemeScore]:
    """
    Stub: longer utterances slightly penalized; deterministic per utterance_id.
    Maps score to three-way label with fixed thresholds.
    """
    results: list[PhonemeScore] = []
    for i, a in enumerate(aligned):
        base = 0.55 + 0.35 * _stable_noise(utterance_id, i)
        # mild duration prior: very short clips ? more ambiguous
        if duration_sec < 0.4:
            base *= 0.92
        score = max(0.0, min(1.0, base))
        if score >= 0.72:
            label = "correct"
        elif score >= 0.45:
            label = "ambiguous"
        else:
            label = "incorrect"
        conf = abs(score - 0.5) * 2 * (0.75 + 0.25 * math.sin(i))
        conf = max(0.15, min(0.95, conf))
        results.append(
            PhonemeScore(unit=a.symbol, score=round(score, 3), label=label, confidence=round(conf, 3))
        )
    return results
