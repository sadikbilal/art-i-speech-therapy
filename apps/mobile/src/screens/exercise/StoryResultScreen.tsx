import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExerciseStackParamList } from '../../navigation/types';
import { RewardSummaryModal } from '../../components/reward/RewardSummaryModal';
import { StickerRevealModal } from '../../components/collection/StickerRevealModal';
import { CutscenePlayerModal } from '../../components/cutscene';
import { getChapterById as getStaticChapterById } from '../../data/storyContent';
import { useStoryStore } from '../../store/storyStore';
import { getStickersByIds } from '../../data/stickers';
import { getCutscene } from '../../data/cutscenes';
import { colors, typography, spacing } from '../../theme';
import { ChapterNode, Cutscene, Sticker } from '../../types';

type Nav = StackNavigationProp<ExerciseStackParamList, 'StoryResult'>;
type RouteP = RouteProp<ExerciseStackParamList, 'StoryResult'>;

export function StoryResultScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteP>();
  const { score, stars, chapterId, childId, nextChapterId, durationSec } = route.params;

  const { storyState, completeChapter, markCutsceneWatched } = useStoryStore();

  const [chapter, setChapter] = useState<ChapterNode | null>(null);
  const [saving, setSaving] = useState(true);
  const [leveledUp, setLeveledUp] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [revealStickers, setRevealStickers] = useState<Sticker[]>([]);
  const [revealVisible, setRevealVisible] = useState(false);
  const [cutscene, setCutscene] = useState<Cutscene | null>(null);
  const [cutsceneVisible, setCutsceneVisible] = useState(false);

  // Track whether this was a first-time completion before we mutate store state
  const isFirstPlayRef = useRef(
    !storyState?.completedChapterIds.includes(chapterId),
  );
  // Capture collected IDs before the chapter is saved so we can diff
  const prevCollectedRef = useRef<string[]>(storyState?.collectedStickerIds ?? []);

  useEffect(() => {
    (async () => {
      try {
        const ch = getStaticChapterById(chapterId) ?? null;
        if (!ch) return;
        setChapter(ch);

        const { leveledUp: lu } = await completeChapter(
          childId,
          ch,
          { score, stars },
          nextChapterId,
        );
        setLeveledUp(lu);

        // Compute which stickers are newly earned on this first play
        if (isFirstPlayRef.current && ch.rewardStickerIds.length > 0) {
          const newIds = ch.rewardStickerIds.filter(
            (id) => !prevCollectedRef.current.includes(id),
          );
          if (newIds.length > 0) {
            setRevealStickers(getStickersByIds(newIds));
          }
        }

        // Resolve cutscene for this chapter (first play only, not yet watched)
        if (isFirstPlayRef.current && ch.cutsceneId) {
          const watched = storyState?.watchedCutsceneIds ?? [];
          if (!watched.includes(ch.cutsceneId)) {
            const cs = getCutscene(ch.cutsceneId);
            if (cs) setCutscene(cs);
          }
        }
      } catch (err) {
        console.warn('[StoryResultScreen] completeChapter failed:', err);
      } finally {
        setSaving(false);
        setModalVisible(true);
      }
    })();
  }, []);

  const handleRewardClose = () => {
    if (revealStickers.length > 0) {
      setModalVisible(false);
      setRevealVisible(true);
    } else {
      afterRewardAndStickers();
    }
  };

  const afterRewardAndStickers = () => {
    if (cutscene) {
      setCutsceneVisible(true);
    } else {
      navigateAway();
    }
  };

  const handleCutsceneComplete = () => {
    setCutsceneVisible(false);
    if (chapter?.cutsceneId) {
      markCutsceneWatched(childId, chapter.cutsceneId).catch(() => {});
    }
    navigateAway();
  };

  const navigateAway = () => {
    // Dismiss the Exercise modal and switch to the AdventureMap tab.
    (navigation.getParent() as any)?.navigate('Parent', { screen: 'AdventureMap' });
  };

  // While loading: show a themed background so the transition isn't jarring
  const gradientColors: [string, string] =
    stars === 3
      ? [colors.golden[300], colors.tangerine[500]]
      : stars === 2
        ? [colors.sky[400], colors.sky[600]]
        : [colors.violet[400], colors.violet[600]];

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <LinearGradient colors={gradientColors} style={styles.background}>
        {saving && (
          <View style={styles.savingOverlay}>
            <ActivityIndicator color={colors.white} size="large" />
            <Text style={styles.savingText}>Sonuçlar kaydediliyor…</Text>
          </View>
        )}
      </LinearGradient>

      {chapter && (
        <RewardSummaryModal
          visible={modalVisible}
          onClose={handleRewardClose}
          chapterTitle={chapter.title}
          stars={stars}
          coinsEarned={isFirstPlayRef.current ? chapter.rewardCoins : 0}
          xpEarned={isFirstPlayRef.current ? chapter.rewardXp : 0}
          currentXp={storyState?.xp ?? 0}
          currentLevel={storyState?.level ?? 1}
          leveledUp={leveledUp}
          newStickerIds={isFirstPlayRef.current ? chapter.rewardStickerIds : []}
        />
      )}

      <StickerRevealModal
        visible={revealVisible}
        stickers={revealStickers}
        onClose={afterRewardAndStickers}
      />

      {cutscene && (
        <CutscenePlayerModal
          visible={cutsceneVisible}
          cutscene={cutscene}
          onComplete={handleCutsceneComplete}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  background: { flex: 1 },
  savingOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[4],
  },
  savingText: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.base,
    color: colors.white,
    opacity: 0.9,
  },
});
