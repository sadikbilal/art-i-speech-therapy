import { create } from 'zustand';
import { AppUser } from '../types';
import * as firebaseAuth from '../services/firebase/auth';

interface AuthState {
  user: AppUser | null;
  loading: boolean;
  error: string | null;

  setUser: (user: AppUser | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string, role: 'parent' | 'therapist') => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  error: null,

  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const user = await firebaseAuth.login(email, password);
      set({ user, loading: false });
    } catch (e) {
      set({ error: parseAuthError(e), loading: false });
      throw e;
    }
  },

  register: async (email, password, name, role) => {
    set({ loading: true, error: null });
    try {
      const user = await firebaseAuth.register(email, password, name, role);
      set({ user, loading: false });
    } catch (e) {
      set({ error: parseAuthError(e), loading: false });
      throw e;
    }
  },

  logout: async () => {
    await firebaseAuth.logout();
    set({ user: null });
  },
}));

function parseAuthError(e: unknown): string {
  if (e instanceof Error) {
    if (e.message.includes('auth/email-already-in-use')) return 'Bu e-posta zaten kullanımda.';
    if (e.message.includes('auth/wrong-password')) return 'Şifre hatalı.';
    if (e.message.includes('auth/user-not-found')) return 'Kullanıcı bulunamadı.';
    if (e.message.includes('auth/invalid-email')) return 'Geçersiz e-posta adresi.';
    if (e.message.includes('auth/weak-password')) return 'Şifre en az 6 karakter olmalı.';
    return e.message;
  }
  return 'Bir hata oluştu.';
}
