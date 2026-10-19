import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, typography, spacing, radius } from '../../theme';

type Tone = 'tangerine' | 'sky' | 'mint' | 'golden' | 'violet' | 'coral' | 'neutral';

interface Props {
  label: string;
  tone?: Tone;
  size?: 'sm' | 'md';
  style?: ViewStyle;
  dot?: boolean;
  textColor?: string;
}

const TONE_STYLES: Record<Tone, { bg: string; text: string }> = {
  tangerine: { bg: colors.tangerine[100], text: colors.tangerine[700] },
  sky:       { bg: colors.sky[100],       text: colors.sky[700] },
  mint:      { bg: colors.mint[100],      text: colors.mint[700] },
  golden:    { bg: colors.golden[100],    text: colors.golden[700] },
  violet:    { bg: colors.violet[100],    text: colors.violet[700] },
  coral:     { bg: colors.coral[100],     text: colors.coral[700] },
  neutral:   { bg: colors.neutral[100],   text: colors.neutral[700] },
};

export function Badge({ label, tone = 'tangerine', size = 'md', style, dot = false, textColor }: Props) {
  const { bg, text } = TONE_STYLES[tone];
  const resolvedText = textColor ?? text;

  return (
    <View style={[styles.base, styles[size], { backgroundColor: bg }, style]}>
      {dot && <View style={[styles.dot, { backgroundColor: resolvedText }]} />}
      <Text style={[styles.label, size === 'sm' && styles.labelSm, { color: resolvedText }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    alignSelf: 'flex-start',
    borderRadius: radius.full,
  },
  md: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
  },
  sm: {
    paddingHorizontal: spacing[2],
    paddingVertical: 3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontFamily: typography.fonts.bold,
    fontSize: typography.sizes.xs,
    letterSpacing: 0.4,
  },
  labelSm: {
    fontSize: typography.sizes['2xs'],
  },
});
