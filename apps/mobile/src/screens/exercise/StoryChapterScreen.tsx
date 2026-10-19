import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Polygon } from 'react-native-svg';
import { ExerciseStackParamList } from '../../navigation/types';
import { CompanionWidget } from '../../components/companion';
import { Button } from '../../components/ui/Button';
import { getChapterById as getStaticChapterById } from '../../data/storyContent';
import { getLetterExercise, getLetterGradient } from '../../utils/letters';
import { colors, typography, spacing, radius, shadows } from '../../theme';
import { ChapterNode } from '../../types';

type Nav = StackNavigationProp<ExerciseStackParamList, 'StoryChapter'>;
type RouteP = RouteProp<ExerciseStackParamList, 'StoryChapter'>;

function CloseIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 6L6 18M6 6l12 12"
        stroke={colors.white}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function CoinIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"
        fill={colors.golden[400]}
      />
      <Path
        d="M12 6v12M9 9h4.5a1.5 1.5 0 010 3H9m0 0h4.5a1.5 1.5 0 010 3H9"
        stroke={colors.golden[700]}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function XpIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Polygon
        points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
        fill={colors.violet[400]}
        stroke={colors.violet[600]}
        strokeWidth="1"
      />
    </Svg>
  );
}

function StarIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Polygon
        points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
        fill={colors.golden[400]}
      />
    </Svg>
  );
}

// ─── Chapter type badge label ─────────────────────────────────────────────────

const TYPE_COMPANION_MSGS: Record<ChapterNode['type'], string> = {
  exercise:  'Konuşmayı pratik edelim!',
  cutscene:  'Hikayeye hazır mısın? 📖',
  boss:      'Boss karşılaşması geliyor! 💪',
  mini_game: 'Oyun zamanı! 🎮',
};

const TYPE_LABELS: Record<ChapterNode['type'], string> = {
  exercise:  'Konuşma Egzersizi',
  cutscene:  'Hikaye Sahnesi',
  boss:      'Boss Karşılaşması',
  mini_game: 'Mini Oyun',
};

// ─── StoryChapterScreen ───────────────────────────────────────────────────────

