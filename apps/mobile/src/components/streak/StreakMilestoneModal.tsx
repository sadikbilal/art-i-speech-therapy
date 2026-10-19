import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { StreakMilestone } from '../../types';
import { MILESTONE_CONFIG } from '../../utils/dailyChallenge';
import { colors, typography, spacing, radius, shadows } from '../../theme';

interface Props {
  milestone: StreakMilestone | null;
  onClose: () => void;
}

export function StreakMilestoneModal({ milestone, onClose }: Props) {
  const scale = useSharedValue(0.6);
  const opacity = useSharedValue(0);
  const emojiScale = useSharedValue(0);

  useEffect(() => {
    if (milestone) {
      opacity.value = withTiming(1, { duration: 250, easing: Easing.out(Easing.ease) });
      scale.value = withSpring(1, { damping: 14, stiffness: 200 });
      emojiScale.value = withDelay(200, withSpring(1, { damping: 10, stiffness: 180 }));
    } else {
      opacity.value = 0;
      scale.value = 0.6;
      emojiScale.value = 0;
    }
  }, [milestone]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const emojiStyle = useAnimatedStyle(() => ({
    transform: [{ scale: emojiScale.value }],
  }));

  if (!milestone) return null;

  const cfg = MILESTONE_CONFIG[milestone];

  return (
    <Modal
      visible={milestone !== null}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View style={[styles.card, cardStyle]}>
          <Animated.Text style={[styles.emoji, emojiStyle]}>{cfg.emoji}</Animated.Text>

          <View style={styles.badge}>
            <Text style={styles.badgeText}>{cfg.badge}</Text>
          </View>

          <Text style={styles.title}>{cfg.title}</Text>
          <Text style={styles.subtitle}>{cfg.subtitle}</Text>

          <View style={styles.streakRow}>
            <Text style={styles.flameEmoji}>🔥</Text>
            <Text style={styles.streakCount}>{milestone}</Text>
            <Text style={styles.streakLabel}>gün seri!</Text>
          </View>

          <TouchableOpacity style={styles.btn} onPress={onClose} activeOpacity={0.85}>
            <Text style={styles.btnText}>Harika! 🎉</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[6],
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius['3xl'],
    padding: spacing[8],
    alignItems: 'center',
    gap: spacing[3],
    width: '100%',
    maxWidth: 340,
    ...shadows.lg,
  },
  emoji: {
    fontSize: 72,
    lineHeight: 84,
  },
  badge: {
    backgroundColor: colors.tangerine[50],
    borderRadius: radius.full,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[1],
    borderWidth: 1.5,
    borderColor: colors.tangerine[200],
  },
  badgeText: {
    fontFamily: typography.fonts.bold,
    fontSize: typography.sizes.xs,
    color: colors.tangerine[700],
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes['2xl'],
    color: colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: typography.fonts.medium,
    fontSize: typography.sizes.base,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    backgroundColor: colors.tangerine[50],
    borderRadius: radius.xl,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    marginTop: spacing[1],
  },
  flameEmoji: {
    fontSize: 24,
  },
  streakCount: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes['3xl'],
    color: colors.tangerine[600],
  },
  streakLabel: {
    fontFamily: typography.fonts.bold,
    fontSize: typography.sizes.lg,
    color: colors.tangerine[500],
  },
  btn: {
    backgroundColor: colors.tangerine[500],
    borderRadius: radius.xl,
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[4],
    marginTop: spacing[2],
    width: '100%',
    alignItems: 'center',
    ...shadows.tangerine,
  },
  btnText: {
    fontFamily: typography.fonts.extraBold,
    fontSize: typography.sizes.lg,
    color: colors.white,
  },
});
