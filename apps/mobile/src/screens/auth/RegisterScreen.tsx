import React, { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StackNavigationProp } from '@react-navigation/stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';
import { AuthStackParamList } from '../../navigation/types';
import { Button } from '../../components/ui/Button';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { useAuthStore } from '../../store/authStore';
import { colors, typography, spacing, radius, shadows } from '../../theme';
import { UserRole } from '../../types';

type Props = { navigation: StackNavigationProp<AuthStackParamList, 'Register'> };

const ROLES: { value: UserRole; label: string; desc: string }[] = [
  { value: 'parent',    label: 'Ebeveyn',  desc: 'Çocuğumun ilerlemesini takip edeceğim' },
  { value: 'therapist', label: 'Terapist', desc: 'Danışanlarımı yönetmek istiyorum' },
];

export function RegisterScreen({ navigation }: Props) {
  const [name, setName]           = useState('');
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [role, setRole]           = useState<UserRole>('parent');
  const [showPass, setShowPass]   = useState(false);
  const { register, loading, error } = useAuthStore();

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) return;
    try { await register(email.trim().toLowerCase(), password, name.trim(), role); } catch {}
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <LinearGradient
          colors={[colors.violet[400], colors.violet[600]]}
          style={styles.header}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path d="M19 12H5M12 5l-7 7 7 7" stroke={colors.white} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <Text style={styles.backText}>Geri</Text>
          </TouchableOpacity>
          <MisiCat mood="excited" size={80} animate={false} />
          <Text style={styles.headerTitle}>Hesap Oluştur</Text>
          <Text style={styles.headerSub}>Misi seni bekliyor!</Text>
        </LinearGradient>

        <ScrollView
          style={styles.formCard}
          contentContainerStyle={styles.formContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.sectionLabel}>Hesap türü</Text>
          <View style={styles.roleRow}>
            {ROLES.map((r) => (
              <TouchableOpacity
                key={r.value}
                style={[styles.roleCard, role === r.value && styles.roleCardActive]}
                onPress={() => setRole(r.value)}
              >
                {role === r.value && (
                  <View style={styles.roleCheck}>
                    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
                      <Path d="M5 12l5 5L20 7" stroke={colors.white} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  </View>
                )}
                <Text style={[styles.roleLabel, role === r.value && styles.roleLabelActive]}>
                  {r.label}
                </Text>
                <Text style={styles.roleDesc}>{r.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Ad Soyad</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Adınız ve soyadınız" placeholderTextColor={colors.textMuted} autoCapitalize="words" />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>E-posta</Text>
            <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="ornek@email.com" placeholderTextColor={colors.textMuted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Şifre</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, styles.inputPassword]}
                value={password}
                onChangeText={setPassword}
                placeholder="En az 6 karakter"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPass}
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPass((v) => !v)}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  {showPass ? (
                    <>
                      <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke={colors.textMuted} strokeWidth="2" strokeLinecap="round" />
                      <Circle cx="12" cy="12" r="3" stroke={colors.textMuted} strokeWidth="2" />
                    </>
                  ) : (
                    <>
                      <Path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24M1 1l22 22" stroke={colors.textMuted} strokeWidth="2" strokeLinecap="round" />
                    </>
                  )}
                </Svg>
              </TouchableOpacity>
            </View>
          </View>

          <Button title="Kayıt Ol" onPress={handleRegister} loading={loading} size="lg" variant="sky" style={{ marginTop: spacing[2] }} />

          <TouchableOpacity style={styles.loginLink} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginLinkText}>
              Zaten hesabın var mı? <Text style={styles.loginLinkBold}>Giriş yap</Text>
            </Text>
          </TouchableOpacity>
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
  formContent: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[6],
    paddingBottom: spacing[10],
    gap: spacing[4],
  },
  errorBox: {
    backgroundColor: colors.coral[100],
    borderRadius: radius.md,
    padding: spacing[3],
    borderLeftWidth: 3,
    borderLeftColor: colors.coral[500],
  },
  errorText:    { fontFamily: typography.fonts.medium, fontSize: typography.sizes.sm, color: colors.coral[700] },
  sectionLabel: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.base, color: colors.text },
  roleRow:      { flexDirection: 'row', gap: spacing[3] },
  roleCard: {
    flex: 1,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing[3],
    gap: spacing[1],
    backgroundColor: colors.surfaceVariant,
    position: 'relative',
  },
  roleCardActive:  { borderColor: colors.tangerine[400], backgroundColor: colors.tangerine[50] },
  roleCheck: {
    position: 'absolute',
    top: spacing[2],
    right: spacing[2],
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.tangerine[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleLabel:       { fontFamily: typography.fonts.bold, fontSize: typography.sizes.base, color: colors.text },
  roleLabelActive: { color: colors.tangerine[600] },
  roleDesc:        { fontFamily: typography.fonts.regular, fontSize: typography.sizes.xs, color: colors.textMuted, lineHeight: 16 },
  inputGroup:      { gap: spacing[2] },
  label:           { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm, color: colors.textSecondary },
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
  passwordRow:  { position: 'relative' },
  inputPassword: { paddingRight: 52 },
  eyeBtn:        { position: 'absolute', right: spacing[3], top: 0, bottom: 0, justifyContent: 'center', padding: spacing[2] },
  loginLink:     { alignItems: 'center', padding: spacing[2] },
  loginLinkText: { fontFamily: typography.fonts.medium, fontSize: typography.sizes.base, color: colors.textSecondary },
  loginLinkBold: { fontFamily: typography.fonts.bold, color: colors.tangerine[600] },
});
