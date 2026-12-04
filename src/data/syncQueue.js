import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db, firebaseReady } from './firebase.js';
import { loadCache, saveCache } from './localCache.js';

const queueKey = (uid, collectionName) => `${uid}:pending:${collectionName}`;

export async function queueMutation(uid, collectionName, mutation) {
  const key = queueKey(uid, collectionName);
  const queue = await loadCache(key) || [];
  await saveCache(key, [...queue, mutation]);
}

export async function flushMutations(uid, collectionName) {
  if (!firebaseReady) return;
  const key = queueKey(uid, collectionName);
  const queue = await loadCache(key) || [];
  let completed = 0;
  for (const mutation of queue) {
    try {
      const reference = collectionName === 'profile'
        ? doc(db, 'users', uid)
        : doc(db, `users/${uid}/${collectionName}`, mutation.id);
      if (mutation.type === 'delete') await deleteDoc(reference);
      else await setDoc(reference, mutation.data, { merge: true });
      completed += 1;
    } catch {
      break;
    }
  }
  if (completed) await saveCache(key, queue.slice(completed));
}
