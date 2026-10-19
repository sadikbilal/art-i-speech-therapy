import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Pressable, Modal, Alert, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { RootStackParamList } from '../../navigation/types';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { SpeechBubble } from '../../components/illustrations/SpeechBubble';
import { WaveBackground } from '../../components/illustrations/WaveBackground';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { StreakWidget, DailyChallengeCard, StreakMilestoneModal } from '../../components/streak';
import { useAuthStore } from '../../store/authStore';
import { useChildStore } from '../../store/childStore';
import { useStoryStore } from '../../store/storyStore';
import { colors, typography, spacing, radius, shadows } from '../../theme';
import { PHASES } from '../../utils/letters';
import { useSpringIn } from '../../utils/animations';
import { getTodayChallenge, getChallengeProgress } from '../../utils/dailyChallenge';
import { StreakMilestone } from '../../types';
import Animated from 'react-native-reanimated';

type Nav = StackNavigationProp<RootStackParamList>;

function BellIcon() {
  return <Svg width={22} height={22} viewBox="0 0 24 24" fill="none"><Path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" stroke={colors.white} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></Svg>;
}
function PlusIcon() {
  return <Svg width={14} height={14} viewBox="0 0 24 24" fill="none"><Path d="M12 5v14M5 12h14" stroke={colors.tangerine[600]} strokeWidth="2.5" strokeLinecap="round"/></Svg>;
}
function RocketIcon({ color }: { color: string }) {
  return <Svg width={22} height={22} viewBox="0 0 24 24" fill="none"><Path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 00-2.91-.09z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><Path d="M12 15l-3-3a22 22 0 012-3.95A12.88 12.88 0 0122 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 01-4 2z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></Svg>;
}
function StarIcon({ filled }: { filled: boolean }) {
  return <Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill={filled ? colors.golden[400] : colors.neutral[200]} stroke={filled ? colors.golden[500] : colors.neutral[300]} strokeWidth="1"/></Svg>;
}
function TargetIcon() {
  return <Svg width={20} height={20} viewBox="0 0 24 24" fill="none"><Circle cx="12" cy="12" r="10" stroke={colors.mint[500]} strokeWidth="2"/><Circle cx="12" cy="12" r="6" stroke={colors.mint[500]} strokeWidth="2"/><Circle cx="12" cy="12" r="2" fill={colors.mint[500]}/></Svg>;
}
function BookIcon() {
  return <Svg width={20} height={20} viewBox="0 0 24 24" fill="none"><Path d="M4 19.5A2.5 2.5 0 016.5 17H20" stroke={colors.sky[500]} strokeWidth="2" strokeLinecap="round"/><Path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" stroke={colors.sky[500]} strokeWidth="2"/></Svg>;
}
function CheckIcon({ color }: { color: string }) {
  return <Svg width={18} height={18} viewBox="0 0 24 24" fill="none"><Path d="M5 12l5 5L20 7" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></Svg>;
}

