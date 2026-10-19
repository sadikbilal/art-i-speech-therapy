import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { colors, radius } from '../../theme';
import { useProgressWidth } from '../../utils/animations';

interface Props {
  value: number;
  total: number;
  color?: string;
  trackColor?: string;
  height?: number;
  style?: ViewStyle;
  delay?: number;
}

export function ProgressBar({
  value,
  total,
  color = colors.tangerine[500],
  trackColor = colors.neutral[100],
  height = 10,
  style,
  delay = 0,
}: Props) {
  const fillStyle = useProgressWidth(value, total, delay);

  return (
    <View style={[styles.track, { backgroundColor: trackColor, height, borderRadius: height }, style]}>
      <Animated.View
        style={[
          styles.fill,
          { backgroundColor: color, height, borderRadius: height },
          fillStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    minWidth: 8,
  },
});