export function StoryChapterScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteP>();
  const { chapterId, childId, nextChapterId } = route.params;

  const [chapter, setChapter] = useState<ChapterNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ch = getStaticChapterById(chapterId);
    if (!ch) setError('Bölüm bulunamadı.');
    else setChapter(ch);
    setLoading(false);
  }, [chapterId]);

  const letterExercise = chapter ? getLetterExercise(chapter.targetLetter) : null;
  const gradient = chapter
    ? getLetterGradient(chapter.targetLetter)
    : ([colors.tangerine[400], colors.tangerine[600]] as [string, string]);

  const startExercise = () => {
    if (!chapter) return;
    navigation.replace('ExerciseSession', {
      letter: chapter.targetLetter,
      childId,
      chapterId: chapter.id,
      nextChapterId,
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <LinearGradient colors={[colors.tangerine[400], colors.tangerine[600]]} style={styles.loadingHeader}>
          <ActivityIndicator color={colors.white} size="large" />
        </LinearGradient>
      </SafeAreaView>
    );
  }

  if (error || !chapter) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error ?? 'Bir hata oluştu.'}</Text>
          <Button title="Geri Dön" onPress={() => navigation.goBack()} size="md" variant="outline" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* ── Gradient header ── */}
      <LinearGradient colors={gradient} style={styles.header}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.getParent()?.goBack()}>
          <CloseIcon />
        </TouchableOpacity>

        <View style={styles.headerBody}>
          <CompanionWidget
            mood="idle"
            message={TYPE_COMPANION_MSGS[chapter.type]}
            size={96}
            animate
            bubbleMaxWidth={160}
          />

          <View style={styles.headerMeta}>
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>{TYPE_LABELS[chapter.type]}</Text>
            </View>
            <Text style={styles.chapterTitle}>{chapter.title}</Text>
          </View>
        </View>
      </LinearGradient>

      {/* ── Body ── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Target letter card */}
        <View style={styles.letterCard}>
          <View style={[styles.letterBubble, { backgroundColor: gradient[0] + '22', borderColor: gradient[0] + '44' }]}>
            <Text style={[styles.letterChar, { color: gradient[0] }]}>{chapter.targetLetter}</Text>
            {letterExercise && <Text style={styles.letterEmoji}>{letterExercise.emoji}</Text>}
          </View>
          <View style={styles.letterInfo}>
            <Text style={styles.letterInfoLabel}>Bu bölümde hedef ses</Text>
            <Text style={[styles.letterInfoPhoneme, { color: gradient[0] }]}>
              /{chapter.targetPhoneme}/ sesi
            </Text>
            <Text style={styles.letterInfoDesc}>
              {chapter.targetLetter} harfinin sesini doğru çıkarmayı pratik edeceksin!
            </Text>
          </View>
        </View>

        {/* Reward preview */}
        <View style={styles.rewardSection}>
          <Text style={styles.rewardSectionLabel}>Kazanacakların</Text>
          <View style={styles.rewardRow}>
            <View style={styles.rewardChip}>
              <CoinIcon />
              <Text style={styles.rewardValue}>{chapter.rewardCoins}</Text>
              <Text style={styles.rewardUnit}>coin</Text>
            </View>
            <View style={styles.rewardChip}>
              <XpIcon />
              <Text style={styles.rewardValue}>{chapter.rewardXp}</Text>
              <Text style={styles.rewardUnit}>XP</Text>
            </View>
            {chapter.requiredStars > 0 && (
              <View style={styles.rewardChip}>
                <StarIcon />
                <Text style={styles.rewardValue}>{chapter.requiredStars}+</Text>
                <Text style={styles.rewardUnit}>yıldız</Text>
              </View>
            )}
          </View>
        </View>

        {/* Tip card */}
        <View style={styles.tipCard}>
          <Text style={styles.tipEmoji}>💡</Text>
          <Text style={styles.tipText}>
            Mikrofon düğmesine bas ve her kelimeyi yüksek sesle söyle. MisiCat seni dinleyecek!
          </Text>
        </View>
      </ScrollView>

      {/* ── Footer CTA ── */}
      <View style={styles.footer}>
        <Button
          title="Göreve Başla!"
          onPress={startExercise}
          size="lg"
          style={styles.ctaButton}
        />
      </View>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  loadingHeader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing[8],
  },
  errorText: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.base,
    color: colors.coral[600],
    textAlign: 'center',
  },

  // Header
  header: {
    paddingTop: spacing[4],
    paddingBottom: spacing[8],
    paddingHorizontal: spacing[6],
    gap: spacing[4],
  },
  closeBtn: {
    alignSelf: 'flex-end',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[5],
  },
  headerMeta: {
    flex: 1,
    gap: spacing[2],
  },
  typeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: radius.full,
    paddingHorizontal: spacing[3],
    paddingVertical: 3,
  },
  typeBadgeText: {
    fontFamily: typography.fonts.bold,
    fontSize: typography.sizes.xs,
    color: colors.white,
    letterSpacing: 0.5,
  },
  chapterTitle: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes['2xl'],
    color: colors.white,
    lineHeight: typography.sizes['2xl'] * 1.25,
  },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[6],
    paddingBottom: spacing[4],
    gap: spacing[4],
    marginTop: -spacing[4],
  },

  // Letter card
  letterCard: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    padding: spacing[5],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    ...shadows.md,
  },
  letterBubble: {
    width: 80,
    height: 80,
    borderRadius: radius.xl,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[1],
  },
  letterChar: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes['4xl'],
  },
  letterEmoji: { fontSize: 18 },
  letterInfo: { flex: 1, gap: spacing[1] },
  letterInfoLabel: {
    fontFamily: typography.fonts.medium,
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  letterInfoPhoneme: {
    fontFamily: typography.fonts.extraBold,
    fontSize: typography.sizes.lg,
  },
  letterInfoDesc: {
    fontFamily: typography.fonts.regular,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: typography.sizes.sm * 1.55,
  },

  // Reward section
  rewardSection: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    padding: spacing[5],
    gap: spacing[3],
    ...shadows.sm,
  },
  rewardSectionLabel: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  rewardRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  rewardChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  rewardValue: {
    fontFamily: typography.fonts.extraBold,
    fontSize: typography.sizes.base,
    color: colors.text,
  },
  rewardUnit: {
    fontFamily: typography.fonts.medium,
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },

  // Tip card
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
    backgroundColor: colors.sky[50],
    borderRadius: radius.xl,
    padding: spacing[4],
    borderLeftWidth: 3,
    borderLeftColor: colors.sky[400],
  },
  tipEmoji: { fontSize: 20, marginTop: -2 },
  tipText: {
    flex: 1,
    fontFamily: typography.fonts.medium,
    fontSize: typography.sizes.sm,
    color: colors.sky[700],
    lineHeight: typography.sizes.sm * 1.6,
  },

  // Footer
  footer: {
    paddingHorizontal: spacing[6],
    paddingBottom: spacing[6],
    paddingTop: spacing[3],
    backgroundColor: colors.background,
  },
  ctaButton: { width: '100%' },
});
