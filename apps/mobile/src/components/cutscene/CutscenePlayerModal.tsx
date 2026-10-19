import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Cutscene, CutscenePanel } from '../../types';
import { CompanionWidget } from '../companion';
import { colors, radius, spacing, typography } from '../../theme';

const { height: H } = Dimensions.get('window');

const SKIP_DELAY_MS = 2000;

// ─── Types ────────────────────────────────────────────────────────────────────

interface Props {
  visible: boolean;
  cutscene: Cutscene;
  onComplete: () => void;
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function ChevronRightIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 18l6-6-6-6"
        stroke={colors.white}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// ─── Panel dots ───────────────────────────────────────────────────────────────

function PanelDots({ total, current }: { total: number; current: number }) {
  return (
    <View style={styles.dotsRow}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[styles.dot, i === current ? styles.dotActive : styles.dotInactive]}
        />
      ))}
    </View>
  );
}

// ─── CutscenePlayerModal ──────────────────────────────────────────────────────

export function CutscenePlayerModal({ visible, cutscene, onComplete }: Props) {
  const [panelIndex, setPanelIndex] = useState(0);
  const [skipVisible, setSkipVisible] = useState(false);
  const [contentKey, setContentKey] = useState(0);

  // Background gradient fade between panels
  const bgOpacity = useSharedValue(1);
  const bgColorsRef = useRef<[string, string]>(cutscene.panels[0].backgroundColors);
  const [bgColors, setBgColors] = useState<[string, string]>(cutscene.panels[0].backgroundColors);

  const panel: CutscenePanel = cutscene.panels[panelIndex];
  const isLast = panelIndex === cutscene.panels.length - 1;

  // Reset state when modal opens
  useEffect(() => {
    if (visible) {
      setPanelIndex(0);
      setSkipVisible(false);
      setContentKey(0);
      setBgColors(cutscene.panels[0].backgroundColors);
      bgOpacity.value = 1;

      const timer = setTimeout(() => setSkipVisible(true), SKIP_DELAY_MS);
      return () => clearTimeout(timer);
    }
  }, [visible]);

  const advancePanel = useCallback(() => {
    if (isLast) {
      onComplete();
      return;
    }

    const nextIndex = panelIndex + 1;
    const nextPanel = cutscene.panels[nextIndex];

    // Cross-fade background to next gradient
    bgOpacity.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.ease) }, (done) => {
      'worklet';
      if (done) {
        runOnJS(setBgColors)(nextPanel.backgroundColors);
        runOnJS(setContentKey)((k: number) => k + 1);
        bgOpacity.value = withTiming(1, { duration: 300, easing: Easing.in(Easing.ease) });
      }
    });
    setPanelIndex(nextIndex);
  }, [panelIndex, isLast, onComplete, cutscene.panels]);

  const bgStyle = useAnimatedStyle(() => ({ opacity: bgOpacity.value }));

  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      transparent={false}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Animated background */}
      <Animated.View style={[StyleSheet.absoluteFill, bgStyle]}>
        <LinearGradient colors={bgColors} style={StyleSheet.absoluteFill} />
      </Animated.View>

      <TouchableWithoutFeedback onPress={advancePanel}>
        <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
          {/* ── Top bar ── */}
          <View style={styles.topBar}>
            <PanelDots total={cutscene.panels.length} current={panelIndex} />

            {skipVisible ? (
              <Animated.View entering={FadeIn.duration(300)}>
                <TouchableOpacity style={styles.skipBtn} onPress={onComplete} hitSlop={12}>
                  <Text style={styles.skipText}>Atla</Text>
                </TouchableOpacity>
              </Animated.View>
            ) : (
              <View style={styles.skipPlaceholder} />
            )}
          </View>

          {/* ── Scene content ── */}
          <Animated.View
            key={contentKey}
            entering={FadeInDown.duration(380).easing(Easing.out(Easing.back(1.2)))}
            exiting={FadeOut.duration(200)}
            style={styles.sceneArea}
          >
            {/* Decorative emoji */}
            <View style={styles.emojiContainer}>
              <Text style={styles.sceneEmoji}>{panel.sceneEmoji}</Text>
            </View>

            {/* Companion + speech bubble */}
            <CompanionWidget
              mood={panel.companionMood}
              message={panel.dialogue}
              size={130}
              animate
              bubbleMaxWidth={220}
              style={styles.companion}
            />
          </Animated.View>

          {/* ── Dialogue card ── */}
          <Animated.View
            key={`card-${contentKey}`}
            entering={FadeInDown.delay(120).duration(380).easing(Easing.out(Easing.ease))}
            style={styles.dialogueCard}
          >
            {panel.speakerName ? (
              <Text style={styles.speakerLabel}>{panel.speakerName}</Text>
            ) : null}
            <Text style={styles.dialogueText}>{panel.dialogue}</Text>

            {/* Tap hint / CTA */}
            <TouchableOpacity
              style={[styles.advanceBtn, isLast && styles.advanceBtnLast]}
              onPress={advancePanel}
              activeOpacity={0.85}
            >
              <Text style={styles.advanceBtnText}>
                {isLast ? 'Başla! 🚀' : 'Devam'}
              </Text>
              {!isLast && <ChevronRightIcon />}
            </TouchableOpacity>
          </Animated.View>
        </SafeAreaView>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'space-between',
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[6],
    paddingTop: spacing[3],
    paddingBottom: spacing[2],
  },

  dotsRow: {
    flexDirection: 'row',
    gap: spacing[2],
    alignItems: 'center',
  },
  dot: {
    borderRadius: radius.full,
  },
  dotActive: {
    width: 20,
    height: 8,
    backgroundColor: colors.white,
  },
  dotInactive: {
    width: 8,
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },

  skipBtn: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: radius.full,
  },
  skipText: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.sm,
    color: colors.white,
  },
  skipPlaceholder: {
    width: 60,
    height: 32,
  },

  sceneArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[6],
    gap: spacing[4],
  },

  emojiContainer: {
    width: 100,
    height: 100,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sceneEmoji: {
    fontSize: 54,
  },

  companion: {
    marginTop: spacing[2],
  },

  dialogueCard: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    marginHorizontal: spacing[5],
    marginBottom: spacing[8],
    borderRadius: radius['2xl'],
    padding: spacing[5],
    gap: spacing[3],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  speakerLabel: {
    fontFamily: typography.fonts.bold,
    fontSize: typography.sizes.xs,
    color: colors.tangerine[500],
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  dialogueText: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.base,
    color: colors.text,
    lineHeight: typography.sizes.base * 1.6,
  },

  advanceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[1],
    backgroundColor: colors.tangerine[500],
    borderRadius: radius.full,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[6],
    alignSelf: 'flex-end',
  },
  advanceBtnLast: {
    alignSelf: 'stretch',
    backgroundColor: colors.violet[500],
  },
  advanceBtnText: {
    fontFamily: typography.fonts.extraBold,
    fontSize: typography.sizes.base,
    color: colors.white,
  },
});
