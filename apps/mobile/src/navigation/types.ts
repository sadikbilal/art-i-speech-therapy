import { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
  Consent: undefined;
  Splash: undefined;
  Welcome: undefined;
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Parent: NavigatorScreenParams<ParentTabParamList>;
  Therapist: NavigatorScreenParams<TherapistTabParamList>;
  Exercise: NavigatorScreenParams<ExerciseStackParamList>;
  AddChild: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type ParentTabParamList = {
  Home: undefined;
  AdventureMap: undefined;
  Collection: undefined;
  Progress: undefined;
  Profile: undefined;
};

export type TherapistTabParamList = {
  Patients: undefined;
  TherapistProfile: undefined;
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  Notifications: undefined;
  Privacy: undefined;
  Help: undefined;
  About: undefined;
};

export type ExerciseStackParamList = {
  LetterSelect: { childId: string };
  ExerciseSession: {
    letter: string;
    childId: string;
    /** Present when launched from a story chapter node */
    chapterId?: string;
    /** Next chapter to unlock after this one completes */
    nextChapterId?: string | null;
  };
  Result: { score: number; stars: 1 | 2 | 3; letter: string; childId: string; durationSec?: number };
  /** Mission briefing screen — shown before exercise in story mode */
  StoryChapter: { chapterId: string; childId: string; nextChapterId: string | null };
  /** Post-exercise result in story mode — persists via storyStore and shows RewardSummaryModal */
  StoryResult: {
    score: number;
    stars: 0 | 1 | 2 | 3;
    chapterId: string;
    childId: string;
    nextChapterId: string | null;
    durationSec?: number;
  };
};
