# Ağız Animasyonu Varlıkları

Bu klasöre Blender'dan export edilen kısa MP4 video döngüleri konulmalıdır.

## Dosya adı kuralı
`mouth_{visual_asset_id}.mp4`

Örnek:
- `mouth_r_tip_up.mp4` — /r/ fonemi için dil ucu animasyonu
- `mouth_s_front.mp4`  — /s/ fonemi için
- `mouth_m_lips.mp4`   — /m/ fonemi için

## Teknik gereksinimler (BLENDER_RN_PIPELINE.md)
- Format: MP4 (H.264), WebM kabul edilir
- Süre: 1-3 saniye, döngü için tasarlanmış
- Çözünürlük: 480×360 veya 720×540 (16:9 değil, kare yakın)
- Ses: Yok (sessiz)
- Flaşlı animasyon yok (2-6 yaş güvenliği)

## Ekleme sonrası
`src/utils/phonemeAssets.ts` dosyasındaki map'e visual_asset_id'yi ekle:
```ts
mouth_r_tip_up: require('../assets/mouth/mouth_r_tip_up.mp4'),
```
