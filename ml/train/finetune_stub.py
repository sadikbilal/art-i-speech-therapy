#!/usr/bin/env python3
"""
Fine-tune stub: documents expected training layout without importing torch at module load.

Replace placeholders with your wav2vec/WavLM training script (e.g. Hugging Face Trainer).
"""

from __future__ import annotations

import json
from dataclasses import dataclass, asdict
from pathlib import Path


@dataclass
class TrainConfig:
    base_model: str = "facebook/wav2vec2-large-xlsr-53"  # replace with Turkish checkpoint
    language: str = "tr"
    task: str = "ctc_alignment"  # or pronunciation_head
    sample_rate: int = 16000
    epochs: int = 10
    batch_size: int = 8
    lr: float = 1e-4
    manifest_csv: str = "data/manifest.csv"  # path,column_target_text,column_phoneme_labels,age_band


def write_default_config(path: Path) -> None:
    path.write_text(json.dumps(asdict(TrainConfig()), indent=2), encoding="utf-8")
    print(f"Wrote example config to {path}")


def main() -> None:
    import argparse

    ap = argparse.ArgumentParser()
    ap.add_argument("--write-config", type=Path, default=None)
    args = ap.parse_args()
    if args.write_config:
        write_default_config(args.write_config)
        return

    try:
        import torch  # noqa: F401
    except ImportError:
        print(
            "PyTorch not installed. Install ml/requirements-train.txt in a GPU environment.\n"
            "This stub only validates project layout."
        )
        return

    print("Torch available; plug in your Trainer loop here (see TrainConfig).")


if __name__ == "__main__":
    main()
