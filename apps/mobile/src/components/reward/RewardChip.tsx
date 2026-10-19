import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { colors, typography, spacing, radius } from '../../theme';

// ─── Inline icon components (avoid lucide bundle overhead) ──────────────────

function CoinIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" fill={color} opacity={0.25} />
      <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
      <Path
        d="M12 6v1m0 10v1M9 9.5C9 8.12 10.34 7 12 7s3 1.12 3 2.5c0 1.26-.96 2.31-2.25 2.47L12 12v2m0 0h-1m1 0h1"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function ZapIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M13 2L4.09 12.96A1 1 0 005 14.5h6.5L10 22l9.91-10.96A1 1 0 0019 9.5H12.5L13 2z"
        fill={color}
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function FlameIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2c0 0 4.5 4.5 4.5 9a4.5 4.5 0 01-9 0C7.5 7.5 12 2 12 2z"
        fill={color}
        opacity={0.3}
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M12 22c-2.21 0-4-1.57-4-3.5 0-1.5 1-2.5 2-3 0 1 .5 2 2 2s2-1 2-2c1 .5 2 1.5 2 3 0 1.93-1.79 3.5-4 3.5z"
        fill={color}
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

export type RewardChipType = 'coin' | 'xp' | 'streak';

interface Config {
  IconComponent: React.FC<{ size: number; color: string }>;
  bg: string;
  text: string;
}

const CHIP_CONFIG: Record<RewardChipType, Config> = {
  coin:   { IconComponent: CoinIcon,  bg: colors.golden[100],    text: colors.golden[700] },
  xp:     { IconComponent: ZapIcon,   bg: colors.violet[100],    text: colors.violet[700] },
  streak: { IconComponent: FlameIcon, bg: colors.tangerine[100], text: colors.tangerine[700] },
};

const SIZE_MAP = {
  sm: { iconSize: 14, fontSize: typography.sizes['2xs'], px: spacing[2],     py: 3  },
  md: { iconSize: 18, fontSize: typography.sizes.sm,    px: spacing[3],     py: spacing[2] },
  lg: { iconSize: 22, fontSize: typography.sizes.lg,    px: spacing[4],     py: spacing[3] },
};

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  type: RewardChipType;
  value: number;
  gain?: number;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

export function RewardChip({ type, value, gain, size = 'md', style }: Props) {
  const { IconComponent, bg, text } = CHIP_CONFIG[type];
  const { iconSize, fontSize, px, py } = SIZE_MAP[size];

  return (
    <View
      style={[
        styles.chip,
        { backgroundColor: bg, paddingHorizontal: px, paddingVertical: py },
        style,
      ]}
    >
      <IconComponent size={iconSize} color={text} />
      <Text style={[styles.value, { color: text, fontSize }]}>
        {value.toLocaleString('tr-TR')}
      </Text>
      {gain != null && gain > 0 && (
        <Text style={[styles.gain, { fontSize: fontSize - 1 }]}>+{gain}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  value: {
    fontFamily: typography.fonts.extraBold,
    letterSpacing: -0.3,
  },
  gain: {
    fontFamily: typography.fonts.bold,
    color: colors.mint[600],
  },
});
