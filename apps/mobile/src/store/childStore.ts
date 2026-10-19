import { create } from 'zustand';
import { Child, LetterProgress, ExerciseResult } from '../types';
import * as firestore from '../services/firebase/firestore';

interface ChildState {
  children: Child[];
  activeChild: Child | null;
  letterProgress: LetterProgress[];
  recentResults: ExerciseResult[];
  loading: boolean;
  error: string | null;

  setActiveChild: (child: Child) => void;
  fetchChildren: (parentId: string) => Promise<void>;
  addChild: (parentId: string, data: Omit<Child, 'id' | 'parentId' | 'createdAt' | 'totalSessions' | 'totalStars' | 'currentPhase'>) => Promise<void>;
  fetchLetterProgress: (childId: string) => Promise<void>;
  fetchRecentResults: (childId: string) => Promise<void>;
  advancePhase: (childId: string, newPhase: number) => Promise<void>;
  updateChild: (childId: string, data: Partial<Pick<import('../types').Child, 'name' | 'age' | 'ageBand' | 'avatarEmoji'>>) => Promise<void>;
  deleteChild: (childId: string) => Promise<void>;
}

export const useChildStore = create<ChildState>((set, get) => ({
  children: [],
  activeChild: null,
  letterProgress: [],
  recentResults: [],
  loading: false,
  error: null,

  setActiveChild: (child) => set({ activeChild: child }),

  fetchChildren: async (parentId) => {
    set({ loading: true, error: null });
    try {
      const children = await firestore.getChildren(parentId);
      set({ children, loading: false });
      if (children.length > 0 && !get().activeChild) {
        set({ activeChild: children[0] });
      }
    } catch (e) {
      set({ error: 'Çocuk profilleri yüklenemedi.', loading: false });
    }
  },

  addChild: async (parentId, data) => {
    set({ loading: true, error: null });
    try {
      const child = await firestore.addChild(parentId, data);
      set((state) => ({
        children: [...state.children, child],
        activeChild: state.activeChild ?? child,
        loading: false,
      }));
    } catch (e) {
      set({ error: 'Çocuk profili eklenemedi.', loading: false });
      throw e;
    }
  },

  fetchLetterProgress: async (childId) => {
    try {
      const progress = await firestore.getLetterProgress(childId);
      set({ letterProgress: progress });
    } catch {
      // silent fail
    }
  },

  fetchRecentResults: async (childId) => {
    try {
      const results = await firestore.getRecentResults(childId, 30);
      set({ recentResults: results });
    } catch {
      // silent fail
    }
  },

  updateChild: async (childId, data) => {
    await firestore.updateChild(childId, data);
    set((state) => ({
      children: state.children.map((c) => c.id === childId ? { ...c, ...data } : c),
      activeChild: state.activeChild?.id === childId
        ? { ...state.activeChild, ...data }
        : state.activeChild,
    }));
  },

  deleteChild: async (childId) => {
    await firestore.deleteChild(childId);
    set((state) => {
      const remaining = state.children.filter((c) => c.id !== childId);
      const wasActive = state.activeChild?.id === childId;
      return {
        children: remaining,
        activeChild: wasActive ? (remaining[0] ?? null) : state.activeChild,
      };
    });
  },

  advancePhase: async (childId, newPhase) => {
    await firestore.updateChildPhase(childId, newPhase);
    set((state) => ({
      activeChild: state.activeChild?.id === childId
        ? { ...state.activeChild, currentPhase: newPhase }
        : state.activeChild,
      children: state.children.map((c) =>
        c.id === childId ? { ...c, currentPhase: newPhase } : c,
      ),
    }));
  },
}));
