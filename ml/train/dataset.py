"""
PronunciationDataset: CSV manifest loader with optional telephony augmentation.

CSV columns (all required except target_phone which may be empty):
    audio_path   — absolute or relative path to 16 kHz mono WAV
    target_text  — word / phrase (e.g. "araba")
    target_phone — hyphen-separated phonemes (e.g. "a-r-a-b-a"); may be empty
    label        — correct | ambiguous | incorrect

Usage:
    from dataset import PronunciationDataset, build_splits
    train_ds, val_ds = build_splits("data/manifest.csv", feature_extractor, val_frac=0.15)
"""

from __future__ import annotations

import random
import sys
from pathlib import Path
from math import gcd

import numpy as np
import pandas as pd
import soundfile as sf
import torch
from torch.utils.data import Dataset

# Resolve augmentation module relative to this file
sys.path.insert(0, str(Path(__file__).parent.parent))
from augmentation.telephony_augment import TelephonyAugment  # noqa: E402

TARGET_SR = 16_000
_AUGMENTOR = TelephonyAugment(sample_rate=TARGET_SR)
LABEL_MAP = {"correct": 0, "ambiguous": 1, "incorrect": 2}
ID2LABEL = {v: k for k, v in LABEL_MAP.items()}


def _load_mono_16k(path: str | Path) -> np.ndarray:
    audio, sr = sf.read(str(path), always_2d=False, dtype="float32")
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    if sr != TARGET_SR:
        g = gcd(TARGET_SR, sr)
        from scipy.signal import resample_poly
        audio = resample_poly(audio, TARGET_SR // g, sr // g).astype(np.float32)
    return audio


def _augment(audio: np.ndarray) -> tuple[np.ndarray, str]:
    """Apply telephony augmentation, resample back to 16 kHz, return (audio, condition)."""
    aug, aug_sr, recording_condition = _AUGMENTOR(audio)
    if aug_sr != TARGET_SR:
        g = gcd(TARGET_SR, aug_sr)
        from scipy.signal import resample_poly
        aug = resample_poly(aug, TARGET_SR // g, aug_sr // g).astype(np.float32)
    return aug, recording_condition


class PronunciationDataset(Dataset):
    """
    Loads therapist-labeled audio clips for wav2vec2 fine-tuning.

    Returns dicts with:
        input_values  — float32 tensor, variable length (no padding here)
        label         — int (0=correct, 1=ambiguous, 2=incorrect) or -1 if missing
        target_text   — str, used for CTC training
        target_phone  — str, hyphen-separated phonemes
    """

    def __init__(
        self,
        manifest_csv: str | Path,
        feature_extractor,
        augment: bool = False,
        aug_fraction: float = 0.5,
        max_duration_sec: float = 10.0,
    ) -> None:
        self.df = pd.read_csv(manifest_csv)
        self.feature_extractor = feature_extractor
        self.augment = augment
        self.aug_fraction = aug_fraction
        self.max_samples = int(max_duration_sec * TARGET_SR)

    def __len__(self) -> int:
        return len(self.df)

    def __getitem__(self, idx: int) -> dict:
        row = self.df.iloc[idx]
        audio = _load_mono_16k(row["audio_path"])[: self.max_samples]

        recording_condition = "clean"
        if self.augment and random.random() < self.aug_fraction:
            audio, recording_condition = _augment(audio)
            audio = audio[: self.max_samples]

        inputs = self.feature_extractor(
            audio,
            sampling_rate=TARGET_SR,
            return_tensors="pt",
            padding=False,
        )

        label_str = str(row.get("label", "")).strip().lower()
        label = LABEL_MAP.get(label_str, -1)

        return {
            "input_values": inputs.input_values.squeeze(0),
            "label": label,
            "target_text": str(row.get("target_text", "")),
            "target_phone": str(row.get("target_phone", "")),
            "recording_condition": recording_condition,
        }


def build_splits(
    manifest_csv: str | Path,
    feature_extractor,
    val_frac: float = 0.15,
    seed: int = 42,
    augment_train: bool = True,
    aug_fraction: float = 0.5,
) -> tuple[PronunciationDataset, PronunciationDataset]:
    """Stratified train/val split by label."""
    df = pd.read_csv(manifest_csv)
    val_rows = df.groupby("label", group_keys=False).apply(
        lambda g: g.sample(frac=val_frac, random_state=seed)
    )
    train_rows = df.drop(val_rows.index)

    tmp = Path(manifest_csv).parent
    train_csv = tmp / "_split_train.csv"
    val_csv = tmp / "_split_val.csv"
    train_rows.to_csv(train_csv, index=False)
    val_rows.to_csv(val_csv, index=False)

    train_ds = PronunciationDataset(
        train_csv, feature_extractor, augment=augment_train, aug_fraction=aug_fraction
    )
    val_ds = PronunciationDataset(val_csv, feature_extractor, augment=False)
    return train_ds, val_ds
