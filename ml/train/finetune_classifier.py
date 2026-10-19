#!/usr/bin/env python3
"""
Stage 2: Fine-tune pronunciation classifier head (encoder frozen).

Loads wav2vec2 encoder (from CTC checkpoint or base model), freezes it,
and trains a mean-pool + linear classification head for:
    0=correct  1=ambiguous  2=incorrect

Output: ml/checkpoints/classifier/

Usage:
    python finetune_classifier.py --manifest data/manifest.csv
    python finetune_classifier.py --manifest data/manifest.csv \
        --encoder-ckpt ml/checkpoints/ctc/best --epochs 30
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
from pathlib import Path

import torch
import torch.nn as nn
from torch.utils.data import DataLoader

DEFAULT_BASE_MODEL = "jonatasgrosman/wav2vec2-large-xlsr-53-turkish"
NUM_LABELS = 3  # correct / ambiguous / incorrect


@dataclass
class ClassifierConfig:
    encoder_ckpt: str = DEFAULT_BASE_MODEL
    manifest_csv: str = "data/manifest.csv"
    output_dir: str = "ml/checkpoints/classifier"
    epochs: int = 30
    batch_size: int = 8
    lr: float = 3e-4
    val_frac: float = 0.15
    seed: int = 42
    fp16: bool = True


class Wav2Vec2Classifier(nn.Module):
    """Frozen wav2vec2 encoder + mean-pool + linear classification head."""

    def __init__(self, encoder, hidden_size: int, num_labels: int) -> None:
        super().__init__()
        self.encoder = encoder
        self.classifier = nn.Sequential(
            nn.Linear(hidden_size, 256),
            nn.GELU(),
            nn.Dropout(0.1),
            nn.Linear(256, num_labels),
        )

    def forward(self, input_values: torch.Tensor, attention_mask=None) -> torch.Tensor:
        with torch.no_grad():
            outputs = self.encoder(input_values, attention_mask=attention_mask)
        # Mean pool over time dimension
        hidden = outputs.last_hidden_state  # (B, T, H)
        if attention_mask is not None:
            # Collapse feature-extractor stride: 320 samples → 1 frame
            feat_len = hidden.shape[1]
            input_len = input_values.shape[1]
            mask = torch.zeros(hidden.shape[:2], dtype=torch.bool, device=hidden.device)
            for i, m in enumerate(attention_mask):
                valid_frames = min(feat_len, int(m.sum().item() * feat_len / input_len))
                mask[i, :valid_frames] = True
            hidden = hidden * mask.unsqueeze(-1)
            pooled = hidden.sum(1) / mask.sum(1, keepdim=True).clamp(min=1)
        else:
            pooled = hidden.mean(1)
        return self.classifier(pooled)


def _collate(batch: list[dict]) -> dict:
    """Pad input_values and stack labels."""
    max_len = max(b["input_values"].shape[0] for b in batch)
    padded = torch.zeros(len(batch), max_len)
    mask = torch.zeros(len(batch), max_len, dtype=torch.long)
    labels = torch.tensor([b["label"] for b in batch], dtype=torch.long)
    for i, b in enumerate(batch):
        n = b["input_values"].shape[0]
        padded[i, :n] = b["input_values"]
        mask[i, :n] = 1
    return {"input_values": padded, "attention_mask": mask, "labels": labels}


def train(cfg: ClassifierConfig) -> None:
    import sys
    sys.path.insert(0, str(Path(__file__).parent))
    from dataset import build_splits
    from transformers import Wav2Vec2FeatureExtractor, Wav2Vec2Model

    torch.manual_seed(cfg.seed)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    scaler = torch.cuda.amp.GradScaler(enabled=cfg.fp16 and device == "cuda")

    feature_extractor = Wav2Vec2FeatureExtractor.from_pretrained(cfg.encoder_ckpt)

    print("Building datasets ...")
    train_ds, val_ds = build_splits(
        cfg.manifest_csv,
        feature_extractor,
        val_frac=cfg.val_frac,
        seed=cfg.seed,
        augment_train=True,
    )
    # Filter out samples without valid labels
    train_ds.df = train_ds.df[train_ds.df["label"].isin(["correct", "ambiguous", "incorrect"])]
    val_ds.df = val_ds.df[val_ds.df["label"].isin(["correct", "ambiguous", "incorrect"])]
    print(f"  train={len(train_ds)}  val={len(val_ds)}")

    train_loader = DataLoader(
        train_ds, batch_size=cfg.batch_size, shuffle=True, collate_fn=_collate
    )
    val_loader = DataLoader(
        val_ds, batch_size=cfg.batch_size, shuffle=False, collate_fn=_collate
    )

    print(f"Loading encoder from {cfg.encoder_ckpt} ...")
    encoder = Wav2Vec2Model.from_pretrained(cfg.encoder_ckpt)
    hidden_size = encoder.config.hidden_size

    model = Wav2Vec2Classifier(encoder, hidden_size, NUM_LABELS).to(device)
    # Encoder is already frozen via torch.no_grad() in forward; only train head
    optimizer = torch.optim.AdamW(model.classifier.parameters(), lr=cfg.lr)
    criterion = nn.CrossEntropyLoss(ignore_index=-1)

    output_dir = Path(cfg.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    best_val_loss = float("inf")
    for epoch in range(1, cfg.epochs + 1):
        model.train()
        total_loss = 0.0
        for batch in train_loader:
            iv = batch["input_values"].to(device)
            am = batch["attention_mask"].to(device)
            lb = batch["labels"].to(device)

            optimizer.zero_grad()
            with torch.cuda.amp.autocast(enabled=cfg.fp16 and device == "cuda"):
                logits = model(iv, am)
                loss = criterion(logits, lb)

            scaler.scale(loss).backward()
            scaler.step(optimizer)
            scaler.update()
            total_loss += loss.item()

        avg_train = total_loss / max(len(train_loader), 1)

        model.eval()
        val_loss = 0.0
        with torch.no_grad():
            for batch in val_loader:
                iv = batch["input_values"].to(device)
                am = batch["attention_mask"].to(device)
                lb = batch["labels"].to(device)
                logits = model(iv, am)
                val_loss += criterion(logits, lb).item()
        avg_val = val_loss / max(len(val_loader), 1)

        print(f"Epoch {epoch:3d}/{cfg.epochs}  train_loss={avg_train:.4f}  val_loss={avg_val:.4f}")

        if avg_val < best_val_loss:
            best_val_loss = avg_val
            ckpt = {
                "epoch": epoch,
                "model_state": model.state_dict(),
                "encoder_ckpt": cfg.encoder_ckpt,
                "val_loss": avg_val,
            }
            torch.save(ckpt, output_dir / "best.pt")
            print(f"  ✓ Saved best checkpoint (val_loss={avg_val:.4f})")

    print(f"Training complete. Best checkpoint: {output_dir / 'best.pt'}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", default="data/manifest.csv")
    ap.add_argument("--encoder-ckpt", default=DEFAULT_BASE_MODEL)
    ap.add_argument("--output-dir", default="ml/checkpoints/classifier")
    ap.add_argument("--epochs", type=int, default=30)
    ap.add_argument("--batch-size", type=int, default=8)
    ap.add_argument("--lr", type=float, default=3e-4)
    ap.add_argument("--no-fp16", action="store_true")
    args = ap.parse_args()

    cfg = ClassifierConfig(
        encoder_ckpt=args.encoder_ckpt,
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
