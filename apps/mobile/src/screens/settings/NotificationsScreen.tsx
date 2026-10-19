import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, Switch, ScrollView, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StackNavigationProp } from '@react-navigation/stack';
import { ProfileStackParamList } from '../../navigation/types';
import { SettingsHeader } from './components/SettingsHeader';
import { colors, typography, spacing, radius, shadows } from '../../theme';

type Props = { navigation: StackNavigationProp<ProfileStackParamList, 'Notifications'> };

const KEYS = {
  dailyReminder: '@art_i_notif_daily',
  weeklyReport:  '@art_i_notif_weekly',
};

async function requestPermission(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

async function scheduleDailyReminder(enabled: boolean) {
  await Notifications.cancelScheduledNotificationAsync('daily_reminder').catch(() => {});
  if (!enabled) return;
  await Notifications.scheduleNotificationAsync({
    identifier: 'daily_reminder',
    content: {
      title: 'Bugün egzersiz yaptın mı? 🎉',
      body: 'Misi seni bekliyor! Az bir pratikle büyük ilerlemeler yapabilirsin.',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 18,
      minute: 0,
    },
  });
}

async function scheduleWeeklyReport(enabled: boolean) {
  await Notifications.cancelScheduledNotificationAsync('weekly_report').catch(() => {});
  if (!enabled) return;
  await Notifications.scheduleNotificationAsync({
    identifier: 'weekly_report',
    content: {
      title: 'Haftalık ilerleme özeti 📊',
      body: "Bu hafta ne kadar ilerlediğini görmek ister misin?",
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: 1, // Monday
      hour: 9,
      minute: 0,
    },
  });
}

export function NotificationsScreen({ navigation }: Props) {
  const [daily, setDaily]   = useState(false);
  const [weekly, setWeekly] = useState(false);
  const [ready, setReady]   = useState(false);

  useEffect(() => {
    (async () => {
      const [d, w] = await Promise.all([
        AsyncStorage.getItem(KEYS.dailyReminder),
        AsyncStorage.getItem(KEYS.weeklyReport),
      ]);
      setDaily(d === 'true');
      setWeekly(w === 'true');
      setReady(true);
    })();
  }, []);

  const toggle = async (key: 'daily' | 'weekly', value: boolean) => {
    if (value) {
      const granted = await requestPermission();
      if (!granted) {
        Alert.alert(
          'İzin Gerekli',
          'Bildirimleri açmak için ayarlardan bildirim iznini etkinleştir.',
          [{ text: 'Tamam' }],
        );
        return;
      }
    }
    if (key === 'daily') {
      setDaily(value);
      await AsyncStorage.setItem(KEYS.dailyReminder, String(value));
      await scheduleDailyReminder(value);
    } else {
      setWeekly(value);
      await AsyncStorage.setItem(KEYS.weeklyReport, String(value));
      await scheduleWeeklyReport(value);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <SettingsHeader title="Bildirimler" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionNote}>
          Bildirimler yalnızca bu cihazda saklanır. Bir bildirimi kapatmak istersen tekrar dokunabilirsin.
        </Text>

        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Günlük egzersiz hatırlatıcısı</Text>
              <Text style={styles.rowSub}>Her gün saat 18:00'de</Text>
            </View>
            <Switch
              value={ready && daily}
              onValueChange={(v) => toggle('daily', v)}
              trackColor={{ false: colors.border, true: colors.mint[400] }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.border}
            />
          </View>

          <View style={[styles.row, styles.rowLast]}>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Haftalık ilerleme özeti</Text>
              <Text style={styles.rowSub}>Her Pazartesi saat 09:00'da</Text>
            </View>
            <Switch
              value={ready && weekly}
              onValueChange={(v) => toggle('weekly', v)}
              trackColor={{ false: colors.border, true: colors.mint[400] }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.border}
            />
          </View>
        </View>

        {Platform.OS === 'android' && (
          <Text style={styles.hint}>
            Android'de bildirimler için sistem izni de gereklidir.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing[6], gap: spacing[4] },
  sectionNote: {
    fontFamily: typography.fonts.regular,
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
    lineHeight: 20,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    ...shadows.sm,
  },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing[5], paddingVertical: spacing[4],
    gap: spacing[3],
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  rowLast:  { borderBottomWidth: 0 },
  rowText:  { flex: 1, gap: 2 },
  rowTitle: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.base, color: colors.text },
  rowSub:   { fontFamily: typography.fonts.regular, fontSize: typography.sizes.sm, color: colors.textMuted },
  hint:     { fontFamily: typography.fonts.regular, fontSize: typography.sizes.xs, color: colors.textMuted, textAlign: 'center' },
});
