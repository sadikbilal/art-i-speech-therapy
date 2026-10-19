import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { DailyChallenge } from '../../types';
import { colors, typography, spacing, radius, shadows } from '../../theme';

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  challenge: DailyChallenge;
  current: number;
  done: boolean;
}

// ─── Animated progress bar ────────────────────────────────────────────────────

function ProgressBar({
  current,
  target,
  done,
}: {
  current: number;
  target: number;
  done: boolean;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    const pct = target > 0 ? Math.min(current / target, 1) : 0;
    progress.value = withTiming(pct, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [current, target]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%` as any,
    backgroundColor: done ? colors.mint[500] : colors.tangerine[500],
  }));

  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, fillStyle]} />
    </View>
  );
}

// ─── DailyChallengeCard ───────────────────────────────────────────────────────

export function DailyChallengeCard({ challenge, current, done }: Props) {
  const scale = useSharedValue(0.95);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.ease) });
    scale.value = withSpring(1, { damping: 14, stiffness: 220 });
  }, []);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const label = done
    ? 'Tamamlandı! 🎉'
    : `${current} / ${challenge.targetCount}`;

  return (
    <Animated.View style={[styles.card, cardStyle]}>
      {/* Left: emoji */}
      <View style={[styles.emojiCircle, done && styles.emojiCircleDone]}>
        <Text style={styles.emoji}>{done ? '✅' : challenge.emoji}</Text>
      </View>

      {/* Center: info */}
      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text style={styles.badgeText}>Günlük Görev</Text>
          {done && <View style={styles.doneBadge}><Text style={styles.doneBadgeText}>✓</Text></View>}
        </View>
        <Text style={styles.title}>{challenge.title}</Text>
        <Text style={styles.description} numberOfLines={1}>
          {challenge.description}
        </Text>

        <View style={styles.progressRow}>
          <ProgressBar current={current} target={challenge.targetCount} done={done} />
          <Text style={[styles.progressLabel, done && styles.progressLabelDone]}>
            {label}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    padding: spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    borderWidth: 1.5,
    borderColor: colors.border,
    ...shadows.sm,
  },

  // Emoji circle
  emojiCircle: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.tangerine[50],
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  emojiCircleDone: {
    backgroundColor: colors.mint[50],
  },
  emoji: {
    fontSize: 28,
    lineHeight: 34,
  },

  // Info
  info: {
    flex: 1,
    gap: spacing[1],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  badgeText: {
    fontFamily: typography.fonts.bold,
    fontSize: typography.sizes['2xs'],
    color: colors.tangerine[600],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  doneBadge: {
    backgroundColor: colors.mint[100],
    borderRadius: radius.full,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBadgeText: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes['2xs'],
    color: colors.mint[700],
  },
  title: {
    fontFamily: typography.fonts.extraBold,
    fontSize: typography.sizes.md,
    color: colors.text,
  },
  description: {
    fontFamily: typography.fonts.medium,
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },

  // Progress
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginTop: spacing[1],
  },
  track: {
    flex: 1,
    height: 7,
    backgroundColor: colors.neutral[100],
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
  progressLabel: {
    fontFamily: typography.fonts.bold,
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    minWidth: 52,
    textAlign: 'right',
  },
  progressLabelDone: {
    color: colors.mint[600],
  },
});
