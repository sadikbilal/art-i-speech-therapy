"""
Forced alignment stub: uniform time split over grapheme clusters for Turkish.

Replace with wav2vec2 CTC alignment, MFA, or a dedicated Turkish aligner for production.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass


@dataclass
class AlignedPiece:
    """One visual 'letter' or cluster with approximate time bounds."""

    symbol: str
    start_sec: float
    end_sec: float


def normalize_tr(text: str) -> str:
    t = unicodedata.normalize("NFC", text.strip().lower())
    t = re.sub(r"\s+", " ", t)
    return t


def split_graphemes_tr(text: str) -> list[str]:
    """
    Simple Turkish-friendly split: keep letters + single spaces as tokens.
    Punctuation stripped; for MVP syllable-level feedback use words instead.
    """
    t = normalize_tr(text)
    # \w with default str patterns includes Unicode letters (�??�?� vb.)
    t = re.sub(r"[^\w\s]", "", t, flags=re.UNICODE)
    # per-character for isolated letter drills; for words, split by space
    if " " in t:
        return [w for w in t.split() if w]
    return list(t.replace(" ", ""))


def uniform_alignment(
    target_text: str,
    speech_start_sec: float,
    speech_end_sec: float,
) -> list[AlignedPiece]:
    pieces = split_graphemes_tr(target_text)
    if not pieces:
        return []

    duration = max(speech_end_sec - speech_start_sec, 0.05)
    n = len(pieces)
    step = duration / n
    out: list[AlignedPiece] = []
    for i, sym in enumerate(pieces):
        out.append(
            AlignedPiece(
                symbol=sym,
                start_sec=speech_start_sec + i * step,
                end_sec=speech_start_sec + (i + 1) * step,
            )
        )
    return out
