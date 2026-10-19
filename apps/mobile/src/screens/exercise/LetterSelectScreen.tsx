import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { ExerciseStackParamList } from '../../navigation/types';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { useChildStore } from '../../store/childStore';
import { PHASES, getLettersByPhase } from '../../utils/letters';
import { colors, typography, spacing, radius, shadows } from '../../theme';
import { LetterExercise } from '../../types';

type Nav = StackNavigationProp<ExerciseStackParamList, 'LetterSelect'>;
type RouteP = RouteProp<ExerciseStackParamList, 'LetterSelect'>;

function LockIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Rect x="5" y="11" width="14" height="10" rx="2" stroke={colors.textMuted} strokeWidth="2" />
      <Path d="M8 11V7a4 4 0 018 0v4" stroke={colors.textMuted} strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

function CloseIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path d="M18 6L6 18M6 6l12 12" stroke={colors.white} strokeWidth="2.5" strokeLinecap="round" />
    </Svg>
  );
}

function StarSmall({ filled }: { filled: boolean }) {
  return (
    <Svg width={10} height={10} viewBox="0 0 24 24">
      <Path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        fill={filled ? colors.golden[400] : 'rgba(255,255,255,0.3)'}
      />
    </Svg>
  );
}

export function LetterSelectScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteP>();
  const { childId } = route.params;
  const { activeChild, letterProgress, fetchLetterProgress } = useChildStore();

  useEffect(() => { fetchLetterProgress(childId); }, [childId]);

  const currentPhase = activeChild?.currentPhase ?? 1;

  const getStars = (letter: string): 0 | 1 | 2 | 3 =>
    (letterProgress.find((p) => p.letter === letter)?.stars ?? 0) as 0 | 1 | 2 | 3;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <LinearGradient colors={[colors.tangerine[400], colors.tangerine[600]]} style={styles.header}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.getParent()?.goBack()}>
          <CloseIcon />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <MisiCat mood="idle" size={70} animate />
          <View>
            <Text style={styles.headerTitle}>Harf Seç</Text>
            <Text style={styles.headerSub}>{activeChild?.name ?? 'Çocuk'} · Aşama {currentPhase}</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {Object.entries(PHASES).map(([phaseKey, phaseInfo]) => {
          const phase = Number(phaseKey);
          const letters = getLettersByPhase(phase);
          const isLocked = phase > currentPhase;
          const isActive = phase === currentPhase;

          return (
            <View key={phase} style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={[styles.dot, { backgroundColor: isLocked ? colors.neutral[300] : phaseInfo.color }]} />
                <Text style={[styles.sectionTitle, isLocked && styles.lockedText]}>{phaseInfo.label}</Text>
                <Text style={[styles.sectionDesc, isLocked && styles.lockedText]}>{phaseInfo.description}</Text>
                {isActive && <View style={[styles.activeBadge, { backgroundColor: phaseInfo.color }]}><Text style={styles.activeBadgeText}>Aktif</Text></View>}
                {isLocked && <LockIcon />}
              </View>

              <View style={styles.grid}>
                {letters.map((item) => {
                  const unlocked = item.phase <= currentPhase;
                  const stars = getStars(item.letter);
                  return (
                    <LetterCard
                      key={item.letter}
                      item={item}
                      stars={stars}
                      unlocked={unlocked}
                      onPress={() => unlocked && navigation.navigate('ExerciseSession', { letter: item.letter, childId })}
                    />
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

function LetterCard({ item, stars, unlocked, onPress }: { item: LetterExercise; stars: 0|1|2|3; unlocked: boolean; onPress: () => void }) {
  if (!unlocked) {
    return (
      <View style={[styles.card, styles.cardLocked]}>
        <LockIcon />
        <Text style={styles.charLocked}>{item.letter}</Text>
      </View>
    );
  }
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <LinearGradient colors={[item.color + 'DD', item.color]} style={styles.cardGradient}>
        <Text style={styles.cardEmoji}>{item.emoji}</Text>
        <Text style={styles.cardChar}>{item.letter}</Text>
        <View style={styles.starsRow}>
          {[1, 2, 3].map((s) => <StarSmall key={s} filled={stars >= s} />)}
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing[6], paddingTop: spacing[2], paddingBottom: spacing[5] },
  closeBtn: {
    alignSelf: 'flex-end',
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: spacing[4], marginTop: spacing[3] },
  headerTitle: { fontSize: typography.sizes['2xl'], fontFamily: typography.fonts.extraBold, color: colors.white },
  headerSub:   { fontSize: typography.sizes.sm, fontFamily: typography.fonts.medium, color: 'rgba(255,255,255,0.75)' },
  scroll: { paddingHorizontal: spacing[6], paddingTop: spacing[5], paddingBottom: spacing[10], gap: spacing[6] },
  section: { gap: spacing[3] },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], flexWrap: 'wrap' },
  dot: { width: 12, height: 12, borderRadius: 6 },
  sectionTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.base, color: colors.text },
  sectionDesc:  { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textSecondary, flex: 1 },
  lockedText:   { color: colors.textMuted },
  activeBadge:  { paddingHorizontal: spacing[3], paddingVertical: 2, borderRadius: radius.full },
  activeBadgeText: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.xs, color: colors.white },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  card: { width: '22%', aspectRatio: 0.9, borderRadius: radius.xl, overflow: 'hidden', ...shadows.md },
  cardLocked: {
    backgroundColor: colors.border,
    alignItems: 'center', justifyContent: 'center', gap: spacing[1],
    shadowOpacity: 0, elevation: 0,
  },
  charLocked: { fontFamily: typography.fonts.black, fontSize: typography.sizes['2xl'], color: colors.textMuted },
  cardGradient: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing[1], padding: spacing[2] },
  cardEmoji: { fontSize: 22 },
  cardChar:  { fontFamily: typography.fonts.black, fontSize: typography.sizes['3xl'], color: colors.white, textShadowColor: 'rgba(0,0,0,0.15)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  starsRow:  { flexDirection: 'row', gap: 1 },
});
