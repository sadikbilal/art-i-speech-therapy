import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Svg, { Path as SvgPath, Polygon } from 'react-native-svg';
import Animated from 'react-native-reanimated';

import { useChildStore } from '../../store/childStore';
import { useStoryStore } from '../../store/storyStore';
import { getArcChapters } from '../../data/storyContent';
import { ChapterNode, StoryArc } from '../../types';
import { colors, typography, spacing, radius, shadows } from '../../theme';
import { RootStackParamList } from '../../navigation/types';
import { usePulse, useSpringIn } from '../../utils/animations';
import { CompanionWidget } from '../../components/companion';

type Nav = StackNavigationProp<RootStackParamList>;
type NodeStatus = 'completed' | 'current' | 'locked';

const { width: W } = Dimensions.get('window');
const NODE_SIZE = 68;
const ROW_HEIGHT = 132;
const LABEL_W = 130;

// Zigzag X positions cycling [center, right, center, left]
const NODE_X = [
  (W - NODE_SIZE) / 2,
  W - 40 - NODE_SIZE,
  (W - NODE_SIZE) / 2,
  40,
] as const;

const ARC_GRADIENTS: [string, string][] = [
  [colors.tangerine[400], colors.tangerine[600]],
  [colors.sky[400], colors.sky[600]],
  [colors.mint[400], colors.mint[500]],
  [colors.violet[400], colors.violet[600]],
  [colors.golden[400], colors.golden[600]],
];

function getNodeStatus(
  id: string,
  completedIds: string[],
  currentChapterId: string | null,
): NodeStatus {
  if (completedIds.includes(id)) return 'completed';
  if (id === currentChapterId) return 'current';
  return 'locked';
}

function xpProgress(xp: number, level: number) {
  const xpAtStart = (100 * level * (level - 1)) / 2;
  const needed = level * 100;
  return { current: Math.max(0, xp - xpAtStart), needed, percent: Math.min(1, Math.max(0, xp - xpAtStart) / needed) };
}

// ─── Mini SVG icons ───────────────────────────────────────────────────────────

