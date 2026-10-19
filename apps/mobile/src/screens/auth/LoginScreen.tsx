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

type Props = { navigation: StackNavigationProp<AuthStackParamList, 'Login'> };

function EyeIcon({ visible }: { visible: boolean }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      {visible ? (
        <>
          <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke={colors.textMuted} strokeWidth="2" strokeLinecap="round" />
          <Circle cx="12" cy="12" r="3" stroke={colors.textMuted} strokeWidth="2" />
        </>
      ) : (
        <>
          <Path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" stroke={colors.textMuted} strokeWidth="2" strokeLinecap="round" />
          <Path d="M1 1l22 22" stroke={colors.textMuted} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </Svg>
  );
}

export function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, loading, error } = useAuthStore();

  const handleLogin = async () => {
    if (!email.trim() || !password) return;
    try { await login(email.trim().toLowerCase(), password); } catch {}
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <LinearGradient
          colors={[colors.sky[400], colors.sky[600]]}
          style={styles.header}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <MisiCat mood="happy" size={90} animate={false} />
          <Text style={styles.headerTitle}>Tekrar hoş geldin!</Text>
          <Text style={styles.headerSub}>Misi seni özledi</Text>
        </LinearGradient>

        <ScrollView
          style={styles.formCard}
          contentContainerStyle={styles.formContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.formTitle}>Giriş Yap</Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>E-posta</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="ornek@email.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Şifre</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, styles.inputPassword]}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword((v) => !v)}>
                <EyeIcon visible={showPassword} />
              </TouchableOpacity>
            </View>
          </View>

          <Button title="Giriş Yap" onPress={handleLogin} loading={loading} size="lg" variant="sky" style={{ marginTop: spacing[2] }} />

          <TouchableOpacity style={styles.forgotLink} onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={styles.forgotText}>Şifremi unuttum</Text>
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>veya</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity style={styles.registerLink} onPress={() => navigation.navigate('Register')}>
            <Text style={styles.registerLinkText}>
              Hesabın yok mu? <Text style={styles.registerLinkBold}>Kayıt ol</Text>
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
    paddingTop: spacing[8],
    paddingBottom: spacing[12],
    alignItems: 'center',
    gap: spacing[3],
  },
  headerTitle: { fontSize: typography.sizes['2xl'], fontFamily: typography.fonts.extraBold, color: colors.white },
  headerSub:   { fontSize: typography.sizes.base, fontFamily: typography.fonts.medium, color: 'rgba(255,255,255,0.8)' },
  formCard: {
    flex: 1,
    backgroundColor: colors.white,
    marginTop: -spacing[8],
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    ...shadows.lg,
  },
  formContent: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[8],
    paddingBottom: spacing[10],
    gap: spacing[4],
  },
  formTitle: { fontSize: typography.sizes['2xl'], fontFamily: typography.fonts.extraBold, color: colors.text },
  errorBox: {
    backgroundColor: colors.coral[100],
    borderRadius: radius.md,
    padding: spacing[3],
    borderLeftWidth: 3,
    borderLeftColor: colors.coral[500],
  },
  errorText: { fontFamily: typography.fonts.medium, fontSize: typography.sizes.sm, color: colors.coral[700] },
  inputGroup: { gap: spacing[2] },
  label: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm, color: colors.textSecondary },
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
  passwordRow: { position: 'relative' },
  inputPassword: { paddingRight: 52 },
  eyeBtn: { position: 'absolute', right: spacing[3], top: 0, bottom: 0, justifyContent: 'center', padding: spacing[2] },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontFamily: typography.fonts.medium, fontSize: typography.sizes.sm, color: colors.textMuted },
  registerLink: { alignItems: 'center', padding: spacing[2] },
  registerLinkText: { fontFamily: typography.fonts.medium, fontSize: typography.sizes.base, color: colors.textSecondary },
  registerLinkBold: { fontFamily: typography.fonts.bold, color: colors.tangerine[600] },
  forgotLink: { alignItems: 'center', padding: spacing[1] },
  forgotText: { fontFamily: typography.fonts.medium, fontSize: typography.sizes.sm, color: colors.sky[600] },
});
