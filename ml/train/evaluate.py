#!/usr/bin/env python3
"""
Evaluate pronunciation classifier on a held-out test split.

Metrics (per POSITIONING_AND_METRICS.md):
  - Cohen's kappa (weighted)  — target ≥ 0.60
  - Macro F1                  — target ≥ 0.75
  - Per-class precision/recall

Usage:
    python evaluate.py --manifest data/test.csv --classifier ml/checkpoints/classifier/best.pt
    python evaluate.py --manifest data/test.csv --classifier ml/checkpoints/classifier/best.pt \
        --age-band 4-6
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import torch

LABEL_MAP = {"correct": 0, "ambiguous": 1, "incorrect": 2}
ID2LABEL = {v: k for k, v in LABEL_MAP.items()}


def load_classifier(ckpt_path: str | Path, device: str):
    sys.path.insert(0, str(Path(__file__).parent))
    from finetune_classifier import Wav2Vec2Classifier, NUM_LABELS
    from transformers import Wav2Vec2FeatureExtractor, Wav2Vec2Model

    ckpt = torch.load(str(ckpt_path), map_location=device)
    encoder_id = ckpt["encoder_ckpt"]

    feature_extractor = Wav2Vec2FeatureExtractor.from_pretrained(encoder_id)
    encoder = Wav2Vec2Model.from_pretrained(encoder_id)
    hidden_size = encoder.config.hidden_size

    model = Wav2Vec2Classifier(encoder, hidden_size, NUM_LABELS)
    model.load_state_dict(ckpt["model_state"])
    model.eval()
    model.to(device)

    return model, feature_extractor


def predict_batch(
    model,
    feature_extractor,
    audio_paths: list[str],
    device: str,
) -> list[int]:
    import soundfile as sf
    from math import gcd
    TARGET_SR = 16_000

    preds = []
    for path in audio_paths:
        audio, sr = sf.read(str(path), always_2d=False, dtype="float32")
        if audio.ndim > 1:
            audio = audio.mean(axis=1)
        if sr != TARGET_SR:
            g = gcd(TARGET_SR, sr)
            from scipy.signal import resample_poly
            audio = resample_poly(audio, TARGET_SR // g, sr // g).astype(np.float32)

        inputs = feature_extractor(
            audio, sampling_rate=TARGET_SR, return_tensors="pt", padding=False
        )
        iv = inputs.input_values.to(device)
        with torch.no_grad():
            logits = model(iv)
        preds.append(int(logits.argmax(dim=-1).item()))
    return preds


def _condition_stratification(df: pd.DataFrame, pred_col: str) -> None:
    """Print per-recording_condition kappa and macro-F1."""
    from sklearn.metrics import cohen_kappa_score, f1_score

    print("\n" + "=" * 60)
    print("  Metrics stratified by recording_condition")
    print("=" * 60)
    for cond, grp in df.groupby("recording_condition"):
        y_t = grp["label"].map(LABEL_MAP).tolist()
        y_p = grp[pred_col].tolist()
        n = len(grp)
        if len(set(y_t)) < 2:
            print(f"  {cond:<30s}  n={n:4d}  (skipped: single class)")
            continue
        k = cohen_kappa_score(y_t, y_p, weights="linear")
        f = f1_score(y_t, y_p, average="macro", zero_division=0)
        print(f"  {cond:<30s}  n={n:4d}  kappa={k:.4f}  macro_f1={f:.4f}")
    print("=" * 60)


def evaluate(
    manifest_csv: str | Path,
    ckpt_path: str | Path,
    age_band: str | None = None,
    recording_condition: str | None = None,
    stratify_condition: bool = False,
) -> dict:
    from sklearn.metrics import cohen_kappa_score, f1_score, classification_report

    df = pd.read_csv(manifest_csv)
    if age_band:
        df = df[df["age_band"] == age_band]
        if df.empty:
            raise ValueError(f"No rows for age_band={age_band!r}")

    if recording_condition:
        df = df[df["recording_condition"] == recording_condition]
        if df.empty:
            raise ValueError(f"No rows for recording_condition={recording_condition!r}")

    df = df[df["label"].isin(LABEL_MAP)].copy()
    y_true = df["label"].map(LABEL_MAP).tolist()

    device = "cuda" if torch.cuda.is_available() else "cpu"
    model, feature_extractor = load_classifier(ckpt_path, device)

    print(f"Running inference on {len(df)} samples (device={device}) ...")
    y_pred = predict_batch(model, feature_extractor, df["audio_path"].tolist(), device)
    df = df.copy()
    df["_pred"] = y_pred

    kappa = cohen_kappa_score(y_true, y_pred, weights="linear")
    macro_f1 = f1_score(y_true, y_pred, average="macro", zero_division=0)
    report = classification_report(
        y_true, y_pred,
        target_names=[ID2LABEL[i] for i in range(len(ID2LABEL))],
        zero_division=0,
    )

    results = {
        "n_samples": len(df),
        "age_band": age_band or "all",
        "recording_condition": recording_condition or "all",
        "cohen_kappa_linear": round(kappa, 4),
        "macro_f1": round(macro_f1, 4),
        "kappa_target_met": kappa >= 0.60,
        "f1_target_met": macro_f1 >= 0.75,
    }

    print("\n" + "=" * 60)
    print(f"  N samples            : {results['n_samples']}")
    print(f"  Age band             : {results['age_band']}")
    print(f"  Recording condition  : {results['recording_condition']}")
    print(f"  Cohen kappa          : {results['cohen_kappa_linear']:.4f}  (target >= 0.60: {'OK' if results['kappa_target_met'] else 'FAIL'})")
    print(f"  Macro F1             : {results['macro_f1']:.4f}  (target >= 0.75: {'OK' if results['f1_target_met'] else 'FAIL'})")
    print("=" * 60)
    print(report)

    if stratify_condition and "recording_condition" in df.columns:
        _condition_stratification(df, "_pred")

    return results


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", required=True, help="Path to test CSV manifest")
    ap.add_argument("--classifier", required=True, help="Path to best.pt checkpoint")
    ap.add_argument("--age-band", default=None, help="Filter by age_band column (e.g. '4-6')")
    ap.add_argument(
        "--recording-condition",
        default=None,
        help="Filter by recording_condition column (e.g. 'phone_narrowband_sim')",
    )
    ap.add_argument(
        "--stratify-condition",
        action="store_true",
        help="Report metrics per recording_condition in addition to aggregate",
    )
    args = ap.parse_args()

    results = evaluate(
        args.manifest,
        args.classifier,
        args.age_band,
        recording_condition=args.recording_condition,
        stratify_condition=args.stratify_condition,
    )

    if not results["kappa_target_met"] or not results["f1_target_met"]:
        print("WARNING: one or more targets not met — review training data or thresholds.")


if __name__ == "__main__":
    main()
