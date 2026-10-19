import { LetterExercise } from '../types';
import { letterColors, colors } from '../theme';

export const LETTER_EXERCISES: LetterExercise[] = [
  // ─── Phase 1: Bilabial & Nasal (2-3 yaş) ────────────────────────────────
  {
    letter: 'M',
    phase: 1,
    color: letterColors.M[0],
    emoji: '🍎',
    words: [
      { word: 'Mama',  emoji: '🍼', targetPhoneme: 'm', position: 'initial' },
      { word: 'Elma',  emoji: '🍎', targetPhoneme: 'm', position: 'medial' },
      { word: 'Kalem', emoji: '✏️', targetPhoneme: 'm', position: 'final' },
    ],
    sentence: 'Kalemle elmayı çizdim',
  },
  {
    letter: 'P',
    phase: 1,
    color: letterColors.P[0],
    emoji: '🦋',
    words: [
      { word: 'Pipo', emoji: '🎵', targetPhoneme: 'p', position: 'initial' },
      { word: 'Kapı', emoji: '🚪', targetPhoneme: 'p', position: 'medial' },
      { word: 'Top',  emoji: '⚽', targetPhoneme: 'p', position: 'final' },
    ],
    sentence: 'Top kapının önünde durdu',
  },
  {
    letter: 'B',
    phase: 1,
    color: letterColors.B[0],
    emoji: '🎈',
    words: [
      { word: 'Balon', emoji: '🎈', targetPhoneme: 'b', position: 'initial' },
      { word: 'Araba', emoji: '🚗', targetPhoneme: 'b', position: 'medial' },
      { word: 'Bebek', emoji: '👶', targetPhoneme: 'b', position: 'initial' },
    ],
    sentence: 'Bebek arabada balon tuttu',
  },
  {
    letter: 'N',
    phase: 1,
    color: letterColors.N[0],
    emoji: '🍊',
    words: [
      { word: 'Nar',     emoji: '🍊', targetPhoneme: 'n', position: 'initial' },
      { word: 'Tencere', emoji: '🫕', targetPhoneme: 'n', position: 'medial' },
      { word: 'Limon',   emoji: '🍋', targetPhoneme: 'n', position: 'final' },
    ],
    sentence: 'Tencerede nar kaynıyor',
  },

  // ─── Phase 2: Alveolar & Velar (3-4 yaş) ────────────────────────────────
  {
    letter: 'T',
    phase: 2,
    color: letterColors.T[0],
    emoji: '🐔',
    words: [
      { word: 'Tavuk', emoji: '🐔', targetPhoneme: 't', position: 'initial' },
      { word: 'Kitap', emoji: '📖', targetPhoneme: 't', position: 'medial' },
      { word: 'At',    emoji: '🐴', targetPhoneme: 't', position: 'final' },
    ],
    sentence: 'At kitabın yanında durdu',
  },
  {
    letter: 'D',
    phase: 2,
    color: letterColors.D[0],
    emoji: '🌊',
    words: [
      { word: 'Deniz',  emoji: '🌊', targetPhoneme: 'd', position: 'initial' },
      { word: 'Sandal', emoji: '⛵', targetPhoneme: 'd', position: 'medial' },
      { word: 'Çiçek',  emoji: '🌸', targetPhoneme: 'd', position: 'final' },
    ],
    sentence: 'Sandalla denizde gezdik',
  },
  {
    letter: 'K',
    phase: 2,
    color: letterColors.K[0],
    emoji: '🐱',
    words: [
      { word: 'Kedi',  emoji: '🐱', targetPhoneme: 'k', position: 'initial' },
      { word: 'Paket', emoji: '📦', targetPhoneme: 'k', position: 'medial' },
      { word: 'Balık', emoji: '🐟', targetPhoneme: 'k', position: 'final' },
    ],
    sentence: 'Kedi pakette balık buldu',
  },
  {
    letter: 'G',
    phase: 2,
    color: letterColors.G[0],
    emoji: '🌹',
    words: [
      { word: 'Gül',   emoji: '🌹', targetPhoneme: 'g', position: 'initial' },
      { word: 'Gemi',  emoji: '🚢', targetPhoneme: 'g', position: 'initial' },
      { word: 'Kağıt', emoji: '📄', targetPhoneme: 'g', position: 'medial' },
    ],
    sentence: 'Gemide gül resmini kağıda çizdim',
  },

  // ─── Phase 3: Fricatives (4-5 yaş) ──────────────────────────────────────
  {
    letter: 'F',
    phase: 3,
    color: letterColors.F[0],
    emoji: '🐭',
    words: [
      { word: 'Fare',  emoji: '🐭', targetPhoneme: 'f', position: 'initial' },
      { word: 'Fener', emoji: '🔦', targetPhoneme: 'f', position: 'initial' },
      { word: 'Zarf',  emoji: '✉️', targetPhoneme: 'f', position: 'final' },
    ],
    sentence: 'Fare fenerle zarfı buldu',
  },
  {
    letter: 'V',
    phase: 3,
    color: letterColors.V[0],
    emoji: '🏺',
    words: [
      { word: 'Vazo', emoji: '🏺', targetPhoneme: 'v', position: 'initial' },
      { word: 'Deve', emoji: '🐪', targetPhoneme: 'v', position: 'medial' },
      { word: 'Kov',  emoji: '🪣', targetPhoneme: 'v', position: 'final' },
    ],
    sentence: 'Deve kovadan vazoya su döktü',
  },
  {
    letter: 'S',
    phase: 3,
    color: letterColors.S[0],
    emoji: '⏰',
    words: [
      { word: 'Saat', emoji: '⏰', targetPhoneme: 's', position: 'initial' },
      { word: 'Masa', emoji: '🪑', targetPhoneme: 's', position: 'medial' },
      { word: 'Ses',  emoji: '🔊', targetPhoneme: 's', position: 'final' },
    ],
    sentence: 'Masadaki saatin sesi güzel',
  },
  {
    letter: 'Z',
    phase: 3,
    color: letterColors.Z[0],
    emoji: '🔔',
    words: [
      { word: 'Zil',    emoji: '🔔', targetPhoneme: 'z', position: 'initial' },
      { word: 'Yıldız', emoji: '⭐', targetPhoneme: 'z', position: 'final' },
      { word: 'Kız',    emoji: '👧', targetPhoneme: 'z', position: 'final' },
    ],
    sentence: 'Kız yıldıza baktı zil çaldı',
  },

  // ─── Phase 4: Palatal (4-5 yaş) ─────────────────────────────────────────
  {
    letter: 'Ş',
    phase: 4,
    color: letterColors['Ş'][0],
    emoji: '🎩',
    words: [
      { word: 'Şapka', emoji: '🎩', targetPhoneme: 'ş', position: 'initial' },
      { word: 'Kuş',   emoji: '🐦', targetPhoneme: 'ş', position: 'final' },
      { word: 'Kış',   emoji: '❄️', targetPhoneme: 'ş', position: 'final' },
    ],
    sentence: 'Kuş kışın şapka giydi',
  },
  {
    letter: 'Ç',
    phase: 4,
    color: letterColors['Ç'][0],
    emoji: '🌸',
    words: [
      { word: 'Çiçek', emoji: '🌸', targetPhoneme: 'ç', position: 'initial' },
      { word: 'Çanta', emoji: '👜', targetPhoneme: 'ç', position: 'initial' },
      { word: 'Güneş', emoji: '☀️', targetPhoneme: 'ç', position: 'final' },
    ],
    sentence: 'Çantada çiçek vardı',
  },
  {
    letter: 'Y',
    phase: 4,
    color: letterColors.Y[0],
    emoji: '🌙',
    words: [
      { word: 'Yıldız',  emoji: '⭐', targetPhoneme: 'y', position: 'initial' },
      { word: 'Yumurta', emoji: '🥚', targetPhoneme: 'y', position: 'initial' },
      { word: 'Ay',      emoji: '🌙', targetPhoneme: 'y', position: 'final' },
    ],
    sentence: 'Ay ışığında yıldız ve yumurta',
  },

  // ─── Phase 5: Liquids (5-6 yaş) ─────────────────────────────────────────
  {
    letter: 'L',
    phase: 5,
    color: letterColors.L[0],
    emoji: '🌷',
    words: [
      { word: 'Lale', emoji: '🌷', targetPhoneme: 'l', position: 'initial' },
      { word: 'Elma', emoji: '🍎', targetPhoneme: 'l', position: 'medial' },
      { word: 'Bal',  emoji: '🍯', targetPhoneme: 'l', position: 'final' },
    ],
    sentence: 'Balda lale kokusu vardı',
  },
  {
    letter: 'R',
    phase: 5,
    color: letterColors.R[0],
    emoji: '🎨',
    words: [
      { word: 'Resim', emoji: '🎨', targetPhoneme: 'r', position: 'initial' },
      { word: 'Araba', emoji: '🚗', targetPhoneme: 'r', position: 'medial' },
      { word: 'Şeker', emoji: '🍬', targetPhoneme: 'r', position: 'final' },
    ],
    sentence: 'Araba resmine şeker koyduk',
  },
];

