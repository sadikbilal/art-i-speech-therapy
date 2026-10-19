FROM python:3.12-slim-bookworm

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential libsndfile1 ffmpeg \
    && rm -rf /var/lib/apt/lists/*

# Install CPU-only PyTorch before the rest of requirements to avoid pulling CUDA wheels
RUN pip install --no-cache-dir \
    torch>=2.2.0 torchaudio>=2.2.0 \
    --index-url https://download.pytorch.org/whl/cpu

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Pre-download the wav2vec2 model so inference has no cold-start fetch.
# Pass --build-arg DOWNLOAD_CTC_MODEL=1 to enable; default off to keep CI fast.
# HuggingFace now requires a token even for public models (as of late 2024).
# Pass --build-arg HF_TOKEN=hf_xxx or set HF_TOKEN env before building.
ARG DOWNLOAD_CTC_MODEL=0
ARG CTC_MODEL=mpoyraz/wav2vec2-xls-r-300m-cv7-turkish
ARG HF_TOKEN=
# snapshot_download fetches only files that exist — avoids the processor_config.json
# 404 → RepositoryNotFoundError bug in transformers ≥4.46 when using from_pretrained.
RUN if [ "$DOWNLOAD_CTC_MODEL" = "1" ]; then \
    HUGGING_FACE_HUB_TOKEN=${HF_TOKEN} python -c "\
import os; from huggingface_hub import snapshot_download; \
from transformers import Wav2Vec2FeatureExtractor, Wav2Vec2CTCTokenizer, Wav2Vec2ForCTC; \
m='${CTC_MODEL}'; c='/model_cache'; tok=os.environ.get('HUGGING_FACE_HUB_TOKEN') or None; \
snapshot_download(repo_id=m, cache_dir=c, token=tok); \
Wav2Vec2FeatureExtractor.from_pretrained(m, cache_dir=c, local_files_only=True); \
Wav2Vec2CTCTokenizer.from_pretrained(m, cache_dir=c, local_files_only=True); \
Wav2Vec2ForCTC.from_pretrained(m, cache_dir=c, local_files_only=True); \
print('Model cached:', m)"; \
    fi

COPY app ./app
COPY tests ./tests
COPY pytest.ini .

ENV PYTHONUNBUFFERED=1
ENV MODEL_CACHE=/model_cache
EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
