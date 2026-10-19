import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Svg, { Path, Circle } from 'react-native-svg';
import { TherapistTabParamList } from './types';
import { TherapistDashboardScreen } from '../screens/therapist/TherapistDashboardScreen';
import { ProfileNavigator } from './ProfileNavigator';
import { colors, typography, spacing } from '../theme';

const Tab = createBottomTabNavigator<TherapistTabParamList>();

const TAB_LABELS: Record<string, string> = {
  Patients:          'Hastalarım',
  TherapistProfile:  'Profil',
};

function PatientsIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle cx="9" cy="7" r="3" stroke={color} strokeWidth="2" />
      <Path d="M3 20c0-3.314 2.686-6 6-6s6 2.686 6 6" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Circle cx="17" cy="7" r="2" stroke={color} strokeWidth="2" />
      <Path d="M14.5 20c0-2.485 1.12-4.5 3.5-4.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

function PersonIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth="2" />
      <Path d="M4 20C4 16.686 7.582 14 12 14C16.418 14 20 16.686 20 20" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

const TAB_ICONS: Record<string, (props: { color: string }) => React.ReactElement> = {
  Patients:         ({ color }) => <PatientsIcon color={color} />,
  TherapistProfile: ({ color }) => <PersonIcon color={color} />,
};

export function TherapistNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: colors.violet[500],
        tabBarInactiveTintColor: colors.textMuted,
        tabBarShowLabel: true,
        tabBarLabel: ({ color }) => (
          <Text style={[styles.tabLabel, { color }]}>{TAB_LABELS[route.name]}</Text>
        ),
        tabBarIcon: ({ focused, color }) => {
          const Icon = TAB_ICONS[route.name];
          return (
            <View style={[styles.iconWrapper, focused && styles.iconWrapperActive]}>
              <Icon color={color} />
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Patients"         component={TherapistDashboardScreen} />
      <Tab.Screen name="TherapistProfile" component={ProfileNavigator} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.white,
    borderTopWidth: 0,
    height: 72,
    paddingBottom: spacing[2],
    paddingTop: spacing[2],
    shadowColor: colors.violet[600],
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 12,
  },
  iconWrapper: {
    width: 40,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  iconWrapperActive: { backgroundColor: colors.violet[50] },
  tabLabel: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
});
