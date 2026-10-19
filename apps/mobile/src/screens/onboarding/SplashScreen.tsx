import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, Ellipse } from 'react-native-svg';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { colors, typography, spacing } from '../../theme';

type Props = { navigation: StackNavigationProp<RootStackParamList, 'Splash'> };

const { width: W, height: H } = Dimensions.get('window');

export function SplashScreen({ navigation }: Props) {
  const catScale  = useSharedValue(0);
  const catOpacity = useSharedValue(0);
  const titleY    = useSharedValue(30);
  const titleOpacity = useSharedValue(0);
  const dotsOpacity  = useSharedValue(0);

  useEffect(() => {
    catOpacity.value  = withDelay(200, withTiming(1, { duration: 500 }));
    catScale.value    = withDelay(200, withSpring(1, { damping: 12, stiffness: 100 }));
    titleOpacity.value = withDelay(700, withTiming(1, { duration: 500 }));
    titleY.value       = withDelay(700, withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) }));
    dotsOpacity.value  = withDelay(1200, withTiming(1, { duration: 400 }));

    const timer = setTimeout(() => navigation.replace('Welcome'), 2800);
    return () => clearTimeout(timer);
  }, []);

  const catStyle   = useAnimatedStyle(() => ({ opacity: catOpacity.value, transform: [{ scale: catScale.value }] }));
  const titleStyle = useAnimatedStyle(() => ({ opacity: titleOpacity.value, transform: [{ translateY: titleY.value }] }));
  const dotsStyle  = useAnimatedStyle(() => ({ opacity: dotsOpacity.value }));

  return (
    <LinearGradient
      colors={[colors.tangerine[400], colors.tangerine[600], colors.golden[500]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.root}
    >
      {/* Decorative blobs */}
      <Svg style={StyleSheet.absoluteFill} width={W} height={H}>
        <Circle cx={W * 0.85} cy={H * 0.1} r="90" fill="rgba(255,255,255,0.08)" />
        <Circle cx={W * 0.1} cy={H * 0.3} r="60" fill="rgba(255,255,255,0.06)" />
        <Ellipse cx={W * 0.5} cy={H * 0.9} rx="140" ry="70" fill="rgba(255,255,255,0.07)" />
        <Circle cx={W * 0.75} cy={H * 0.75} r="40" fill="rgba(255,255,255,0.05)" />
      </Svg>

      <Animated.View style={[styles.catWrapper, catStyle]}>
        <MisiCat mood="celebrating" size={160} animate />
      </Animated.View>

      <Animated.View style={[styles.titleWrapper, titleStyle]}>
        <Text style={styles.title}>ART-İ</Text>
        <Text style={styles.subtitle}>Konuşmayı Keşfet!</Text>
        <Text style={styles.byline}>Misi ile birlikte</Text>
      </Animated.View>

      <Animated.View style={[styles.dots, dotsStyle]}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.dot, i === 0 && styles.dotActive]} />
        ))}
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  catWrapper: { marginBottom: spacing[6] },
  titleWrapper: { alignItems: 'center', gap: spacing[2] },
  title: {
    fontSize: typography.sizes['6xl'],
    fontFamily: typography.fonts.black,
    color: colors.white,
    letterSpacing: 6,
    textShadowColor: 'rgba(0,0,0,0.15)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 10,
  },
  subtitle: {
    fontSize: typography.sizes.xl,
    fontFamily: typography.fonts.bold,
    color: 'rgba(255,255,255,0.92)',
    letterSpacing: 0.5,
  },
  byline: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fonts.medium,
    color: 'rgba(255,255,255,0.7)',
  },
  dots: {
    flexDirection: 'row',
    gap: spacing[2],
    position: 'absolute',
    bottom: 60,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  dotActive: {
    width: 24,
    borderRadius: 4,
    backgroundColor: colors.white,
  },
});
