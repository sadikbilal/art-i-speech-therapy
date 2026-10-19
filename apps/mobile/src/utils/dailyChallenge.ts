import { ChildStoryState, DailyChallenge, StreakMilestone } from '../types';

// ─── Challenge pool ───────────────────────────────────────────────────────────

const CHALLENGE_POOL: DailyChallenge[] = [
  { type: 'practice_session',  title: 'Bugün Pratik Yap',   description: 'Herhangi bir bölümü tamamla',        emoji: '🎯', targetCount: 1 },
  { type: 'complete_chapters', title: '1 Bölüm Bitir',      description: 'Bugün 1 hikaye bölümünü tamamla',    emoji: '🗺️', targetCount: 1 },
  { type: 'complete_chapters', title: '2 Bölüm Tamamla',    description: 'Bugün 2 hikaye bölümünü tamamla',    emoji: '⚔️', targetCount: 2 },
  { type: 'earn_stars',        title: '2 Yıldız Kazan',     description: 'Bir bölümde en az 2 yıldız topla',   emoji: '🌟', targetCount: 2 },
  { type: 'earn_stars',        title: '3 Yıldız Kazan',     description: 'Bir bölümde mükemmel puan al!',      emoji: '⭐', targetCount: 3 },
  { type: 'complete_chapters', title: '3 Bölüm Tamamla',    description: 'Bugün 3 hikaye bölümünü bitir',      emoji: '🏆', targetCount: 3 },
  { type: 'practice_session',  title: '2 Pratik Yap',       description: 'Bugün 2 bölüm tamamla',              emoji: '🎮', targetCount: 2 },
  { type: 'earn_stars',        title: 'Mükemmel Puan Al',   description: 'Bir bölümde 3 yıldız kazan!',        emoji: '💫', targetCount: 3 },
];

// ─── Milestone config ─────────────────────────────────────────────────────────

export const STREAK_MILESTONES: StreakMilestone[] = [3, 7, 14, 30, 60, 100];

export const MILESTONE_CONFIG: Record<
  StreakMilestone,
  { title: string; subtitle: string; emoji: string; badge: string }
> = {
  3:   { title: '3 Günlük Seri!',    subtitle: 'Harika başlangıç! Devam et.',          emoji: '🔥',  badge: 'Ateş Başlangıcı' },
  7:   { title: '7 Gün Şampiyonu!',  subtitle: '7 gün art arda pratik yaptın!',         emoji: '🏅',  badge: 'Haftalık Şampiyon' },
  14:  { title: '2 Haftalık Seri!',  subtitle: 'İnanılmaz! İki hafta boyunca!',          emoji: '🥇',  badge: 'Usta Pratisyen' },
  30:  { title: 'Aylık Efsane!',     subtitle: 'Bir ay boyunca hiç bırakmadın!',         emoji: '👑',  badge: 'Aylık Efsane' },
  60:  { title: '2 Aylık Kahraman!', subtitle: 'İki ay, her gün pratik! Efsanesin!',    emoji: '🌟',  badge: 'Büyük Kahraman' },
  100: { title: '100 Günlük Usta!',  subtitle: '100 gün! Bu gerçekten olağanüstü!',     emoji: '💎',  badge: 'Elmas Usta' },
};

// ─── Date helpers ─────────────────────────────────────────────────────────────

export function todayMidnight(): number {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function toMidnight(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

// ─── Challenge generation ─────────────────────────────────────────────────────

/**
 * Deterministically picks a daily challenge from the pool.
 * Same childId + same calendar day always yields the same challenge.
 */
export function getTodayChallenge(childId: string): DailyChallenge {
  const today = new Date();
  const dateSeed =
    today.getFullYear() * 10_000 + (today.getMonth() + 1) * 100 + today.getDate();
  const childSeed = Array.from(childId).reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const idx = (dateSeed + childSeed) % CHALLENGE_POOL.length;
  return CHALLENGE_POOL[idx];
}

// ─── Challenge progress ───────────────────────────────────────────────────────

/**
 * Derives current progress toward today's challenge from local story state.
 * Returns { current, done } where current is clamped to targetCount.
 */
export function getChallengeProgress(
  challenge: DailyChallenge,
  storyState: ChildStoryState,
): { current: number; done: boolean } {
  const midnight = todayMidnight();

  const todayCompletions = Object.values(storyState.chapterProgress).filter(
    (p) => p.completedAt >= midnight,
  );

  let current = 0;
  switch (challenge.type) {
    case 'practice_session':
    case 'complete_chapters':
      current = todayCompletions.length;
      break;
    case 'earn_stars':
      current =
        todayCompletions.length > 0
          ? Math.max(...todayCompletions.map((p) => p.stars))
          : 0;
      break;
  }

  const clamped = Math.min(current, challenge.targetCount);
  return { current: clamped, done: clamped >= challenge.targetCount };
}

// ─── 7-day activity grid ──────────────────────────────────────────────────────

/**
 * Returns an array of 7 booleans [today, yesterday, …, 6 days ago]
 * based on current streak and lastPlayedAt.
 */
export function getWeekActivity(lastPlayedAt: number, streakDays: number): boolean[] {
  const todayMid = todayMidnight();
  const lastMid = toMidnight(lastPlayedAt);

  return Array.from({ length: 7 }, (_, i) => {
    const dayMid = todayMid - i * 86_400_000;
    if (dayMid > lastMid) return false;
    const daysAgo = Math.round((lastMid - dayMid) / 86_400_000);
    return daysAgo < streakDays;
  });
}

// ─── Milestone check ──────────────────────────────────────────────────────────

/** Returns the milestone value if newStreak exactly hits one, else null. */
export function checkMilestone(newStreak: number): StreakMilestone | null {
  return (STREAK_MILESTONES as number[]).includes(newStreak)
    ? (newStreak as StreakMilestone)
    : null;
}
