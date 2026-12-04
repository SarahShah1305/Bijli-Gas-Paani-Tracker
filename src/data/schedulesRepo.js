import { createCollectionRepo } from './repoHelpers.js';
import { loadCache } from './localCache.js';
import { getProfile } from './profileRepo.js';

async function refreshReminders(uid) {
  const [schedules, profile] = await Promise.all([loadCache(`${uid}:schedules`), getProfile(uid)]);
  const { scheduleAllReminders } = await import('../reminders/scheduler.js');
  await scheduleAllReminders(schedules || [], profile?.settings || {});
}

const repo = createCollectionRepo('schedules', refreshReminders);
export const listSchedules = (uid) => repo.list(uid);
export const addSchedule = (uid, schedule) => repo.add(uid, schedule);
export const updateSchedule = (uid, id, patch) => repo.update(uid, id, patch);
export const deleteSchedule = (uid, id) => repo.remove(uid, id);
export const subscribeSchedules = (uid, callback) => repo.subscribe(uid, callback);
