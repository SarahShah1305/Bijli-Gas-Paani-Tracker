import { collection, doc, getDocs, setDoc } from 'firebase/firestore';
import { db, firebaseReady } from './firebase.js';
import { loadCache, saveCache } from './localCache.js';
import { flushMutations, queueMutation } from './syncQueue.js';

export async function listCorrections(uid) {
  await flushMutations(uid, 'corrections');
  const key = `${uid}:corrections`;
  const cached = await loadCache(key) || [];
  if (!firebaseReady) return cached;
  try {
    const snapshot = await getDocs(collection(db, `users/${uid}/corrections`));
    const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    await saveCache(key, rows);
    return rows;
  } catch { return cached; }
}

export async function addCorrection(uid, correction) {
  const rows = await loadCache(`${uid}:corrections`) || [];
  const item = { ...correction, id: correction.id || `${Date.now()}` };
  await saveCache(`${uid}:corrections`, [...rows, item]);
  if (firebaseReady) {
    try { await setDoc(doc(db, `users/${uid}/corrections`, item.id), item); } catch { await queueMutation(uid, 'corrections', { type: 'set', id: item.id, data: item }); }
  }
  return item;
}
