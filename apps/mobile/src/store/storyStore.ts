import { create } from 'zustand';
import { ChildStoryState, StoryArc, ChapterNode, ChapterProgress, StreakMilestone } from '../types';
import * as storyService from '../services/firebase/story';
import { STORY_ARCS, getArcChapters } from '../data/storyContent';
import { checkMilestone } from '../utils/dailyChallenge';

interface StoryStoreState {
  storyState: ChildStoryState | null;
  arcs: StoryArc[];
  loading: boolean;
  error: string | null;

  /**
   * Loads (or initialises) the story state for a child.
   * Provide `childPhase` so we can seed arcs when state doesn't exist yet.
   */
  loadStoryState: (childId: string, childPhase?: number) => Promise<void>;

  /**
   * Persists a chapter completion to Firestore, awards coins/XP/stickers,
   * recalculates level, and returns whether a level-up occurred.
   */
  completeChapter: (
    childId: string,
    chapter: ChapterNode,
    result: { score: number; stars: 0 | 1 | 2 | 3 },
    nextChapterId: string | null,
  ) => Promise<{ leveledUp: boolean; newLevel: number }>;

  /**
   * Checks whether a new calendar day has started and updates the streak
   * counter accordingly (increment if yesterday, reset if gap, no-op if same day).
   * Returns the new streak value and any milestone hit.
   */
  checkAndUpdateStreak: (childId: string) => Promise<{ newStreak: number; milestoneHit: StreakMilestone | null }>;

  /**
   * Unlocks a new story arc and advances the child's current arc/chapter pointer.
   */
  unlockNextArc: (childId: string, arcId: string, firstChapterId: string) => Promise<void>;

  /**
   * Marks a cutscene as watched so it won't replay on subsequent visits.
   * Persists to Firestore and updates local state optimistically.
   */
  markCutsceneWatched: (childId: string, cutsceneId: string) => Promise<void>;

  /** Clears in-memory state when switching to a different child profile. */
  resetStory: () => void;
}

