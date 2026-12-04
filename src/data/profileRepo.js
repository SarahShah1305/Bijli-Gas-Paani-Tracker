import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, firebaseReady } from './firebase.js';
import { loadCache, saveCache } from './localCache.js';
import { flushMutations, queueMutation } from './syncQueue.js';

const DEFAULT_PROFILE = { area: '', settings: { leadMinutes: 60, enabledUtilities: ['electricity', 'gas', 'water'], language: 'en' } };

export async function getProfile(uid) {
  await flushMutations(uid, 'profile');
  const key = `${uid}:profile`;
  const cached = await loadCache(key);
  if (!firebaseReady) return cached || { ...DEFAULT_PROFILE };
  try {
    const snapshot = await getDoc(doc(db, 'users', uid));
    if (!snapshot.exists()) return cached || { ...DEFAULT_PROFILE };
    const profile = snapshot.data();
    await saveCache(key, profile);
    return profile;
  } catch { return cached || { ...DEFAULT_PROFILE }; }
}

export async function saveProfile(uid, profile) {
  const current = await getProfile(uid);
  const next = { ...current, ...profile, settings: { ...current.settings, ...(profile.settings || {}) } };
  if (firebaseReady) {
    try {
      await setDoc(doc(db, 'users', uid), next, { merge: true });
    } catch (error) {
      if (error?.code === 'permission-denied' || error?.code === 'unauthenticated') {
        throw new Error('Firebase blocked this profile save. Publish the owner-only rules from firestore.rules, then try again.');
      }
      if (!['unavailable', 'deadline-exceeded', 'network-request-failed', 'cancelled', 'unknown'].includes(error?.code)) {
        throw new Error(`Firebase could not save this profile: ${error?.message || 'Please try again.'}`);
      }
      await queueMutation(uid, 'profile', { type: 'set', id: uid, data: next });
    }
  }
  await saveCache(`${uid}:profile`, next);
  const { scheduleAllReminders } = await import('../reminders/scheduler.js');
  const schedules = await loadCache(`${uid}:schedules`);
  await scheduleAllReminders(schedules || [], next.settings);
  return next;
}
