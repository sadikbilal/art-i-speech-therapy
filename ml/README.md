# Art-İ ML — Fine-tuning Pipeline

Türkçe çocuk konuşması için wav2vec2 pronunciation assessment modeli.

## Mimariye Genel Bakış

İki aşamalı fine-tuning:

| Aşama | Script | Görev | Çıktı |
|---|---|---|---|
| 1 | `train/finetune_ctc.py` | CTC hizalama başlığı | `checkpoints/ctc/best/` |
| 2 | `train/finetune_classifier.py` | Telaffuz sınıflandırıcı başlığı (encoder dondurulmuş) | `checkpoints/classifier/best.pt` |

## Seçilen Taban Checkpoint

**`jonatasgrosman/wav2vec2-large-xlsr-53-turkish`**
- Common Voice Turkish üzerinde fine-tune edilmiş XLSR-53
- Lisans: Apache 2.0
- Parametre sayısı: ~300M
- [HuggingFace Hub](https://huggingface.co/jonatasgrosman/wav2vec2-large-xlsr-53-turkish)

## Veri Seti Formatı (CSV Manifest)

```csv
audio_path,target_text,target_phone,label,age_band
/data/clips/001.wav,araba,a-r-a-b-a,correct,4-6
/data/clips/002.wav,anne,a-n-e,incorrect,2-3
/data/clips/003.wav,baba,b-a-b-a,ambiguous,4-6
```

| Kolon | Açıklama |
|---|---|
| `audio_path` | 16 kHz mono WAV (mutlak veya göreceli yol) |
| `target_text` | Hedef kelime/cümle (CTC eğitimi için) |
| `target_phone` | Tire ile ayrılmış fonem dizisi (opsiyonel) |
| `label` | `correct` / `ambiguous` / `incorrect` |
| `age_band` | `2-3` veya `4-6` (stratify ve raporlama için) |

## Kurulum (GPU Ortamı)

```bash
# Sanal ortam
python -m venv .venv-train && source .venv-train/bin/activate
pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu121
pip install -r requirements-train.txt
```

## Eğitim

### Aşama 1: CTC Hizalama

```bash
python ml/train/finetune_ctc.py \
    --manifest data/manifest.csv \
    --output-dir ml/checkpoints/ctc \
    --epochs 15
```

### Aşama 2: Sınıflandırıcı

```bash
python ml/train/finetune_classifier.py \
    --manifest data/manifest.csv \
    --encoder-ckpt ml/checkpoints/ctc/best \
    --output-dir ml/checkpoints/classifier \
    --epochs 30
```

### Değerlendirme

```bash
python ml/train/evaluate.py \
    --manifest data/test.csv \
    --classifier ml/checkpoints/classifier/best.pt \
    --age-band 4-6
```

Hedef metrikler (`POSITIONING_AND_METRICS.md`):
- Cohen's kappa (ağırlıklı) ≥ **0.60**
- Makro F1 ≥ **0.75**
- Minimum **N=200** etiketli hedef fonem, ≥2 SLP

## Docker (GPU)

```bash
# Build
docker build -f ml/Dockerfile.train -t art-i-train .

# Eğitim çalıştır
docker run --gpus all \
  -v /host/data:/workspace/data \
  -v /host/checkpoints:/workspace/ml/checkpoints \
  art-i-train \
  python ml/train/finetune_ctc.py --manifest data/manifest.csv
```

## Tahmini GPU Süresi

| Donanım | Aşama 1 (CTC, 15 epoch) | Aşama 2 (Sınıflandırıcı, 30 epoch) |
|---|---|---|
| A100 40GB | ~2–4 saat | ~30–60 dakika |
| RTX 3090 | ~4–8 saat | ~60–90 dakika |
| CPU (kıyaslama) | Pratik değil | ~4–8 saat |

*200 etiketli klip varsayımıyla. Gerçek süre veri büyüklüğüne göre değişir.*

## Fonem Zorluk Derecelendirme (ML-003)

### Metodoloji

`scripts/grade_phonemes.py` iki sinyal kaynağını birleştirerek her Türkçe fonem için
1–5 arası bir zorluk puanı ve hikaye bölümü katmanı (`recommended_chapter_tier`) üretir:

| Sinyal | Kaynak | Ağırlık (varsayılan) |
|--------|--------|---------------------|
| Klinik kazanım normları | Topbaş (2005) | 0.6 |
| Model hata oranı | Telaffuz sınıflandırıcı (opsiyonel) | 0.4 |

**Temel referans:** Topbaş, S. (2005). Phonological acquisition of Turkish children:
Implications for phonological disorders. *Seminars in Speech and Language*, 26(4), 213–221.

Klinik normlar olmadan da çalışır; model ağırlığı `--model-weight 0` ile devre dışı bırakılabilir.

### Çıktı formatı (`ml/phoneme_grades.json`)

```json
{
  "metadata": {
    "reference": "Topbaş 2005",
    "model_used": false,
    "status": "PENDING_CLINICAL_REVIEW"
  },
  "phonemes": [
    {
      "phoneme": "M",
      "ipa": "/m/",
      "difficulty": 1,
      "typical_acquisition_age_months": 24,
      "recommended_chapter_tier": 1,
      "model_error_rate": null,
      "norm_difficulty_score": 0.0,
      "blended_score": 0.0,
      "in_app_curriculum": true
    }
  ]
}
```

| Alan | Açıklama |
|------|----------|
| `difficulty` | 1 (kolay) – 5 (zor) |
| `typical_acquisition_age_months` | Topbaş 2005 mastery yaşı |
| `recommended_chapter_tier` | GS-001 `StoryArc.requiredPhase` ile eşleşir |
| `model_error_rate` | Sınıflandırıcı çalıştırılmadıysa `null` |
| `in_app_curriculum` | Uygulama müfredatında mevcut mu? |

### Kullanım

```bash
# Klinik normlar (model gerekmez)
python scripts/grade_phonemes.py

# Norm + model harmanı
python scripts/grade_phonemes.py \
    --manifest data/test.csv \
    --classifier ml/checkpoints/classifier/best.pt \
    --model-weight 0.4

# Yalnızca uygulama müfredatı (17 fonem)
python scripts/grade_phonemes.py --app-phonemes-only
```

### Klinik doğrulama

`ml/phoneme_grades.json` dosyası varsayılan olarak **norms-only** modda commit edilir
(`status: PENDING_CLINICAL_REVIEW`). Klinik uzman onayından sonra `status` alanı
`APPROVED` olarak güncellenmelidir.

## Veri Artırma

`augmentation/telephony_augment.py` telefon kanal simülasyonu uygular:
- Geniş bant bozulması (100–7000 Hz bandlimit + 30 dB SNR gürültü)
- PSTN dar bant: 8 kHz, 300–3400 Hz bandlimit + 26 dB SNR gürültü

Eğitim sırasında varsayılan olarak %30 olasılıkla dar bant augmentation uygulanır (`phone_aug_prob=0.3`).
