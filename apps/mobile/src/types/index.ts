// ─── Auth ────────────────────────────────────────────────────────────────────

export type UserRole = 'parent' | 'therapist';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: number;
}

// ─── Child ────────────────────────────────────────────────────────────────────

export type AgeBand = '2-3' | '4-6';

export interface Child {
  id: string;
  parentId: string;
  name: string;
  age: number;
  ageBand: AgeBand;
  avatarEmoji: string;
  currentPhase: number;
  totalSessions: number;
  totalStars: number;
  createdAt: number;
  linkedTherapists?: string[];
}

// ─── Exercise ────────────────────────────────────────────────────────────────

export type PhonemePosition = 'initial' | 'medial' | 'final';

export interface WordExercise {
  word: string;
  emoji: string;
  targetPhoneme: string;
  position: PhonemePosition;
}

export interface LetterExercise {
  letter: string;
  phase: 1 | 2 | 3 | 4 | 5;
  color: string;
  emoji: string;
  words: WordExercise[];
  sentence: string;
}

export type ExerciseStage =
  | { type: 'word'; index: number; data: WordExercise }
  | { type: 'sentence'; data: string };

// ─── Results ────────────────────────────────────────────────────────────────

export interface PhonemeResult {
  unit: string;
  score: number;
  label: 'correct' | 'ambiguous' | 'incorrect';
  confidence: number;
}

export interface ExerciseResult {
  id: string;
  childId: string;
  letter: string;
  stage: string;
  targetText: string;
  recognizedText: string;
  score: number;
  stars: 1 | 2 | 3;
  phonemes: PhonemeResult[];
  durationSec: number;
  completedAt: number;
}

// ─── Progress ────────────────────────────────────────────────────────────────

export interface LetterProgress {
  letter: string;
  attemptsCount: number;
  bestScore: number;
  lastScore: number;
  stars: 0 | 1 | 2 | 3;
  unlockedAt: number;
  lastPracticed: number;
}

export interface ChildProgress {
  childId: string;
  phase: number;
  letterProgress: Record<string, LetterProgress>;
  weeklyStats: WeeklyStats[];
}

export interface WeeklyStats {
  weekStart: number;
  sessionsCount: number;
  avgScore: number;
  totalStars: number;
}

// ─── Story / Game ─────────────────────────────────────────────────────────────

export type ChapterNodeType = 'exercise' | 'cutscene' | 'boss' | 'mini_game';

export type ChapterStatus = 'locked' | 'unlocked' | 'completed';

export interface ChapterNode {
  id: string;
  arcId: string;
  order: number;
  title: string;
  type: ChapterNodeType;
  targetLetter: string;
  targetPhoneme: string;
  requiredStars: number;
  rewardCoins: number;
  rewardXp: number;
  rewardStickerIds: string[];
  cutsceneId?: string;
}

export interface StoryArc {
  id: string;
  title: string;
  description: string;
  coverEmoji: string;
  order: number;
  requiredPhase: number;
  chapterIds: string[];
}

export interface ChapterProgress {
  stars: 0 | 1 | 2 | 3;
  completedAt: number;
  bestScore: number;
}

export interface ChildStoryState {
  childId: string;
  currentArcId: string | null;
  currentChapterId: string | null;
  coins: number;
  xp: number;
  level: number;
  unlockedArcIds: string[];
  completedChapterIds: string[];
  chapterProgress: Record<string, ChapterProgress>;
  collectedStickerIds: string[];
  watchedCutsceneIds: string[];
  streakDays: number;
  lastPlayedAt: number;
  updatedAt: number;
}

// ─── Cutscene ─────────────────────────────────────────────────────────────────

export interface CutscenePanel {
  backgroundColors: [string, string];
  companionMood: 'idle' | 'happy' | 'excited' | 'thinking' | 'celebrating' | 'sad';
  speakerName?: string;
  dialogue: string;
  sceneEmoji: string;
}

export interface Cutscene {
  id: string;
  title: string;
  panels: CutscenePanel[];
}

// ─── Stickers / Collection ────────────────────────────────────────────────────

export type StickerRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type StickerCategory = 'harfler' | 'macera' | 'hayvanlar' | 'özel';

export interface Sticker {
  id: string;
  name: string;
  emoji: string;
  description: string;
  rarity: StickerRarity;
  category: StickerCategory;
}

// ─── Daily Challenge / Streak ─────────────────────────────────────────────────

export type DailyChallengeType = 'complete_chapters' | 'earn_stars' | 'practice_session';

export interface DailyChallenge {
  type: DailyChallengeType;
  title: string;
  description: string;
  emoji: string;
  targetCount: number;
}

export type StreakMilestone = 3 | 7 | 14 | 30 | 60 | 100;
