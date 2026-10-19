.PHONY: build-api build-api-no-model run-api logs-api stop-api

# Build the speech-api image with the wav2vec2 model pre-downloaded (~1.2 GB).
# HuggingFace requires a token (free) even for public models since late 2024.
#   export HF_TOKEN=hf_xxx   (https://huggingface.co/settings/tokens)
#   make build-api
build-api:
	docker compose build \
		--build-arg DOWNLOAD_CTC_MODEL=1 \
		--build-arg HF_TOKEN=$(HF_TOKEN) \
		speech-api

# Build without pre-downloading the model.
# The model downloads into the named volume on the first /v1/analyze request (~1.2 GB, one-time).
build-api-no-model:
	docker compose build speech-api

run-api:
	docker compose up speech-api

logs-api:
	docker compose logs -f speech-api

stop-api:
	docker compose stop speech-api
