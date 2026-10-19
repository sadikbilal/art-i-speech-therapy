// ─── Color Palette ──────────────────────────────────────────────────────────���

export const colors = {
  // Tangerine — primary CTA, energetic warmth
  tangerine: {
    50:  '#FFF3EC',
    100: '#FFE0C8',
    200: '#FFC49A',
    300: '#FFA06A',
    400: '#FF8042',
    500: '#FF6420',
    600: '#E04D0A',
    700: '#B83A00',
  },

  // Sky — calm, secondary, informational
  sky: {
    50:  '#EAF5FF',
    100: '#C8E7FF',
    200: '#96CFFF',
    300: '#5DB4FF',
    400: '#3A9FFF',
    500: '#1A8FEF',
    600: '#0A72CC',
    700: '#0055A0',
  },

  // Golden — rewards, stars, achievements
  golden: {
    50:  '#FFFBEA',
    100: '#FFF3C0',
    200: '#FFE882',
    300: '#FFD740',
    400: '#FFC800',
    500: '#F0A800',
    600: '#C88200',
    700: '#9E6000',
  },

  // Mint — success, correct, growth
  mint: {
    50:  '#E8FFF7',
    100: '#BDFCE5',
    200: '#80F5CA',
    300: '#3EEAAC',
    400: '#10D98E',
    500: '#00C276',
    600: '#009E60',
    700: '#007848',
  },

  // Violet — celebration, magical, achievement
  violet: {
    50:  '#F5F0FF',
    100: '#E6D9FF',
    200: '#CDB5FF',
    300: '#AE88FF',
    400: '#9264FF',
    500: '#7C3AED',
    600: '#6425D0',
    700: '#4C18AA',
  },

  // Coral — errors, warnings, attention
  coral: {
    50:  '#FFF0EE',
    100: '#FFD4CE',
    200: '#FFB0A5',
    300: '#FF8878',
    400: '#FF6050',
    500: '#EF3823',
    600: '#C82011',
    700: '#9E1008',
  },

  // Neutrals — warm-tinted grays
  neutral: {
    0:   '#FFFFFF',
    50:  '#FFF9F5',
    100: '#F5EDE6',
    200: '#E8DDD6',
    300: '#D4C8C0',
    400: '#B0A49C',
    500: '#8C807A',
    600: '#6B5F5A',
    700: '#4A3F3C',
    800: '#2D2420',
    900: '#1A1410',
  },

  // Semantic aliases
  background:     '#FFF9F5',
  surface:        '#FFFFFF',
  surfaceVariant: '#FAF4EF',
  card:           '#FFFCFA',
  border:         '#EDE0D8',
  borderStrong:   '#D4C8C0',

  text:           '#2D2420',
  textSecondary:  '#4A3F3C',
  textMuted:      '#8C807A',
  textOnColor:    '#FFFFFF',

  white: '#FFFFFF',
  black: '#1A1410',

  // Per-phase colors
  phase: ['#FF8042', '#3A9FFF', '#10D98E', '#9264FF', '#FFC800'] as string[],
};

// ─── Typography ──────────────────────────────────────────────────────────────

export const typography = {
  fonts: {
    regular:   'Nunito_400Regular',
    medium:    'Nunito_500Medium',
    semiBold:  'Nunito_600SemiBold',
    bold:      'Nunito_700Bold',
    extraBold: 'Nunito_800ExtraBold',
    black:     'Nunito_900Black',
  },
  sizes: {
    '2xs': 10,
    xs:    12,
    sm:    13,
    base:  15,
    md:    16,
    lg:    18,
    xl:    20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
    '5xl': 48,
    '6xl': 60,
  },
};

// ─── Spacing ─────────────────────────────────────────────────────────────────

export const spacing: Record<number, number> = {
  0:  0,
  1:  4,
  2:  8,
  3:  12,
  4:  16,
  5:  20,
  6:  24,
  7:  28,
  8:  32,
  9:  36,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
};

// ─── Border Radius ───────────────────────────────────────────────────────────

export const radius = {
  xs:   4,
  sm:   8,
  md:   12,
  lg:   16,
  xl:   20,
  '2xl': 28,
  '3xl': 36,
  full: 9999,
};

// ─── Shadows ─────────────────────────────────────────────────────────────────

export const shadows = {
  none: {},
  xs: {
    shadowColor: '#2D2420',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  sm: {
    shadowColor: '#2D2420',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#2D2420',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: '#2D2420',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 8,
  },
  tangerine: {
    shadowColor: '#FF6420',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  sky: {
    shadowColor: '#1A8FEF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 12,
    elevation: 6,
  },
  violet: {
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 12,
    elevation: 6,
  },
};

// ─── Letter gradient pairs ───────────────────────────────────────────────────

export const letterColors: Record<string, [string, string]> = {
  M: ['#FF8042', '#E04D0A'],
  P: ['#FF9A6C', '#FF6420'],
  B: ['#FFB347', '#F0A800'],
  N: ['#FFC857', '#C88200'],
  T: ['#3A9FFF', '#0A72CC'],
  D: ['#5DB4FF', '#1A8FEF'],
  K: ['#64B5F6', '#1976D2'],
  G: ['#81D4FA', '#0288D1'],
  F: ['#10D98E', '#009E60'],
  V: ['#3EEAAC', '#00C276'],
  S: ['#80F5CA', '#009E60'],
  Z: ['#4DB6AC', '#00796B'],
  Ş: ['#9264FF', '#6425D0'],
  Ç: ['#AE88FF', '#7C3AED'],
  Y: ['#CE93D8', '#8E24AA'],
  L: ['#FFD740', '#C88200'],
  R: ['#FFA726', '#E65100'],
};
