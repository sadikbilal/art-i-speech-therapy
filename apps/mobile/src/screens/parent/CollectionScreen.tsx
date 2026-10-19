import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useStoryStore } from '../../store/storyStore';
import { STICKER_CATALOG, TOTAL_STICKERS } from '../../data/stickers';
import { StickerCard } from '../../components/collection/StickerCard';
import { Sticker, StickerCategory } from '../../types';
import { colors, typography, spacing, radius, shadows } from '../../theme';

const { width: W } = Dimensions.get('window');
const COLS = 3;
const CARD_GAP = spacing[3];
const CARD_SIZE = Math.floor((W - spacing[4] * 2 - CARD_GAP * (COLS - 1)) / COLS);

// ─── Category filter tabs ─────────────────────────────────────────────────────

type FilterTab = 'tümü' | StickerCategory;

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'tümü',     label: 'Tümü' },
  { key: 'harfler',  label: 'Harfler' },
  { key: 'macera',   label: 'Macera' },
  { key: 'hayvanlar', label: 'Hayvanlar' },
  { key: 'özel',     label: 'Özel' },
];

function FilterPill({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.pill, active && styles.pillActive]}
    >
      <Text style={[styles.pillText, active && styles.pillTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

// ─── Detail modal (full sticker info) ────────────────────────────────────────

function StickerDetailModal({
  sticker,
  onClose,
}: {
  sticker: Sticker | null;
  onClose: () => void;
}) {
  const scale   = useSharedValue(0.85);
  const opacity = useSharedValue(0);

  React.useEffect(() => {
    if (sticker) {
      scale.value   = withSpring(1, { damping: 14, stiffness: 220 });
      opacity.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.ease) });
    } else {
      scale.value   = withTiming(0.85, { duration: 160 });
      opacity.value = withTiming(0, { duration: 160 });
    }
  }, [sticker]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const RARITY_COLORS: Record<string, [string, string]> = {
    common:    [colors.neutral[100],  colors.neutral[200]],
    rare:      [colors.sky[100],      colors.sky[300]],
    epic:      [colors.violet[200],   colors.violet[400]],
    legendary: [colors.golden[200],   colors.golden[400]],
  };

  const RARITY_LABEL: Record<string, string> = {
    common:    'Normal',
    rare:      'Nadir',
    epic:      'Epik',
    legendary: 'Efsane',
  };

  if (!sticker) return null;

  const gradientColors = RARITY_COLORS[sticker.rarity];

  return (
    <Modal
      visible={!!sticker}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.detailBackdrop} onPress={onClose}>
        <Animated.View style={[styles.detailCard, cardStyle]}>
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.detailHeader}
          >
            <Text style={styles.detailEmoji}>{sticker.emoji}</Text>
          </LinearGradient>
          <View style={styles.detailBody}>
            <View style={styles.detailTitleRow}>
              <Text style={styles.detailName}>{sticker.name}</Text>
              <View style={[
                styles.detailRarityBadge,
                { backgroundColor: gradientColors[0] }
              ]}>
                <Text style={[
                  styles.detailRarityText,
                  { color: sticker.rarity === 'common' ? colors.neutral[700] : colors.text }
                ]}>
                  {RARITY_LABEL[sticker.rarity]}
                </Text>
              </View>
            </View>
            <Text style={styles.detailDesc}>{sticker.description}</Text>
            <Text style={styles.detailCategory}>
              {sticker.category.charAt(0).toUpperCase() + sticker.category.slice(1)}
            </Text>
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

// ─── CollectionScreen ─────────────────────────────────────────────────────────

