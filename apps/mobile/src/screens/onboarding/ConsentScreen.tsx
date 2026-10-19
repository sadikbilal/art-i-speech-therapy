import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, BackHandler } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { colors, typography, spacing, radius, shadows } from '../../theme';

interface Props {
  onConsent: () => Promise<void>;
}

const ITEMS = [
  {
    title: 'Ne topluyoruz?',
    body: 'Uygulama yalnızca egzersiz sırasında çocuğun ses kayıtlarını işler. Kişisel kimlik bilgisi toplanmaz.',
  },
  {
    title: 'Neden topluyoruz?',
    body: 'Ses kaydı, telaffuz geribildirimini hesaplamak için kullanılır. Tıbbi teşhis koymaz.',
  },
  {
    title: 'Kimlerle paylaşıyoruz?',
    body: 'Veriler yalnızca uygulama altyapısı için güvenli bulut hizmetlerinde işlenir; üçüncü taraflarla satılmaz veya paylaşılmaz.',
  },
  {
    title: 'Ne kadar saklıyoruz?',
    body: 'Ham ses verileri analiz sonrasında tutulmaz. İlerleme istatistikleri hesabınızı silene kadar saklanır.',
  },
  {
    title: 'Haklarınız',
    body: 'Hesabınızı ve tüm verilerinizi istediğiniz zaman silebilirsiniz. Çocuk verisi için ebeveyn/vasi onayı zorunludur.',
  },
];

export function ConsentScreen({ onConsent }: Props) {
  const handleAgree = async () => {
    await onConsent();
  };

  const handleDisagree = () => {
    BackHandler.exitApp();
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <LinearGradient
        colors={[colors.sky[400], colors.sky[600]]}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <MisiCat mood="idle" size={80} animate={false} />
        <Text style={styles.headerTitle}>Gizlilik ve Veri Kullanımı</Text>
        <Text style={styles.headerSub}>
          Devam etmeden önce lütfen okuyun
        </Text>
      </LinearGradient>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.intro}>
          ART-İ uygulaması, çocuğunuzun konuşma gelişimini desteklemek için ses kaydı kullanır.
          Aşağıda verilerinizin nasıl işlendiği açıklanmaktadır.
        </Text>

        {ITEMS.map((item) => (
          <View key={item.title} style={styles.item}>
            <View style={styles.itemDot} />
            <View style={styles.itemText}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.itemBody}>{item.body}</Text>
            </View>
          </View>
        ))}

        <Text style={styles.legal}>
          Bu onay 6698 sayılı KVKK kapsamında alınmaktadır.
          Uygulama çıktıları klinik teşhis niteliği taşımaz.
        </Text>
      </ScrollView>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.disagreeBtn} onPress={handleDisagree}>
          <Text style={styles.disagreeBtnText}>Kabul Etmiyorum</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.agreeBtn} onPress={handleAgree}>
          <Text style={styles.agreeBtnText}>Okudum, Kabul Ediyorum</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  header: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[6],
    paddingBottom: spacing[8],
    alignItems: 'center',
    gap: spacing[3],
  },
  headerTitle: {
    fontSize: typography.sizes['2xl'],
    fontFamily: typography.fonts.extraBold,
    color: colors.white,
    textAlign: 'center',
  },
  headerSub: {
    fontSize: typography.sizes.base,
    fontFamily: typography.fonts.medium,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
  },
  body: { flex: 1 },
  bodyContent: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[5],
    paddingBottom: spacing[4],
    gap: spacing[4],
  },
  intro: {
    fontFamily: typography.fonts.regular,
    fontSize: typography.sizes.base,
    color: colors.textSecondary,
    lineHeight: typography.sizes.base * 1.6,
  },
  item: {
    flexDirection: 'row',
    gap: spacing[3],
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.xl,
    padding: spacing[4],
  },
  itemDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.sky[500],
    marginTop: 5,
    flexShrink: 0,
  },
  itemText: { flex: 1, gap: spacing[1] },
  itemTitle: {
    fontFamily: typography.fonts.bold,
    fontSize: typography.sizes.base,
    color: colors.text,
  },
  itemBody: {
    fontFamily: typography.fonts.regular,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: typography.sizes.sm * 1.6,
  },
  legal: {
    fontFamily: typography.fonts.regular,
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: typography.sizes.xs * 1.7,
    paddingHorizontal: spacing[4],
  },
  actions: {
    paddingHorizontal: spacing[6],
    paddingBottom: spacing[6],
    paddingTop: spacing[4],
    gap: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
  },
  agreeBtn: {
    backgroundColor: colors.sky[500],
    borderRadius: radius['2xl'],
    paddingVertical: spacing[4],
    alignItems: 'center',
    ...shadows.sky,
  },
  agreeBtnText: {
    fontFamily: typography.fonts.extraBold,
    fontSize: typography.sizes.md,
    color: colors.white,
  },
  disagreeBtn: {
    borderRadius: radius['2xl'],
    paddingVertical: spacing[3],
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border,
  },
  disagreeBtnText: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.base,
    color: colors.textMuted,
  },
});
