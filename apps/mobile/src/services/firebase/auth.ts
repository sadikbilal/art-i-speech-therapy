import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './config';
import { AppUser, UserRole } from '../../types';

export async function register(
  email: string,
  password: string,
  displayName: string,
  role: UserRole,
): Promise<AppUser> {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, { displayName });

  const appUser: AppUser = {
    uid: user.uid,
    email,
    displayName,
    role,
    createdAt: Date.now(),
  };

  await setDoc(doc(db, 'users', user.uid), {
    ...appUser,
    createdAt: serverTimestamp(),
  });

  return appUser;
}

export async function login(email: string, password: string): Promise<AppUser> {
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  const snap = await getDoc(doc(db, 'users', user.uid));

  if (!snap.exists()) {
    throw new Error('Kullanıcı profili bulunamadı.');
  }

  return snap.data() as AppUser;
}

export async function logout(): Promise<void> {
  await signOut(auth);
}

export function getUserProfile(uid: string): Promise<AppUser | null> {
  return getDoc(doc(db, 'users', uid)).then((snap) =>
    snap.exists() ? (snap.data() as AppUser) : null,
  );
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export function subscribeToAuthState(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}
