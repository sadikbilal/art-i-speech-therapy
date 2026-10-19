import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { StackNavigationProp } from '@react-navigation/stack';
import { ProfileStackParamList } from '../../navigation/types';
import { SettingsHeader } from './components/SettingsHeader';
import { colors, typography, spacing, radius, shadows } from '../../theme';

type Props = { navigation: StackNavigationProp<ProfileStackParamList, 'Help'> };

const FAQ = [
  {
    q: 'Uygulama nasıl çalışır?',
    a: 'Art-İ, çocuğunuzu harf ve kelime seslendirme egzersizleri sırasında kaydeder. Yapay zeka modeli, telaffuzu analiz ederek geri bildirim verir. Sonuçlar tanı niteliği taşımaz.',
  },
  {
    q: 'Ses kayıtları nerede saklanır?',
    a: 'Ses verileri analiz sonrasında sunucuda tutulmaz. Yalnızca egzersiz puanları ve ilerleme verileri hesabınızla ilişkilendirilir.',
  },
  {
    q: 'Bir terapisti nasıl bağlayabilirim?',
    a: "Terapistinize çocuğunuzun Hasta Kodunu verin. Bu kodu Profil ekranındaki çocuk kartından kopyalayabilirsiniz. Terapistiniz kodu kendi ekranından girerek bağlantı kurar.",
  },
  {
    q: 'Egzersizler klinisyen tarafından mı hazırlandı?',
    a: 'Harflerin sıralanması Türkçe artikülasyon gelişim basamaklarına (M→P→B→N, T→D→K→G, F→V→S→Z, Ş→Ç→Y, L→R) dayanmaktadır. Uygulama profesyonel terapinin yerini tutmaz.',
  },
  {
    q: 'Çocuğum yanlış sesler çıkarıyor, uygulama bunu anlıyor mu?',
    a: 'Evet. Yapay zeka modeli her harfi ayrı ayrı değerlendirir ve hangi seslerin "doğru", "neredeyse doğru" veya "yanlış" olduğunu raporlar.',
  },
  {
    q: 'İnternet bağlantısı gerekli mi?',
    a: 'Ses analizi için internet bağlantısı gereklidir. Profil ve ilerleme verileri cihazda önbelleklenir, ancak senkronizasyon için bağlantı şarttır.',
  },
  {
    q: 'Hesabımı nasıl silebilirim?',
    a: 'Profil → Gizlilik → "Hesabımı ve Verilerimi Sil" adımlarını takip edin. Tüm veriler kalıcı olarak silinir.',
  },
];

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d={open ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'}
        stroke={colors.textMuted}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <TouchableOpacity style={styles.faqItem} onPress={() => setOpen((v) => !v)} activeOpacity={0.7}>
      <View style={styles.faqHeader}>
        <Text style={styles.faqQ}>{q}</Text>
        <ChevronIcon open={open} />
      </View>
      {open && <Text style={styles.faqA}>{a}</Text>}
    </TouchableOpacity>
  );
}

export function HelpScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <SettingsHeader title="Yardım" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Sık Sorulan Sorular</Text>

        <View style={styles.card}>
          {FAQ.map((item, idx) => (
            <View key={idx} style={idx < FAQ.length - 1 ? styles.faqBorder : undefined}>
              <FaqItem q={item.q} a={item.a} />
            </View>
          ))}
        </View>

        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>Hâlâ yardım mı lazım?</Text>
          <Text style={styles.contactSub}>
            Sorularınız veya geri bildirimleriniz için bize yazın:
          </Text>
          <TouchableOpacity
            style={styles.mailBtn}
            onPress={() => Linking.openURL('mailto:destek@art-i.app?subject=Art-İ Destek Talebi')}
          >
            <Text style={styles.mailBtnText}>destek@art-i.app</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root:         { flex: 1, backgroundColor: colors.background },
  content:      { padding: spacing[6], gap: spacing[4], paddingBottom: spacing[10] },
  sectionTitle: { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.lg, color: colors.text },
  card:         { backgroundColor: colors.white, borderRadius: radius['2xl'], overflow: 'hidden', ...shadows.sm },
  faqBorder:    { borderBottomWidth: 1, borderBottomColor: colors.border },
  faqItem:      { padding: spacing[5], gap: spacing[3] },
  faqHeader:    { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3] },
  faqQ:         { flex: 1, fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.base, color: colors.text, lineHeight: 22 },
  faqA:         { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textSecondary, lineHeight: 20 },
  contactCard:  {
    backgroundColor: colors.sky[50], borderRadius: radius.xl,
    padding: spacing[5], gap: spacing[3],
    borderWidth: 1.5, borderColor: colors.sky[200],
    alignItems: 'center',
  },
  contactTitle: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.base, color: colors.text },
  contactSub:   { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textSecondary, textAlign: 'center' },
  mailBtn: {
    backgroundColor: colors.sky[500], borderRadius: radius.full,
    paddingHorizontal: spacing[6], paddingVertical: spacing[3],
  },
  mailBtnText: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.sm, color: colors.white },
});
