import React, { useEffect } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Path, Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { colors } from '../../theme';

interface MicButtonProps {
  isRecording: boolean;
  disabled?: boolean;
  onPress: () => void;
  size?: number;
}

export function MicButton({ isRecording, disabled, onPress, size = 80 }: MicButtonProps) {
  const pulseScale   = useSharedValue(1);
  const pulseOpacity = useSharedValue(0);
  const buttonScale  = useSharedValue(1);

  useEffect(() => {
    if (isRecording) {
      pulseOpacity.value = 0.5;
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.6, { duration: 800 }),
          withTiming(1, { duration: 0 }),
        ),
        -1,
        false,
      );
      buttonScale.value = withSpring(1.05, { damping: 10 });
    } else {
      pulseOpacity.value = 0;
      pulseScale.value = 1;
      buttonScale.value = withSpring(1);
    }
  }, [isRecording]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  const btnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handlePress = async () => {
    await Haptics.impactAsync(
      isRecording ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy,
    );
    onPress();
  };

  const bgColor = isRecording ? colors.coral[500] : colors.tangerine[500];
  const shadowColor = isRecording ? colors.coral[600] : colors.tangerine[600];

  return (
    <View style={styles.wrapper}>
      <Animated.View
        style={[
          styles.pulse,
          {
            width: size * 1.6,
            height: size * 1.6,
            borderRadius: (size * 1.6) / 2,
            backgroundColor: bgColor,
          },
          pulseStyle,
        ]}
        pointerEvents="none"
      />
      <Animated.View style={[btnStyle, { shadowColor, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 }]}>
        <Pressable
          onPress={handlePress}
          disabled={disabled}
          style={[
            styles.button,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: bgColor,
            },
            disabled && styles.disabled,
          ]}
        >
          {isRecording ? (
            <View style={[styles.stopIcon, { width: size * 0.3, height: size * 0.3 }]} />
          ) : (
            <Svg width={size * 0.42} height={size * 0.5} viewBox="0 0 24 28">
              <Path d="M12 2C9.24 2 7 4.24 7 7V14C7 16.76 9.24 19 12 19C14.76 19 17 16.76 17 14V7C17 4.24 14.76 2 12 2Z" fill="white" />
              <Path d="M5 14C5 17.87 8.13 21 12 21C15.87 21 19 17.87 19 14" stroke="white" strokeWidth="2" strokeLinecap="round" fill="none" />
              <Path d="M12 21V26" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <Path d="M8 26H16" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center' },
  pulse:   { position: 'absolute' },
  button:  { alignItems: 'center', justifyContent: 'center' },
  stopIcon: {
    borderRadius: 6,
    backgroundColor: colors.white,
  },
  disabled: { opacity: 0.4 },
});
