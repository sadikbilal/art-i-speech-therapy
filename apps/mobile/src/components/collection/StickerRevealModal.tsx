import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Sticker, StickerRarity } from '../../types';
import { colors, typography, spacing, radius, shadows } from '../../theme';
import { Button } from '../ui/Button';

// ─── Rarity gradient config ───────────────────────────────────────────────────

const RARITY_GRADIENT: Record<StickerRarity, [string, string]> = {
  common:    [colors.neutral[100],  colors.neutral[200]],
  rare:      [colors.sky[100],      colors.sky[300]],
  epic:      [colors.violet[200],   colors.violet[400]],
  legendary: [colors.golden[200],   colors.golden[400]],
};

const RARITY_LABEL: Record<StickerRarity, string> = {
  common:    'Normal',
  rare:      'NADİR',
  epic:      'EPİK',
  legendary: 'EFSANE',
};

const RARITY_LABEL_COLOR: Record<StickerRarity, string> = {
  common:    colors.neutral[600],
  rare:      colors.sky[700],
  epic:      colors.violet[700],
  legendary: colors.golden[700],
};

// ─── Sparkle dots component ───────────────────────────────────────────────────

function SparkleRing({ size }: { size: number }) {
  const sparks = Array.from({ length: 8 }, (_, i) => i);
  return (
    <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      {sparks.map((i) => {
        const angle = (i / 8) * 2 * Math.PI;
        const r = size * 0.54;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        const sparkColors = [colors.golden[400], colors.tangerine[400], colors.violet[400]];
        const sparkColor = sparkColors[i % sparkColors.length];
        return (
          <View
            key={i}
            style={[
              styles.spark,
              {
                backgroundColor: sparkColor,
                transform: [
                  { translateX: x },
                  { translateY: y },
                  { rotate: `${angle + Math.PI / 2}rad` },
                ],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface Props {
  visible: boolean;
  stickers: Sticker[];
  onClose: () => void;
}

// ─── StickerRevealModal ───────────────────────────────────────────────────────

export function StickerRevealModal({ visible, stickers, onClose }: Props) {
  const [index, setIndex] = useState(0);
  const sticker = stickers[index] ?? null;

  const scale    = useSharedValue(0.3);
  const opacity  = useSharedValue(0);
  const rotate   = useSharedValue(-8);
  const ctaOpacity = useSharedValue(0);

  const animateIn = () => {
    opacity.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.ease) });
    scale.value = withSequence(
      withSpring(1.15, { damping: 7, stiffness: 200 }),
      withSpring(1,    { damping: 14, stiffness: 260 }),
    );
    rotate.value = withSpring(0, { damping: 10, stiffness: 180 });
    ctaOpacity.value = withDelay(400, withTiming(1, { duration: 260 }));
  };

  const animateOut = (cb: () => void) => {
    opacity.value    = withTiming(0, { duration: 160 });
    ctaOpacity.value = withTiming(0, { duration: 120 });
    scale.value      = withTiming(0.7, { duration: 160 });
    setTimeout(cb, 180);
  };

  useEffect(() => {
    if (visible) {
      setIndex(0);
      scale.value      = 0.3;
      opacity.value    = 0;
      rotate.value     = -8;
      ctaOpacity.value = 0;
      // Short delay so modal backdrop fades in first
      setTimeout(animateIn, 120);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, [visible]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { scale: scale.value },
      { rotate: `${rotate.value}deg` },
    ],
  }));

  const ctaStyle = useAnimatedStyle(() => ({ opacity: ctaOpacity.value }));

  const handleNext = () => {
    if (index < stickers.length - 1) {
      animateOut(() => {
        setIndex((i) => i + 1);
        scale.value      = 0.3;
        opacity.value    = 0;
        rotate.value     = -8;
        ctaOpacity.value = 0;
        animateIn();
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      });
    } else {
      onClose();
    }
  };

  if (!sticker) return null;

  const gradientColors = RARITY_GRADIENT[sticker.rarity];
  const isLast = index === stickers.length - 1;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Backdrop */}
        <Pressable style={StyleSheet.absoluteFill} onPress={handleNext}>
          <View style={styles.backdrop} />
        </Pressable>

        {/* Header label */}
        <View style={styles.headerWrap}>
          {stickers.length > 1 && (
            <Text style={styles.counter}>
              {index + 1} / {stickers.length}
            </Text>
          )}
          <Text style={styles.header}>🎁 Yeni Çıkartma!</Text>
        </View>

        {/* Animated card */}
        <Animated.View style={[styles.cardWrap, cardStyle]}>
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.card}
          >
            {/* Sparkle ring */}
            <SparkleRing size={160} />

            {/* Emoji */}
            <Text style={styles.emoji}>{sticker.emoji}</Text>

            {/* Rarity badge */}
            <View
              style={[
                styles.rarityBadge,
                { backgroundColor: 'rgba(255,255,255,0.7)' },
              ]}
            >
              <Text
                style={[
                  styles.rarityLabel,
                  { color: RARITY_LABEL_COLOR[sticker.rarity] },
                ]}
              >
                {RARITY_LABEL[sticker.rarity]}
              </Text>
            </View>
          </LinearGradient>

          {/* Info section */}
          <View style={styles.info}>
            <Text style={styles.name}>{sticker.name}</Text>
            <Text style={styles.description}>{sticker.description}</Text>
          </View>
        </Animated.View>

        {/* CTA button */}
        <Animated.View style={[styles.ctaWrap, ctaStyle]}>
          <Button
            title={isLast ? 'Harika! 🎉' : 'Sonraki →'}
            onPress={handleNext}
            size="lg"
            variant="primary"
            style={styles.cta}
          />
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[6],
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20, 10, 5, 0.82)',
  },
  headerWrap: {
    alignItems: 'center',
    marginBottom: spacing[6],
    gap: spacing[1],
  },
  header: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes['2xl'],
    color: colors.white,
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  counter: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.sm,
    color: 'rgba(255,255,255,0.6)',
  },
  cardWrap: {
    width: 240,
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    ...shadows.lg,
  },
  card: {
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 80,
    lineHeight: 96,
    zIndex: 1,
  },
  rarityBadge: {
    position: 'absolute',
    top: spacing[3],
    right: spacing[3],
    borderRadius: radius.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
  },
  rarityLabel: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes.xs,
    letterSpacing: 0.8,
  },
  info: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    gap: spacing[2],
    alignItems: 'center',
  },
  name: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes.xl,
    color: colors.text,
    textAlign: 'center',
  },
  description: {
    fontFamily: typography.fonts.medium,
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
  ctaWrap: {
    marginTop: spacing[7],
    width: '100%',
  },
  cta: {
    borderRadius: radius['2xl'],
  },
  spark: {
    position: 'absolute',
    width: 6,
    height: 14,
    borderRadius: radius.full,
    opacity: 0.8,
  },
});
