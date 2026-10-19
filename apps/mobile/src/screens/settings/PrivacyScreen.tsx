import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Alert, Modal, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { deleteUser } from 'firebase/auth';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { ProfileStackParamList } from '../../navigation/types';
import { SettingsHeader } from './components/SettingsHeader';
import { Button } from '../../components/ui/Button';
import { useAuthStore } from '../../store/authStore';
import { auth, db } from '../../services/firebase/config';
import { colors, typography, spacing, radius, shadows } from '../../theme';

type Props = { navigation: StackNavigationProp<ProfileStackParamList, 'Privacy'> };

const SECTIONS = [
  {
    title: 'Toplanan Veriler',
    body: 'Art-İ; ses kayıtları (yalnızca egzersiz sırasında), hedef metin, alıştırma sonuçları ve çocuk profil bilgilerini (isim, yaş) işler.',
  },
  {
    title: 'İşleme Amacı',
    body: 'Veriler yalnızca artikülasyon geri bildirimi için kullanılır. Otomatik analiz sonuçları tanı niteliği taşımaz.',
  },
  {
    title: 'Saklama Süresi',
    body: 'Ses verileri analiz sonrası sunucuda saklanmaz. Egzersiz sonuçları hesap silinene kadar tutulur.',
  },
  {
    title: 'Paylaşım',
    body: 'Veriler üçüncü şahıslarla paylaşılmaz. Bulut altyapısı (Firebase) işleme sözleşmesiyle bağlıdır.',
  },
  {
    title: 'Haklarınız (KVKK)',
    body: 'Kişisel verilerinize erişim, düzeltme, silme ve işlemeye itiraz hakkına sahipsiniz. Hesap silme aşağıdaki butona basarak yapılabilir.',
  },
];

async function deleteAllUserData(uid: string) {
  // Delete children and their exercise results
  const childrenSnap = await getDocs(
    query(collection(db, 'children'), where('parentId', '==', uid)),
  );
  for (const childDoc of childrenSnap.docs) {
    const childId = childDoc.id;
    // Delete exercise results for this child
    const resultsSnap = await getDocs(
      query(collection(db, 'exerciseResults'), where('childId', '==', childId)),
    );
    await Promise.all(resultsSnap.docs.map((d) => deleteDoc(d.ref)));
    // Delete letter progress
    const progressSnap = await getDocs(
      query(collection(db, 'letterProgress'), where('__name__', '>=', `${childId}_`), where('__name__', '<', `${childId}_~`)),
    );
    await Promise.all(progressSnap.docs.map((d) => deleteDoc(d.ref)));
    await deleteDoc(childDoc.ref);
  }
  // Delete user profile and consent
  await Promise.all([
    deleteDoc(doc(db, 'users', uid)).catch(() => {}),
    deleteDoc(doc(db, 'consents', uid)).catch(() => {}),
  ]);
}

export function PrivacyScreen({ navigation }: Props) {
  const { user, logout } = useAuthStore();
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [deleting, setDeleting]             = useState(false);

  const handleDelete = async () => {
    if (!user || !auth.currentUser) return;
    setDeleting(true);
    try {
      await deleteAllUserData(user.uid);
      await deleteUser(auth.currentUser);
      logout();
    } catch (e: any) {
      setConfirmVisible(false);
      if (e?.code === 'auth/requires-recent-login') {
        Alert.alert(
          'Yeniden Giriş Gerekli',
          'Hesabı silmek için lütfen çıkış yapıp tekrar giriş yaptıktan sonra tekrar dene.',
          [{ text: 'Tamam' }],
        );
      } else {
        Alert.alert('Hata', 'Hesap silinirken bir sorun oluştu. Tekrar dene.');
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <SettingsHeader title="Gizlilik" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        {SECTIONS.map((s) => (
          <View key={s.title} style={styles.section}>
            <Text style={styles.sTitle}>{s.title}</Text>
            <Text style={styles.sBody}>{s.body}</Text>
          </View>
        ))}

        <View style={styles.dangerCard}>
          <Text style={styles.dangerTitle}>Hesabı Sil</Text>
          <Text style={styles.dangerSub}>
            Hesabınız, tüm çocuk profilleri ve egzersiz geçmişiyle birlikte kalıcı olarak silinir.{' '}
            <Text style={styles.dangerBold}>Bu işlem geri alınamaz.</Text>
          </Text>
          <Button
            title="Hesabımı ve Verilerimi Sil"
            variant="outline"
            size="md"
            onPress={() => setConfirmVisible(true)}
            style={styles.dangerBtn}
          />
        </View>
      </ScrollView>

      <Modal visible={confirmVisible} transparent animationType="fade" onRequestClose={() => setConfirmVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Emin misin?</Text>
            <Text style={styles.modalBody}>
              Tüm veriler kalıcı olarak silinecek. Bu işlem geri alınamaz.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setConfirmVisible(false)}>
                <Text style={styles.cancelText}>Vazgeç</Text>
              </TouchableOpacity>
              <Button
                title="Evet, Sil"
                variant="outline"
                size="md"
                loading={deleting}
                onPress={handleDelete}
                style={styles.confirmBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing[6], gap: spacing[4], paddingBottom: spacing[10] },
  section: {
    backgroundColor: colors.white, borderRadius: radius.xl,
    padding: spacing[5], gap: spacing[2], ...shadows.sm,
  },
  sTitle: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.base, color: colors.text },
  sBody:  { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textSecondary, lineHeight: 20 },
  dangerCard: {
    backgroundColor: colors.coral[50], borderRadius: radius.xl,
    padding: spacing[5], gap: spacing[3],
    borderWidth: 1.5, borderColor: colors.coral[200],
  },
  dangerTitle: { fontFamily: typography.fonts.bold, fontSize: typography.sizes.base, color: colors.coral[700] },
  dangerSub:   { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.coral[600], lineHeight: 20 },
  dangerBold:  { fontFamily: typography.fonts.bold },
  dangerBtn:   { borderColor: colors.coral[400] },
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: spacing[6] },
  modal: {
    backgroundColor: colors.white, borderRadius: radius['2xl'],
    padding: spacing[6], gap: spacing[4], width: '100%',
  },
  modalTitle:   { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes.xl, color: colors.text },
  modalBody:    { fontFamily: typography.fonts.regular, fontSize: typography.sizes.base, color: colors.textSecondary, lineHeight: 22 },
  modalActions: { flexDirection: 'row', gap: spacing[3], justifyContent: 'flex-end' },
  cancelBtn:    { paddingHorizontal: spacing[4], paddingVertical: spacing[3], justifyContent: 'center' },
  cancelText:   { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.base, color: colors.textSecondary },
  confirmBtn:   { borderColor: colors.coral[400] },
});
