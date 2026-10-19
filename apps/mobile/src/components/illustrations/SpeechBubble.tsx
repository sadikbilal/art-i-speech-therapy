import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing, radius, shadows } from '../../theme';

interface Props {
  text: string;
  variant?: 'top' | 'bottom' | 'left' | 'right';
  color?: string;
  textColor?: string;
  maxWidth?: number;
}

export function SpeechBubble({
  text,
  variant = 'bottom',
  color = colors.white,
  textColor = colors.text,
  maxWidth = 220,
}: Props) {
  return (
    <View style={styles.wrapper}>
      <View style={[styles.bubble, { backgroundColor: color, maxWidth }, shadows.md]}>
        <Text style={[styles.text, { color: textColor }]}>{text}</Text>
      </View>
      {variant === 'bottom' && (
        <View style={[styles.tailBottom, { borderTopColor: color }]} />
      )}
      {variant === 'top' && (
        <View style={[styles.tailTop, { borderBottomColor: color }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  bubble: {
    borderRadius: radius['2xl'],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  text: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.base,
    textAlign: 'center',
    lineHeight: typography.sizes.base * 1.5,
  },
  tailBottom: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  tailTop: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});
