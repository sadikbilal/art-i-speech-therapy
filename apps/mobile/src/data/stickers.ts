import { Sticker } from '../types';

// ─── Static sticker catalog ───────────────────────────────────────────────────
// IDs referenced by ChapterNode.rewardStickerIds in Firestore.

export const STICKER_CATALOG: Sticker[] = [
  // ── Letter stickers ──────────────────────────────────────────────────────────
  {
    id: 'stk_letter_M',
    name: 'M Ustası',
    emoji: '🐾',
    description: '"M" sesini mükemmel söyledin!',
    rarity: 'common',
    category: 'harfler',
  },
  {
    id: 'stk_letter_P',
    name: 'P Sihirbazı',
    emoji: '🦋',
    description: '"P" sesinde süper başarı!',
    rarity: 'common',
    category: 'harfler',
  },
  {
    id: 'stk_letter_B',
    name: 'B Kahramanı',
    emoji: '🐝',
    description: '"B" sesini çok güzel söyledin!',
    rarity: 'common',
    category: 'harfler',
  },
  {
    id: 'stk_letter_N',
    name: 'N Yıldızı',
    emoji: '🌈',
    description: '"N" sesinde parlayan bir yıldızsın!',
    rarity: 'common',
    category: 'harfler',
  },
  {
    id: 'stk_letter_T',
    name: 'T Maceraperest',
    emoji: '🐢',
    description: '"T" sesiyle harika bir macera!',
    rarity: 'common',
    category: 'harfler',
  },
  {
    id: 'stk_letter_D',
    name: 'D Kaşifi',
    emoji: '🦕',
    description: '"D" sesini keşfettin!',
    rarity: 'common',
    category: 'harfler',
  },
  {
    id: 'stk_letter_K',
    name: 'K Çelebi',
    emoji: '🐦',
    description: '"K" sesinde çok iyisin!',
    rarity: 'common',
    category: 'harfler',
  },
  {
    id: 'stk_letter_G',
    name: 'G Çiçeği',
    emoji: '🌸',
    description: '"G" sesiyle çiçek gibi açtın!',
    rarity: 'common',
    category: 'harfler',
  },
  {
    id: 'stk_letter_F',
    name: 'F Tilkisi',
    emoji: '🦊',
    description: '"F" sesinde zekice başarı!',
    rarity: 'rare',
    category: 'harfler',
  },
  {
    id: 'stk_letter_V',
    name: 'V Aslanı',
    emoji: '🦁',
    description: '"V" sesiyle aslan gibi kükredin!',
    rarity: 'rare',
    category: 'harfler',
  },
  {
    id: 'stk_letter_S',
    name: 'S Dalgası',
    emoji: '🌊',
    description: '"S" sesi gibi akıp gittin!',
    rarity: 'rare',
    category: 'harfler',
  },
  {
    id: 'stk_letter_Z',
    name: 'Z Şimşeği',
    emoji: '⚡',
    description: '"Z" sesiyle çaktın!',
    rarity: 'rare',
    category: 'harfler',
  },
  {
    id: 'stk_letter_Ş',
    name: 'Ş Efsanesi',
    emoji: '🦄',
    description: '"Ş" sesini efsane gibi söyledin!',
    rarity: 'epic',
    category: 'harfler',
  },
  {
    id: 'stk_letter_Ç',
    name: 'Ç Yıldızı',
    emoji: '✨',
    description: '"Ç" sesinde parlak bir yıldız!',
    rarity: 'epic',
    category: 'harfler',
  },
  {
    id: 'stk_letter_Y',
    name: 'Y Gezgini',
    emoji: '🌙',
    description: '"Y" sesiyle ay kadar parlak!',
    rarity: 'rare',
    category: 'harfler',
  },
  {
    id: 'stk_letter_L',
    name: 'L Melodisi',
    emoji: '🎶',
    description: '"L" sesi müzik gibi akıyor!',
    rarity: 'common',
    category: 'harfler',
  },
  {
    id: 'stk_letter_R',
    name: 'R Kartalı',
    emoji: '🦅',
    description: '"R" sesiyle kartal gibi yükseldin!',
    rarity: 'epic',
    category: 'harfler',
  },

  // ── Adventure stickers ───────────────────────────────────────────────────────
  {
    id: 'stk_first_chapter',
    name: 'İlk Adım',
    emoji: '🗺️',
    description: 'İlk bölümünü tamamladın!',
    rarity: 'common',
    category: 'macera',
  },
  {
    id: 'stk_three_stars',
    name: 'Mükemmeliyetçi',
    emoji: '🏆',
    description: 'Bir bölümden 3 yıldız kazandın!',
    rarity: 'rare',
    category: 'macera',
  },
  {
    id: 'stk_level_5',
    name: 'Seviye 5 Kahraman',
    emoji: '🎯',
    description: '5. seviyeye ulaştın!',
    rarity: 'rare',
    category: 'macera',
  },
  {
    id: 'stk_arc_complete',
    name: 'Bölüm Şampiyonu',
    emoji: '🏰',
    description: 'Bir hikaye bölümünü bitirdin!',
    rarity: 'epic',
    category: 'macera',
  },
  {
    id: 'stk_all_arcs',
    name: 'Hikaye Efendisi',
    emoji: '👑',
    description: 'Tüm hikaye bölümlerini tamamladın!',
    rarity: 'legendary',
    category: 'macera',
  },
  {
    id: 'stk_10_chapters',
    name: 'Macera Sever',
    emoji: '⚔️',
    description: '10 bölümü tamamladın!',
    rarity: 'epic',
    category: 'macera',
  },

  // ── Animal stickers ──────────────────────────────────────────────────────────
  {
    id: 'stk_misi',
    name: "Misi'nin Dostu",
    emoji: '🐱',
    description: 'Misi seni çok seviyor!',
    rarity: 'rare',
    category: 'hayvanlar',
  },
  {
    id: 'stk_bunny',
    name: 'Tavşan Arkadaş',
    emoji: '🐰',
    description: 'Tüylü arkadaşını buldun!',
    rarity: 'common',
    category: 'hayvanlar',
  },
  {
    id: 'stk_duck',
    name: 'Ördek Maceraperest',
    emoji: '🦆',
    description: 'Ördekle birlikte maceraya atladın!',
    rarity: 'common',
    category: 'hayvanlar',
  },
  {
    id: 'stk_bear',
    name: 'Ayı Dostu',
    emoji: '🐻',
    description: 'Ayı seni arkadaş edindi!',
    rarity: 'rare',
    category: 'hayvanlar',
  },
  {
    id: 'stk_dragon',
    name: 'Ejderha Koruması',
    emoji: '🐉',
    description: 'Ejderha seni korumaya aldı!',
    rarity: 'epic',
    category: 'hayvanlar',
  },

  // ── Special stickers ─────────────────────────────────────────────────────────
  {
    id: 'stk_rainbow',
    name: 'Gökkuşağı',
    emoji: '🌈',
    description: 'Her rengi topladın!',
    rarity: 'legendary',
    category: 'özel',
  },
  {
    id: 'stk_speed',
    name: 'Hız Şampiyonu',
    emoji: '🚀',
    description: 'Süper hızla bitirdin!',
    rarity: 'epic',
    category: 'özel',
  },
  {
    id: 'stk_heart',
    name: 'Sevgi Dolu',
    emoji: '💖',
    description: 'Büyük bir sevgiyle öğreniyorsun!',
    rarity: 'rare',
    category: 'özel',
  },
];

// ─── Lookup helpers ──────────────────────────────────────────────────────────

export function getStickerById(id: string): Sticker | undefined {
  return STICKER_CATALOG.find((s) => s.id === id);
}

export function getStickersByIds(ids: string[]): Sticker[] {
  return ids.flatMap((id) => {
    const s = getStickerById(id);
    return s ? [s] : [];
  });
}

export function getStickersByCategory(
  category: Sticker['category'] | 'tümü',
): Sticker[] {
  if (category === 'tümü') return STICKER_CATALOG;
  return STICKER_CATALOG.filter((s) => s.category === category);
}

export const TOTAL_STICKERS = STICKER_CATALOG.length;
