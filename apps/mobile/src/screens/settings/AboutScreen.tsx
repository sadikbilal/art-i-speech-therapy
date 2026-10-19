import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { StackNavigationProp } from '@react-navigation/stack';
import { ProfileStackParamList } from '../../navigation/types';
import { SettingsHeader } from './components/SettingsHeader';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { colors, typography, spacing, radius, shadows } from '../../theme';

type Props = { navigation: StackNavigationProp<ProfileStackParamList, 'About'> };

const APP_VERSION = '1.0.0';

const LINKS = [
  { label: 'Gizlilik Politikası', url: 'https://art-i.app/privacy' },
  { label: 'Kullanım Koşulları',  url: 'https://art-i.app/terms' },
  { label: 'GitHub',               url: 'https://github.com/Art-I-Ayzek/Art-I' },
];

const LICENSES = [
  { name: 'React Native',           license: 'MIT' },
  { name: 'Expo',                   license: 'MIT' },
  { name: 'Firebase JS SDK',        license: 'Apache 2.0' },
  { name: 'wav2vec2 (HuggingFace)', license: 'Apache 2.0' },
  { name: 'PyTorch',                license: 'BSD-3' },
  { name: 'FastAPI',                license: 'MIT' },
  { name: 'React Navigation',       license: 'MIT' },
  { name: 'Zustand',                license: 'MIT' },
];

function ExternalLinkIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" stroke={colors.sky[500]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function AboutScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <SettingsHeader title="Hakkında" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>

        {/* App identity */}
        <View style={styles.appCard}>
          <MisiCat mood="celebrating" size={72} animate={false} />
          <Text style={styles.appName}>Art-İ</Text>
          <Text style={styles.appVersion}>Sürüm {APP_VERSION}</Text>
          <Text style={styles.appDesc}>
            2-6 yaş arası çocuklarda artikülasyon bozukluğunu tespit ve tedavi eden yapay zeka destekli mobil uygulama.
          </Text>
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Teknofest 2025</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>AYZEK Ekibi</Text>
            </View>
          </View>
        </View>

        {/* Links */}
        <Text style={styles.sectionTitle}>Bağlantılar</Text>
        <View style={styles.card}>
          {LINKS.map(({ label, url }, idx) => (
            <TouchableOpacity
              key={label}
              style={[styles.linkRow, idx < LINKS.length - 1 && styles.rowBorder]}
              onPress={() => Linking.openURL(url)}
            >
              <Text style={styles.linkLabel}>{label}</Text>
              <ExternalLinkIcon />
            </TouchableOpacity>
          ))}
        </View>

        {/* Third-party licenses */}
        <Text style={styles.sectionTitle}>Açık Kaynak Lisanslar</Text>
        <View style={styles.card}>
          {LICENSES.map(({ name, license }, idx) => (
            <View key={name} style={[styles.licenseRow, idx < LICENSES.length - 1 && styles.rowBorder]}>
              <Text style={styles.licenseName}>{name}</Text>
              <Text style={styles.licenseTag}>{license}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.footer}>
          © 2025 AYZEK Ekibi · Yapay zeka destekli sağlık aracı{'\n'}
          Tanı niteliği taşımaz · Profesyonel terapinin yerini tutmaz
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing[6], gap: spacing[5], paddingBottom: spacing[10] },
  appCard: {
    backgroundColor: colors.white, borderRadius: radius['2xl'],
    padding: spacing[6], alignItems: 'center', gap: spacing[2],
    ...shadows.sm,
  },
  appName:    { fontFamily: typography.fonts.black, fontSize: typography.sizes['3xl'], color: colors.text },
  appVersion: { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textMuted },
  appDesc:    { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  badgeRow:   { flexDirection: 'row', gap: spacing[2], marginTop: spacing[1] },
  badge: {
    backgroundColor: colors.tangerine[50], borderRadius: radius.full,
    paddingHorizontal: spacing[3], paddingVertical: spacing[1],
    borderWidth: 1, borderColor: colors.tangerine[200],
  },
  badgeText: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.xs, color: colors.tangerine[700] },
  sectionTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.lg, color: colors.text },
  card: { backgroundColor: colors.white, borderRadius: radius['2xl'], overflow: 'hidden', ...shadows.sm },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  linkRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing[5], paddingVertical: spacing[4],
  },
  linkLabel: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.base, color: colors.sky[600] },
  licenseRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing[5], paddingVertical: spacing[3],
  },
  licenseName: { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.text, flex: 1 },
  licenseTag: {
    fontFamily: typography.fonts.medium, fontSize: typography.sizes.xs,
    color: colors.textMuted,
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: spacing[2], paddingVertical: 2,
    borderRadius: radius.sm,
  },
  footer: {
    fontFamily: typography.fonts.regular, fontSize: typography.sizes.xs,
    color: colors.textMuted, textAlign: 'center', lineHeight: 18,
  },
});