export const PHASES: Record<number, { label: string; description: string; color: string }> = {
  1: { label: 'Aşama 1', description: 'Dudak sesleri (M, P, B, N)', color: colors.tangerine[500] },
  2: { label: 'Aşama 2', description: 'Damak sesleri (T, D, K, G)', color: colors.sky[500] },
  3: { label: 'Aşama 3', description: 'Sızıcı sesler (F, V, S, Z)', color: colors.mint[500] },
  4: { label: 'Aşama 4', description: 'Damak sesleri (Ş, Ç, Y)',    color: colors.violet[500] },
  5: { label: 'Aşama 5', description: 'Akıcı sesler (L, R)',         color: colors.golden[500] },
};

export function getLettersByPhase(phase: number): LetterExercise[] {
  return LETTER_EXERCISES.filter((l) => l.phase === phase);
}

export function getLetterExercise(letter: string): LetterExercise | undefined {
  return LETTER_EXERCISES.find((l) => l.letter === letter);
}

export function getLetterGradient(letter: string): [string, string] {
  return letterColors[letter] ?? [colors.tangerine[500], colors.tangerine[700]];
}

export function getStarsForScore(score: number): 1 | 2 | 3 {
  if (score >= 0.85) return 3;
  if (score >= 0.65) return 2;
  return 1;
}
