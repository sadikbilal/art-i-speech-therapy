import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { colors, radius, shadows, spacing } from '../../theme';
import { useSpringIn } from '../../utils/animations';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: number;
  animate?: boolean;
  delay?: number;
  variant?: 'default' | 'raised' | 'flat' | 'colored';
  accentColor?: string;
}

export function Card({
  children,
  style,
  padding = spacing[4],
  animate = false,
  delay = 0,
  variant = 'default',
  accentColor,
}: CardProps) {
  const animStyle = useSpringIn(delay);

  if (!animate) {
    return (
      <View
        style={[
          styles.base,
          variant === 'raised' && styles.raised,
          variant === 'flat' && styles.flat,
          accentColor && { borderLeftWidth: 4, borderLeftColor: accentColor },
          { padding },
          style,
        ]}
      >
        {children}
      </View>
    );
  }

  const content = (
    <View
      style={[
        styles.base,
        variant === 'raised' && styles.raised,
        variant === 'flat' && styles.flat,
        accentColor && { borderLeftWidth: 4, borderLeftColor: accentColor },
        { padding },
        style,
      ]}
    >
      {children}
    </View>
  );

  return <Animated.View style={animStyle}>{content}</Animated.View>;
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    ...shadows.sm,
  },
  raised: {
    ...shadows.md,
  },
  flat: {
    backgroundColor: colors.surfaceVariant,
    ...shadows.none,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
});
