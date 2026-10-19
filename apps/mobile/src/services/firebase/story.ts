import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  orderBy,
  where,
  serverTimestamp,
  increment,
  arrayUnion,
  writeBatch,
} from 'firebase/firestore';
import { db } from './config';
import {
  StoryArc,
  ChapterNode,
  ChildStoryState,
  ChapterProgress,
} from '../../types';

// ─── Collections ──────────────────────────────────────────────────────────────

const STORY_ARCS = 'storyArcs';
const CHAPTER_NODES = 'chapterNodes';
const CHILD_STORY_STATE = 'childStoryState';

// ─── Story Arcs (global, read-only for clients) ───────────────────────────────

export async function getAllStoryArcs(): Promise<StoryArc[]> {
  const q = query(collection(db, STORY_ARCS), orderBy('order', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...d.data(), id: d.id } as StoryArc));
}

export async function getStoryArcById(arcId: string): Promise<StoryArc | null> {
  const snap = await getDoc(doc(db, STORY_ARCS, arcId));
  return snap.exists() ? ({ ...snap.data(), id: snap.id } as StoryArc) : null;
}

export async function getArcsForPhase(phase: number): Promise<StoryArc[]> {
  const q = query(
    collection(db, STORY_ARCS),
    where('requiredPhase', '<=', phase),
    orderBy('requiredPhase', 'asc'),
    orderBy('order', 'asc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...d.data(), id: d.id } as StoryArc));
}

// ─── Chapter Nodes (global, read-only for clients) ───────────────────────────

export async function getChaptersByArc(arcId: string): Promise<ChapterNode[]> {
  const q = query(
    collection(db, CHAPTER_NODES),
    where('arcId', '==', arcId),
    orderBy('order', 'asc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...d.data(), id: d.id } as ChapterNode));
}

export async function getChapterById(chapterId: string): Promise<ChapterNode | null> {
  const snap = await getDoc(doc(db, CHAPTER_NODES, chapterId));
  return snap.exists() ? ({ ...snap.data(), id: snap.id } as ChapterNode) : null;
}

// ─── Child Story State ────────────────────────────────────────────────────────

export async function getChildStoryState(childId: string): Promise<ChildStoryState | null> {
  const snap = await getDoc(doc(db, CHILD_STORY_STATE, childId));
  return snap.exists() ? (snap.data() as ChildStoryState) : null;
}

export async function initChildStoryState(
  childId: string,
  firstArcId: string,
  firstChapterId: string,
): Promise<ChildStoryState> {
  const state: ChildStoryState = {
    childId,
    currentArcId: firstArcId,
    currentChapterId: firstChapterId,
    coins: 0,
    xp: 0,
    level: 1,
    unlockedArcIds: [firstArcId],
    completedChapterIds: [],
    chapterProgress: {},
    collectedStickerIds: [],
    watchedCutsceneIds: [],
    streakDays: 0,
    lastPlayedAt: Date.now(),
    updatedAt: Date.now(),
  };

  await setDoc(doc(db, CHILD_STORY_STATE, childId), {
    ...state,
    lastPlayedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return state;
}

export async function saveChapterCompletion(
  childId: string,
  chapterId: string,
  progress: ChapterProgress,
  rewards: { coins: number; xp: number; nextChapterId: string | null; stickerIds: string[] },
): Promise<void> {
  const stateRef = doc(db, CHILD_STORY_STATE, childId);
  const snap = await getDoc(stateRef);

  const existingProgress = snap.exists()
    ? (snap.data().chapterProgress?.[chapterId] as ChapterProgress | undefined)
    : undefined;

  const shouldCountCompletion = !existingProgress;
  const bestStars = Math.max(existingProgress?.stars ?? 0, progress.stars) as 0 | 1 | 2 | 3;
  const bestScore = Math.max(existingProgress?.bestScore ?? 0, progress.bestScore);

  const updates: Record<string, unknown> = {
    [`chapterProgress.${chapterId}`]: {
      stars: bestStars,
      bestScore,
      completedAt: existingProgress?.completedAt ?? progress.completedAt,
    } satisfies ChapterProgress,
    updatedAt: serverTimestamp(),
    lastPlayedAt: serverTimestamp(),
  };

  if (shouldCountCompletion) {
    updates.completedChapterIds = arrayUnion(chapterId);
    updates.coins = increment(rewards.coins);
    updates.xp = increment(rewards.xp);
  }

  if (rewards.nextChapterId) {
    updates.currentChapterId = rewards.nextChapterId;
  }

  if (rewards.stickerIds.length > 0) {
    updates.collectedStickerIds = arrayUnion(...rewards.stickerIds);
  }

  await updateDoc(stateRef, updates);
}

export async function unlockArc(childId: string, arcId: string, firstChapterId: string): Promise<void> {
  await updateDoc(doc(db, CHILD_STORY_STATE, childId), {
    unlockedArcIds: arrayUnion(arcId),
    currentArcId: arcId,
    currentChapterId: firstChapterId,
    updatedAt: serverTimestamp(),
  });
}

export async function updateStreak(childId: string, streakDays: number): Promise<void> {
  await updateDoc(doc(db, CHILD_STORY_STATE, childId), {
    streakDays,
    lastPlayedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// ─── XP → Level helper ────────────────────────────────────────────────────────

export function xpToLevel(xp: number): number {
  // Each level requires level * 100 XP (level 1→2: 100, 2→3: 200, …)
  let level = 1;
  let threshold = 100;
  let remaining = xp;
  while (remaining >= threshold) {
    remaining -= threshold;
    level += 1;
    threshold = level * 100;
  }
  return level;
}

export async function updateLevel(childId: string, level: number): Promise<void> {
  await updateDoc(doc(db, CHILD_STORY_STATE, childId), {
    level,
    updatedAt: serverTimestamp(),
  });
}

// ─── Streak helper ────────────────────────────────────────────────────────────

/**
 * Returns the new streak count given the previous lastPlayedAt timestamp and
 * the current streak value. Does NOT write to Firestore — call updateStreak().
 *   diffDays === 0  → same day, keep streak unchanged
 *   diffDays === 1  → consecutive day, increment
 *   diffDays  >  1  → gap, reset to 1
 */
export function computeNewStreak(lastPlayedAt: number, currentStreak: number): number {
  const toMidnight = (ms: number) => {
    const d = new Date(ms);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  };
  const diffDays = Math.round(
    (toMidnight(Date.now()) - toMidnight(lastPlayedAt)) / 86_400_000,
  );
  if (diffDays === 0) return currentStreak;
  if (diffDays === 1) return currentStreak + 1;
  return 1;
}

export async function markCutsceneWatched(childId: string, cutsceneId: string): Promise<void> {
  await updateDoc(doc(db, CHILD_STORY_STATE, childId), {
    watchedCutsceneIds: arrayUnion(cutsceneId),
    updatedAt: serverTimestamp(),
  });
}

// ─── Seed helpers (dev / admin use only) ─────────────────────────────────────

export async function seedStoryArc(arc: Omit<StoryArc, 'id'>, arcId: string): Promise<void> {
  await setDoc(doc(db, STORY_ARCS, arcId), arc);
}

export async function seedChapterNodes(chapters: Array<Omit<ChapterNode, 'id'> & { id: string }>): Promise<void> {
  const batch = writeBatch(db);
  for (const chapter of chapters) {
    const { id, ...data } = chapter;
    batch.set(doc(db, CHAPTER_NODES, id), data);
  }
  await batch.commit();
}
