import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Button } from '../../components/ui/Button';
import { MisiCat } from '../../components/illustrations/MisiCat';
import { useAuthStore } from '../../store/authStore';
import { ProfileStackParamList } from '../../navigation/types';
import { colors, typography, spacing, radius, shadows } from '../../theme';

type Nav = StackNavigationProp<ProfileStackParamList, 'ProfileHome'>;

type MenuId = 'Notifications' | 'Privacy' | 'Help' | 'About';

const MENU: { id: MenuId; label: string; icon: (c: string) => React.ReactElement }[] = [
  { id: 'Notifications', label: 'Bildirimler', icon: (c) => <Svg width={20} height={20} viewBox="0 0 24 24" fill="none"><Path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></Svg> },
  { id: 'Privacy',       label: 'Gizlilik',    icon: (c) => <Svg width={20} height={20} viewBox="0 0 24 24" fill="none"><Rect x="5" y="11" width="14" height="10" rx="2" stroke={c} strokeWidth="2"/><Path d="M8 11V7a4 4 0 018 0v4" stroke={c} strokeWidth="2" strokeLinecap="round"/></Svg> },
  { id: 'Help',          label: 'Yardım',       icon: (c) => <Svg width={20} height={20} viewBox="0 0 24 24" fill="none"><Circle cx="12" cy="12" r="10" stroke={c} strokeWidth="2"/><Path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01" stroke={c} strokeWidth="2" strokeLinecap="round"/></Svg> },
  { id: 'About',         label: 'Hakkında',     icon: (c) => <Svg width={20} height={20} viewBox="0 0 24 24" fill="none"><Circle cx="12" cy="12" r="10" stroke={c} strokeWidth="2"/><Path d="M12 16v-4M12 8h.01" stroke={c} strokeWidth="2" strokeLinecap="round"/></Svg> },
];

function ChevronRight() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path d="M9 18l6-6-6-6" stroke={colors.textMuted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const navigation = useNavigation<Nav>();

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={[colors.sky[400], colors.sky[600]]} style={styles.header}>
          <MisiCat mood="happy" size={80} animate={false} />
          <Text style={styles.name}>{user?.displayName}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{user?.role === 'parent' ? 'Ebeveyn' : 'Terapist'}</Text>
          </View>
        </LinearGradient>

        <View style={styles.menuCard}>
          {MENU.map(({ id, label, icon }, idx) => (
            <TouchableOpacity
              key={id}
              style={[styles.menuRow, idx < MENU.length - 1 && styles.menuRowBorder]}
              onPress={() => navigation.navigate(id)}
            >
              <View style={styles.menuIcon}>{icon(colors.tangerine[500])}</View>
              <Text style={styles.menuLabel}>{label}</Text>
              <ChevronRight />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.logoutSection}>
          <Button title="Çıkış Yap" variant="outline" onPress={logout} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing[6],
    paddingTop: spacing[8],
    paddingBottom: spacing[10],
    alignItems: 'center',
    gap: spacing[2],
  },
  name:     { fontFamily: typography.fonts.extraBold, fontSize: typography.sizes['2xl'], color: colors.white },
  email:    { fontFamily: typography.fonts.regular, fontSize: typography.sizes.base, color: 'rgba(255,255,255,0.75)' },
  roleBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: radius.full,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[1],
    marginTop: spacing[1],
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  roleText: { fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.sm, color: colors.white },
  menuCard: {
    margin: spacing[6],
    backgroundColor: colors.white,
    borderRadius: radius['2xl'],
    overflow: 'hidden',
    ...shadows.sm,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    gap: spacing[3],
  },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  menuIcon: {
    width: 36, height: 36, borderRadius: radius.md,
    backgroundColor: colors.tangerine[50],
    alignItems: 'center', justifyContent: 'center',
  },
  menuLabel: { flex: 1, fontFamily: typography.fonts.semiBold, fontSize: typography.sizes.base, color: colors.text },
  logoutSection: { paddingHorizontal: spacing[6], paddingBottom: spacing[8] },
});
