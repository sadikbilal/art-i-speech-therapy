/**
 * visual_asset_id → MP4 require() haritası.
 *
 * Blender animasyonları eklendiğinde buraya require() satırı ekleyin:
 *   mouth_r_tip_up: require('../assets/mouth/mouth_r_tip_up.mp4'),
 *
 * Henüz varlık yoksa bileşen otomatik olarak MisiCat fallback'ine geçer.
 */

// Fonem → insan dostu geri bildirim metni (Türkçe)
export const PHONEME_FEEDBACK: Record<string, string> = {
  r:  'Dil ucunu hafifçe damağa yaklaştır.',
  s:  'Dişlerini hafifçe birbirine yaklaştır, hava ortadan geçsin.',
  ş:  'Dudaklarını öne uzat, dil biraz geri çekik olsun.',
  l:  'Dil ucunu üst dişlerin arkasına değdir.',
  m:  'Dudaklarını kapat, ses burnundan çıksın.',
  p:  'Dudaklarını kapat ve birden aç.',
  b:  'Dudaklarını kapat, ses çıkararak aç.',
  t:  'Dil ucunu üst dişlerin arkasına değdir ve çek.',
  d:  'Dil ucunu üst dişlerin arkasına değdir, sesli söyle.',
  k:  'Dilin arka kısmını damağa dokundur.',
  g:  'Dilin arka kısmını damağa dokundur, sesli söyle.',
  f:  'Alt dudağını üst dişlerine hafifçe değdir.',
  v:  'Alt dudağını üst dişlerine hafifçe değdir, sesle.',
  z:  'Dişlerini birbirine yaklaştır, sesle.',
  ç:  'Dil ucu geride, dudaklar öne uzanmış.',
  y:  'Dilin ortası damağa yaklaşıyor.',
};

// visual_asset_id → yerel require() kaynağı
// MP4 varlıklar eklenince buraya ekleyin
const MOUTH_ASSETS: Record<string, number> = {
  // mouth_r_tip_up: require('../assets/mouth/mouth_r_tip_up.mp4'),
  // mouth_s_front:  require('../assets/mouth/mouth_s_front.mp4'),
};

/**
 * Bir fonem veya visual_asset_id için video kaynağını döner.
 * Varlık yoksa null döner → bileşen MisiCat'e geçer.
 */
export function getMouthAsset(assetId: string): number | null {
  return MOUTH_ASSETS[assetId] ?? null;
}

/**
 * Hedef fonem için kullanıcı dostu geri bildirim metnini döner.
 */
export function getPhoneticFeedback(phoneme: string): string {
  const key = phoneme.toLowerCase().replace(/[^a-zşçğüöı]/g, '');
  return PHONEME_FEEDBACK[key] ?? `"${phoneme}" sesini tekrar dene.`;
}
