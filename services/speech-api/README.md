# Art-İ Speech API (MVP)

Hedef-metinli egzersiz için: **VAD (webrtcvad)** + **alignment (stub veya CTC)** + **GOP benzeri skor (stub)**.

## Çalıştırma (Docker)

```bash
# Stub aligner (hızlı, model gerektirmez)
docker build -t art-i-speech-api .
docker run --rm -p 8000:8000 art-i-speech-api

# CTC aligner (model build zamanında indirilir)
docker build \
  --build-arg DOWNLOAD_CTC_MODEL=1 \
  --build-arg CTC_MODEL=facebook/wav2vec2-large-xlsr-53-turkish \
  -t art-i-speech-api-ctc .
docker run --rm -p 8000:8000 \
  -e ALIGNER=ctc \
  -v model_cache:/model_cache \
  art-i-speech-api-ctc
```

Sağlık: `GET http://localhost:8000/health`

Analiz: `POST http://localhost:8000/v1/analyze` — `multipart/form-data`: `audio` (WAV, M4A, CAF, …), `target_text` (ör. `araba`), `age_band` (opsiyonel). Dosya **ffmpeg** ile 16 kHz mono WAV'a normalize edilir.

## Ortam Değişkenleri

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `ALIGNER` | `stub` | `stub` → uniform grapheme stub; `ctc` → wav2vec2 CTC |
| `SCORER` | `stub` | `stub` → deterministik stub; `gop` → wav2vec2 GOP skorer |
| `CTC_MODEL` | `jonatasgrosman/wav2vec2-large-xlsr-53-turkish` | HuggingFace Hub model ID |
| `MODEL_CACHE` | `/model_cache` | Model ağırlıklarının önbellek dizini |
| `GOP_CORRECT_THRESHOLD` | `0.65` | Bu değer ve üzeri → `correct` |
| `GOP_AMBIGUOUS_THRESHOLD` | `0.35` | Bu değer ve üzeri → `ambiguous` |
| `GOP_UNCERTAIN_FLOOR` | `0.15` | Model güveni bu değerin altındaysa → `uncertain` |
| `GOP_SIGMOID_K` | `0.5` | GOP raw skorunu [0,1]'e eşleyen sigmoid eğimi |

### CTC Aligner Notu

`ALIGNER=ctc` etkinleştirildiğinde model ilk istekte yüklenir (lazy loading).
Tekrar yüklemeyi önlemek için `MODEL_CACHE` dizinini volume olarak bağlayın.

**Seçilen checkpoint**: `jonatasgrosman/wav2vec2-large-xlsr-53-turkish`
- Common Voice Turkish üzerinde fine-tune edilmiş XLSR-53 modeli
- Lisans: [Apache 2.0](https://huggingface.co/jonatasgrosman/wav2vec2-large-xlsr-53-turkish)
- Model boyutu: ~1.2 GB
- CPU p95 gecikme: 10 saniyelik klip için ~2–4 s (CPU; GPU ile <1 s)

Daha düşük gecikme için `CTC_MODEL` ile daha küçük bir model kullanılabilir
(ör. `facebook/wav2vec2-base`).

## Yerel Geliştirme

```bash
cd services/speech-api
python -m venv .venv && source .venv/bin/activate
pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Bazı ortamlarda sistem `python3` Cursor AppImage'e yönlenebilir. Gerçek Python yorumlayıcısını kullanın (ör. Arch: `/usr/bin/python3.14`).

## Testler

```bash
# Sadece hızlı testler (model gerektirmez)
pytest tests/ -m "not slow"

# Tüm testler (model indirildikten sonra)
ALIGNER=ctc pytest tests/
```

## Üretim Yol Haritası

- **Hizalama**: ✅ wav2vec2 CTC forced aligner (`ALIGNER=ctc`)
- **Skor**: GOP veya ince ayarlı telaffuz sınıflandırıcısı (BE-002)
- `pronunciation.model` alanı sürümlenir; stub değerleri klinik değildir