export function CollectionScreen() {
  const { storyState } = useStoryStore();
  const collectedIds = storyState?.collectedStickerIds ?? [];

  const [activeTab, setActiveTab] = useState<FilterTab>('tümü');
  const [selectedSticker, setSelectedSticker] = useState<Sticker | null>(null);

  const filteredStickers = useMemo<Sticker[]>(() => {
    if (activeTab === 'tümü') return STICKER_CATALOG;
    return STICKER_CATALOG.filter((s) => s.category === activeTab);
  }, [activeTab]);

  const collectedCount = STICKER_CATALOG.filter((s) =>
    collectedIds.includes(s.id),
  ).length;

  const progressPercent = TOTAL_STICKERS > 0 ? collectedCount / TOTAL_STICKERS : 0;

  const renderItem = ({ item, index }: { item: Sticker; index: number }) => {
    const isCollected = collectedIds.includes(item.id);
    const marginRight = (index % COLS !== COLS - 1) ? CARD_GAP : 0;
    return (
      <View style={{ marginRight, marginBottom: CARD_GAP }}>
        <StickerCard
          sticker={item}
          collected={isCollected}
          size={CARD_SIZE}
          onPress={() => setSelectedSticker(item)}
        />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* ── Header ── */}
      <LinearGradient
        colors={[colors.violet[400], colors.violet[600]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Koleksiyonum</Text>
            <Text style={styles.headerSub}>Çıkartmalarını topla!</Text>
          </View>
          <View style={styles.countBadge}>
            <Text style={styles.countNum}>{collectedCount}</Text>
            <Text style={styles.countTotal}>/ {TOTAL_STICKERS}</Text>
          </View>
        </View>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.round(progressPercent * 100)}%` },
            ]}
          />
        </View>
        <Text style={styles.progressLabel}>
          {Math.round(progressPercent * 100)}% tamamlandı
        </Text>
      </LinearGradient>

      {/* ── Filter tabs ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
        style={styles.tabsScroll}
      >
        {TABS.map((t) => (
          <FilterPill
            key={t.key}
            label={t.label}
            active={activeTab === t.key}
            onPress={() => setActiveTab(t.key)}
          />
        ))}
      </ScrollView>

      {/* ── Sticker count for current tab ── */}
      <View style={styles.tabCountRow}>
        <Text style={styles.tabCount}>
          {filteredStickers.filter((s) => collectedIds.includes(s.id)).length}
          {' / '}
          {filteredStickers.length} toplandı
        </Text>
      </View>

      {/* ── Grid ── */}
      <FlatList
        data={filteredStickers}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        numColumns={COLS}
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={styles.row}
      />

      {/* ── Sticker detail modal ── */}
      <StickerDetailModal
        sticker={selectedSticker}
        onClose={() => setSelectedSticker(null)}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Header
  header: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[5],
    paddingBottom: spacing[6],
    gap: spacing[3],
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes['2xl'],
    color: colors.white,
  },
  headerSub: {
    fontFamily: typography.fonts.medium,
    fontSize: typography.sizes.sm,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  countBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: radius.xl,
    gap: 3,
  },
  countNum: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes['2xl'],
    color: colors.white,
  },
  countTotal: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.sm,
    color: 'rgba(255,255,255,0.75)',
  },
  progressTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.white,
    borderRadius: radius.full,
  },
  progressLabel: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.xs,
    color: 'rgba(255,255,255,0.75)',
    marginTop: -spacing[1],
  },

  // Tabs
  tabsScroll: {
    flexGrow: 0,
    flexShrink: 0,
    marginTop: spacing[4],
  },
  tabsRow: {
    paddingHorizontal: spacing[4],
    gap: spacing[2],
    flexDirection: 'row',
  },
  pill: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.violet[500],
    borderColor: colors.violet[500],
  },
  pillText: {
    fontFamily: typography.fonts.bold,
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
  },
  pillTextActive: {
    color: colors.white,
  },

  // Tab count
  tabCountRow: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[1],
  },
  tabCount: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },

  // Grid
  grid: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[8],
  },
  row: {
    justifyContent: 'flex-start',
  },

  // Detail modal
  detailBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,10,5,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[8],
  },
  detailCard: {
    width: '100%',
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    backgroundColor: colors.surface,
    ...shadows.lg,
  },
  detailHeader: {
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailEmoji: {
    fontSize: 72,
    lineHeight: 88,
  },
  detailBody: {
    padding: spacing[5],
    gap: spacing[3],
  },
  detailTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
    flexWrap: 'wrap',
  },
  detailName: {
    fontFamily: typography.fonts.black,
    fontSize: typography.sizes.xl,
    color: colors.text,
    flex: 1,
  },
  detailRarityBadge: {
    borderRadius: radius.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
  },
  detailRarityText: {
    fontFamily: typography.fonts.extraBold,
    fontSize: typography.sizes.xs,
    letterSpacing: 0.3,
  },
  detailDesc: {
    fontFamily: typography.fonts.medium,
    fontSize: typography.sizes.base,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  detailCategory: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
});
