"""
CTC-based forced aligner for Turkish using wav2vec2.

Activate via ALIGNER=ctc env var. Override the model with CTC_MODEL (HF Hub ID)
and the cache directory with MODEL_CACHE.
"""

from __future__ import annotations

import io
import logging
import os
import re
import unicodedata
from pathlib import Path

MODEL_NAME = os.environ.get(
    "CTC_MODEL", "mpoyraz/wav2vec2-xls-r-300m-cv7-turkish"
)
MODEL_CACHE = Path(os.environ.get("MODEL_CACHE", "/model_cache"))

# wav2vec2-large CNN feature extractor total stride: 320 samples @ 16 kHz → 20 ms/frame
FRAME_MS = 20

log = logging.getLogger(__name__)

_feature_extractor = None
_tokenizer = None
_model = None


def _load():
    """
    Lazy-load feature extractor, tokenizer, and model.

    Uses snapshot_download first so all repo files land in cache before
    from_pretrained is called with local_files_only=True.  This bypasses two
    bugs in transformers ≥4.46:
      - 'additional_chat_templates' endpoint 401 when using Wav2Vec2Processor
      - processor_config.json 404 → RepositoryNotFoundError, even though the
        file is optional and the model (jonatasgrosman/wav2vec2-large-xlsr-53-turkish)
        never had it
    """
    global _feature_extractor, _tokenizer, _model
    if _feature_extractor is None:
        from huggingface_hub import snapshot_download
        from transformers import (
            Wav2Vec2CTCTokenizer,
            Wav2Vec2FeatureExtractor,
            Wav2Vec2ForCTC,
        )

        cache = str(MODEL_CACHE)
        token = os.environ.get("HUGGING_FACE_HUB_TOKEN") or None
        log.info("Ensuring model files cached: %s → %s", MODEL_NAME, MODEL_CACHE)
        snapshot_download(repo_id=MODEL_NAME, cache_dir=cache, token=token)

        log.info("Loading CTC model %s", MODEL_NAME)
        _feature_extractor = Wav2Vec2FeatureExtractor.from_pretrained(
            MODEL_NAME, cache_dir=cache, local_files_only=True
        )
        _tokenizer = Wav2Vec2CTCTokenizer.from_pretrained(
            MODEL_NAME, cache_dir=cache, local_files_only=True
        )
        _model = Wav2Vec2ForCTC.from_pretrained(
            MODEL_NAME, cache_dir=cache, local_files_only=True
        )
        _model.eval()
        log.info("CTC model loaded")
    return _feature_extractor, _tokenizer, _model


# Turkish locale: str.upper() is wrong for ı→I and i→İ
_TR_UPPER = str.maketrans("ıiğşöüç", "IİĞŞÖÜÇ")


def _tr_upper(s: str) -> str:
    return s.translate(_TR_UPPER).upper()


def _normalize(text: str) -> str:
    t = unicodedata.normalize("NFC", text.strip())
    t = re.sub(r"[^\w\s]", "", t, flags=re.UNICODE)
    return re.sub(r"\s+", " ", t).strip()


def _text_to_char_tokens(
    tokenizer, text: str
) -> tuple[list[str], list[int]]:
    """
    Map each character to its vocab token ID.
    Spaces become the '|' word-boundary token; unknown chars are skipped.
    Returns (chars, token_ids) with equal length.

    Models differ in vocab case: jonatasgrosman uses uppercase (E, L, M, A),
    mpoyraz/cahya use lowercase (e, l, m, a). Try uppercase first, then
    lowercase, so this function works with either convention.
    """
    vocab = tokenizer.get_vocab()
    chars: list[str] = []
    ids: list[int] = []
    for ch in text:
        if ch == " ":
            if "|" in vocab:
                chars.append(ch)
                ids.append(vocab["|"])
        else:
            upper = _tr_upper(ch)
            lower = ch.lower()
            if upper in vocab:
                chars.append(ch)
                ids.append(vocab[upper])
            elif lower in vocab:
                chars.append(ch)
                ids.append(vocab[lower])
    return chars, ids


def _extract_spans(
    path: list[int], targets: list[int], blank_id: int
) -> list[tuple[int, int]]:
    """
    Walk the forced-align path and return (start_frame, end_frame) for
    each target token in order, merging consecutive repeated labels.
    """
    spans: list[tuple[int, int]] = []
    t_idx = 0
    i = 0
    while i < len(path) and t_idx < len(targets):
        if path[i] == blank_id:
            i += 1
            continue
        if path[i] == targets[t_idx]:
            start = i
            while i < len(path) and path[i] == targets[t_idx]:
                i += 1
            spans.append((start, i - 1))
            t_idx += 1
        else:
            i += 1
    return spans


def ctc_align(wav_bytes: bytes, target_text: str) -> list[dict]:
    """
    Forced-align target_text against 16 kHz mono WAV bytes.
    Returns [{unit, start_ms, end_ms}, ...] — one entry per character.
    """
    # Early exits before heavy imports so callers can test text-only logic
    text = _normalize(target_text)
    if not text:
        return []

    import soundfile as sf
    import torch
    import torchaudio

    feature_extractor, tokenizer, model = _load()

    chars, token_ids = _text_to_char_tokens(tokenizer, text)
    if not token_ids:
        return []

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

    return [
        {
            "unit": ch,
            "start_ms": start_f * FRAME_MS,
            "end_ms": (end_f + 1) * FRAME_MS,
        }
        for (start_f, end_f), ch in zip(spans, chars)
    ]
