import React, { useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withSpring,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { colors, typography, spacing, radius, shadows } from '../../theme';
import { CompanionWidget } from '../companion';
import { StarRating } from './StarRating';
import { RewardChip } from './RewardChip';
import { XpLevelBar } from './XpLevelBar';
import { Button } from '../ui/Button';
import { getStickersByIds } from '../../data/stickers';

// ─── Animated backdrop ───────────────────────────────────────────────────────

function Backdrop({ onPress }: { onPress: () => void }) {
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 250, easing: Easing.out(Easing.ease) });
  }, []);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Pressable onPress={onPress} style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.backdrop, style]} />
    </Pressable>
  );
}

// ─── Level-up banner ─────────────────────────────────────────────────────────

function LevelUpBanner({ newLevel }: { newLevel: number }) {
  const scale   = useSharedValue(0.7);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(700, withTiming(1, { duration: 300 }));
    scale.value = withDelay(
      700,
      withSequence(
        withSpring(1.12, { damping: 7, stiffness: 180 }),
        withSpring(1, { damping: 12 }),
      ),
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[styles.levelUpBanner, animStyle]}>
      <LinearGradient
        colors={[colors.violet[400], colors.violet[600]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.levelUpGradient}
      >
        <Text style={styles.levelUpEmoji}>🎉</Text>
        <View style={styles.levelUpText}>
          <Text style={styles.levelUpTitle}>Seviye Atladın!</Text>
          <Text style={styles.levelUpSub}>Seviye {newLevel}'e ulaştın</Text>
        </View>
        <View style={styles.levelUpBadge}>
          <Text style={styles.levelUpBadgeText}>{newLevel}</Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  visible: boolean;
  onClose: () => void;
  chapterTitle: string;
  stars: 0 | 1 | 2 | 3;
  coinsEarned: number;
  xpEarned: number;
  currentXp: number;
  currentLevel: number;
  leveledUp?: boolean;
  /** IDs of stickers earned this session (shown as preview strip) */
  newStickerIds?: string[];
}

// ─── Result label helpers ─────────────────────────────────────────────────────

const HEADER_CONFIG: Record<0 | 1 | 2 | 3, { title: string; subtitle: string; mood: 'celebrating' | 'happy' | 'sad'; companionMsg: string }> = {
  3: { title: 'Mükemmel!',    subtitle: '3 yıldız kazandın!',        mood: 'celebrating', companionMsg: 'Süpersin! 🎉' },
  2: { title: 'Harika!',      subtitle: '2 yıldız kazandın!',        mood: 'happy',       companionMsg: 'Harika iş! Devam et!' },
  1: { title: 'İyi Deneme!',  subtitle: '1 yıldız kazandın.',        mood: 'sad',         companionMsg: 'Güzel deneme! Bir daha!' },
  0: { title: 'Bölüm Bitti', subtitle: 'Tekrar deneyebilirsin!',     mood: 'sad',         companionMsg: 'Olabilir, tekrar dene!' },
};

const GRADIENT_CONFIG: Record<0 | 1 | 2 | 3, [string, string]> = {
  3: [colors.golden[300],    colors.tangerine[500]],
  2: [colors.sky[400],       colors.sky[600]],
  1: [colors.violet[400],    colors.violet[600]],
  0: [colors.neutral[300],   colors.neutral[500]],
};

// ─── RewardSummaryModal ───────────────────────────────────────────────────────

export function RewardSummaryModal({
  visible,
  onClose,
  chapterTitle,
  stars,
  coinsEarned,
  xpEarned,
  currentXp,
  currentLevel,
  leveledUp = false,
  newStickerIds = [],
}: Props) {
  const newStickers = getStickersByIds(newStickerIds);
  const slideY  = useSharedValue(60);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      slideY.value  = withDelay(100, withSpring(0, { damping: 18, stiffness: 130 }));
      opacity.value = withDelay(100, withTiming(1, { duration: 280 }));

      if (stars >= 2) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } else {
      slideY.value  = withTiming(60, { duration: 200, easing: Easing.in(Easing.ease) });
      opacity.value = withTiming(0, { duration: 180 });
    }
  }, [visible]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: slideY.value }],
  }));

  const { title, subtitle, mood, companionMsg } = HEADER_CONFIG[stars];
  const gradientColors = GRADIENT_CONFIG[stars];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Backdrop onPress={onClose} />

        <Animated.View style={[styles.card, cardStyle]}>
          {/* ── Header gradient ── */}
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.header}
          >
            <CompanionWidget mood={mood} message={companionMsg} size={90} animate bubbleMaxWidth={160} />
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>{title}</Text>
              <Text style={styles.chapterName}>{chapterTitle}</Text>
            </View>
          </LinearGradient>

          {/* ── Body ── */}
          <ScrollView
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
          >
            {/* Stars */}
            <View style={styles.starsRow}>
              <StarRating stars={stars} size={44} animated gap={10} />
              <Text style={styles.starsLabel}>{subtitle}</Text>
            </View>

            {/* Reward chips */}
            {(coinsEarned > 0 || xpEarned > 0) && (
              <View style={styles.chipsRow}>
                {coinsEarned > 0 && (
                  <RewardChip type="coin" value={coinsEarned} size="lg"
                    style={styles.chip} />
                )}
                {xpEarned > 0 && (
                  <RewardChip type="xp" value={xpEarned} size="lg"
                    style={styles.chip} />
                )}
              </View>
            )}

            {/* XP bar */}
            <View style={styles.xpSection}>
              <XpLevelBar xp={currentXp} level={currentLevel} animationDelay={500} />
            </View>

            {/* Level-up banner */}
            {leveledUp && <LevelUpBanner newLevel={currentLevel} />}

            {/* New sticker preview */}
            {newStickers.length > 0 && (
              <View style={styles.stickerPreview}>
                <Text style={styles.stickerPreviewLabel}>✨ Yeni Çıkartma!</Text>
                <View style={styles.stickerPreviewRow}>
                  {newStickers.map((s) => (
                    <View key={s.id} style={styles.stickerChip}>
                      <Text style={styles.stickerChipEmoji}>{s.emoji}</Text>
                      <Text style={styles.stickerChipName} numberOfLines={1}>
                        {s.name}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* CTA */}
            <Button
              title="Devam Et"
              onPress={onClose}
              size="lg"
              variant={stars === 3 ? 'primary' : stars === 2 ? 'sky' : 'violet'}
              style={styles.cta}
            />
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: spacing[6],
    paddingHorizontal: spacing[4],
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 20, 16, 0.65)',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius['3xl'],
    overflow: 'hidden',
    ...shadows.lg,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[5],
  },
  headerText: {
    flex: 1,
    gap: spacing[1],
  },
  headerTitle: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes['2xl'],
    color: colors.white,
  },
  chapterName: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.sm,
    color: 'rgba(255,255,255,0.85)',
  },

  // Body
  body: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[5],
    paddingBottom: spacing[6],
    gap: spacing[5],
  },

  // Stars
  starsRow: {
    alignItems: 'center',
    gap: spacing[3],
  },
  starsLabel: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
  },

  // Chips
  chipsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing[3],
    flexWrap: 'wrap',
  },
  chip: {
    alignSelf: 'auto',
  },

  // XP bar
  xpSection: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.xl,
    padding: spacing[4],
  },

  // Level-up banner
  levelUpBanner: {
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  levelUpGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
  },
  levelUpEmoji: { fontSize: 28 },
  levelUpText:  { flex: 1 },
  levelUpTitle: {
    fontFamily: typography.fonts.extraBold,
    fontSize: typography.sizes.md,
    color: colors.white,
  },
  levelUpSub: {
    fontFamily: typography.fonts.medium,
    fontSize: typography.sizes.xs,
    color: 'rgba(255,255,255,0.85)',
  },
  levelUpBadge: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelUpBadgeText: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes.lg,
    color: colors.white,
  },

  // CTA
  cta: { marginTop: spacing[2] },

  // Sticker preview
  stickerPreview: {
    backgroundColor: colors.violet[50],
    borderRadius: radius.xl,
    padding: spacing[4],
    gap: spacing[2],
    borderWidth: 1.5,
    borderColor: colors.violet[200],
  },
  stickerPreviewLabel: {
    fontFamily: typography.fonts.extraBold,
    fontSize: typography.sizes.sm,
    color: colors.violet[700],
    textAlign: 'center',
  },
  stickerPreviewRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    justifyContent: 'center',
  },
  stickerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    backgroundColor: colors.white,
    borderRadius: radius.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderWidth: 1,
    borderColor: colors.violet[200],
  },
  stickerChipEmoji: {
    fontSize: 18,
    lineHeight: 24,
  },
  stickerChipName: {
    fontFamily: typography.fonts.bold,
    fontSize: typography.sizes.xs,
    color: colors.text,
    maxWidth: 80,
  },
});
