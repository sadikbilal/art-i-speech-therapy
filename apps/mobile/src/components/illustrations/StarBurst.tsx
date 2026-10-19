import React, { useEffect } from 'react';
import Svg, { Path, G } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withSequence,
  Easing,
} from 'react-native-reanimated';

interface StarProps {
  size?: number;
  filled?: boolean;
  color?: string;
  delay?: number;
  animate?: boolean;
}

export function AnimatedStar({ size = 32, filled = true, color = '#FFC800', delay = 0, animate = true }: StarProps) {
  const scale = useSharedValue(animate ? 0 : 1);
  const opacity = useSharedValue(animate ? 0 : 1);

  useEffect(() => {
    if (!animate) return;
    opacity.value = withDelay(delay, withTiming(1, { duration: 200 }));
    scale.value = withDelay(
      delay,
      withSequence(
        withSpring(1.3, { damping: 6, stiffness: 200 }),
        withSpring(1, { damping: 8 }),
      ),
    );
  }, [animate, delay]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  // 5-pointed star path in a 32×32 box
  const starPath = filled
    ? 'M16 2 L19.1 11.7 L29.5 11.7 L21.2 17.8 L24.3 27.5 L16 21.4 L7.7 27.5 L10.8 17.8 L2.5 11.7 L12.9 11.7 Z'
    : 'M16 2 L19.1 11.7 L29.5 11.7 L21.2 17.8 L24.3 27.5 L16 21.4 L7.7 27.5 L10.8 17.8 L2.5 11.7 L12.9 11.7 Z';

  return (
    <Animated.View style={animStyle}>
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Path
          d={starPath}
          fill={filled ? color : 'none'}
          stroke={color}
          strokeWidth={filled ? 0 : 1.5}
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}

interface BurstProps {
  count?: number;
  color?: string;
  size?: number;
  animate?: boolean;
}

export function StarBurst({ count = 3, color = '#FFC800', size = 32, animate = true }: BurstProps) {
  return (
    <Animated.View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
      {Array.from({ length: 3 }).map((_, i) => (
        <AnimatedStar
          key={i}
          size={i < count ? size : size * 0.85}
          filled={i < count}
          color={i < count ? color : '#D4C8C0'}
          delay={i * 180}
          animate={animate}
        />
      ))}
    </Animated.View>
  );
}
