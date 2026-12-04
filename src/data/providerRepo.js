import {
  collection, doc, getDoc, onSnapshot, query, setDoc, updateDoc, where,
} from 'firebase/firestore';
import { db, firebaseReady } from './firebase.js';

function requireFirebase() {
  if (!firebaseReady || !db) throw new Error('Company updates need a connected Firebase project.');
}

export async function getProviderAccess(uid) {
  requireFirebase();
  const snapshot = await getDoc(doc(db, 'providerAccess', uid));
  return snapshot.exists() ? snapshot.data() : null;
}

export async function getProviderApplication(uid) {
  requireFirebase();
  const snapshot = await getDoc(doc(db, 'providerApplications', uid));
  return snapshot.exists() ? snapshot.data() : null;
}

export async function submitProviderApplication(uid, application) {
  requireFirebase();
  await setDoc(doc(db, 'providerApplications', uid), {
    uid,
    companyName: application.companyName.trim(),
    registrationNumber: application.registrationNumber.trim(),
    contactPhone: application.contactPhone.trim(),
    requestedUtility: application.requestedUtility,
    requestedArea: application.requestedArea.trim(),
    status: 'pending',
    submittedAt: new Date().toISOString(),
  });
}

export function subscribeProviderUpdatesForArea(area, callback) {
  if (!firebaseReady || !db || !area?.trim()) { callback([]); return () => {}; }
  const updates = query(collection(db, 'providerUpdates'), where('area', '==', area.trim()));
  return onSnapshot(updates, (snapshot) => {
    const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    rows.sort((left, right) => `${left.date || ''} ${left.start || ''}`.localeCompare(`${right.date || ''} ${right.start || ''}`));
    callback(rows);
  }, () => callback([]));
}

export function subscribeProviderCompanyUpdates(uid, callback) {
  if (!firebaseReady || !db) { callback([]); return () => {}; }
  const updates = query(collection(db, 'providerUpdates'), where('providerUid', '==', uid));
  return onSnapshot(updates, (snapshot) => {
    const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    rows.sort((left, right) => `${left.date || ''} ${left.start || ''}`.localeCompare(`${right.date || ''} ${right.start || ''}`));
    callback(rows);
  }, () => callback([]));
}

export async function createProviderUpdate(uid, access, update) {
  requireFirebase();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  const row = {
    id,
    providerUid: uid,
    companyName: access.companyName,
    utility: access.utility,
    area: access.area,
    date: update.date,
    start: update.start,
    end: update.end,
    status: 'scheduled',
    message: update.message.trim(),
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'providerUpdates', id), row);
  return row;
}

export async function setProviderUpdateStatus(id, status) {
  requireFirebase();
  await updateDoc(doc(db, 'providerUpdates', id), { status, updatedAt: new Date().toISOString() });
}
