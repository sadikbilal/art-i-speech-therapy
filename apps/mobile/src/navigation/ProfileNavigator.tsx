import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { ProfileStackParamList } from './types';
import { ProfileScreen } from '../screens/parent/ProfileScreen';
import { NotificationsScreen } from '../screens/settings/NotificationsScreen';
import { PrivacyScreen } from '../screens/settings/PrivacyScreen';
import { HelpScreen } from '../screens/settings/HelpScreen';
import { AboutScreen } from '../screens/settings/AboutScreen';

const Stack = createStackNavigator<ProfileStackParamList>();

export function ProfileNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProfileHome"    component={ProfileScreen} />
      <Stack.Screen name="Notifications"  component={NotificationsScreen} />
      <Stack.Screen name="Privacy"        component={PrivacyScreen} />
      <Stack.Screen name="Help"           component={HelpScreen} />
      <Stack.Screen name="About"          component={AboutScreen} />
    </Stack.Navigator>
  );
}
