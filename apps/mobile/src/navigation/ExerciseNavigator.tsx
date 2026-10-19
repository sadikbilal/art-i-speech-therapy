import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { ExerciseStackParamList } from './types';
import { LetterSelectScreen } from '../screens/exercise/LetterSelectScreen';
import { ExerciseScreen } from '../screens/exercise/ExerciseScreen';
import { ResultScreen } from '../screens/exercise/ResultScreen';
import { StoryChapterScreen } from '../screens/exercise/StoryChapterScreen';
import { StoryResultScreen } from '../screens/exercise/StoryResultScreen';

const Stack = createStackNavigator<ExerciseStackParamList>();

export function ExerciseNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        gestureEnabled: false,
      }}
    >
      <Stack.Screen name="LetterSelect" component={LetterSelectScreen} />
      <Stack.Screen name="ExerciseSession" component={ExerciseScreen} />
      <Stack.Screen name="Result" component={ResultScreen} />
      <Stack.Screen name="StoryChapter" component={StoryChapterScreen} />
      <Stack.Screen name="StoryResult" component={StoryResultScreen} />
    </Stack.Navigator>
  );
}
