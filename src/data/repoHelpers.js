import { collection, deleteDoc, doc, getDocs, onSnapshot, setDoc } from 'firebase/firestore';
import { db, firebaseReady } from './firebase.js';
import { loadCache, saveCache } from './localCache.js';
import { flushMutations, queueMutation } from './syncQueue.js';

const cacheKey = (uid, collectionName) => `${uid}:${collectionName}`;
const safeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function reportPermissionFailure(error) {
  if (error?.code === 'permission-denied' || error?.code === 'unauthenticated') {
    throw new Error('Firebase blocked this save. Check that you are signed in and that firestore.rules has been published.');
  }
  if (!['unavailable', 'deadline-exceeded', 'network-request-failed', 'cancelled', 'unknown'].includes(error?.code)) {
    throw new Error(`Firebase could not save this change: ${error?.message || 'Please try again.'}`);
  }
}

export function createCollectionRepo(collectionName, refresh = async () => {}) {
  const path = (uid) => `users/${uid}/${collectionName}`;
  async function list(uid) {
    await flushMutations(uid, collectionName);
    const cached = await loadCache(cacheKey(uid, collectionName)) || [];
    if (!firebaseReady) return cached;
    try {
      const snapshot = await getDocs(collection(db, path(uid)));
      const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      await saveCache(cacheKey(uid, collectionName), rows);
      return rows;
    } catch {
      return cached;
    }
  }
  async function saveRows(uid, rows) {
    await saveCache(cacheKey(uid, collectionName), rows);
    await refresh(uid);
    return rows;
  }
  async function add(uid, value) {
    const rows = await loadCache(cacheKey(uid, collectionName)) || await list(uid) || [];
    const item = { ...value, id: value.id || safeId() };
    if (firebaseReady) {
      try { await setDoc(doc(db, path(uid), item.id), item); } catch (error) {
        reportPermissionFailure(error);
        await queueMutation(uid, collectionName, { type: 'set', id: item.id, data: item });
      }
    }
    await saveRows(uid, [...rows, item]);
    return item;
  }
  async function update(uid, id, patch) {
    const rows = await loadCache(cacheKey(uid, collectionName)) || await list(uid);
    const updated = rows.map((row) => (row.id === id ? { ...row, ...patch, id } : row));
    const item = updated.find((row) => row.id === id);
    if (firebaseReady && item) {
      try { await setDoc(doc(db, path(uid), id), item, { merge: true }); } catch (error) {
        reportPermissionFailure(error);
        await queueMutation(uid, collectionName, { type: 'set', id, data: item });
      }
    }
    await saveRows(uid, updated);
    return item || null;
  }
  async function remove(uid, id) {
    const rows = await loadCache(cacheKey(uid, collectionName)) || await list(uid);
    if (firebaseReady) {
      try { await deleteDoc(doc(db, path(uid), id)); } catch (error) {
        reportPermissionFailure(error);
        await queueMutation(uid, collectionName, { type: 'delete', id });
      }
    }
    await saveRows(uid, rows.filter((row) => row.id !== id));
  }
  function subscribe(uid, callback) {
    flushMutations(uid, collectionName);
    let live = true;
    loadCache(cacheKey(uid, collectionName)).then((rows) => { if (live) callback(rows || []); });
    if (!firebaseReady) return () => { live = false; };
    return onSnapshot(collection(db, path(uid)), async (snapshot) => {
      const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      await saveCache(cacheKey(uid, collectionName), rows);
      await flushMutations(uid, collectionName);
      if (live) callback(rows);
    }, () => { /* callbacks continue with the latest cached state when offline */ });
  }
  return { list, add, update, remove, subscribe };
}

export { cacheKey };
