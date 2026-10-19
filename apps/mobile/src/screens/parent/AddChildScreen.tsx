import React, { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StackNavigationProp } from '@react-navigation/stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { RootStackParamList } from '../../navigation/types';
import { Button } from '../../components/ui/Button';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { useAuthStore } from '../../store/authStore';
import { useChildStore } from '../../store/childStore';
import { colors, typography, spacing, radius, shadows } from '../../theme';
import { AgeBand } from '../../types';

type Props = { navigation: StackNavigationProp<RootStackParamList, 'AddChild'> };

const AVATARS = ['🐶','🐱','🐭','🐹','🐰','🦊','🐸','🐨','🐼','🦁','🐯','🐮','🐷','🦋','🐙'];

function ArrowLeftIcon() {
  return <Svg width={18} height={18} viewBox="0 0 24 24" fill="none"><Path d="M19 12H5M12 5l-7 7 7 7" stroke={colors.white} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></Svg>;
}
function MinusIcon() {
  return <Svg width={20} height={20} viewBox="0 0 24 24" fill="none"><Path d="M5 12h14" stroke={colors.tangerine[600]} strokeWidth="2.5" strokeLinecap="round"/></Svg>;
}
function PlusIcon() {
  return <Svg width={20} height={20} viewBox="0 0 24 24" fill="none"><Path d="M12 5v14M5 12h14" stroke={colors.tangerine[600]} strokeWidth="2.5" strokeLinecap="round"/></Svg>;
}
function WarnIcon() {
  return <Svg width={16} height={16} viewBox="0 0 24 24" fill="none"><Path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke={colors.coral[600]} strokeWidth="2"/><Path d="M12 9v4M12 17h.01" stroke={colors.coral[600]} strokeWidth="2" strokeLinecap="round"/></Svg>;
}

function ageBand(age: number): AgeBand {
  return age <= 3 ? '2-3' : '4-6';
}

export function AddChildScreen({ navigation }: Props) {
  const { user }    = useAuthStore();
  const { addChild, loading } = useChildStore();
  const [name, setName]   = useState('');
  const [age, setAge]     = useState(4);
  const [avatar, setAvatar] = useState('🐶');
  const [error, setError]   = useState<string | null>(null);

  const handleSave = async () => {
    if (!name.trim()) { setError('Çocuğun adını gir.'); return; }
    if (!user) return;
    setError(null);
    try {
      await addChild(user.uid, { name: name.trim(), age, ageBand: ageBand(age), avatarEmoji: avatar });
      navigation.goBack();
    } catch {
      setError('Profil eklenemedi. Lütfen tekrar dene.');
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <LinearGradient colors={[colors.mint[400], colors.mint[600]]} style={styles.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <ArrowLeftIcon />
            <Text style={styles.backText}>Geri</Text>
          </TouchableOpacity>
          <MisiCat mood="excited" size={80} animate={false} />
          <Text style={styles.headerTitle}>Yeni Profil</Text>
          <Text style={styles.headerSub}>Çocuğunun bilgilerini gir</Text>
        </LinearGradient>

        <ScrollView style={styles.formCard} contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {error ? (
            <View style={styles.errorBox}>
              <WarnIcon />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Ad</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Çocuğunun adı"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
              autoFocus
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Yaş</Text>
            <View style={styles.stepper}>
              <TouchableOpacity style={styles.stepBtn} onPress={() => setAge((a) => Math.max(1, a - 1))}>
                <MinusIcon />
              </TouchableOpacity>
              <View style={styles.stepValue}>
                <Text style={styles.stepNum}>{age}</Text>
                <Text style={styles.stepBand}>({ageBand(age)} bandı)</Text>
              </View>
              <TouchableOpacity style={styles.stepBtn} onPress={() => setAge((a) => Math.min(12, a + 1))}>
                <PlusIcon />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Avatar</Text>
            <View style={styles.avatarGrid}>
              {AVATARS.map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  style={[styles.avatarCell, avatar === emoji && styles.avatarCellActive]}
                  onPress={() => setAvatar(emoji)}
                >
                  <Text style={styles.avatarEmoji}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <Button title="Profili Kaydet" onPress={handleSave} loading={loading} size="lg" variant="mint" style={{ marginTop: spacing[2] }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[4],
    paddingBottom: spacing[12],
    alignItems: 'center',
    gap: spacing[2],
  },
  backBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: radius.full,
  },
  backText:    { color: colors.white, fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm },
  headerTitle: { fontSize: typography.sizes['2xl'], fontFamily: typography.fonts.extraBold, color: colors.white },
  headerSub:   { fontSize: typography.sizes.sm, fontFamily: typography.fonts.medium, color: 'rgba(255,255,255,0.8)' },
  formCard: {
    flex: 1,
    backgroundColor: colors.white,
    marginTop: -spacing[6],
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    ...shadows.lg,
  },
  formContent: { paddingHorizontal: spacing[6], paddingTop: spacing[6], paddingBottom: spacing[10], gap: spacing[5] },
  errorBox: {
    backgroundColor: colors.coral[50],
    borderRadius: radius.md,
    padding: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    borderLeftWidth: 3,
    borderLeftColor: colors.coral[500],
  },
  errorText: { fontFamily: typography.fonts.medium, fontSize: typography.sizes.sm, color: colors.coral[700], flex: 1 },
  inputGroup: { gap: spacing[2] },
  label:  { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm, color: colors.textSecondary },
  input: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    fontFamily: typography.fonts.regular,
    fontSize: typography.sizes.base,
    color: colors.text,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  stepBtn:   { padding: spacing[4], alignItems: 'center', justifyContent: 'center' },
  stepValue: { flex: 1, alignItems: 'center', gap: spacing[1] },
  stepNum:   { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes['2xl'], color: colors.text },
  stepBand:  { fontFamily: typography.fonts.regular, fontSize: typography.sizes.xs, color: colors.textMuted },
  avatarGrid:     { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  avatarCell:     { width: 52, height: 52, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceVariant },
  avatarCellActive: { borderColor: colors.tangerine[400], backgroundColor: colors.tangerine[50] },
  avatarEmoji: { fontSize: 28 },
});