const AVATARS = ['🐶','🐱','🐭','🐹','🐰','🦊','🐸','🐨','🐼','🦁','🐯','🐮','🐷','🦋','🐙'];

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { user } = useAuthStore();
  const { children, activeChild, fetchChildren, updateChild, deleteChild } = useChildStore();
  const { storyState, loadStoryState, checkAndUpdateStreak } = useStoryStore();

  const [milestone, setMilestone] = useState<StreakMilestone | null>(null);

  useEffect(() => {
    if (activeChild) {
      loadStoryState(activeChild.id, activeChild.currentPhase).then(async () => {
        const { milestoneHit } = await checkAndUpdateStreak(activeChild.id);
        if (milestoneHit) setMilestone(milestoneHit);
      });
    }
  }, [activeChild?.id]);

  const todayChallenge = activeChild ? getTodayChallenge(activeChild.id) : null;
  const challengeProgress =
    storyState && todayChallenge
      ? getChallengeProgress(todayChallenge, storyState)
      : { current: 0, done: false };

  // edit/delete state
  const [editTarget, setEditTarget] = useState<typeof children[0] | null>(null);
  const [editName, setEditName] = useState('');
  const [editAge, setEditAge] = useState(4);
  const [editAvatar, setEditAvatar] = useState('🐶');

  useEffect(() => { if (user) fetchChildren(user.uid); }, [user?.uid]);

  const firstName    = user?.displayName?.split(' ')[0] ?? 'Merhaba';
  const currentPhase = activeChild?.currentPhase ?? 1;
  const headerAnim   = useSpringIn(0);
  const bodyAnim     = useSpringIn(150);

  const openEdit = (child: typeof children[0]) => {
    setEditTarget(child);
    setEditName(child.name);
    setEditAge(child.age);
    setEditAvatar(child.avatarEmoji);
  };

  const handleSaveEdit = async () => {
    if (!editTarget || !editName.trim()) return;
    const ageBand = editAge <= 3 ? '2-3' as const : '4-6' as const;
    await updateChild(editTarget.id, { name: editName.trim(), age: editAge, ageBand, avatarEmoji: editAvatar });
    setEditTarget(null);
  };

  const handleDelete = (child: typeof children[0]) => {
    Alert.alert(
      'Profili Sil',
      `${child.name} profilini silmek istediğine emin misin?`,
      [
        { text: 'İptal', style: 'cancel' },
        { text: 'Sil', style: 'destructive', onPress: () => deleteChild(child.id) },
      ],
    );
  };

  const startExercise = () => {
    if (activeChild) navigation.navigate('Exercise', { screen: 'LetterSelect', params: { childId: activeChild.id } });
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── Header ── */}
        <View style={styles.headerContainer}>
          <WaveBackground color1={colors.tangerine[400]} color2={colors.tangerine[600]} height={300} variant="wave" />
          <Animated.View style={[styles.headerContent, headerAnim]}>
            <View style={styles.headerTop}>
              <View>
                <Text style={styles.greeting}>Merhaba, {firstName}!</Text>
                <Text style={styles.subGreeting}>Bugün ne öğrenelim?</Text>
              </View>
              <TouchableOpacity style={styles.notifBtn}>
                <BellIcon />
              </TouchableOpacity>
            </View>
            <View style={styles.mascotRow}>
              <MisiCat mood="happy" size={110} animate />
              <SpeechBubble text="Bugün hangi harfi öğrenelim?" color={colors.white} />
            </View>
          </Animated.View>
        </View>

        <Animated.View style={[styles.body, bodyAnim]}>
          {/* ── Children ── */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Çocuklar</Text>
              <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('AddChild')}>
                <PlusIcon />
                <Text style={styles.addBtnText}>Ekle</Text>
              </TouchableOpacity>
            </View>

            {children.length === 0 ? (
              <TouchableOpacity style={styles.emptyCard} onPress={() => navigation.navigate('AddChild')}>
                <Text style={styles.emptyCardText}>Çocuk profili ekle</Text>
                <Text style={styles.emptyCardSub}>Egzersizleri takip etmeye başla</Text>
              </TouchableOpacity>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.childScroll}>
                {children.map((child) => {
                  const isActive = activeChild?.id === child.id;
                  return (
                    <Pressable
                      key={child.id}
                      style={[styles.childCard, isActive && styles.childCardActive]}
                      onPress={() => useChildStore.getState().setActiveChild(child)}
                      onLongPress={() => openEdit(child)}
                      delayLongPress={400}
                    >
                      <Text style={styles.childAvatar}>{child.avatarEmoji}</Text>
                      <Text style={styles.childName}>{child.name}</Text>
                      <Text style={styles.childAge}>{child.age} yaş</Text>
                      {isActive && <View style={styles.activeIndicator} />}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* ── Stats ── */}
          {activeChild && (
            <View style={styles.statsRow}>
              <StatCard icon={<StarIcon filled />} value={String(activeChild.totalStars)} label="Yıldız" accent={colors.golden[400]} />
              <StatCard icon={<TargetIcon />} value={String(activeChild.totalSessions)} label="Egzersiz" accent={colors.mint[500]} />
              <StatCard icon={<BookIcon />} value={`A.${currentPhase}`} label="Seviye" accent={colors.sky[500]} />
            </View>
          )}

          {/* ── Streak & Daily Challenge ── */}
          {activeChild && storyState && (
            <View style={styles.streakSection}>
              <StreakWidget
                streakDays={storyState.streakDays}
                lastPlayedAt={storyState.lastPlayedAt}
              />
              {todayChallenge && (
                <DailyChallengeCard
                  challenge={todayChallenge}
                  current={challengeProgress.current}
                  done={challengeProgress.done}
                />
              )}
            </View>
          )}

          {/* ── Start Button ── */}
          <TouchableOpacity onPress={startExercise} activeOpacity={0.88} style={styles.startCardWrapper}>
            <LinearGradient
              colors={[colors.tangerine[400], colors.tangerine[600]]}
              style={styles.startCard}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.startLeft}>
                <Badge label="Bugünün Egzersizi" tone="neutral" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }} textColor="rgba(255,255,255,0.85)" />
                <View style={styles.startTitleRow}>
                  <RocketIcon color={colors.white} />
                  <Text style={styles.startTitle}>Hadi Başlayalım!</Text>
                </View>
                <Text style={styles.startSub}>
                  {activeChild ? PHASES[currentPhase]?.description : 'Profil ekle ve başla'}
                </Text>
              </View>
              <RocketIcon color="rgba(255,255,255,0.25)" />
            </LinearGradient>
          </TouchableOpacity>

          {/* ── Adventure Map ── */}
          {activeChild && (
            <TouchableOpacity
              onPress={() => (navigation as any).navigate('AdventureMap')}
              activeOpacity={0.88}
              style={styles.mapCardWrapper}
            >
              <LinearGradient
                colors={[colors.violet[400], colors.violet[600]]}
                style={styles.mapCard}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.mapCardEmoji}>🗺️</Text>
                <View style={styles.mapCardBody}>
                  <Text style={styles.mapCardTitle}>Macera Haritası</Text>
                  <Text style={styles.mapCardSub}>Hikaye bölümlerini tamamla</Text>
                </View>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Path d="M9 18l6-6-6-6" stroke="rgba(255,255,255,0.8)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </LinearGradient>
            </TouchableOpacity>
          )}

          {/* ── Phases ── */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Aşamalar</Text>
            {Object.entries(PHASES).map(([phaseNum, info]) => {
              const n = Number(phaseNum);
              const done   = n < currentPhase;
              const active = n === currentPhase;
              return (
                <View key={phaseNum} style={[styles.phaseRow, active && styles.phaseRowActive]}>
                  <View style={[styles.phaseCircle, { backgroundColor: done || active ? info.color : colors.neutral[200] }]}>
                    {done
                      ? <CheckIcon color={colors.white} />
                      : <Text style={styles.phaseCircleNum}>{phaseNum}</Text>
                    }
                  </View>
                  <View style={styles.phaseInfo}>
                    <Text style={[styles.phaseLabel, active && styles.phaseLabelActive]}>{info.label}</Text>
                    <Text style={styles.phaseDesc}>{info.description}</Text>
                  </View>
                  {active && (
                    <View style={[styles.phaseBadge, { backgroundColor: info.color }]}>
                      <Text style={styles.phaseBadgeText}>Aktif</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </Animated.View>
      </ScrollView>

      <StreakMilestoneModal milestone={milestone} onClose={() => setMilestone(null)} />

      {/* ── Edit Child Modal ── */}
      <Modal visible={editTarget !== null} transparent animationType="slide" onRequestClose={() => setEditTarget(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Profili Düzenle</Text>

            <Text style={styles.modalLabel}>Ad</Text>
            <TextInput
              style={styles.modalInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Çocuğun adı"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
            />

            <Text style={styles.modalLabel}>Yaş</Text>
            <View style={styles.modalStepper}>
              <TouchableOpacity style={styles.stepBtn} onPress={() => setEditAge((a) => Math.max(1, a - 1))}>
                <Text style={styles.stepBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.stepNum}>{editAge}</Text>
              <TouchableOpacity style={styles.stepBtn} onPress={() => setEditAge((a) => Math.min(12, a + 1))}>
                <Text style={styles.stepBtnText}>+</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Avatar</Text>
            <View style={styles.avatarGrid}>
              {AVATARS.map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  style={[styles.avatarCell, editAvatar === emoji && styles.avatarCellActive]}
                  onPress={() => setEditAvatar(emoji)}
                >
                  <Text style={styles.avatarEmoji}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => { setEditTarget(null); handleDelete(editTarget!); }}
              >
                <Text style={styles.deleteBtnText}>Sil</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditTarget(null)}>
                <Text style={styles.cancelBtnText}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveEdit}>
                <Text style={styles.saveBtnText}>Kaydet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function StatCard({ icon, value, label, accent }: { icon: React.ReactNode; value: string; label: string; accent: string }) {
  return (
    <View style={[styles.statCard, { borderTopColor: accent, borderTopWidth: 3 }]}>
      {icon}
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: spacing[10] },

  headerContainer: { height: 300, position: 'relative' },
  headerContent: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    paddingHorizontal: spacing[6],
    paddingTop: spacing[4],
    gap: spacing[4],
  },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  greeting:    { fontSize: typography.sizes['2xl'], fontFamily: typography.fonts.extraBold, color: colors.white },
  subGreeting: { fontSize: typography.sizes.base, fontFamily: typography.fonts.medium, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  notifBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  mascotRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing[3], paddingBottom: spacing[4] },

  body: { paddingTop: spacing[4] },

  section: { paddingHorizontal: spacing[6], paddingTop: spacing[4], gap: spacing[3] },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: typography.sizes.lg, fontFamily: typography.fonts.extraBold, color: colors.text },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing[1] },
  addBtnText: { fontSize: typography.sizes.sm, fontFamily: typography.fonts.bold, color: colors.tangerine[600] },

  emptyCard: {
    borderRadius: radius.xl, borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed',
    padding: spacing[6], alignItems: 'center', gap: spacing[2], backgroundColor: colors.surfaceVariant,
  },
  emptyCardText: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.base, color: colors.text },
  emptyCardSub:  { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textMuted },

  childScroll: { marginHorizontal: -spacing[6], paddingHorizontal: spacing[6] },
  childCard: {
    marginRight: spacing[3],
    padding: spacing[4],
    borderRadius: radius.xl,
    backgroundColor: colors.white,
    alignItems: 'center',
    gap: spacing[1],
    width: 96,
    borderWidth: 2,
    borderColor: colors.border,
    ...shadows.sm,
    position: 'relative',
  },
  childCardActive: { borderColor: colors.tangerine[400], backgroundColor: colors.tangerine[50] },
  childAvatar: { fontSize: 32 },
  childName:   { fontFamily: typography.fonts.bold, fontSize: typography.sizes.sm, color: colors.text, textAlign: 'center' },
  childAge:    { fontFamily: typography.fonts.regular, fontSize: typography.sizes.xs, color: colors.textMuted },
  activeIndicator: { position: 'absolute', top: 8, right: 8, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.tangerine[500] },

  statsRow: { flexDirection: 'row', paddingHorizontal: spacing[6], paddingTop: spacing[4], gap: spacing[3] },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[4],
    alignItems: 'center',
    gap: spacing[1],
    ...shadows.sm,
  },
  statValue: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.lg, color: colors.text },
  statLabel: { fontFamily: typography.fonts.regular, fontSize: typography.sizes.xs, color: colors.textMuted },

  streakSection: { paddingHorizontal: spacing[6], paddingTop: spacing[4], gap: spacing[3] },

  mapCardWrapper: { marginHorizontal: spacing[6], marginTop: spacing[3], borderRadius: radius['2xl'], overflow: 'hidden', ...shadows.violet },
  mapCard: { flexDirection: 'row', alignItems: 'center', padding: spacing[4], gap: spacing[3] },
  mapCardEmoji: { fontSize: 28 },
  mapCardBody: { flex: 1 },
  mapCardTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.lg, color: colors.white },
  mapCardSub:   { fontFamily: typography.fonts.medium, fontSize: typography.sizes.sm, color: 'rgba(255,255,255,0.85)', marginTop: 1 },

  startCardWrapper: { marginHorizontal: spacing[6], marginTop: spacing[5], borderRadius: radius['2xl'], overflow: 'hidden', ...shadows.tangerine },
  startCard: { flexDirection: 'row', alignItems: 'center', padding: spacing[5], gap: spacing[4] },
  startLeft: { flex: 1, gap: spacing[1] },
  startTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  startTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes['2xl'], color: colors.white },
  startSub:   { fontFamily: typography.fonts.medium, fontSize: typography.sizes.sm, color: 'rgba(255,255,255,0.85)' },

  phaseRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.white, borderRadius: radius.lg,
    padding: spacing[4], gap: spacing[3], ...shadows.xs,
  },
  phaseRowActive: { borderWidth: 2, borderColor: colors.tangerine[200], backgroundColor: colors.tangerine[50] },
  phaseCircle: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  phaseCircleNum: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.base, color: colors.white },
  phaseInfo: { flex: 1 },
  phaseLabel: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.base, color: colors.textSecondary },
  phaseLabelActive: { color: colors.text },
  phaseDesc: { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textMuted },
  phaseBadge: { paddingHorizontal: spacing[3], paddingVertical: spacing[1], borderRadius: radius.full },
  phaseBadgeText: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.xs, color: colors.white },

  // ── Edit modal ──
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    padding: spacing[6],
    gap: spacing[4],
    ...shadows.lg,
  },
  modalTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.xl, color: colors.text },
  modalLabel: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm, color: colors.textSecondary, marginBottom: -spacing[2] },
  modalInput: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    fontFamily: typography.fonts.regular,
    fontSize: typography.sizes.base,
    color: colors.text,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  modalStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  stepBtn:  { padding: spacing[4], alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.xl, color: colors.tangerine[600] },
  stepNum:  { flex: 1, textAlign: 'center', fontFamily: typography.fonts.extraBold, fontSize: typography.sizes['2xl'], color: colors.text },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  avatarCell: {
    width: 44, height: 44, borderRadius: radius.md,
    borderWidth: 2, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surfaceVariant,
  },
  avatarCellActive: { borderColor: colors.tangerine[400], backgroundColor: colors.tangerine[50] },
  avatarEmoji: { fontSize: 24 },
  modalActions: { flexDirection: 'row', gap: spacing[3], paddingTop: spacing[2] },
  deleteBtn: { paddingVertical: spacing[3], paddingHorizontal: spacing[4], borderRadius: radius.lg, borderWidth: 2, borderColor: colors.coral[400] },
  deleteBtnText: { fontFamily: typography.fonts.bold, color: colors.coral[600], fontSize: typography.sizes.sm },
  cancelBtn: { flex: 1, paddingVertical: spacing[3], borderRadius: radius.lg, backgroundColor: colors.surfaceVariant, alignItems: 'center' },
  cancelBtnText: { fontFamily: typography.fonts.bold, color: colors.textSecondary, fontSize: typography.sizes.sm },
  saveBtn: { flex: 1, paddingVertical: spacing[3], borderRadius: radius.lg, backgroundColor: colors.tangerine[500], alignItems: 'center' },
  saveBtnText: { fontFamily: typography.fonts.bold, color: colors.white, fontSize: typography.sizes.sm },
});
