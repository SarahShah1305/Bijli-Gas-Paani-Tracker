import { createCollectionRepo } from './repoHelpers.js';
import { getProfile } from './profileRepo.js';
import { cancelTaskReminder, scheduleTaskReminder } from '../reminders/scheduler.js';

const repo = createCollectionRepo('tasks');
export const listTasks = (uid) => repo.list(uid);
export async function addTask(uid, task) {
  const saved = await repo.add(uid, task);
  const profile = await getProfile(uid);
  await scheduleTaskReminder(saved, profile?.settings?.language || 'en');
  return saved;
}
export async function updateTask(uid, id, patch) {
  const saved = await repo.update(uid, id, patch);
  await cancelTaskReminder(id);
  if (saved) {
    const profile = await getProfile(uid);
    await scheduleTaskReminder(saved, profile?.settings?.language || 'en');
  }
  return saved;
}
export async function deleteTask(uid, id) {
  await repo.remove(uid, id);
  await cancelTaskReminder(id);
}
export const subscribeTasks = (uid, callback) => repo.subscribe(uid, callback);
