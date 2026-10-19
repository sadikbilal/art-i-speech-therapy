import React from 'react';
import { Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle, Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing, radius, shadows } from '../../theme';
import { usePressScale } from '../../utils/animations';

export type ButtonVariant = 'primary' | 'sky' | 'mint' | 'violet' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  variant?: ButtonVariant;
  size?: Size;
  loading?: boolean;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}

const GRADIENTS: Record<ButtonVariant, [string, string] | null> = {
  primary: [colors.tangerine[400], colors.tangerine[600]],
  sky:     [colors.sky[400],       colors.sky[600]],
  mint:    [colors.mint[400],      colors.mint[600]],
  violet:  [colors.violet[400],    colors.violet[600]],
  danger:  [colors.coral[400],     colors.coral[600]],
  outline: null,
  ghost:   null,
};

const FLAT_BG: Partial<Record<ButtonVariant, string>> = {
  outline: 'transparent',
  ghost:   colors.tangerine[50],
};

const FLAT_BORDER: Partial<Record<ButtonVariant, string>> = {
  outline: colors.tangerine[400],
  ghost:   'transparent',
};

const FLAT_TEXT_COLOR: Partial<Record<ButtonVariant, string>> = {
  outline: colors.tangerine[600],
  ghost:   colors.tangerine[600],
};

const SHADOW_MAP: Record<ButtonVariant, object> = {
  primary: shadows.tangerine,
  sky:     shadows.sky,
  mint:    { shadowColor: colors.mint[600], shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.32, shadowRadius: 12, elevation: 6 },
  violet:  shadows.violet,
  outline: shadows.none,
  ghost:   shadows.none,
  danger:  { shadowColor: colors.coral[600], shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.30, shadowRadius: 12, elevation: 6 },
};

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  leftSlot,
  rightSlot,
  style,
  textStyle,
  fullWidth = true,
  disabled,
  onPress,
}: ButtonProps) {
  const { style: pressStyle, onPressIn, onPressOut } = usePressScale(0.96);
  const gradient = GRADIENTS[variant];
  const isFlat   = gradient === null;
  const textColor = isFlat ? (FLAT_TEXT_COLOR[variant] ?? colors.tangerine[600]) : colors.white;

  const sizeStyle   = SIZE_STYLES[size];
  const textSzStyle = TEXT_SIZE_STYLES[size];

  const innerContent = (
    <>
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {leftSlot}
          <Text style={[styles.text, textSzStyle, { color: textColor }, textStyle]}>{title}</Text>
          {rightSlot}
        </>
      )}
    </>
  );

  const handlePress = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  return (
    <Animated.View style={[fullWidth && { width: '100%' }, pressStyle, SHADOW_MAP[variant], style]}>
      <Pressable
        onPress={handlePress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={disabled || loading}
        style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }]}
        accessibilityRole="button"
        accessibilityLabel={title}
      >
        {gradient ? (
          <LinearGradient
            colors={gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.inner, sizeStyle, (disabled || loading) && styles.disabled]}
          >
            {innerContent}
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.inner,
              sizeStyle,
              {
                backgroundColor: FLAT_BG[variant] ?? 'transparent',
                borderWidth: FLAT_BORDER[variant] && FLAT_BORDER[variant] !== 'transparent' ? 2 : 0,
                borderColor: FLAT_BORDER[variant] ?? 'transparent',
              },
              (disabled || loading) && styles.disabled,
            ]}
          >
            {innerContent}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const SIZE_STYLES: Record<Size, ViewStyle> = {
  sm: { paddingVertical: spacing[2],     paddingHorizontal: spacing[4],  minHeight: 42, borderRadius: radius.lg },
  md: { paddingVertical: spacing[3] + 2, paddingHorizontal: spacing[6],  minHeight: 54, borderRadius: radius.xl },
  lg: { paddingVertical: spacing[4],     paddingHorizontal: spacing[8],  minHeight: 62, borderRadius: radius['2xl'] },
};

const TEXT_SIZE_STYLES: Record<Size, TextStyle> = {
  sm: { fontSize: typography.sizes.sm },
  md: { fontSize: typography.sizes.md },
  lg: { fontSize: typography.sizes.lg },
};

const styles = StyleSheet.create({
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    overflow: 'hidden',
  },
  disabled: { opacity: 0.5 },
  text: {
    fontFamily: typography.fonts.extraBold,
    letterSpacing: 0.3,
  },
});
