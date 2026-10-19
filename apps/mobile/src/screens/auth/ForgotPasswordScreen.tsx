import React, { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StackNavigationProp } from '@react-navigation/stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';
import { AuthStackParamList } from '../../navigation/types';
import { Button } from '../../components/ui/Button';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { resetPassword } from '../../services/firebase/auth';
import { colors, typography, spacing, radius, shadows } from '../../theme';

type Props = { navigation: StackNavigationProp<AuthStackParamList, 'ForgotPassword'> };

function ArrowLeftIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M19 12H5M5 12l7 7M5 12l7-7" stroke={colors.white} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function MailIcon() {
  return (
    <Svg width={48} height={48} viewBox="0 0 24 24" fill="none">
      <Path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke={colors.sky[500]} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M22 6l-10 7L2 6" stroke={colors.sky[500]} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ForgotPasswordScreen({ navigation }: Props) {
  const [email, setEmail]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [sent, setSent]         = useState(false);

  const handleSend = async () => {
    const trimmed = email.trim();
    if (!trimmed) { setError('E-posta adresini gir.'); return; }
    if (!trimmed.includes('@')) { setError('Geçerli bir e-posta adresi gir.'); return; }

    setLoading(true);
    setError(null);
    try {
      await resetPassword(trimmed);
      setSent(true);
    } catch (err: any) {
      const code: string = err?.code ?? '';
      if (code === 'auth/user-not-found') {
        setError('Bu e-posta adresiyle kayıtlı hesap bulunamadı.');
      } else if (code === 'auth/invalid-email') {
        setError('Geçerli bir e-posta adresi gir.');
      } else if (code === 'auth/too-many-requests') {
        setError('Çok fazla deneme. Lütfen biraz bekle.');
      } else {
        setError('Bir hata oluştu. Tekrar dene.');
      }
    } finally {
      setLoading(false);
    }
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
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <ArrowLeftIcon />
          </TouchableOpacity>
          <MisiCat mood={sent ? 'celebrating' : 'idle'} size={80} animate={false} />
          <Text style={styles.headerTitle}>{sent ? 'Mail gönderildi!' : 'Şifreni sıfırla'}</Text>
          <Text style={styles.headerSub}>
            {sent ? 'Gelen kutunu kontrol et' : 'Sana sıfırlama maili gönderelim'}
          </Text>
        </LinearGradient>

        <ScrollView
          style={styles.card}
          contentContainerStyle={styles.cardContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {sent ? (
            <View style={styles.successContainer}>
              <View style={styles.mailIconWrap}>
                <MailIcon />
              </View>
              <Text style={styles.successTitle}>Kontrol et</Text>
              <Text style={styles.successBody}>
                <Text style={styles.successEmail}>{email.trim()}</Text>
                {' '}adresine şifre sıfırlama bağlantısı gönderdik.{'\n\n'}
                Birkaç dakika içinde gelmezse spam klasörünü kontrol et.
              </Text>
              <Button
                title="Giriş ekranına dön"
                onPress={() => navigation.navigate('Login')}
                size="lg"
                variant="sky"
                style={{ marginTop: spacing[4] }}
              />
              <TouchableOpacity
                style={styles.retryLink}
                onPress={() => { setSent(false); setEmail(''); }}
              >
                <Text style={styles.retryText}>Farklı bir e-posta dene</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Text style={styles.formTitle}>E-posta Adresi</Text>
              <Text style={styles.formSub}>
                Kayıtlı e-posta adresini gir, sıfırlama bağlantısı gönderelim.
              </Text>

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
                  onChangeText={(t) => { setEmail(t); setError(null); }}
                  placeholder="ornek@email.com"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoFocus
                />
              </View>

              <Button
                title="Sıfırlama Maili Gönder"
                onPress={handleSend}
                loading={loading}
                size="lg"
                variant="sky"
                style={{ marginTop: spacing[2] }}
              />

              <TouchableOpacity style={styles.backLink} onPress={() => navigation.goBack()}>
                <Text style={styles.backLinkText}>
                  Giriş ekranına <Text style={styles.backLinkBold}>dön</Text>
                </Text>
              </TouchableOpacity>
            </>
          )}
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
    paddingTop: spacing[6],
    paddingBottom: spacing[12],
    alignItems: 'center',
    gap: spacing[3],
  },
  backBtn: {
    alignSelf: 'flex-start',
    padding: spacing[2],
    marginBottom: spacing[2],
  },
  headerTitle: { fontSize: typography.sizes['2xl'], fontFamily: typography.fonts.extraBold, color: colors.white },
  headerSub:   { fontSize: typography.sizes.base, fontFamily: typography.fonts.medium, color: 'rgba(255,255,255,0.85)' },
  card: {
    flex: 1,
    backgroundColor: colors.white,
    marginTop: -spacing[8],
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    ...shadows.lg,
  },
  cardContent: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[8],
    paddingBottom: spacing[10],
    gap: spacing[4],
  },
  formTitle: { fontSize: typography.sizes['2xl'], fontFamily: typography.fonts.extraBold, color: colors.text },
  formSub:   { fontSize: typography.sizes.sm, fontFamily: typography.fonts.regular, color: colors.textSecondary, lineHeight: 20 },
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
  backLink: { alignItems: 'center', padding: spacing[2] },
  backLinkText: { fontFamily: typography.fonts.medium, fontSize: typography.sizes.base, color: colors.textSecondary },
  backLinkBold: { fontFamily: typography.fonts.bold, color: colors.tangerine[600] },
  successContainer: { alignItems: 'center', gap: spacing[4] },
  mailIconWrap: {
    width: 88, height: 88,
    borderRadius: 44,
    backgroundColor: colors.sky[50],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.sky[200],
  },
  successTitle: { fontSize: typography.sizes['2xl'], fontFamily: typography.fonts.extraBold, color: colors.text },
  successBody: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fonts.regular,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  successEmail: { fontFamily: typography.fonts.bold, color: colors.text },
  retryLink: { padding: spacing[2] },
  retryText: { fontFamily: typography.fonts.medium, fontSize: typography.sizes.sm, color: colors.textMuted },
});
