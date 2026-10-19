import { useEffect } from 'react';
import {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  Easing,
  interpolate,
  Extrapolation,
  SharedValue,
} from 'react-native-reanimated';

// ─── Entrance animations ─────────────────────────────────────────────────────

export function useSpringIn(delay = 0) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(delay, withSpring(1, { damping: 16, stiffness: 120 }));
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 1], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [24, 0], Extrapolation.CLAMP) },
      { scale: interpolate(progress.value, [0, 1], [0.92, 1], Extrapolation.CLAMP) },
    ],
  }));

  return style;
}

export function useFadeIn(delay = 0, duration = 400) {
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration }));
  }, []);

  return useAnimatedStyle(() => ({ opacity: opacity.value }));
}

export function useSlideIn(delay = 0, fromY = 40) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }),
    );
  }, []);

  return useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [fromY, 0], Extrapolation.CLAMP) },
    ],
  }));
}

// ─── Looping animations ──────────────────────────────────────────────────────

export function usePulse(intensity = 1.06, speed = 900) {
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(intensity, { duration: speed, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: speed, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, []);

  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
}

export function useFloat(amplitude = 6, speed = 1400) {
  const translateY = useSharedValue(0);

  useEffect(() => {
    translateY.value = withRepeat(
      withSequence(
        withTiming(-amplitude, { duration: speed, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: speed, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, []);

  return useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));
}

// ─── Feedback animations ─────────────────────────────────────────────────────

export function useShake() {
  const x = useSharedValue(0);

  const trigger = () => {
    x.value = withSequence(
      withTiming(-10, { duration: 60 }),
      withTiming(10, { duration: 60 }),
      withTiming(-8, { duration: 60 }),
      withTiming(8, { duration: 60 }),
      withTiming(0, { duration: 60 }),
    );
  };

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  return { style, trigger };
}

export function useBounce() {
  const scale = useSharedValue(1);

  const trigger = () => {
    scale.value = withSequence(
      withSpring(1.15, { damping: 4, stiffness: 300 }),
      withSpring(0.95),
      withSpring(1),
    );
  };

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return { style, trigger };
}

// ─── Press animation ─────────────────────────────────────────────────────────

export function usePressScale(activeScale = 0.95) {
  const scale = useSharedValue(1);

  const onPressIn = () => {
    scale.value = withSpring(activeScale, { damping: 15, stiffness: 300 });
  };

  const onPressOut = () => {
    scale.value = withSpring(1, { damping: 12, stiffness: 200 });
  };

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return { style, onPressIn, onPressOut };
}

// ─── Progress bar ────────────────────────────────────────────────────────────

export function useProgressWidth(target: number, total: number, delay = 200) {
  const width = useSharedValue(0);

  useEffect(() => {
    const pct = total > 0 ? target / total : 0;
    width.value = withDelay(delay, withTiming(pct, { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [target, total]);

  return useAnimatedStyle(() => ({
    width: `${width.value * 100}%` as any,
  }));
}
