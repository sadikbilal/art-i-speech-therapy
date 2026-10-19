import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect } from 'react-native-svg';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { useChildStore } from '../../store/childStore';
import { LETTER_EXERCISES, PHASES, getLettersByPhase } from '../../utils/letters';
import { colors, typography, spacing, radius, shadows } from '../../theme';

// ─── Mini star row ────────────────────────────────────────────────────────────
function Stars({ count, max = 3 }: { count: number; max?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {Array.from({ length: max }).map((_, i) => (
        <Svg key={i} width={12} height={12} viewBox="0 0 24 24">
          <Path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
            fill={i < count ? colors.golden[400] : colors.neutral[200]}
          />
        </Svg>
      ))}
    </View>
  );
}

// ─── Weekly bar chart (last 7 days) ──────────────────────────────────────────
function WeeklyBars({ recentResults }: { recentResults: { completedAt: number }[] }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  });

  const counts = days.map((dayStart) => {
    const dayEnd = dayStart + 86_400_000;
    return recentResults.filter((r) => r.completedAt >= dayStart && r.completedAt < dayEnd).length;
  });

  const maxCount = Math.max(...counts, 1);
  const DAY_LABELS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const today = new Date().getDay(); // 0=Sun
  const labels = days.map((_, i) => {
    const d = new Date(days[i]);
    const day = d.getDay();
    return DAY_LABELS[day === 0 ? 6 : day - 1];
  });

  return (
    <View style={styles.barsRow}>
      {counts.map((n, i) => (
        <View key={i} style={styles.barCol}>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                {
                  height: `${(n / maxCount) * 100}%`,
                  backgroundColor: n > 0 ? colors.tangerine[500] : colors.neutral[200],
                },
              ]}
            />
          </View>
          <Text style={styles.barLabel}>{labels[i]}</Text>
          {n > 0 && <Text style={styles.barCount}>{n}</Text>}
        </View>
      ))}
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────
export function ProgressScreen() {
  const { activeChild, letterProgress, recentResults, fetchLetterProgress, fetchRecentResults } = useChildStore();

  useEffect(() => {
    if (activeChild) {
      fetchLetterProgress(activeChild.id);
      fetchRecentResults(activeChild.id);
    }
  }, [activeChild?.id]);

  // Empty state
  if (!activeChild) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.emptyState}>
          <MisiCat mood="thinking" size={110} animate />
          <Text style={styles.emptyTitle}>Çocuk Profili Yok</Text>
          <Text style={styles.emptySub}>Ana sayfadan bir profil ekle</Text>
        </View>
      </SafeAreaView>
    );
  }

  const currentPhase = activeChild.currentPhase ?? 1;

  // Zayıf harfler (en düşük bestScore)
  const weakest = [...letterProgress]
    .filter((p) => p.bestScore > 0)
    .sort((a, b) => a.bestScore - b.bestScore)
    .slice(0, 3);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── Header ── */}
        <LinearGradient colors={[colors.sky[400], colors.sky[600]]} style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerName}>{activeChild.name}</Text>
            <Text style={styles.headerSub}>İlerleme Takibi</Text>
          </View>
          <MisiCat
            mood={activeChild.totalStars > 10 ? 'happy' : 'idle'}
            size={80}
            animate={false}
          />
        </LinearGradient>

        {/* ── Özet istatistikler ── */}
        <View style={styles.statsRow}>
          <StatCard label="Yıldız" value={activeChild.totalStars} color={colors.golden[500]} />
          <StatCard label="Egzersiz" value={activeChild.totalSessions} color={colors.mint[500]} />
          <StatCard label="Aşama" value={currentPhase} color={colors.tangerine[500]} />
        </View>

        {/* ── Haftalık aktivite ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Son 7 Gün</Text>
          {recentResults.length === 0 ? (
            <Text style={styles.noData}>Henüz egzersiz yapılmadı.</Text>
          ) : (
            <WeeklyBars recentResults={recentResults} />
          )}
        </View>

        {/* ── Faz bazlı harf ızgarası ── */}
        {Object.entries(PHASES).map(([phaseKey, phaseInfo]) => {
          const phase = Number(phaseKey);
          const letters = getLettersByPhase(phase);
          const isLocked = phase > currentPhase;
          return (
            <View key={phase} style={styles.section}>
              <View style={styles.phaseHeader}>
                <View style={[styles.phaseDot, { backgroundColor: isLocked ? colors.neutral[300] : phaseInfo.color }]} />
                <Text style={[styles.sectionTitle, isLocked && { color: colors.textMuted }]}>
                  {phaseInfo.label}
                </Text>
                {isLocked && <Text style={styles.lockedBadge}>Kilitli</Text>}
              </View>
              <View style={styles.letterGrid}>
                {letters.map((item) => {
                  const prog = letterProgress.find((p) => p.letter === item.letter);
                  const stars = prog?.stars ?? 0;
                  const attempted = (prog?.attemptsCount ?? 0) > 0;
                  return (
                    <View
                      key={item.letter}
                      style={[
                        styles.letterCard,
                        { borderColor: attempted ? item.color : colors.border },
                        isLocked && styles.letterCardLocked,
                      ]}
                    >
                      <Text style={styles.letterEmoji}>{item.emoji}</Text>
                      <Text style={[styles.letterChar, { color: isLocked ? colors.textMuted : item.color }]}>
                        {item.letter}
                      </Text>
                      <Stars count={stars} />
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}

        {/* ── Zayıf harfler ── */}
        {weakest.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Çalışılması Gerekenler</Text>
            {weakest.map((p) => {
              const item = LETTER_EXERCISES.find((l) => l.letter === p.letter);
              return (
                <View key={p.letter} style={styles.weakRow}>
                  <Text style={styles.weakEmoji}>{item?.emoji ?? '📖'}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.weakLetter}>{p.letter} Harfi</Text>
                    <View style={styles.weakBarTrack}>
                      <View
                        style={[styles.weakBarFill, { width: `${Math.round(p.bestScore * 100)}%` }]}
                      />
                    </View>
                  </View>
                  <Text style={styles.weakScore}>{Math.round(p.bestScore * 100)}%</Text>
                </View>
              );
            })}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={[styles.statCard, { borderTopColor: color, borderTopWidth: 3 }]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: spacing[12] },

  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing[4], padding: spacing[8] },
  emptyTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes['2xl'], color: colors.text },
  emptySub:   { fontFamily: typography.fonts.regular, fontSize: typography.sizes.base, color: colors.textMuted },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[6],
    paddingTop: spacing[4],
    paddingBottom: spacing[6],
  },
  headerLeft: { gap: spacing[1] },
  headerName: { fontSize: typography.sizes['2xl'], fontFamily: typography.fonts.extraBold, color: colors.white },
  headerSub:  { fontSize: typography.sizes.base, fontFamily: typography.fonts.medium, color: 'rgba(255,255,255,0.8)' },

  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing[6],
    paddingTop: spacing[5],
    gap: spacing[3],
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[4],
    alignItems: 'center',
    gap: spacing[1],
    ...shadows.sm,
  },
  statValue: { fontFamily: typography.fonts.black, fontSize: typography.sizes['2xl'] },
  statLabel: { fontFamily: typography.fonts.regular, fontSize: typography.sizes.xs, color: colors.textMuted },

  section: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[6],
    gap: spacing[3],
  },
  sectionTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.lg, color: colors.text },
  noData: { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textMuted },

  barsRow: { flexDirection: 'row', gap: spacing[2], height: 100, alignItems: 'flex-end' },
  barCol:  { flex: 1, alignItems: 'center', gap: 2 },
  barTrack: {
    flex: 1,
    width: '80%',
    backgroundColor: colors.neutral[100],
    borderRadius: radius.sm,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barFill:  { width: '100%', borderRadius: radius.sm, minHeight: 4 },
  barLabel: { fontFamily: typography.fonts.regular, fontSize: typography.sizes['2xs'], color: colors.textMuted },
  barCount: { fontFamily: typography.fonts.bold, fontSize: typography.sizes['2xs'], color: colors.tangerine[600] },

  phaseHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  phaseDot:    { width: 12, height: 12, borderRadius: 6 },
  lockedBadge: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes['2xs'],
    color: colors.textMuted,
    backgroundColor: colors.neutral[100],
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.full,
  },

  letterGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  letterCard: {
    width: 72,
    borderRadius: radius.lg,
    borderWidth: 2,
    padding: spacing[2],
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.white,
    ...shadows.xs,
  },
  letterCardLocked: { backgroundColor: colors.neutral[50], borderColor: colors.border, opacity: 0.6 },
  letterEmoji: { fontSize: 20 },
  letterChar:  { fontFamily: typography.fonts.black, fontSize: typography.sizes.xl },

  weakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[4],
    ...shadows.xs,
  },
  weakEmoji:    { fontSize: 24 },
  weakLetter:   { fontFamily: typography.fonts.bold, fontSize: typography.sizes.sm, color: colors.text, marginBottom: 4 },
  weakBarTrack: { height: 6, backgroundColor: colors.neutral[100], borderRadius: radius.full, overflow: 'hidden' },
  weakBarFill:  { height: '100%', backgroundColor: colors.tangerine[400], borderRadius: radius.full },
  weakScore:    { fontFamily: typography.fonts.bold, fontSize: typography.sizes.sm, color: colors.textSecondary, minWidth: 36, textAlign: 'right' },
});
