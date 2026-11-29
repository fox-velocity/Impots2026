import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  getDoc,
  setDoc,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { TaxInputs } from '../types.ts';
import { DEFAULT_VALUES } from './taxEngine.ts';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Connexion Firestore hors-ligne ou configuration indisponible.');
    }
  }
}

void testConnection();

export async function upsertUserProfile(user: User): Promise<void> {
  if (!user) return;
  const path = `users/${user.uid}`;
  const now = new Date().toISOString();
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        userId: user.uid,
        email: user.email || '',
        displayName: user.displayName || '',
        photoURL: user.photoURL || '',
        updatedAt: now,
        createdAt: now,
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  if (result.user) {
    await upsertUserProfile(result.user);
  }
  return result.user;
}

export async function logoutGoogle(): Promise<void> {
  await signOut(auth);
}

export function subscribeToAuth(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

function clampNumber(val: unknown, fallback: number, min = 0, max = 1_000_000_000): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.min(max, Math.max(min, num));
}

export function sanitizeTaxInputs(raw: Partial<TaxInputs>): TaxInputs {
  const situation: TaxInputs['situation'] =
    raw.situation === 'Couple' || raw.situation === 'Célibataire' || raw.situation === 'Veuf'
      ? raw.situation
      : DEFAULT_VALUES.situation;
  const children = Math.floor(clampNumber(raw.children, DEFAULT_VALUES.children, 0, 30));
  const sharedCustodyChildren = Math.floor(
    clampNumber(raw.sharedCustodyChildren, DEFAULT_VALUES.sharedCustodyChildren, 0, children)
  );
  const isCouple = situation === 'Couple';

  return {
    situation,
    children,
    sharedCustodyChildren,
    isIsolatedParent: situation === 'Célibataire' && children > 0 && Boolean(raw.isIsolatedParent),
    raisedChildFiveYears: !isCouple && children === 0 && Boolean(raw.raisedChildFiveYears),
    specialHalfParts: Math.floor(clampNumber(raw.specialHalfParts, 0, 0, 10)),
    salary1: clampNumber(raw.salary1, DEFAULT_VALUES.salary1),
    realExpenses1: clampNumber(raw.realExpenses1, 0),
    treatAsRNI1: Boolean(raw.treatAsRNI1),
    per1: clampNumber(raw.per1, 0),
    perCeiling1: clampNumber(raw.perCeiling1, DEFAULT_VALUES.perCeiling1),
    salary2: isCouple ? clampNumber(raw.salary2, DEFAULT_VALUES.salary2) : 0,
    realExpenses2: isCouple ? clampNumber(raw.realExpenses2, 0) : 0,
    treatAsRNI2: isCouple ? Boolean(raw.treatAsRNI2) : false,
    per2: isCouple ? clampNumber(raw.per2, 0) : 0,
    perCeiling2: isCouple ? clampNumber(raw.perCeiling2, DEFAULT_VALUES.perCeiling2) : 0,
    commonCharges: clampNumber(raw.commonCharges, 0),
    reduction: clampNumber(raw.reduction, 0),
  };
}

export interface CloudTaxSimulation {
  inputs: TaxInputs;
  createdAt: string;
  updatedAt: string;
}

const DEFAULT_SIM_DOC_ID = 'current';

export async function saveTaxSimulation(
  userId: string,
  inputs: TaxInputs,
  knownCreatedAt?: string
): Promise<{ createdAt: string; updatedAt: string }> {
  const path = `users/${userId}/taxSimulations/${DEFAULT_SIM_DOC_ID}`;
  const docRef = doc(db, 'users', userId, 'taxSimulations', DEFAULT_SIM_DOC_ID);
  const now = new Date().toISOString();
  const sanitized = sanitizeTaxInputs(inputs);

  try {
    let createdAt = knownCreatedAt;
    if (!createdAt) {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        const existingData = existingSnap.data();
        if (typeof existingData?.createdAt === 'string') {
          createdAt = existingData.createdAt;
        }
      }
    }
    const finalCreatedAt = createdAt || now;

    await setDoc(docRef, {
      id: DEFAULT_SIM_DOC_ID,
      userId,
      ...sanitized,
      createdAt: finalCreatedAt,
      updatedAt: now,
    });

    return { createdAt: finalCreatedAt, updatedAt: now };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToTaxSimulation(
  userId: string,
  onData: (data: CloudTaxSimulation | null) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const path = `users/${userId}/taxSimulations/${DEFAULT_SIM_DOC_ID}`;
  const docRef = doc(db, 'users', userId, 'taxSimulations', DEFAULT_SIM_DOC_ID);

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const data = snapshot.data();
      onData({
        inputs: sanitizeTaxInputs(data as Partial<TaxInputs>),
        createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
      });
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}
