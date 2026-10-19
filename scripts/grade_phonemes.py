#!/usr/bin/env python3
"""
ML-003: Phoneme difficulty grading for story chapter sequencing.

Produces ml/phoneme_grades.json by combining:
  1. Clinical acquisition norms (Topbaş 2005) — always used as baseline.
  2. Model-based per-phoneme error rates from the pronunciation classifier
     (optional; requires --manifest and --classifier).

When model data is absent the output is norms-only (model_error_rate = null).
Clinical lead must review and approve before merging.

Usage — norms only (no GPU/model required):
    python scripts/grade_phonemes.py

Usage — blend norms + model confidence:
    python scripts/grade_phonemes.py \\
        --manifest data/test.csv \\
        --classifier ml/checkpoints/classifier/best.pt \\
        --model-weight 0.4 \\
        --output ml/phoneme_grades.json

Output JSON fields:
    phoneme                       Turkish letter (uppercase)
    ipa                           IPA symbol
    difficulty                    1 (easiest) – 5 (hardest), derived from blended score
    typical_acquisition_age_months  median mastery age per Topbaş 2005
    recommended_chapter_tier      1–5; maps to StoryArc.requiredPhase in GS-001 schema
    model_error_rate              null or float 0–1 (fraction of incorrect+ambiguous)
    norm_difficulty_score         normalised acquisition-age score, 0–1
    blended_score                 weighted combination used for final ranking
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

# ─── Clinical reference data ─────────────────────────────────────────────────
# Source: Topbaş, S. (2005). Phonological acquisition of Turkish children:
#         Implications for phonological disorders.
#         Seminars in Speech and Language, 26(4), 213–221.
# Acquisition age = age (months) at which ≥75 % of children produce the phoneme
# correctly in at least one word position (consonant mastery criterion).
#
# Phoneme subset: the 17 phonemes active in the Art-İ exercise curriculum
# (apps/mobile/src/utils/letters.ts) plus three additional Turkish consonants
# (H, C, J) for completeness.

CLINICAL_NORMS: list[dict] = [
    # phoneme  ipa     acq_months  notes
    {"phoneme": "M", "ipa": "/m/",  "typical_acquisition_age_months": 24},
    {"phoneme": "P", "ipa": "/p/",  "typical_acquisition_age_months": 24},
    {"phoneme": "B", "ipa": "/b/",  "typical_acquisition_age_months": 24},
    {"phoneme": "N", "ipa": "/n/",  "typical_acquisition_age_months": 24},
    {"phoneme": "T", "ipa": "/t/",  "typical_acquisition_age_months": 27},
    {"phoneme": "D", "ipa": "/d/",  "typical_acquisition_age_months": 27},
    {"phoneme": "K", "ipa": "/k/",  "typical_acquisition_age_months": 30},
    {"phoneme": "G", "ipa": "/ɡ/",  "typical_acquisition_age_months": 30},
    {"phoneme": "H", "ipa": "/h/",  "typical_acquisition_age_months": 30},
    {"phoneme": "F", "ipa": "/f/",  "typical_acquisition_age_months": 36},
    {"phoneme": "V", "ipa": "/v/",  "typical_acquisition_age_months": 36},
    {"phoneme": "Y", "ipa": "/j/",  "typical_acquisition_age_months": 36},
    {"phoneme": "L", "ipa": "/l/",  "typical_acquisition_age_months": 36},
    {"phoneme": "S", "ipa": "/s/",  "typical_acquisition_age_months": 48},
    {"phoneme": "Z", "ipa": "/z/",  "typical_acquisition_age_months": 48},
    {"phoneme": "Ş", "ipa": "/ʃ/",  "typical_acquisition_age_months": 54},
    {"phoneme": "Ç", "ipa": "/tʃ/", "typical_acquisition_age_months": 54},
    {"phoneme": "C", "ipa": "/dʒ/", "typical_acquisition_age_months": 60},
    {"phoneme": "J", "ipa": "/ʒ/",  "typical_acquisition_age_months": 66},
    {"phoneme": "R", "ipa": "/r/",  "typical_acquisition_age_months": 72},
]

# App curriculum uses these 17 phonemes (5 phases from letters.ts)
APP_PHONEMES: set[str] = {
    "M", "P", "B", "N",      # phase 1
    "T", "D", "K", "G",      # phase 2
    "F", "V", "S", "Z",      # phase 3
    "Ş", "Ç", "Y",            # phase 4
    "L", "R",                  # phase 5
}


# ─── Norm score computation ───────────────────────────────────────────────────

def compute_norm_scores(norms: list[dict]) -> dict[str, float]:
    """Normalise acquisition ages to [0, 1] where 0 = earliest, 1 = latest."""
    ages = [n["typical_acquisition_age_months"] for n in norms]
    lo, hi = min(ages), max(ages)
    span = hi - lo or 1
    return {
        n["phoneme"]: round((n["typical_acquisition_age_months"] - lo) / span, 4)
        for n in norms
    }


# ─── Model-based error rate computation ──────────────────────────────────────

def compute_model_error_rates(
    manifest_csv: str,
    classifier_ckpt: str,
) -> dict[str, float]:
    """
    Run the pronunciation classifier on the manifest and return per-phoneme
    error rate (fraction of samples labelled ambiguous or incorrect).

    The manifest CSV must contain columns: audio_path, target_phone, label.
    target_phone is a space- or hyphen-separated IPA/letter sequence whose
    first segment is used as the phoneme key (uppercase Turkish letter).
    """
    try:
        import numpy as np
        import pandas as pd
        import soundfile as sf
        import torch
        from scipy.signal import resample_poly
        from transformers import Wav2Vec2FeatureExtractor, Wav2Vec2Model
    except ImportError as exc:
        print(
            f"[grade_phonemes] Cannot import ML deps ({exc}). "
            "Install ml/requirements-train.txt and retry, or omit --classifier.",
            file=sys.stderr,
        )
        return {}

    sys.path.insert(0, str(Path(__file__).parent.parent / "ml" / "train"))
    try:
        from finetune_classifier import Wav2Vec2Classifier, NUM_LABELS
    except ImportError as exc:
        print(f"[grade_phonemes] Cannot import classifier module: {exc}", file=sys.stderr)
        return {}

    TARGET_SR = 16_000
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"[grade_phonemes] Loading classifier from {classifier_ckpt} (device={device}) ...")

    ckpt = torch.load(classifier_ckpt, map_location=device)
    encoder_id = ckpt["encoder_ckpt"]
    feature_extractor = Wav2Vec2FeatureExtractor.from_pretrained(encoder_id)
    encoder = Wav2Vec2Model.from_pretrained(encoder_id)
    hidden_size = encoder.config.hidden_size
    model = Wav2Vec2Classifier(encoder, hidden_size, NUM_LABELS)
    model.load_state_dict(ckpt["model_state"])
    model.eval().to(device)

    df = pd.read_csv(manifest_csv)
    if "target_phone" not in df.columns:
        print("[grade_phonemes] Manifest missing 'target_phone' column; skipping model.", file=sys.stderr)
        return {}

    # Extract first phoneme letter (uppercase) from target_phone field
    def extract_key(raw: str) -> str:
        first = str(raw).split("-")[0].split()[0].strip().upper()
        return first

    df["_phoneme_key"] = df["target_phone"].apply(extract_key)
    df = df[df["label"].isin(["correct", "ambiguous", "incorrect"])].copy()

    print(f"[grade_phonemes] Running inference on {len(df)} samples ...")
    error_counts: dict[str, list[int]] = {}

    for _, row in df.iterrows():
        key = row["_phoneme_key"]
        audio, sr = sf.read(str(row["audio_path"]), always_2d=False, dtype="float32")
        if audio.ndim > 1:
            audio = audio.mean(axis=1)
        if sr != TARGET_SR:
            from math import gcd
            g = gcd(TARGET_SR, sr)
            audio = resample_poly(audio, TARGET_SR // g, sr // g).astype(np.float32)
        inputs = feature_extractor(audio, sampling_rate=TARGET_SR, return_tensors="pt", padding=False)
        with torch.no_grad():
            pred = int(model(inputs.input_values.to(device)).argmax(dim=-1).item())
        is_error = 1 if pred > 0 else 0
        error_counts.setdefault(key, []).append(is_error)

    return {
        phoneme: round(sum(errs) / len(errs), 4)
        for phoneme, errs in error_counts.items()
        if errs
    }


# ─── Blending & tier assignment ───────────────────────────────────────────────

def blend_scores(
    norm_scores: dict[str, float],
    model_error_rates: dict[str, float],
    model_weight: float,
) -> dict[str, float]:
    """
    Return blended score per phoneme.
    If model data absent for a phoneme, fall back to norm score only.
    """
    out: dict[str, float] = {}
    for phoneme, norm_s in norm_scores.items():
        if phoneme in model_error_rates and model_weight > 0:
            blended = (1 - model_weight) * norm_s + model_weight * model_error_rates[phoneme]
        else:
            blended = norm_s
        out[phoneme] = round(blended, 4)
    return out


def assign_tiers(blended_scores: dict[str, float], n_tiers: int = 5) -> dict[str, int]:
    """
    Assign 1-based difficulty tier using quantile-based bucketing over all
    scored phonemes, so each tier receives roughly equal representation.
    """
    items = sorted(blended_scores.items(), key=lambda x: x[1])
    n = len(items)
    tiers: dict[str, int] = {}
    for rank, (phoneme, _) in enumerate(items):
        tier = min(n_tiers, int(rank * n_tiers / n) + 1)
        tiers[phoneme] = tier
    return tiers


def score_to_difficulty(score: float) -> int:
    """Map a normalised 0–1 score to a 1–5 difficulty integer."""
    if score < 0.20:
        return 1
    if score < 0.40:
        return 2
    if score < 0.60:
        return 3
    if score < 0.80:
        return 4
    return 5


# ─── Main ─────────────────────────────────────────────────────────────────────

def grade(
    manifest_csv: Optional[str] = None,
    classifier_ckpt: Optional[str] = None,
    model_weight: float = 0.4,
    output_path: str = "ml/phoneme_grades.json",
    app_phonemes_only: bool = False,
) -> list[dict]:
    norms = CLINICAL_NORMS
    if app_phonemes_only:
        norms = [n for n in norms if n["phoneme"] in APP_PHONEMES]

    norm_scores = compute_norm_scores(norms)

    model_error_rates: dict[str, float] = {}
    if manifest_csv and classifier_ckpt:
        model_error_rates = compute_model_error_rates(manifest_csv, classifier_ckpt)
        if not model_error_rates:
            print("[grade_phonemes] No per-phoneme model data; falling back to norms only.", file=sys.stderr)

    blended = blend_scores(norm_scores, model_error_rates, model_weight if model_error_rates else 0.0)
    tiers = assign_tiers(blended)

    rows = []
    for norm in sorted(norms, key=lambda n: n["typical_acquisition_age_months"]):
        ph = norm["phoneme"]
        ns = norm_scores[ph]
        bs = blended[ph]
        rows.append({
            "phoneme": ph,
            "ipa": norm["ipa"],
            "difficulty": score_to_difficulty(bs),
            "typical_acquisition_age_months": norm["typical_acquisition_age_months"],
            "recommended_chapter_tier": tiers[ph],
            "model_error_rate": model_error_rates.get(ph),
            "norm_difficulty_score": ns,
            "blended_score": bs,
            "in_app_curriculum": ph in APP_PHONEMES,
        })

    out_path = Path(output_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    output = {
        "metadata": {
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "reference": "Topbaş, S. (2005). Phonological acquisition of Turkish children. "
                         "Seminars in Speech and Language, 26(4), 213–221.",
            "model_used": bool(model_error_rates),
            "model_weight": model_weight if model_error_rates else 0.0,
            "status": "PENDING_CLINICAL_REVIEW",
            "note": (
                "Grades are derived from published acquisition norms. "
                "Clinical lead must review and approve before merging."
            ),
        },
        "phonemes": rows,
    }

    with open(out_path, "w", encoding="utf-8") as fh:
        json.dump(output, fh, ensure_ascii=False, indent=2)

    print(f"[grade_phonemes] Wrote {len(rows)} phoneme grades → {out_path}")
    _print_summary(rows)
    return rows


def _print_summary(rows: list[dict]) -> None:
    print("\n" + "=" * 72)
    print(f"  {'Phoneme':<8} {'IPA':<8} {'Acq.Age':>8}  {'Difficulty':>10}  {'Tier':>5}  {'ModelErr':>9}")
    print("=" * 72)
    for r in rows:
        me = f"{r['model_error_rate']:.3f}" if r["model_error_rate"] is not None else "     n/a"
        app_flag = " *" if r["in_app_curriculum"] else "  "
        print(
            f"  {r['phoneme']:<8} {r['ipa']:<8} {r['typical_acquisition_age_months']:>6} mo"
            f"  {r['difficulty']:>10}  {r['recommended_chapter_tier']:>5}  {me:>9}{app_flag}"
        )
    print("=" * 72)
    print("  * = phoneme is in the Art-İ app curriculum")
    print()


def main() -> None:
    ap = argparse.ArgumentParser(
        description="Generate phoneme difficulty grades for Art-İ chapter sequencing."
    )
    ap.add_argument("--manifest", default=None, help="Path to test CSV manifest (optional)")
    ap.add_argument("--classifier", default=None, help="Path to classifier best.pt (optional)")
    ap.add_argument(
        "--model-weight",
        type=float,
        default=0.4,
        help="Weight given to model error rate vs. clinical norms (0–1, default 0.4)",
    )
    ap.add_argument(
        "--output",
        default="ml/phoneme_grades.json",
        help="Output path for phoneme_grades.json (default: ml/phoneme_grades.json)",
    )
    ap.add_argument(
        "--app-phonemes-only",
        action="store_true",
        help="Only grade the 17 phonemes in the app curriculum (omit H, C, J)",
    )
    args = ap.parse_args()

    if bool(args.manifest) != bool(args.classifier):
        ap.error("--manifest and --classifier must be provided together, or both omitted.")

    grade(
        manifest_csv=args.manifest,
        classifier_ckpt=args.classifier,
        model_weight=args.model_weight,
        output_path=args.output,
        app_phonemes_only=args.app_phonemes_only,
    )


if __name__ == "__main__":
    main()
