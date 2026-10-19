import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, TextInput, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { useAuthStore } from '../../store/authStore';
import { getLinkedPatients, getChildById, linkPatient } from '../../services/firebase/firestore';
import { Child } from '../../types';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { Button } from '../../components/ui/Button';
import { colors, typography, spacing, radius, shadows } from '../../theme';

function PlusIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M12 5v14M5 12h14" stroke={colors.white} strokeWidth="2.5" strokeLinecap="round" />
    </Svg>
  );
}

function UserIcon() {
  return (
    <Svg width={32} height={32} viewBox="0 0 24 24" fill="none">
      <Path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" stroke={colors.violet[400]} strokeWidth="1.5" strokeLinecap="round" />
      <Circle cx="12" cy="7" r="4" stroke={colors.violet[400]} strokeWidth="1.5" />
    </Svg>
  );
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill={filled ? colors.golden[400] : 'none'}>
      <Path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        stroke={colors.golden[400]}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function PatientCard({ child }: { child: Child }) {
  const phaseLabel = `Faz ${child.currentPhase}`;
  const scorePercent = child.totalSessions > 0
    ? Math.min(100, Math.round((child.totalStars / (child.totalSessions * 3)) * 100))
    : null;

  return (
    <View style={styles.card}>
      <View style={styles.cardAvatar}>
        <Text style={styles.cardEmoji}>{child.avatarEmoji}</Text>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardName}>{child.name}</Text>
        <Text style={styles.cardAge}>{child.age} yaş · {phaseLabel}</Text>
        <View style={styles.cardStats}>
          <View style={styles.statPill}>
            <Text style={styles.statValue}>{child.totalSessions}</Text>
            <Text style={styles.statLabel}> seans</Text>
          </View>
          <View style={styles.statPill}>
            <StarIcon filled />
            <Text style={styles.statValue}> {child.totalStars}</Text>
          </View>
          {scorePercent !== null && (
            <View style={[styles.statPill, styles.scorePill]}>
              <Text style={[styles.statValue, { color: scorePercent >= 70 ? colors.mint[700] : colors.coral[600] }]}>
                %{scorePercent}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <View style={styles.empty}>
      <MisiCat mood="idle" size={90} animate={false} />
      <Text style={styles.emptyTitle}>Henüz hasta eklemedin</Text>
      <Text style={styles.emptySub}>
        Ebeveynden aldığın <Text style={styles.emptyBold}>hasta kodunu</Text> girerek danışanını ekle.
      </Text>
      <Button title="Hasta Ekle" onPress={onAdd} variant="primary" size="lg" style={{ marginTop: spacing[4] }} />
    </View>
  );
}

export function TherapistDashboardScreen() {
  const { user } = useAuthStore();
  const [patients, setPatients]         = useState<Child[]>([]);
  const [loading, setLoading]           = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [code, setCode]                 = useState('');
  const [linking, setLinking]           = useState(false);
  const [linkError, setLinkError]       = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await getLinkedPatients(user.uid);
      setPatients(list);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const handleLink = async () => {
    const trimmed = code.trim();
    if (!trimmed) { setLinkError('Hasta kodunu gir.'); return; }
    if (!user) return;

    setLinking(true);
    setLinkError(null);
    try {
      const child = await getChildById(trimmed);
      if (!child) {
        setLinkError('Bu koda ait hasta bulunamadı. Ebeveynden doğru kodu iste.');
        return;
      }
      if (child.linkedTherapists?.includes(user.uid)) {
        setLinkError('Bu hasta zaten listenizde.');
        return;
      }
      await linkPatient(trimmed, user.uid);
      setModalVisible(false);
      setCode('');
      load();
    } catch {
      setLinkError('Bağlantı kurulamadı. Tekrar dene.');
    } finally {
      setLinking(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <LinearGradient colors={[colors.violet[500], colors.violet[700]]} style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>Merhaba,</Text>
            <Text style={styles.userName}>{user?.displayName ?? 'Terapist'}</Text>
          </View>
          <MisiCat mood="happy" size={56} animate={false} />
        </View>
        <View style={styles.headerMeta}>
          <View style={styles.metaBadge}>
            <UserIcon />
            <Text style={styles.metaText}>{patients.length} hasta</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.body}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Hastalarım</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
            <PlusIcon />
            <Text style={styles.addBtnText}>Hasta Ekle</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator style={{ marginTop: spacing[10] }} color={colors.violet[500]} size="large" />
        ) : patients.length === 0 ? (
          <EmptyState onAdd={() => setModalVisible(true)} />
        ) : (
          <FlatList
            data={patients}
            keyExtractor={(c) => c.id}
            renderItem={({ item }) => <PatientCard child={item} />}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      {/* Hasta ekleme modal */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Hasta Ekle</Text>
            <Text style={styles.modalSub}>
              Ebeveynden <Text style={styles.modalBold}>Profil → Hasta Kodu</Text> bölümünden aldığın kodu gir.
            </Text>

            {linkError && (
              <View style={styles.modalError}>
                <Text style={styles.modalErrorText}>{linkError}</Text>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Hasta Kodu</Text>
              <TextInput
                style={styles.input}
                value={code}
                onChangeText={(t) => { setCode(t); setLinkError(null); }}
                placeholder="örn. abc123def456"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
              />
            </View>

            <View style={styles.modalActions}>
              <Button
                title="İptal"
                onPress={() => { setModalVisible(false); setCode(''); setLinkError(null); }}
                variant="outline"
                size="md"
                style={{ flex: 1 }}
              />
              <Button
                title="Ekle"
                onPress={handleLink}
                loading={linking}
                variant="primary"
                size="md"
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[4],
    paddingBottom: spacing[6],
    gap: spacing[4],
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  greeting:  { fontFamily: typography.fonts.regular, fontSize: typography.sizes.base, color: 'rgba(255,255,255,0.8)' },
  userName:  { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes['2xl'], color: colors.white },
  headerMeta: { flexDirection: 'row', gap: spacing[3] },
  metaBadge: {
    flexDirection: 'row', alignItems: 'center', gap: spacing[2],
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: spacing[3], paddingVertical: spacing[2],
    borderRadius: radius.full,
  },
  metaText: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm, color: colors.white },
  body: { flex: 1, paddingHorizontal: spacing[5] },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: spacing[4],
  },
  sectionTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.xl, color: colors.text },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing[2],
    backgroundColor: colors.violet[500],
    paddingHorizontal: spacing[4], paddingVertical: spacing[2],
    borderRadius: radius.full,
  },
  addBtnText: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.sm, color: colors.white },
  list: { gap: spacing[3], paddingBottom: spacing[8] },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: spacing[4],
    backgroundColor: colors.white,
    borderRadius: radius['2xl'],
    padding: spacing[4],
    ...shadows.sm,
    borderWidth: 1, borderColor: colors.border,
  },
  cardAvatar: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.violet[50],
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.violet[200],
  },
  cardEmoji: { fontSize: 28 },
  cardBody:  { flex: 1, gap: spacing[1] },
  cardName:  { fontFamily: typography.fonts.bold, fontSize: typography.sizes.base, color: colors.text },
  cardAge:   { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textMuted },
  cardStats: { flexDirection: 'row', gap: spacing[2], marginTop: spacing[1] },
  statPill: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: spacing[2], paddingVertical: 2,
    borderRadius: radius.full,
  },
  scorePill: { backgroundColor: colors.mint[50] },
  statValue: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.xs, color: colors.text },
  statLabel: { fontFamily: typography.fonts.regular, fontSize: typography.sizes.xs, color: colors.textMuted },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing[3], paddingHorizontal: spacing[6] },
  emptyTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.xl, color: colors.text },
  emptySub: { fontFamily: typography.fonts.regular, fontSize: typography.sizes.base, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  emptyBold: { fontFamily: typography.fonts.bold, color: colors.violet[600] },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modal: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    padding: spacing[6],
    gap: spacing[4],
    paddingBottom: spacing[10],
  },
  modalTitle:     { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.xl, color: colors.text },
  modalSub:       { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textSecondary, lineHeight: 20 },
  modalBold:      { fontFamily: typography.fonts.bold, color: colors.violet[600] },
  modalError: {
    backgroundColor: colors.coral[50], borderRadius: radius.md,
    padding: spacing[3], borderLeftWidth: 3, borderLeftColor: colors.coral[500],
  },
  modalErrorText: { fontFamily: typography.fonts.medium, fontSize: typography.sizes.sm, color: colors.coral[700] },
  inputGroup:     { gap: spacing[2] },
  inputLabel:     { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm, color: colors.textSecondary },
  input: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.lg,
    paddingHorizontal: spacing[4], paddingVertical: spacing[4],
    fontFamily: typography.fonts.regular, fontSize: typography.sizes.base,
    color: colors.text, borderWidth: 1.5, borderColor: colors.border,
  },
  modalActions: { flexDirection: 'row', gap: spacing[3] },
});
