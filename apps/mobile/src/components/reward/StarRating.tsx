import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withSpring,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../../theme';

// ─── Single animated star ────────────────────────────────────────────────────

const STAR_PATH =
  'M16 2 L19.1 11.7 L29.5 11.7 L21.2 17.8 L24.3 27.5 L16 21.4 L7.7 27.5 L10.8 17.8 L2.5 11.7 L12.9 11.7 Z';

interface StarProps {
  filled: boolean;
  size: number;
  delay: number;
  animated: boolean;
}

function Star({ filled, size, delay, animated }: StarProps) {
  const scale   = useSharedValue(animated ? 0 : 1);
  const opacity = useSharedValue(animated ? 0 : 1);

  useEffect(() => {
    if (!animated) return;
    opacity.value = withDelay(delay, withTiming(1, { duration: 180 }));
    scale.value = withDelay(
      delay,
      withSequence(
        withSpring(1.35, { damping: 6, stiffness: 220 }),
        withSpring(1, { damping: 10 }),
      ),
    );
  }, [animated, delay]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const fill   = filled ? colors.golden[400] : 'transparent';
  const stroke = filled ? colors.golden[500] : colors.neutral[300];

  return (
    <Animated.View style={animStyle}>
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Path
          d={STAR_PATH}
          fill={fill}
          stroke={stroke}
          strokeWidth={filled ? 0 : 2}
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}

// ─── StarRating ───────────────────────────────────────────────────────────────

interface Props {
  stars: 0 | 1 | 2 | 3;
  size?: number;
  animated?: boolean;
  gap?: number;
  style?: ViewStyle;
}

export function StarRating({ stars, size = 36, animated = false, gap = 6, style }: Props) {
  return (
    <View style={[styles.row, { gap }, style]}>
      {([0, 1, 2] as const).map((i) => (
        <Star
          key={i}
          filled={i < stars}
          size={size}
          delay={i * 140}
          animated={animated}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
