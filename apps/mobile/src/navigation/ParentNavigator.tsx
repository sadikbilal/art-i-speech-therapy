import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { ParentTabParamList } from './types';
import { HomeScreen } from '../screens/parent/HomeScreen';
import { AdventureMapScreen } from '../screens/parent/AdventureMapScreen';
import { CollectionScreen } from '../screens/parent/CollectionScreen';
import { ProgressScreen } from '../screens/parent/ProgressScreen';
import { ProfileNavigator } from './ProfileNavigator';
import { colors, typography, spacing } from '../theme';

const Tab = createBottomTabNavigator<ParentTabParamList>();

const TAB_LABELS: Record<string, string> = {
  Home:        'Ana Sayfa',
  AdventureMap: 'Harita',
  Collection:  'Koleksiyon',
  Progress:    'İlerleme',
  Profile:     'Profil',
};

function HomeIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M3 9.5L12 3L21 9.5V20C21 20.55 20.55 21 20 21H15V15H9V21H4C3.45 21 3 20.55 3 20V9.5Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    </Svg>
  );
}

function MapIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M3 7l6-4 6 4 6-4v14l-6 4-6-4-6 4V7z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <Path d="M9 3v14M15 7v14" stroke={color} strokeWidth="2" />
    </Svg>
  );
}

function ChartIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Rect x="3" y="12" width="4" height="9" rx="1" stroke={color} strokeWidth="2" />
      <Rect x="10" y="7" width="4" height="14" rx="1" stroke={color} strokeWidth="2" />
      <Rect x="17" y="3" width="4" height="18" rx="1" stroke={color} strokeWidth="2" />
    </Svg>
  );
}

function GridIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Rect x="3" y="3" width="8" height="8" rx="2" stroke={color} strokeWidth="2" />
      <Rect x="13" y="3" width="8" height="8" rx="2" stroke={color} strokeWidth="2" />
      <Rect x="3" y="13" width="8" height="8" rx="2" stroke={color} strokeWidth="2" />
      <Rect x="13" y="13" width="8" height="8" rx="2" stroke={color} strokeWidth="2" />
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
  Home:         ({ color }) => <HomeIcon color={color} />,
  AdventureMap: ({ color }) => <MapIcon color={color} />,
  Collection:   ({ color }) => <GridIcon color={color} />,
  Progress:     ({ color }) => <ChartIcon color={color} />,
  Profile:      ({ color }) => <PersonIcon color={color} />,
};

export function ParentNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: colors.tangerine[500],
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
      <Tab.Screen name="Home"         component={HomeScreen} />
      <Tab.Screen name="AdventureMap"  component={AdventureMapScreen} />
      <Tab.Screen name="Collection"    component={CollectionScreen} />
      <Tab.Screen name="Progress"      component={ProgressScreen} />
      <Tab.Screen name="Profile"       component={ProfileNavigator} />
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
    shadowColor: colors.tangerine[600],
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
  iconWrapperActive: {
    backgroundColor: colors.tangerine[50],
  },
  tabLabel: {
    fontFamily: typography.fonts.semiBold,
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
});
