#!/usr/bin/env python3
"""
Stage 1: Fine-tune wav2vec2 CTC alignment head on Turkish labeled clips.

Base model: jonatasgrosman/wav2vec2-large-xlsr-53-turkish
Output:     ml/checkpoints/ctc/

Usage:
    python finetune_ctc.py --manifest data/manifest.csv [--output-dir ml/checkpoints/ctc]
    python finetune_ctc.py --manifest data/manifest.csv --base-model <HF_ID> --epochs 20
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import numpy as np
import torch
from torch.utils.data import DataLoader

DEFAULT_BASE_MODEL = "jonatasgrosman/wav2vec2-large-xlsr-53-turkish"


@dataclass
class CTCConfig:
    base_model: str = DEFAULT_BASE_MODEL
    manifest_csv: str = "data/manifest.csv"
    output_dir: str = "ml/checkpoints/ctc"
    epochs: int = 15
    batch_size: int = 4
    gradient_accumulation: int = 4
    lr: float = 1e-4
    warmup_steps: int = 500
    val_frac: float = 0.15
    seed: int = 42
    fp16: bool = True
    freeze_feature_encoder: bool = True


@dataclass
class DataCollatorCTCWithPadding:
    """Pads input_values and builds CTC labels from target_text."""

    processor: Any
    padding: bool = True

    def __call__(self, features: list[dict]) -> dict:
        input_values = [{"input_values": f["input_values"]} for f in features]
        batch = self.processor.feature_extractor.pad(
            input_values,
            padding=self.padding,
            return_tensors="pt",
        )

        # Encode target text → token ids for CTC loss
        with self.processor.as_target_processor():
            labels_batch = self.processor.tokenizer.pad(
                [
                    {"input_ids": self.processor.tokenizer(f["target_text"]).input_ids}
                    for f in features
                ],
                padding=self.padding,
                return_tensors="pt",
            )

        # CTC convention: replace padding token id with -100 so loss ignores it
        labels = labels_batch["input_ids"].masked_fill(
            labels_batch.attention_mask.ne(1), -100
        )
        batch["labels"] = labels
        return batch


def compute_wer(pred_ids: list[list[int]], label_ids: list[list[int]], tokenizer) -> float:
    from jiwer import wer as jiwer_wer

    pred_str = tokenizer.batch_decode(pred_ids, skip_special_tokens=True)
    label_ids_clean = [
        [tok for tok in seq if tok != -100] for seq in label_ids
    ]
    label_str = tokenizer.batch_decode(label_ids_clean, skip_special_tokens=True)
    return jiwer_wer(label_str, pred_str)


def train(cfg: CTCConfig) -> None:
    from transformers import (
        Wav2Vec2CTCTokenizer,
        Wav2Vec2FeatureExtractor,
        Wav2Vec2ForCTC,
        Wav2Vec2Processor,
        TrainingArguments,
        Trainer,
    )
    import sys
    sys.path.insert(0, str(Path(__file__).parent))
    from dataset import build_splits

    torch.manual_seed(cfg.seed)
    device = "cuda" if torch.cuda.is_available() else "cpu"

    print(f"Loading processor from {cfg.base_model} ...")
    feature_extractor = Wav2Vec2FeatureExtractor.from_pretrained(cfg.base_model)
    tokenizer = Wav2Vec2CTCTokenizer.from_pretrained(cfg.base_model)
    processor = Wav2Vec2Processor(
        feature_extractor=feature_extractor, tokenizer=tokenizer
    )

    print("Building datasets ...")
    train_ds, val_ds = build_splits(
        cfg.manifest_csv,
        feature_extractor,
        val_frac=cfg.val_frac,
        seed=cfg.seed,
        augment_train=True,
    )
    print(f"  train={len(train_ds)}  val={len(val_ds)}")

    collator = DataCollatorCTCWithPadding(processor=processor)

    print(f"Loading model {cfg.base_model} ...")
    model = Wav2Vec2ForCTC.from_pretrained(
        cfg.base_model,
        ctc_loss_reduction="mean",
        pad_token_id=processor.tokenizer.pad_token_id,
    )
    if cfg.freeze_feature_encoder:
        model.freeze_feature_encoder()

    output_dir = Path(cfg.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    training_args = TrainingArguments(
        output_dir=str(output_dir),
        num_train_epochs=cfg.epochs,
        per_device_train_batch_size=cfg.batch_size,
        per_device_eval_batch_size=cfg.batch_size,
        gradient_accumulation_steps=cfg.gradient_accumulation,
        learning_rate=cfg.lr,
        warmup_steps=cfg.warmup_steps,
        fp16=cfg.fp16 and torch.cuda.is_available(),
        eval_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        metric_for_best_model="wer",
        greater_is_better=False,
        logging_steps=50,
        report_to="none",
        seed=cfg.seed,
    )

    def compute_metrics(pred):
        pred_logits = pred.predictions
        pred_ids = np.argmax(pred_logits, axis=-1)
        wer = compute_wer(pred_ids.tolist(), pred.label_ids.tolist(), tokenizer)
        return {"wer": wer}

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=train_ds,
        eval_dataset=val_ds,
        data_collator=collator,
        compute_metrics=compute_metrics,
        tokenizer=processor.feature_extractor,
    )

    print("Training ...")
    trainer.train()
    trainer.save_model(str(output_dir / "best"))
    processor.save_pretrained(str(output_dir / "best"))
    print(f"Saved to {output_dir / 'best'}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", default="data/manifest.csv")
    ap.add_argument("--base-model", default=DEFAULT_BASE_MODEL)
    ap.add_argument("--output-dir", default="ml/checkpoints/ctc")
    ap.add_argument("--epochs", type=int, default=15)
    ap.add_argument("--batch-size", type=int, default=4)
    ap.add_argument("--lr", type=float, default=1e-4)
    ap.add_argument("--no-fp16", action="store_true")
    args = ap.parse_args()

    cfg = CTCConfig(
        base_model=args.base_model,
        manifest_csv=args.manifest,
        output_dir=args.output_dir,
        epochs=args.epochs,
        batch_size=args.batch_size,
        lr=args.lr,
        fp16=not args.no_fp16,
    )
    train(cfg)


if __name__ == "__main__":
    main()