export const useStoryStore = create<StoryStoreState>((set, get) => ({
  storyState: null,
  arcs: [],
  loading: false,
  error: null,

  loadStoryState: async (childId, childPhase = 1) => {
    set({ loading: true, error: null });
    try {
      // Load all arcs upfront; unlock progression is handled via unlockedArcIds in user state.
      set({ arcs: STORY_ARCS });

      let state = await storyService.getChildStoryState(childId);

      if (!state) {
        const firstArc = STORY_ARCS[0] ?? null;
        const firstChapter = firstArc ? getArcChapters(firstArc.id)[0] ?? null : null;
        state = await storyService.initChildStoryState(
          childId,
          firstArc?.id ?? '',
          firstChapter?.id ?? '',
        );
      }

      set({ storyState: state, loading: false });
    } catch (e) {
      set({ error: 'Hikaye durumu yüklenemedi.', loading: false });
    }
  },

  completeChapter: async (childId, chapter, result, nextChapterId) => {
    const { storyState } = get();
    const isFirstCompletion = !storyState?.completedChapterIds.includes(chapter.id);

    const progress: ChapterProgress = {
      stars: result.stars,
      bestScore: result.score,
      completedAt: Date.now(),
    };

    await storyService.saveChapterCompletion(childId, chapter.id, progress, {
      coins: chapter.rewardCoins,
      xp: chapter.rewardXp,
      nextChapterId,
      stickerIds: chapter.rewardStickerIds ?? [],
    });

    // Compute expected new XP and level locally
    const currentXp = storyState?.xp ?? 0;
    const newXp = isFirstCompletion ? currentXp + chapter.rewardXp : currentXp;
    const newLevel = storyService.xpToLevel(newXp);
    const leveledUp = newLevel > (storyState?.level ?? 1);

    if (leveledUp) {
      await storyService.updateLevel(childId, newLevel);
    }

    // Merge optimistic update into local state
    set((s) => {
      if (!s.storyState) return {};
      const prev = s.storyState;
      const newCompletedIds = isFirstCompletion
        ? [...prev.completedChapterIds, chapter.id]
        : prev.completedChapterIds;
      const prevProgress = prev.chapterProgress[chapter.id];
      const bestStars = Math.max(prevProgress?.stars ?? 0, result.stars) as 0 | 1 | 2 | 3;
      const bestScore = Math.max(prevProgress?.bestScore ?? 0, result.score);

      return {
        storyState: {
          ...prev,
          completedChapterIds: newCompletedIds,
          chapterProgress: {
            ...prev.chapterProgress,
            [chapter.id]: {
              stars: bestStars,
              bestScore,
              completedAt: prevProgress?.completedAt ?? progress.completedAt,
            },
          },
          currentChapterId: nextChapterId ?? prev.currentChapterId,
          coins: isFirstCompletion ? prev.coins + chapter.rewardCoins : prev.coins,
          xp: newXp,
          level: newLevel,
          collectedStickerIds: isFirstCompletion
            ? [...new Set([...prev.collectedStickerIds, ...(chapter.rewardStickerIds ?? [])])]
            : prev.collectedStickerIds,
          lastPlayedAt: Date.now(),
          updatedAt: Date.now(),
        },
      };
    });

    // Auto-unlock the next arc when every chapter of the current arc is now completed
    if (isFirstCompletion) {
      const updatedState = get().storyState;
      const arcChapters = getArcChapters(chapter.arcId);
      const allDone = arcChapters.every((ch) =>
        updatedState?.completedChapterIds.includes(ch.id),
      );
      if (allDone) {
        const arcIdx = STORY_ARCS.findIndex((a) => a.id === chapter.arcId);
        const nextArc = STORY_ARCS[arcIdx + 1] ?? null;
        if (nextArc && !updatedState?.unlockedArcIds.includes(nextArc.id)) {
          const firstChapter = getArcChapters(nextArc.id)[0] ?? null;
          await storyService.unlockArc(childId, nextArc.id, firstChapter?.id ?? '');
          set((s) => {
            if (!s.storyState) return {};
            return {
              storyState: {
                ...s.storyState,
                unlockedArcIds: [...new Set([...s.storyState.unlockedArcIds, nextArc.id])],
                currentArcId: nextArc.id,
                currentChapterId: firstChapter?.id ?? '',
                updatedAt: Date.now(),
              },
            };
          });
        }
      }
    }

    return { leveledUp, newLevel };
  },

  checkAndUpdateStreak: async (childId) => {
    const { storyState } = get();
    if (!storyState) return { newStreak: 0, milestoneHit: null };

    const newStreak = storyService.computeNewStreak(
      storyState.lastPlayedAt,
      storyState.streakDays,
    );

    if (newStreak === storyState.streakDays) {
      return { newStreak, milestoneHit: null }; // same day, no-op
    }

    const milestoneHit = newStreak > storyState.streakDays ? checkMilestone(newStreak) : null;

    await storyService.updateStreak(childId, newStreak);
    set((s) =>
      s.storyState
        ? { storyState: { ...s.storyState, streakDays: newStreak, lastPlayedAt: Date.now() } }
        : {},
    );

    return { newStreak, milestoneHit };
  },

  unlockNextArc: async (childId, arcId, firstChapterId) => {
    await storyService.unlockArc(childId, arcId, firstChapterId);
    set((s) => {
      if (!s.storyState) return {};
      return {
        storyState: {
          ...s.storyState,
          unlockedArcIds: [...new Set([...s.storyState.unlockedArcIds, arcId])],
          currentArcId: arcId,
          currentChapterId: firstChapterId,
          updatedAt: Date.now(),
        },
      };
    });
  },

  markCutsceneWatched: async (childId, cutsceneId) => {
    await storyService.markCutsceneWatched(childId, cutsceneId);
    set((s) => {
      if (!s.storyState) return {};
      const already = s.storyState.watchedCutsceneIds ?? [];
      if (already.includes(cutsceneId)) return {};
      return {
        storyState: {
          ...s.storyState,
          watchedCutsceneIds: [...already, cutsceneId],
          updatedAt: Date.now(),
        },
      };
    });
  },

  resetStory: () => set({ storyState: null, arcs: [], loading: false, error: null }),
}));
