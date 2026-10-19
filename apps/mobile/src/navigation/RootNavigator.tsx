import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RootStackParamList } from './types';
import { SplashScreen } from '../screens/onboarding/SplashScreen';
import { WelcomeScreen } from '../screens/onboarding/WelcomeScreen';
import { ConsentScreen } from '../screens/onboarding/ConsentScreen';
import { AuthNavigator } from './AuthNavigator';
import { ParentNavigator } from './ParentNavigator';
import { TherapistNavigator } from './TherapistNavigator';
import { ExerciseNavigator } from './ExerciseNavigator';
import { AddChildScreen } from '../screens/parent/AddChildScreen';
import { useAuthStore } from '../store/authStore';
import { subscribeToAuthState, getUserProfile } from '../services/firebase/auth';

const CONSENT_KEY = '@art_i_consent_v1';
const Stack = createStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const { user, setUser } = useAuthStore();
  const [bootstrapped, setBootstrapped] = useState(false);
  const [hasConsented, setHasConsented] = useState<boolean | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (firebaseUser) => {
      if (firebaseUser) {
        const profile = await getUserProfile(firebaseUser.uid);
        setUser(profile);
      } else {
        setUser(null);
      }

      // Consent durumunu AsyncStorage'dan oku
      const stored = await AsyncStorage.getItem(CONSENT_KEY);
      setHasConsented(stored === 'true');
      setBootstrapped(true);
    });
    return unsubscribe;
  }, []);

  if (!bootstrapped || hasConsented === null) return null;

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyleInterpolator: ({ current }) => ({
            cardStyle: { opacity: current.progress },
          }),
        }}
      >
        {!hasConsented ? (
          // Henüz rıza verilmemiş — consent ekranı göster
          <Stack.Screen
            name="Consent"
            children={(props) => (
              <ConsentScreen
                {...props}
                onConsent={async () => {
                  await AsyncStorage.setItem(CONSENT_KEY, 'true');
                  setHasConsented(true);
                }}
              />
            )}
          />
        ) : !user ? (
          <>
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="Auth" component={AuthNavigator} />
          </>
        ) : user.role === 'therapist' ? (
          <Stack.Screen name="Therapist" component={TherapistNavigator} />
        ) : (
          <>
            <Stack.Screen name="Parent" component={ParentNavigator} />
            <Stack.Screen
              name="Exercise"
              component={ExerciseNavigator}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen
              name="AddChild"
              component={AddChildScreen}
              options={{ presentation: 'modal' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
