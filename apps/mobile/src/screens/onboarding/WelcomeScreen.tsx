import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, FlatList, TouchableOpacity, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StackNavigationProp } from '@react-navigation/stack';
import Svg, { Path, Circle } from 'react-native-svg';
import { RootStackParamList } from '../../navigation/types';
import { Button } from '../../components/ui/Button';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { colors, typography, spacing, radius, shadows } from '../../theme';

type Props = { navigation: StackNavigationProp<RootStackParamList> };
const { width: W } = Dimensions.get('window');

// Simple SVG illustrations for each slide
function MicIllustration() {
  return (
    <Svg width={88} height={88} viewBox="0 0 88 88">
      <Circle cx="44" cy="44" r="44" fill="rgba(255,255,255,0.2)" />
      <Path d="M44 20 C37 20 32 25 32 32 L32 44 C32 51 37 56 44 56 C51 56 56 51 56 44 L56 32 C56 25 51 20 44 20Z" fill="white" />
      <Path d="M26 44 C26 55 34 64 44 64 C54 64 62 55 62 44" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Path d="M44 64 L44 72" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <Path d="M36 72 L52 72" stroke="white" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

function StarIllustration() {
  return (
    <Svg width={88} height={88} viewBox="0 0 88 88">
      <Circle cx="44" cy="44" r="44" fill="rgba(255,255,255,0.2)" />
      <Path d="M44 14 L50 34 L72 34 L55 47 L61 67 L44 54 L27 67 L33 47 L16 34 L38 34 Z" fill="white" />
    </Svg>
  );
}

const SLIDES = [
  {
    illustration: () => <MisiCat mood="happy" size={120} animate />,
    bgColors: [colors.tangerine[400], colors.tangerine[600]] as [string, string],
    title: 'Merhaba! Ben Misi!',
    description: 'Seninle birlikte harfleri ve kelimeleri doğru söylemeyi öğreneceğiz. Hazır mısın?',
    badge: 'Arkadaşın',
  },
  {
    illustration: () => <MicIllustration />,
    bgColors: [colors.sky[400], colors.sky[600]] as [string, string],
    title: 'Konuş ve Keşfet!',
    description: 'Mikrofona kelimeyi söyle, sana anında geri bildirim vereyim. Harfleri nasıl çıkarman gerektiğini göstereceğim!',
    badge: 'Eğlenceli',
  },
  {
    illustration: () => <StarIllustration />,
    bgColors: [colors.mint[400], colors.mint[600]] as [string, string],
    title: 'Yıldızlar Kazan!',
    description: 'Her doğru telaffuz sana yıldız kazandırır. Ebeveynlerin de ilerlemenizi takip edebilir!',
    badge: 'Ödüller',
  },
];

export function WelcomeScreen({ navigation }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const goNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    } else {
      navigation.navigate('Auth', { screen: 'Login' });
    }
  };

  return (
    <View style={styles.root}>
      <Animated.FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(_, i) => String(i)}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false },
        )}
        onMomentumScrollEnd={(e) => {
          setActiveIndex(Math.round(e.nativeEvent.contentOffset.x / W));
        }}
        renderItem={({ item }) => (
          <LinearGradient colors={item.bgColors} style={styles.slide}>
            <TouchableOpacity
              style={styles.skipBtn}
              onPress={() => navigation.navigate('Auth', { screen: 'Login' })}
            >
              <Text style={styles.skipText}>Geç</Text>
            </TouchableOpacity>

            <View style={styles.illustrationCircle}>
              {item.illustration()}
            </View>

            <View style={styles.badgeRow}>
              <View style={styles.badgePill}>
                <Text style={styles.badgeText}>{item.badge}</Text>
              </View>
            </View>

            <View style={styles.textContent}>
              <Text style={styles.slideTitle}>{item.title}</Text>
              <Text style={styles.slideDesc}>{item.description}</Text>
            </View>
          </LinearGradient>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => {
            const dotWidth = scrollX.interpolate({
              inputRange: [(i - 1) * W, i * W, (i + 1) * W],
              outputRange: [8, 28, 8],
              extrapolate: 'clamp',
            });
            const opacity = scrollX.interpolate({
              inputRange: [(i - 1) * W, i * W, (i + 1) * W],
              outputRange: [0.35, 1, 0.35],
              extrapolate: 'clamp',
            });
            return (
              <Animated.View
                key={i}
                style={[styles.dot, { width: dotWidth, opacity }]}
              />
            );
          })}
        </View>
        <Button
          title={activeIndex === SLIDES.length - 1 ? 'Hadi Başlayalım!' : 'İleri'}
          onPress={goNext}
          size="lg"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  slide: {
    width: W,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[8],
    gap: spacing[5],
    paddingBottom: 170,
  },
  skipBtn: {
    position: 'absolute',
    top: 56,
    right: spacing[6],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: radius.full,
  },
  skipText: { color: colors.white, fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm },
  illustrationCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  badgeRow: { alignItems: 'center' },
  badgePill: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  badgeText: { color: colors.white, fontFamily: typography.fonts.bold, fontSize: typography.sizes.sm },
  textContent: { alignItems: 'center', gap: spacing[3] },
  slideTitle: {
    fontSize: typography.sizes['3xl'],
    fontFamily: typography.fonts.extraBold,
    color: colors.white,
    textAlign: 'center',
  },
  slideDesc: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fonts.medium,
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    lineHeight: typography.sizes.base * 1.7,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.white,
    paddingHorizontal: spacing[6],
    paddingTop: spacing[5],
    paddingBottom: spacing[8],
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    gap: spacing[4],
    ...shadows.lg,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing[2] },
  dot: { height: 8, borderRadius: 4, backgroundColor: colors.tangerine[500] },
});
