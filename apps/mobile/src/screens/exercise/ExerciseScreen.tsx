import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';
import { ExerciseStackParamList } from '../../navigation/types';
import { CatMood } from '../../components/illustrations/MisiCat';
import { CompanionWidget } from '../../components/companion';
import { MicButton } from '../../components/exercise/MicButton';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Button } from '../../components/ui/Button';
import { useAudio } from '../../hooks/useAudio';
import { getLetterExercise, getStarsForScore } from '../../utils/letters';
import { analyzeExercise, ApiConfigError, ApiNetworkError, isStubMode } from '../../services/api/analyze';
import { colors, typography, spacing, radius, shadows } from '../../theme';
import { WordExercise } from '../../types';

type Nav = StackNavigationProp<ExerciseStackParamList, 'ExerciseSession'>;
type RouteP  = RouteProp<ExerciseStackParamList, 'ExerciseSession'>;
type StageResult = { score: number; label: 'correct' | 'ambiguous' | 'incorrect' } | null;

function CloseIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path d="M18 6L6 18M6 6l12 12" stroke={colors.textSecondary} strokeWidth="2.5" strokeLinecap="round" />
    </Svg>
  );
}

function ChevronRightIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M9 18l6-6-6-6" stroke={colors.white} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ExerciseScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteP>();
  const { letter, childId, chapterId, nextChapterId } = route.params;

  const exercise = getLetterExercise(letter);
  const stages: (WordExercise | 'sentence')[] = exercise ? [...exercise.words, 'sentence'] : [];
  const totalStages = stages.length;

  const [stageIndex, setStageIndex]   = useState(0);
  const [stageResult, setStageResult] = useState<StageResult>(null);
  const [apiError, setApiError]       = useState<string | null>(null);
  const [isSlow, setIsSlow]           = useState(false);
  const [catMood, setCatMood]         = useState<CatMood>('idle');
  const [scores, setScores]           = useState<number[]>([]);
  const startedAt = useRef(Date.now());

  const audio = useAudio();
  const currentStage = stages[stageIndex];
  const isWordStage  = currentStage !== 'sentence';
  const targetText   = isWordStage ? (currentStage as WordExercise).word : (exercise?.sentence ?? '');
  const currentEmoji = isWordStage ? (currentStage as WordExercise).emoji : null;
  const isLastStage  = stageIndex === totalStages - 1;

  const handleMicPress = useCallback(async () => {
    if (audio.isRecording) {
      const uri = await audio.stopRecording();
      if (!uri) return;
      audio.setStatus('processing');
      setCatMood('thinking');
      setApiError(null);
      setIsSlow(false);
      try {
        const result = await analyzeExercise(uri, targetText, '4-6', {
          onSlow: () => setIsSlow(true),
        });
        const avg = result.pronunciation.units.reduce((s: number, u: any) => s + u.score, 0) / Math.max(result.pronunciation.units.length, 1);
        const label: 'correct' | 'ambiguous' | 'incorrect' = avg >= 0.72 ? 'correct' : avg >= 0.45 ? 'ambiguous' : 'incorrect';
        setStageResult({ score: avg, label });
        setScores((p) => [...p, avg]);
        setCatMood(label === 'correct' ? 'celebrating' : label === 'ambiguous' ? 'happy' : 'sad');
        audio.setStatus('done');
        setIsSlow(false);
      } catch (err: unknown) {
        audio.setStatus('idle');
        setCatMood('sad');
        if (err instanceof ApiConfigError) {
          setApiError('API adresi ayarlanmamış. .env dosyasını kontrol et.');
        } else if (err instanceof ApiNetworkError) {
          setApiError('Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.');
        } else {
          setApiError('Analiz başarısız oldu. Tekrar dene.');
        }
        setIsSlow(false);
      }
    } else {
      setApiError(null);
      await audio.startRecording();
      setCatMood('thinking');
      setStageResult(null);
    }
  }, [audio, targetText]);

  const goNext = useCallback(() => {
    if (isLastStage) {
      const avg = scores.length > 0 ? scores.reduce((a, b) => a + b) / scores.length : 0;
      const durationSec = Math.round((Date.now() - startedAt.current) / 1000);
      if (chapterId) {
        navigation.replace('StoryResult', {
          score: avg,
          stars: getStarsForScore(avg),
          chapterId,
          childId,
          nextChapterId: nextChapterId ?? null,
          durationSec,
        });
      } else {
        navigation.replace('Result', { score: avg, stars: getStarsForScore(avg), letter, childId, durationSec });
      }
    } else {
      setStageIndex((i) => i + 1);
      setStageResult(null);
      setCatMood('idle');
      audio.reset();
    }
  }, [isLastStage, scores, letter, childId, chapterId, nextChapterId, navigation, audio]);

  if (!exercise) {
    return (
      <SafeAreaView style={styles.root}>
        <Text style={{ margin: spacing[6], color: colors.coral[500] }}>Egzersiz bulunamadı.</Text>
      </SafeAreaView>
    );
  }

  const RESULT_TONE = {
    correct:   { bg: colors.mint[50],    border: colors.mint[400],   text: colors.mint[700],   label: 'Harika! Mükemmel!' },
    ambiguous: { bg: colors.golden[50],  border: colors.golden[400], text: colors.golden[700], label: 'Neredeyse! Tekrar dene' },
    incorrect: { bg: colors.coral[50],   border: colors.coral[300],  text: colors.coral[700],  label: 'Tekrar dene!' },
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* Progress */}
      <ProgressBar value={stageIndex + 1} total={totalStages} color={exercise.color} style={styles.progressBar} />

      {/* Header row */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.getParent()?.goBack()}>
          <CloseIcon />
        </TouchableOpacity>
        <Text style={styles.stageBadge}>{isWordStage ? `Kelime ${stageIndex + 1}` : 'Cümle'}</Text>
        <Text style={styles.stageCount}>{stageIndex + 1} / {totalStages}</Text>
      </View>

      {/* Letter banner */}
      <LinearGradient colors={[exercise.color + 'FF', exercise.color + 'AA']} style={styles.banner}>
        <View style={styles.letterBubble}>
          <Text style={styles.letterChar}>{exercise.letter}</Text>
        </View>
        <CompanionWidget mood={catMood} size={80} animate bubbleMaxWidth={180} />
      </LinearGradient>

      {/* Word card */}
      <View style={styles.wordSection}>
        <View style={styles.wordCard}>
          {currentEmoji ? (
            <Text style={styles.wordEmoji}>{currentEmoji}</Text>
          ) : (
            <Svg width={56} height={56} viewBox="0 0 24 24" fill="none">
              <Path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" stroke={colors.tangerine[400]} strokeWidth="1.5" strokeLinejoin="round" />
            </Svg>
          )}
          <Text style={[styles.wordText, isWordStage ? styles.wordLg : styles.wordMd]}>{targetText}</Text>
          <View style={styles.phonemeHint}>
            <Text style={styles.phonemeLabel}>Odak: </Text>
            <Text style={styles.phonemeValue}>
              {isWordStage
                ? `"${(currentStage as WordExercise).targetPhoneme.toUpperCase()}" · ${posLabel((currentStage as WordExercise).position)}`
                : 'Cümleyi söyle'}
            </Text>
          </View>
        </View>

        {stageResult && (
          <View style={[styles.resultBadge, { backgroundColor: RESULT_TONE[stageResult.label].bg, borderColor: RESULT_TONE[stageResult.label].border }]}>
            <Text style={[styles.resultLabel, { color: RESULT_TONE[stageResult.label].text }]}>
              {RESULT_TONE[stageResult.label].label}
            </Text>
            <Text style={[styles.resultScore, { color: RESULT_TONE[stageResult.label].text }]}>
              {Math.round(stageResult.score * 100)}%
            </Text>
          </View>
        )}
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        {audio.status === 'processing' ? (
          <>
            <ActivityIndicator size="large" color={colors.tangerine[500]} />
            {isSlow && (
              <Text style={styles.slowText}>Biraz uzun sürüyor…</Text>
            )}
          </>
        ) : (
          <>
            <MicButton isRecording={audio.isRecording} onPress={handleMicPress} size={88} />
            <Text style={styles.micLabel}>
              {audio.isRecording ? 'Dinliyorum… (durdurmak için bas)' : 'Mikrofona söyle!'}
            </Text>
          </>
        )}

        {/* API hatası */}
        {apiError && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{apiError}</Text>
            {!isStubMode() && (
              <Text style={styles.errorHint}>
                USB bağlantısı için: adb reverse tcp:8000 tcp:8000
              </Text>
            )}
            <Button
              title="Tekrar Dene"
              onPress={() => { setApiError(null); setCatMood('idle'); audio.reset(); }}
              size="sm"
              variant="outline"
              style={{ marginTop: spacing[2] }}
            />
          </View>
        )}

        {stageResult && !apiError && (
          <Button
            title={isLastStage ? 'Sonucu Gör' : 'Sonraki'}
            onPress={goNext}
            size="lg"
            rightSlot={!isLastStage ? <ChevronRightIcon /> : undefined}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

function posLabel(pos: string) {
  return pos === 'initial' ? 'Başta' : pos === 'medial' ? 'Ortada' : 'Sonda';
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  progressBar: { marginHorizontal: spacing[6], marginTop: spacing[2] },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[3],
    gap: spacing[4],
  },
  closeBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center', justifyContent: 'center',
  },
  stageBadge: { flex: 1, fontFamily: typography.fonts.bold, fontSize: typography.sizes.base, color: colors.text },
  stageCount: { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textMuted },
  banner: {
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[5],
  },
  letterBubble: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)',
  },
  letterChar: { fontFamily: typography.fonts.black, fontSize: typography.sizes['4xl'], color: colors.white },
  wordSection: { flex: 1, paddingHorizontal: spacing[6], paddingTop: spacing[5], gap: spacing[4] },
  wordCard: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius['2xl'],
    padding: spacing[6],
    alignItems: 'center',
    gap: spacing[3],
    ...shadows.sm,
  },
  wordEmoji: { fontSize: 56 },
  wordText: { fontFamily: typography.fonts.extraBold, color: colors.text, textAlign: 'center' },
  wordLg: { fontSize: typography.sizes['4xl'] },
  wordMd: { fontSize: typography.sizes.xl, lineHeight: 30 },
  phonemeHint: { flexDirection: 'row', alignItems: 'center' },
  phonemeLabel: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm, color: colors.textMuted },
  phonemeValue: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.sm, color: colors.tangerine[600] },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xl,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderWidth: 2,
    gap: spacing[3],
  },
  resultLabel: { flex: 1, fontFamily: typography.fonts.bold, fontSize: typography.sizes.base },
  resultScore: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.lg },
  controls: {
    paddingHorizontal: spacing[6],
    paddingBottom: spacing[6],
    alignItems: 'center',
    gap: spacing[4],
  },
  micLabel: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.base, color: colors.textSecondary },
  slowText: { fontFamily: typography.fonts.medium, fontSize: typography.sizes.sm, color: colors.textMuted },
  errorBox: {
    width: '100%',
    backgroundColor: colors.coral[50],
    borderRadius: radius.xl,
    padding: spacing[4],
    borderLeftWidth: 3,
    borderLeftColor: colors.coral[500],
    gap: spacing[1],
  },
  errorText: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm, color: colors.coral[700] },
  errorHint: { fontFamily: typography.fonts.regular, fontSize: typography.sizes.xs, color: colors.coral[600], opacity: 0.8 },
});
