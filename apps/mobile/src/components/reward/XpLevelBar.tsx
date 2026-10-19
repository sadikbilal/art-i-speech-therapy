import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, typography, spacing, radius } from '../../theme';
import { ProgressBar } from '../ui/ProgressBar';

// ─── XP threshold helpers ────────────────────────────────────────────────────
// Level n needs n*100 XP to advance.
// Cumulative XP to reach level n = 100 * n*(n-1)/2

function xpFloor(level: number): number {
  return 100 * (level * (level - 1)) / 2;
}

function xpForLevel(level: number): number {
  return level * 100;
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  xp: number;
  level: number;
  compact?: boolean;
  style?: ViewStyle;
  animationDelay?: number;
}

export function XpLevelBar({
  xp,
  level,
  compact = false,
  style,
  animationDelay = 300,
}: Props) {
  const floor    = xpFloor(level);
  const levelXp  = xpForLevel(level);
  const progress = Math.max(0, xp - floor);

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.badge, compact && styles.badgeCompact]}>
        <Text style={[styles.badgeText, compact && styles.badgeTextCompact]}>
          {level}
        </Text>
      </View>

      <View style={styles.barArea}>
        {!compact && (
          <View style={styles.labelRow}>
            <Text style={styles.levelLabel}>Seviye {level}</Text>
            <Text style={styles.xpLabel}>
              {progress.toLocaleString('tr-TR')} / {levelXp.toLocaleString('tr-TR')} XP
            </Text>
          </View>
        )}
        <ProgressBar
          value={progress}
          total={levelXp}
          color={colors.violet[500]}
          trackColor={colors.violet[100]}
          height={compact ? 6 : 10}
          delay={animationDelay}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.violet[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCompact: {
    width: 28,
    height: 28,
  },
  badgeText: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes.lg,
    color: colors.white,
  },
  badgeTextCompact: {
    fontSize: typography.sizes.xs,
  },
  barArea: {
    flex: 1,
    gap: spacing[1],
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  levelLabel: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  xpLabel: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },
});
