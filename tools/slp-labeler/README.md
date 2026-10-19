# Art-İ SLP Etiketleme Aracı

Konuşma-dil patologları (SLP) için tarayıcı tabanlı ses etiketleme formu.
Backend gerekmez — `index.html` dosyasını tarayıcıda açmak yeterlidir.

## Hızlı Başlangıç

```bash
# Herhangi bir statik sunucu (Python dahil)
cd tools/slp-labeler
python -m http.server 8080
# → http://localhost:8080 adresini tarayıcıda aç
```

Ya da doğrudan `index.html` dosyasını çift tıklayarak tarayıcıda açın.
*(Ses dosyaları yerel klasörden yükleniyorsa statik sunucu gerekir.)*

## Manifest Formatı

Bir JSON dosyası hazırlayın:

```json
[
  {
    "id": "001",
    "audio_url": "audio/clip_001.wav",
    "target_word": "araba",
    "target_phone": "a-r-a-b-a",
    "age_band": "4-6",
    "app_label": "correct",
    "app_score": 0.82
  },
  {
    "id": "002",
    "audio_url": "audio/clip_002.wav",
    "target_word": "anne",
    "target_phone": "a-n-e",
    "age_band": "2-3"
  }
]
```

| Alan | Zorunlu | Açıklama |
|---|---|---|
| `id` | ✓ | Benzersiz örnek kimliği |
| `audio_url` | ✓ | Ses dosyası URL'i (göreceli veya mutlak) |
| `target_word` | ✓ | Hedef kelime (büyük ekranda gösterilir) |
| `target_phone` | — | Fonem dizisi, tire ile ayrılmış |
| `age_band` | — | `2-3` veya `4-6` |
| `app_label` | — | Uygulamanın tahmini (kör modda gizlenir) |
| `app_score` | — | Uygulama skoru 0–1 arası |

## Kullanım

1. Sayfayı açın → SLP kimliğinizi girin → Manifest JSON'u seçin
2. **Kör mod** işaretlenirse `app_label`/`app_score` gizlenir (önerilen)
3. Her klip için:
   - `Space` → sesi oynat / durdur
   - `1` → Doğru, `2` → Şüpheli, `3` → Yanlış
   - `→` / `Enter` → İleri, `←` → Geri
4. İsteğe bağlı: hata kodu ve serbest not ekleyin
5. Tamamlandığında **CSV İndir** ile dışa aktarın

## İlerleme Kaydı

Tüm etiketler `localStorage`'a otomatik kaydedilir.
Sayfa yenilenirse veya tarayıcı kapanırsa kaldığınız yerden devam edebilirsiniz.
*(Aynı SLP kimliği + aynı manifest dosyası adı gerekir.)*

## CSV Çıktı Formatı

```
sample_id, age_band, target_word, target_phone,
app_label, app_score,
slpl_id, slpl_label, slpl_error_code, notes, labeled_at
```

Bu format `ml/train/` manifest formatıyla uyumludur.

## Hata Kodları

| Kod | Açıklama |
|---|---|
| `substitution` | Hedef ses başka sesle değiştirildi |
| `omission` | Hedef ses atlandı |
| `distortion` | Ses çarpık / bozuk |
| `cluster_simpl` | Hece/öbek basitleştirme |
| `prosody` | Vurgu / ritim problemi |
