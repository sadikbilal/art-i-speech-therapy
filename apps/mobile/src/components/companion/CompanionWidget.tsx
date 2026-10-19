import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { MisiCat, CatMood } from '../illustrations/MisiCat';
import { SpeechBubble } from '../illustrations/SpeechBubble';
import { getCompanionMessage } from './companionMessages';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CompanionWidgetProps {
  /** Mood drives MisiCat expression and auto-message selection. */
  mood?: CatMood;
  /** Explicit message — overrides autoMessage if provided. */
  message?: string;
  /** Pick a random contextual message when mood changes (default true). */
  autoMessage?: boolean;
  /** MisiCat render size in dp (default 100). */
  size?: number;
  /** Enable MisiCat idle/mood animations (default true). */
  animate?: boolean;
  /** Maximum width for the speech bubble in dp (default 200). */
  bubbleMaxWidth?: number;
  style?: StyleProp<ViewStyle>;
}

// ─── CompanionWidget ──────────────────────────────────────────────────────────

export function CompanionWidget({
  mood = 'idle',
  message,
  autoMessage = true,
  size = 100,
  animate = true,
  bubbleMaxWidth = 200,
  style,
}: CompanionWidgetProps) {
  const resolveMsg = (): string | null =>
    message ?? (autoMessage ? getCompanionMessage(mood) : null);

  const [displayMsg, setDisplayMsg] = useState<string | null>(resolveMsg);

  const opacity     = useSharedValue(0);
  const translateY  = useSharedValue(8);
  const isFirstRef  = useRef(true);

  // Called from JS thread after fade-out completes — updates message then fades back in
  const applyNewMsg = useCallback((msg: string | null) => {
    setDisplayMsg(msg);
    translateY.value = 8;
    opacity.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.ease) });
    translateY.value = withSpring(0, { damping: 14, stiffness: 240 });
  }, []);

  useEffect(() => {
    if (isFirstRef.current) {
      isFirstRef.current = false;
      // Initial pop-in: spring from slightly below
      const msg = resolveMsg();
      setDisplayMsg(msg);
      opacity.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.ease) });
      translateY.value = withSpring(0, { damping: 12, stiffness: 200 });
      return;
    }

    // Mood / message changed: fade old bubble out, swap text, fade new bubble in
    const newMsg = resolveMsg();
    opacity.value = withTiming(0, { duration: 150, easing: Easing.in(Easing.ease) }, (done) => {
      'worklet';
      if (done) runOnJS(applyNewMsg)(newMsg);
    });
    translateY.value = withTiming(-4, { duration: 150 });
  }, [mood, message]);

  const bubbleStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <View style={[styles.container, style]}>
      {displayMsg ? (
        <Animated.View style={[styles.bubbleWrap, bubbleStyle]}>
          <SpeechBubble
            text={displayMsg}
            variant="bottom"
            maxWidth={bubbleMaxWidth}
          />
        </Animated.View>
      ) : null}
      <MisiCat mood={mood} size={size} animate={animate} />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  bubbleWrap: {
    marginBottom: 2,
  },
});