function LockIcon({ size = 22, color = colors.neutral[400] }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <SvgPath d="M18 11H6a2 2 0 00-2 2v7a2 2 0 002 2h12a2 2 0 002-2v-7a2 2 0 00-2-2z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <SvgPath d="M8 11V7a4 4 0 118 0v4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function StarIcon({ filled, size = 13 }: { filled: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polygon
        points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
        fill={filled ? colors.golden[400] : colors.neutral[300]}
      />
    </Svg>
  );
}

// ─── NodeButton ──────────────────────────────────────────────────────────────

function NodeButton({
  status,
  gradient,
  stars,
  onPress,
}: {
  status: NodeStatus;
  gradient: [string, string];
  stars: 0 | 1 | 2 | 3;
  onPress: () => void;
}) {
  const pulseStyle = usePulse(1.09, 850);

  const nodeExtra =
    status === 'current'
      ? { shadowColor: gradient[0], shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.7, shadowRadius: 14, elevation: 10 }
      : {};

  const circle = (
    <TouchableOpacity onPress={onPress} disabled={status === 'locked'} activeOpacity={0.82} style={styles.nodeTouchable}>
      {status === 'locked' ? (
        <View style={[styles.nodeCircle, styles.nodeCircleLocked]}>
          <LockIcon size={24} color={colors.neutral[400]} />
        </View>
      ) : (
        <LinearGradient
          colors={status === 'completed' ? [gradient[0] + 'BB', gradient[1] + 'BB'] : gradient}
          style={[styles.nodeCircle, nodeExtra]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {status === 'completed' ? (
            <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
              <SvgPath d="M5 12l5 5L20 7" stroke={colors.white} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          ) : (
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
              <SvgPath d="M12 1a4 4 0 014 4v7a4 4 0 01-8 0V5a4 4 0 014-4zM19 10v2a7 7 0 01-14 0v-2" stroke={colors.white} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          )}
        </LinearGradient>
      )}

      {status === 'completed' && (
        <View style={styles.starsRow}>
          {[0, 1, 2].map((i) => <StarIcon key={i} filled={i < stars} size={12} />)}
        </View>
      )}
    </TouchableOpacity>
  );

  if (status === 'current') {
    return <Animated.View style={pulseStyle}>{circle}</Animated.View>;
  }
  return circle;
}

// ─── ChapterPath ─────────────────────────────────────────────────────────────

function ChapterPath({
  chapters,
  completedIds,
  currentChapterId,
  gradient,
  chapterProgressMap,
  onNodePress,
}: {
  chapters: ChapterNode[];
  completedIds: string[];
  currentChapterId: string | null;
  gradient: [string, string];
  chapterProgressMap: Record<string, { stars: 0 | 1 | 2 | 3 }>;
  onNodePress: (chapter: ChapterNode, nextChapterId: string | null) => void;
}) {
  if (chapters.length === 0) return null;

  const pathH = (chapters.length - 1) * ROW_HEIGHT + NODE_SIZE + 52;
  const donePath = gradient[0] + '99';
  const idlePath = colors.neutral[200];

  return (
    <View style={[styles.pathContainer, { height: pathH }]}>
      <Svg width={W} height={pathH} style={StyleSheet.absoluteFill} pointerEvents="none">
        {chapters.map((ch, i) => {
          if (i === 0) return null;
          const x1 = (NODE_X[(i - 1) % 4] as number) + NODE_SIZE / 2;
          const y1 = (i - 1) * ROW_HEIGHT + NODE_SIZE / 2;
          const x2 = (NODE_X[i % 4] as number) + NODE_SIZE / 2;
          const y2 = i * ROW_HEIGHT + NODE_SIZE / 2;
          const prevDone = completedIds.includes(chapters[i - 1].id);
          return (
            <SvgPath
              key={ch.id}
              d={`M ${x1} ${y1} C ${x1} ${y1 + 46} ${x2} ${y2 - 46} ${x2} ${y2}`}
              stroke={prevDone ? donePath : idlePath}
              strokeWidth="4"
              strokeDasharray="8 6"
              fill="none"
            />
          );
        })}
      </Svg>

      {chapters.map((chapter, i) => {
        const status = getNodeStatus(chapter.id, completedIds, currentChapterId);
        const nextChapterId = chapters[i + 1]?.id ?? null;
        const stars = (chapterProgressMap[chapter.id]?.stars ?? 0) as 0 | 1 | 2 | 3;
        const nodeX = NODE_X[i % 4] as number;
        // Center the wider wrapper on the node's x position
        const wrapperLeft = nodeX - (LABEL_W - NODE_SIZE) / 2;
        const y = i * ROW_HEIGHT;

        return (
          <View key={chapter.id} style={[styles.nodeWrapper, { left: wrapperLeft, top: y }]}>
            <NodeButton
              status={status}
              gradient={gradient}
              stars={stars}
              onPress={() => onNodePress(chapter, nextChapterId)}
            />
            <Text
              style={[styles.nodeLabelText, status === 'locked' && styles.nodeLabelLocked]}
              numberOfLines={2}
            >
              {chapter.title}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// ─── ArcSection ──────────────────────────────────────────────────────────────

function ArcSection({
  arc, chapters, gradient, completedIds, currentChapterId, chapterProgressMap, onNodePress,
}: {
  arc: StoryArc;
  chapters: ChapterNode[];
  gradient: [string, string];
  completedIds: string[];
  currentChapterId: string | null;
  chapterProgressMap: Record<string, { stars: 0 | 1 | 2 | 3 }>;
  onNodePress: (chapter: ChapterNode, nextChapterId: string | null) => void;
}) {
  return (
    <View style={styles.arcSection}>
      <LinearGradient colors={gradient} style={styles.arcBanner} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <Text style={styles.arcEmoji}>{arc.coverEmoji}</Text>
        <View style={styles.arcInfo}>
          <Text style={styles.arcTitle}>{arc.title}</Text>
          <Text style={styles.arcDesc} numberOfLines={2}>{arc.description}</Text>
        </View>
      </LinearGradient>
      <ChapterPath
        chapters={chapters}
        completedIds={completedIds}
        currentChapterId={currentChapterId}
        gradient={gradient}
        chapterProgressMap={chapterProgressMap}
        onNodePress={onNodePress}
      />
    </View>
  );
}

function LockedArcBanner({ arc }: { arc: StoryArc }) {
  return (
    <View style={styles.lockedBanner}>
      <Text style={styles.lockedEmoji}>{arc.coverEmoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.lockedTitle}>{arc.title}</Text>
        <Text style={styles.lockedDesc}>Önceki bölümleri bitirerek kilidi aç</Text>
      </View>
      <LockIcon size={20} color={colors.neutral[400]} />
    </View>
  );
}

// ─── AdventureMapScreen ───────────────────────────────────────────────────────

export function AdventureMapScreen() {
  const navigation = useNavigation<Nav>();
  const { activeChild } = useChildStore();
  const { storyState, arcs, loadStoryState, loading } = useStoryStore();
  const headerAnim = useSpringIn(0);
  const bodyAnim   = useSpringIn(140);

  useFocusEffect(
    React.useCallback(() => {
      if (activeChild) {
        loadStoryState(activeChild.id, activeChild.currentPhase);
      }
    }, [activeChild?.id]),
  );

  // Chapters are static — derive them synchronously from bundled data.
  const arcChapters = React.useMemo<Record<string, ChapterNode[]>>(() => {
    const map: Record<string, ChapterNode[]> = {};
    arcs.forEach((arc) => { map[arc.id] = getArcChapters(arc.id); });
    return map;
  }, [arcs]);

  const handleNodePress = (chapter: ChapterNode, nextChapterId: string | null) => {
    if (!activeChild) return;
    navigation.navigate('Exercise', {
      screen: 'StoryChapter',
      params: { chapterId: chapter.id, childId: activeChild.id, nextChapterId },
    });
  };

  const isLoading = loading;
  const level  = storyState?.level ?? 1;
  const xp     = storyState?.xp ?? 0;
  const coins  = storyState?.coins ?? 0;
  const { current: xpNow, needed: xpNeeded, percent: xpPct } = xpProgress(xp, level);
  const unlockedArcIds = storyState?.unlockedArcIds ?? [];
  const firstLockedArc = arcs.find((a) => !unlockedArcIds.includes(a.id));
  const visibleArcs    = arcs.filter((a) => unlockedArcIds.includes(a.id) || a.id === firstLockedArc?.id);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <Animated.View style={headerAnim}>
        <LinearGradient colors={[colors.tangerine[400], colors.tangerine[600]]} style={styles.header}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerTitle}>Macera Haritası</Text>
              {activeChild && (
                <Text style={styles.headerSub}>{activeChild.avatarEmoji} {activeChild.name}</Text>
              )}
            </View>
            <View style={styles.headerBadges}>
              <View style={styles.coinBadge}>
                <Text style={styles.coinEmoji}>🪙</Text>
                <Text style={styles.coinText}>{coins}</Text>
              </View>
              <View style={styles.levelBadge}>
                <Text style={styles.levelText}>Sv.{level}</Text>
              </View>
            </View>
          </View>
          <View style={styles.xpRow}>
            <Text style={styles.xpLabel}>XP</Text>
            <View style={styles.xpTrack}>
              <View style={[styles.xpFill, { width: `${xpPct * 100}%` as any }]} />
            </View>
            <Text style={styles.xpText}>{xpNow}/{xpNeeded}</Text>
          </View>
        </LinearGradient>
      </Animated.View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.tangerine[500]} />
        </View>
      ) : !activeChild ? (
        <View style={styles.centered}>
          <CompanionWidget mood="idle" message="Bir profil seç!" size={90} animate />
          <Text style={styles.emptyTitle}>Çocuk profili seç</Text>
          <Text style={styles.emptyDesc}>Ana sayfadan bir çocuk profili seçerek başla</Text>
        </View>
      ) : arcs.length === 0 ? (
        <View style={styles.centered}>
          <CompanionWidget mood="happy" message="Yakında geliyor!" size={90} animate />
          <Text style={styles.emptyTitle}>Yakında!</Text>
          <Text style={styles.emptyDesc}>Hikaye bölümleri çok yakında geliyor</Text>
        </View>
      ) : (
        <Animated.View style={[{ flex: 1 }, bodyAnim]}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            {visibleArcs.map((arc, idx) => {
              const isLocked = !unlockedArcIds.includes(arc.id);
              const gradient = ARC_GRADIENTS[idx % ARC_GRADIENTS.length];
              return isLocked ? (
                <LockedArcBanner key={arc.id} arc={arc} />
              ) : (
                <ArcSection
                  key={arc.id}
                  arc={arc}
                  chapters={arcChapters[arc.id] ?? []}
                  gradient={gradient}
                  completedIds={storyState?.completedChapterIds ?? []}
                  currentChapterId={storyState?.currentChapterId ?? null}
                  chapterProgressMap={storyState?.chapterProgress ?? {}}
                  onNodePress={handleNodePress}
                />
              );
            })}
            <View style={{ height: spacing[10] }} />
          </ScrollView>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  // Header
  header: { paddingHorizontal: spacing[6], paddingTop: spacing[2], paddingBottom: spacing[4], gap: spacing[3] },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes['2xl'], color: colors.white },
  headerSub:   { fontFamily: typography.fonts.medium, fontSize: typography.sizes.sm, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  headerBadges: { flexDirection: 'row', gap: spacing[2], alignItems: 'center' },
  coinBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: radius.full,
    paddingHorizontal: spacing[3], paddingVertical: spacing[1],
  },
  coinEmoji: { fontSize: 14 },
  coinText:  { fontFamily: typography.fonts.bold, fontSize: typography.sizes.sm, color: colors.white },
  levelBadge: {
    backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: radius.full,
    paddingHorizontal: spacing[3], paddingVertical: spacing[1],
  },
  levelText: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.sm, color: colors.white },
  xpRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  xpLabel: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.xs, color: 'rgba(255,255,255,0.8)', width: 22 },
  xpTrack: {
    flex: 1, height: 8, backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: radius.full, overflow: 'hidden',
  },
  xpFill: { height: '100%', backgroundColor: colors.white, borderRadius: radius.full },
  xpText: { fontFamily: typography.fonts.medium, fontSize: typography.sizes.xs, color: 'rgba(255,255,255,0.8)', width: 46, textAlign: 'right' },

  // Loading / empty
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing[4], paddingHorizontal: spacing[8] },
  emptyTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.xl, color: colors.text, textAlign: 'center' },
  emptyDesc:  { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textMuted, textAlign: 'center' },

  // Scroll
  scroll: { paddingBottom: spacing[4] },

  // Arc section
  arcSection: { marginBottom: spacing[6] },
  arcBanner: {
    marginHorizontal: spacing[5], marginTop: spacing[5],
    borderRadius: radius.xl, padding: spacing[4],
    flexDirection: 'row', alignItems: 'center', gap: spacing[3],
    ...shadows.tangerine,
  },
  arcEmoji: { fontSize: 36 },
  arcInfo:  { flex: 1 },
  arcTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.lg, color: colors.white },
  arcDesc:  { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: 'rgba(255,255,255,0.85)', marginTop: 2 },

  // Locked arc banner
  lockedBanner: {
    marginHorizontal: spacing[5], marginTop: spacing[5],
    borderRadius: radius.xl, padding: spacing[4],
    flexDirection: 'row', alignItems: 'center', gap: spacing[3],
    backgroundColor: colors.surfaceVariant,
    borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed',
  },
  lockedEmoji: { fontSize: 32, opacity: 0.4 },
  lockedTitle: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.base, color: colors.textSecondary },
  lockedDesc:  { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textMuted, marginTop: 2 },

  // Chapter path container
  pathContainer: { position: 'relative', width: W, marginTop: spacing[2] },

  // Node
  nodeWrapper: { position: 'absolute', width: LABEL_W, alignItems: 'center' },
  nodeTouchable: { width: NODE_SIZE, alignItems: 'center' },
  nodeCircle: {
    width: NODE_SIZE, height: NODE_SIZE, borderRadius: NODE_SIZE / 2,
    alignItems: 'center', justifyContent: 'center',
    ...shadows.md,
  },
  nodeCircleLocked: { backgroundColor: colors.neutral[100], borderWidth: 2, borderColor: colors.neutral[200] },
  starsRow: { flexDirection: 'row', gap: 2, marginTop: 5 },
  nodeLabelText: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
  },
  nodeLabelLocked: { color: colors.textMuted },
});
