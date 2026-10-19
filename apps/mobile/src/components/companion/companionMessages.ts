import { CatMood } from '../illustrations/MisiCat';

// ─── Per-mood message pools ───────────────────────────────────────────────────

const MESSAGES: Record<CatMood, string[]> = {
  idle: [
    'Hazır mısın?',
    'Başlayalım!',
    'Haydi deneyelim!',
    'Sen yapabilirsin!',
    'Seninle pratik yapalım!',
  ],
  thinking: [
    'Dinliyorum...',
    'Seni duyuyorum!',
    'Hmm...',
    'Dikkatle dinliyorum!',
  ],
  happy: [
    'Neredeyse! Devam et!',
    'Az kaldı!',
    'Çok iyi gidiyorsun!',
    'Güzel deneme!',
    'Bir daha dene!',
  ],
  excited: [
    'Aferin! 🌟',
    'Harika!',
    'Devam devam!',
    'Muhteşem!',
    'Bravo!',
  ],
  celebrating: [
    'Süpersin! 🎉',
    'Harika iş!',
    'Mükemmel!',
    'Bravo! ⭐',
    'Çok iyi! 🏆',
  ],
  sad: [
    'Tekrar dene!',
    'Olabilir, devam et!',
    'Bir daha!',
    'Güveniyorum sana!',
    'Hadi bir daha!',
  ],
};

// ─── Per-mood last-used index (prevents immediate repeat) ─────────────────────

const lastIndex: Partial<Record<CatMood, number>> = {};

/**
 * Returns a non-repeating random message for the given mood.
 */
export function getCompanionMessage(mood: CatMood): string {
  const pool = MESSAGES[mood];
  const prev = lastIndex[mood] ?? -1;
  let idx = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && idx === prev) {
    idx = (idx + 1) % pool.length;
  }
  lastIndex[mood] = idx;
  return pool[idx]!;
}

/**
 * Returns the full message pool for a given mood (useful for testing).
 */
export function getCompanionMessages(mood: CatMood): string[] {
  return [...MESSAGES[mood]];
}
