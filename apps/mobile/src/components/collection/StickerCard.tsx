import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Sticker, StickerRarity } from '../../types';
import { colors, typography, spacing, radius, shadows } from '../../theme';

// ─── Rarity config ────────────────────────────────────────────────────────────

const RARITY_CONFIG: Record<
  StickerRarity,
  { label: string; bg: string; text: string; border: string }
> = {
  common: {
    label: 'Normal',
    bg: colors.neutral[100],
    text: colors.neutral[600],
    border: colors.neutral[200],
  },
  rare: {
    label: 'Nadir',
    bg: colors.sky[100],
    text: colors.sky[700],
    border: colors.sky[200],
  },
  epic: {
    label: 'Epik',
    bg: colors.violet[100],
    text: colors.violet[700],
    border: colors.violet[200],
  },
  legendary: {
    label: 'Efsane',
    bg: colors.golden[100],
    text: colors.golden[700],
    border: colors.golden[300],
  },
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface StickerCardProps {
  sticker: Sticker;
  collected: boolean;
  onPress?: () => void;
  /** Card width in dp — height is derived (square + label). Default 100 */
  size?: number;
}

// ─── StickerCard ──────────────────────────────────────────────────────────────

export function StickerCard({
  sticker,
  collected,
  onPress,
  size = 100,
}: StickerCardProps) {
  const rarity = RARITY_CONFIG[sticker.rarity];
  const emojiSize = size * 0.44;

  return (
    <Pressable
      onPress={collected ? onPress : undefined}
      style={({ pressed }) => [
        styles.card,
        { width: size, borderColor: collected ? rarity.border : colors.border },
        collected && pressed && { opacity: 0.82 },
        !collected && styles.locked,
      ]}
    >
      {/* Rarity stripe */}
      <View
        style={[
          styles.rarityStripe,
          { backgroundColor: collected ? rarity.bg : colors.neutral[100] },
        ]}
      />

      {/* Emoji area */}
      <View style={[styles.emojiArea, { height: size * 0.62 }]}>
        {collected ? (
          <Text style={{ fontSize: emojiSize, lineHeight: emojiSize * 1.2 }}>
            {sticker.emoji}
          </Text>
        ) : (
          <Text
            style={[styles.lockEmoji, { fontSize: emojiSize * 0.72 }]}
          >
            🔒
          </Text>
        )}
      </View>

      {/* Name */}
      <View style={styles.nameArea}>
        <Text
          numberOfLines={2}
          style={[
            styles.name,
            { fontSize: size < 90 ? typography.sizes['2xs'] : typography.sizes.xs },
            !collected && styles.nameLocked,
          ]}
        >
          {collected ? sticker.name : '???'}
        </Text>
      </View>

      {/* Rarity badge — only for collected */}
      {collected && (
        <View style={[styles.rarityBadge, { backgroundColor: rarity.bg }]}>
          <Text style={[styles.rarityText, { color: rarity.text }]}>
            {rarity.label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignItems: 'center',
    ...shadows.sm,
  },
  locked: {
    opacity: 0.55,
    backgroundColor: colors.surfaceVariant,
  },
  rarityStripe: {
    height: 4,
    width: '100%',
  },
  emojiArea: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing[1],
  },
  lockEmoji: {
    opacity: 0.5,
  },
  nameArea: {
    paddingHorizontal: spacing[1],
    paddingBottom: spacing[2],
    alignItems: 'center',
    minHeight: 32,
    justifyContent: 'center',
  },
  name: {
    fontFamily: typography.fonts.bold,
    color: colors.text,
    textAlign: 'center',
  },
  nameLocked: {
    color: colors.textMuted,
  },
  rarityBadge: {
    position: 'absolute',
    top: spacing[1] + 4,
    right: spacing[1],
    borderRadius: radius.full,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  rarityText: {
    fontFamily: typography.fonts.extraBold,
    fontSize: typography.sizes['2xs'],
    letterSpacing: 0.2,
  },
});
