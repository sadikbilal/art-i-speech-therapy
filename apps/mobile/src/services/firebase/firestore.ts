import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  updateDoc,
  deleteDoc,
  increment,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { db } from './config';
import { Child, ExerciseResult, LetterProgress } from '../../types';
import { getStarsForScore } from '../../utils/letters';

// ─── Consent ─────────────────────────────────────────────────────────────────

export async function saveConsent(userId: string): Promise<void> {
  await setDoc(doc(db, 'consents', userId), {
    userId,
    consentedAt: serverTimestamp(),
    version: '1.0',
  });
}

// ─── Children ────────────────────────────────────────────────────────────────

export async function addChild(
  parentId: string,
  data: Omit<Child, 'id' | 'parentId' | 'createdAt' | 'totalSessions' | 'totalStars' | 'currentPhase'>,
): Promise<Child> {
  const child: Omit<Child, 'id'> = {
    parentId,
    ...data,
    currentPhase: 1,
    totalSessions: 0,
    totalStars: 0,
    createdAt: Date.now(),
  };

  const ref = await addDoc(collection(db, 'children'), {
    ...child,
    createdAt: serverTimestamp(),
  });

  return { ...child, id: ref.id };
}

export async function updateChild(
  childId: string,
  data: Partial<Pick<Child, 'name' | 'age' | 'ageBand' | 'avatarEmoji'>>,
): Promise<void> {
  await updateDoc(doc(db, 'children', childId), data);
}

export async function deleteChild(childId: string): Promise<void> {
  await deleteDoc(doc(db, 'children', childId));
}

export async function getChildren(parentId: string): Promise<Child[]> {
  const q = query(collection(db, 'children'), where('parentId', '==', parentId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...d.data(), id: d.id } as Child));
}

// ─── Exercise Results ─────────────────────────────────────────────────────────

export async function saveExerciseResult(result: Omit<ExerciseResult, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'exerciseResults'), {
    ...result,
    completedAt: serverTimestamp(),
  });

  const stars = getStarsForScore(result.score);
  const letterProgressRef = doc(db, 'letterProgress', `${result.childId}_${result.letter}`);
  const progressSnap = await getDoc(letterProgressRef);

  if (progressSnap.exists()) {
    const existing = progressSnap.data() as LetterProgress;
    await updateDoc(letterProgressRef, {
      attemptsCount: increment(1),
      lastScore: result.score,
      bestScore: Math.max(existing.bestScore, result.score),
      stars: Math.max(existing.stars, stars),
      lastPracticed: Date.now(),
    });
  } else {
    await setDoc(letterProgressRef, {
      letter: result.letter,
      attemptsCount: 1,
      bestScore: result.score,
      lastScore: result.score,
      stars,
      unlockedAt: Date.now(),
      lastPracticed: Date.now(),
    } satisfies LetterProgress);
  }

  await updateDoc(doc(db, 'children', result.childId), {
    totalSessions: increment(1),
    totalStars: increment(stars),
  });

  return ref.id;
}

export async function updateChildPhase(childId: string, newPhase: number): Promise<void> {
  await updateDoc(doc(db, 'children', childId), { currentPhase: newPhase });
}

export async function getLetterProgress(childId: string): Promise<LetterProgress[]> {
  const q = query(collection(db, 'letterProgress'), where('__name__', '>=', `${childId}_`), where('__name__', '<', `${childId}_~`));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as LetterProgress);
}

// ─── Therapist ────────────────────────────────────────────────────────────────

export async function getChildById(childId: string): Promise<Child | null> {
  const snap = await getDoc(doc(db, 'children', childId));
  return snap.exists() ? { ...snap.data(), id: snap.id } as Child : null;
}

export async function getLinkedPatients(therapistId: string): Promise<Child[]> {
  const q = query(
    collection(db, 'children'),
    where('linkedTherapists', 'array-contains', therapistId),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...d.data(), id: d.id } as Child));
}

export async function linkPatient(childId: string, therapistId: string): Promise<void> {
  await updateDoc(doc(db, 'children', childId), {
    linkedTherapists: arrayUnion(therapistId),
  });
}

export async function unlinkPatient(childId: string, therapistId: string): Promise<void> {
  await updateDoc(doc(db, 'children', childId), {
    linkedTherapists: arrayRemove(therapistId),
  });
}

// ─── Exercise Results ─────────────────────────────────────────────────────────

export async function getRecentResults(childId: string, limitCount = 10): Promise<ExerciseResult[]> {
  const q = query(
    collection(db, 'exerciseResults'),
    where('childId', '==', childId),
    orderBy('completedAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.slice(0, limitCount).map((d) => ({ ...d.data(), id: d.id } as ExerciseResult));
}
