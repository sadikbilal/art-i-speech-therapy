import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ExerciseStackParamList } from '../../navigation/types';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { StarBurst } from '../../components/illustrations/StarBurst';
import { Button } from '../../components/ui/Button';
import { getLetterExercise, getLettersByPhase } from '../../utils/letters';
import { saveExerciseResult } from '../../services/firebase/firestore';
import { useAuthStore } from '../../store/authStore';
import { useChildStore } from '../../store/childStore';
import { getMouthAsset, getPhoneticFeedback } from '../../utils/phonemeAssets';
import { colors, typography, spacing, radius, shadows } from '../../theme';
import { VideoView, useVideoPlayer } from 'expo-video';

// ─── Fonem görselleştirme bileşeni ───────────────────────────────────────────
function PhonemeVisual({ letter, score }: { letter: string; score: number }) {
  const assetId = `mouth_${letter.toLowerCase()}_default`;
  const source = getMouthAsset(assetId);
  const feedbackText = getPhoneticFeedback(letter);
  const mood = score >= 0.72 ? 'happy' : score >= 0.45 ? 'thinking' : 'sad';

  const player = useVideoPlayer(source ? { uri: String(source) } : null, (p) => {
    if (source) { p.loop = true; p.muted = true; p.play(); }
  });

  return (
    <View style={pfStyles.container}>
      <Text style={pfStyles.sectionLabel}>Nasıl söylenir?</Text>
      <View style={pfStyles.row}>
        {source ? (
          <VideoView
            player={player}
            style={pfStyles.video}
            nativeControls={false}
            contentFit="contain"
            accessibilityLabel={`${letter} harfi ağız animasyonu`}
          />
        ) : (
          <MisiCat mood={mood} size={90} animate={false} />
        )}
        <View style={pfStyles.textBox}>
          <Text style={pfStyles.phonemeChar}>/{letter.toLowerCase()}/</Text>
          <Text style={pfStyles.feedback}>{feedbackText}</Text>
        </View>
      </View>
    </View>
  );
}

const pfStyles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius['2xl'],
    padding: spacing[4],
    gap: spacing[3],
  },
  sectionLabel: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  video: { width: 90, height: 90, borderRadius: radius.lg, backgroundColor: colors.neutral[100] },
  textBox: { flex: 1, gap: spacing[1] },
  phonemeChar: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes['2xl'],
    color: colors.tangerine[600],
  },
  feedback: {
    fontFamily: typography.fonts.medium,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: typography.sizes.sm * 1.6,
  },
});

const MAX_PHASE = 5;

function checkPhaseComplete(
  phase: number,
  letterProgress: { letter: string; stars: number }[],
): boolean {
  const letters = getLettersByPhase(phase);
  return letters.every((l) => {
    const prog = letterProgress.find((p) => p.letter === l.letter);
    return (prog?.stars ?? 0) >= 2;
  });
}

type Nav = StackNavigationProp<ExerciseStackParamList, 'Result'>;
type RouteP = RouteProp<ExerciseStackParamList, 'Result'>;

function RetryIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path d="M1 4v6h6M23 20v-6h-6" stroke={colors.textSecondary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15" stroke={colors.textSecondary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ResultScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteP>();
  const { score, stars, letter, childId, durationSec } = route.params;
  const { user } = useAuthStore();
  const { activeChild, fetchChildren, fetchLetterProgress, advancePhase } = useChildStore();
  const [saving, setSaving] = useState(true);
  const [phaseUp, setPhaseUp] = useState<number | null>(null); // new phase number if advanced

  const exercise    = getLetterExercise(letter);
  const scorePercent = Math.round(score * 100);
  const catMood     = stars === 3 ? 'celebrating' : stars === 2 ? 'happy' : 'thinking';
  const resultLabel = stars === 3 ? 'Mükemmel!' : stars === 2 ? 'Harika!' : 'İyi deneme!';

  const bgColors: [string, string] =
    stars === 3 ? [colors.tangerine[400], colors.tangerine[600]] :
    stars === 2 ? [colors.sky[400], colors.sky[600]] :
                  [colors.violet[400], colors.violet[600]];

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const scoreAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
      Animated.timing(scoreAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();

    saveExerciseResult({
      childId,
      letter,
      stage: 'full',
      targetText: letter,
      recognizedText: '',
      score,
      stars,
      phonemes: [],
      durationSec: durationSec ?? 0,
      completedAt: Date.now(),
    })
      .then(async () => {
        if (user) fetchChildren(user.uid);
        await fetchLetterProgress(childId);

        // Faz ilerleme kontrolü
        const currentPhase = activeChild?.currentPhase ?? 1;
        if (currentPhase < MAX_PHASE) {
          const progress = useChildStore.getState().letterProgress;
          if (checkPhaseComplete(currentPhase, progress)) {
            const nextPhase = currentPhase + 1;
            await advancePhase(childId, nextPhase);
            setPhaseUp(nextPhase);
          }
        }
      })
      .catch((err) => console.warn('[ResultScreen] save failed:', err))
      .finally(() => setSaving(false));
  }, []);

  const goHome     = () => navigation.getParent()?.goBack();
  const retry      = () => navigation.replace('ExerciseSession', { letter, childId });
  const nextLetter = () => navigation.replace('LetterSelect', { childId });

  // Kutlama overlay — faz atlandığında göster
  if (phaseUp !== null) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <LinearGradient colors={[colors.violet[400], colors.violet[600]]} style={styles.celebrationContainer}>
          <MisiCat mood="celebrating" size={140} animate />
          <Text style={styles.celebrationTitle}>Tebrikler! 🎉</Text>
          <Text style={styles.celebrationSub}>
            Aşama {phaseUp - 1}'i tamamladın!{'\n'}Aşama {phaseUp}'e geçtin!
          </Text>
          <StarBurst count={3} size={44} animate />
          <Button
            title="Devam Et"
            onPress={nextLetter}
            size="lg"
            variant="sky"
            style={{ marginTop: spacing[6], width: '80%' }}
          />
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <LinearGradient colors={bgColors} style={styles.top}>
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <MisiCat mood={catMood} size={130} animate />
        </Animated.View>
        <Text style={styles.resultTitle}>{resultLabel}</Text>
        <StarBurst count={stars} size={40} animate />
      </LinearGradient>

      <ScrollView
        style={styles.bottomScroll}
        contentContainerStyle={styles.bottom}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Animated.View style={[styles.scoreCircle, shadows.md, { opacity: scoreAnim, transform: [{ scale: scoreAnim }] }]}>
          <View style={[styles.scoreInner, { borderColor: bgColors[0] }]}>
            <Text style={[styles.scoreNum, { color: bgColors[0] }]}>{scorePercent}</Text>
            <Text style={[styles.scorePct, { color: bgColors[0] }]}>%</Text>
          </View>
          <Text style={styles.scoreLabel}>Başarı Oranı</Text>
        </Animated.View>

        {saving && <Text style={styles.savingText}>Kaydediliyor…</Text>}

        {/* Fonem görselleştirme */}
        <PhonemeVisual letter={letter} score={score} />

        {exercise && (
          <View style={styles.letterInfo}>
            <Text style={styles.letterEmoji}>{exercise.emoji}</Text>
            <Text style={[styles.letterChar, { color: exercise.color }]}>{exercise.letter}</Text>
            <Text style={styles.letterInfoText}>{exercise.letter} Harfi · Aşama {exercise.phase}</Text>
          </View>
        )}

        <View style={styles.actions}>
          {stars < 3 && (
            <TouchableOpacity style={styles.retryBtn} onPress={retry}>
              <RetryIcon />
              <Text style={styles.retryText}>Tekrar Dene</Text>
            </TouchableOpacity>
          )}
          <Button title={stars >= 2 ? 'Başka Harf Seç' : 'Devam Et'} onPress={nextLetter} size="lg" />
          <TouchableOpacity style={styles.homeLink} onPress={goHome}>
            <Text style={styles.homeLinkText}>Ana Sayfaya Dön</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  top: {
    paddingTop: spacing[8],
    paddingBottom: spacing[12],
    alignItems: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing[6],
  },
  resultTitle: {
    fontSize: typography.sizes['3xl'],
    fontFamily: typography.fonts.extraBold,
    color: colors.white,
    textAlign: 'center',
  },
  bottomScroll: {
    flex: 1,
    backgroundColor: colors.white,
    marginTop: -spacing[8],
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    ...shadows.lg,
  },
  bottom: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[10],
    paddingBottom: spacing[8],
    alignItems: 'center',
    gap: spacing[5],
  },
  scoreCircle: { alignItems: 'center', gap: spacing[2], marginTop: -spacing[14] },
  scoreInner: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: colors.white,
    borderWidth: 5,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingBottom: spacing[3],
  },
  scoreNum:   { fontFamily: typography.fonts.black, fontSize: typography.sizes['4xl'], lineHeight: typography.sizes['4xl'] * 1.1 },
  scorePct:   { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.xl, marginBottom: 2 },
  scoreLabel: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm, color: colors.textMuted },
  letterInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.xl,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
  },
  letterEmoji: { fontSize: 22 },
  letterChar:  { fontFamily: typography.fonts.black, fontSize: typography.sizes.xl },
  letterInfoText: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm, color: colors.textSecondary },
  actions: { width: '100%', gap: spacing[3] },
  retryBtn: {
    width: '100%',
    paddingVertical: spacing[4],
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing[2],
  },
  retryText:    { fontFamily: typography.fonts.bold, fontSize: typography.sizes.base, color: colors.textSecondary },
  homeLink:     { alignItems: 'center', paddingVertical: spacing[2] },
  homeLinkText: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm, color: colors.textMuted },
  savingText:   { fontFamily: typography.fonts.regular, fontSize: typography.sizes.xs, color: colors.textMuted },
  celebrationContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[5],
    paddingHorizontal: spacing[8],
  },
  celebrationTitle: {
    fontSize: typography.sizes['4xl'],
    fontFamily: typography.fonts.black,
    color: colors.white,
    textAlign: 'center',
  },
  celebrationSub: {
    fontSize: typography.sizes.lg,
    fontFamily: typography.fonts.semiBold,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    lineHeight: typography.sizes.lg * 1.6,
  },
});
