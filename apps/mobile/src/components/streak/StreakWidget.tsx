import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { STREAK_MILESTONES, MILESTONE_CONFIG, getWeekActivity } from '../../utils/dailyChallenge';
import { StreakMilestone } from '../../types';
import { colors, typography, spacing, radius } from '../../theme';

// ─── Day labels (Mon→Sun, Turkish abbreviations) ──────────────────────────────

const DAY_LABELS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

// Today is index 0; compute weekday offsets
function getDayLabels(): string[] {
  const todayDow = new Date().getDay(); // 0=Sun … 6=Sat
  // Convert to Mon-first index
  const monFirst = (todayDow + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => {
    const idx = (monFirst - (6 - i) + 7) % 7;
    return DAY_LABELS[idx];
  });
}

// ─── Dot component ────────────────────────────────────────────────────────────

function Dot({ active, delay }: { active: boolean; delay: number }) {
  const scale = useSharedValue(0.6);

  useEffect(() => {
    scale.value = withDelay(delay, withSpring(1, { damping: 10, stiffness: 200 }));
  }, []);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View
      style={[
        styles.dot,
        active ? styles.dotActive : styles.dotInactive,
        style,
      ]}
    />
  );
}

// ─── Milestone badge ──────────────────────────────────────────────────────────

function MilestoneBadge({
  milestone,
  achieved,
}: {
  milestone: StreakMilestone;
  achieved: boolean;
}) {
  const cfg = MILESTONE_CONFIG[milestone];
  return (
    <View style={[styles.milestoneBadge, achieved && styles.milestoneBadgeActive]}>
      <Text style={[styles.milestoneEmoji, !achieved && styles.dim]}>{cfg.emoji}</Text>
      <Text style={[styles.milestoneNum, !achieved && styles.dim]}>{milestone}</Text>
    </View>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface StreakWidgetProps {
  streakDays: number;
  lastPlayedAt: number;
}

// ─── StreakWidget ─────────────────────────────────────────────────────────────

export function StreakWidget({ streakDays, lastPlayedAt }: StreakWidgetProps) {
  const activity = getWeekActivity(lastPlayedAt, streakDays);
  const dayLabels = getDayLabels();

  // The last element of the activity array is today (index 0 = today reversed)
  // activity[0] = today, activity[6] = 6 days ago; display order left=oldest
  const displayActivity = [...activity].reverse();
  const displayLabels = [...dayLabels].slice(-7);

  return (
    <LinearGradient
      colors={[colors.tangerine[500], colors.tangerine[700]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      {/* ── Streak count ── */}
      <View style={styles.topRow}>
        <View style={styles.countWrap}>
          <Text style={styles.flameEmoji}>🔥</Text>
          <View>
            <Text style={styles.countNum}>{streakDays}</Text>
            <Text style={styles.countLabel}>günlük seri</Text>
          </View>
        </View>

        {/* Milestone badges — show first 4 to avoid overflow on narrow screens */}
        <View style={styles.milestones}>
          {STREAK_MILESTONES.slice(0, 4).map((m) => (
            <MilestoneBadge key={m} milestone={m} achieved={streakDays >= m} />
          ))}
        </View>
      </View>

      {/* ── 7-day dots ── */}
      <View style={styles.weekRow}>
        {displayActivity.map((active, i) => (
          <View key={i} style={styles.dayCol}>
            <Dot active={active} delay={i * 40} />
            <Text style={styles.dayLabel}>{displayLabels[i]}</Text>
          </View>
        ))}
      </View>
    </LinearGradient>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    borderRadius: radius['2xl'],
    padding: spacing[5],
    gap: spacing[4],
  },

  // Top row
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  countWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  flameEmoji: {
    fontSize: 36,
    lineHeight: 44,
  },
  countNum: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes['3xl'],
    color: colors.white,
    lineHeight: 38,
  },
  countLabel: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.xs,
    color: 'rgba(255,255,255,0.8)',
  },

  // Milestones
  milestones: {
    flexDirection: 'row',
    gap: spacing[1],
  },
  milestoneBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.md,
    paddingHorizontal: spacing[1],
    paddingVertical: spacing[1],
    gap: 2,
    minWidth: 32,
  },
  milestoneBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  milestoneEmoji: {
    fontSize: 14,
    lineHeight: 18,
  },
  milestoneNum: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes['2xs'],
    color: colors.white,
  },
  dim: { opacity: 0.45 },

  // Week row
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayCol: {
    alignItems: 'center',
    gap: spacing[1],
    flex: 1,
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
  },
  dotActive: {
    backgroundColor: colors.white,
  },
  dotInactive: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  dayLabel: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes['2xs'],
    color: 'rgba(255,255,255,0.75)',
  },
});
