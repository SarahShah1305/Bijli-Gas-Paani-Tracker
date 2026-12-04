import { getApp, getApps, initializeApp } from 'firebase/app';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword, getAuth, getReactNativePersistence,
  initializeAuth, signInWithEmailAndPassword, signOut,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseReady = Object.values(config).every(Boolean);
export const app = firebaseReady ? (getApps().length ? getApp() : initializeApp(config)) : null;
export let auth = null;
export let db = null;

if (app) {
  try {
    auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    auth = getAuth(app);
  }
  db = getFirestore(app);
}

// Local demo identity lets the screens be exercised before a Firebase project exists.
export async function signInUser(email, password) {
  if (auth) return (await signInWithEmailAndPassword(auth, email.trim(), password)).user;
  const uid = `demo-${email.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-')}`;
  return { uid, email: email.trim(), displayName: '' };
}

export async function registerUser(email, password) {
  if (auth) return (await createUserWithEmailAndPassword(auth, email.trim(), password)).user;
  return signInUser(email, password);
}

export async function signOutUser() {
  if (auth) await signOut(auth);
}
