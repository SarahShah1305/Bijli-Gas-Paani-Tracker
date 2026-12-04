import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getOutageMessage } from './messages.js';
import { timeParts } from './nextOutage.js';

const UTILITIES = ['electricity', 'gas', 'water'];
const CHANNEL_ID = 'outage-reminders';

export function buildReminderPlan(schedules = [], settings = {}) {
  const enabled = settings.enabledUtilities || UTILITIES;
  const leadMinutes = Number.isFinite(Number(settings.leadMinutes))
    ? Math.max(0, Math.floor(Number(settings.leadMinutes)))
    : 60;
  const plan = [];
  for (const schedule of schedules) {
    if (!enabled.includes(schedule.utility) || !UTILITIES.includes(schedule.utility)) continue;
    const start = timeParts(schedule.start);
    if (!start || !Array.isArray(schedule.days)) continue;
    for (const day of new Set(schedule.days)) {
      if (!Number.isInteger(day) || day < 0 || day > 6) continue;
      const total = day * 1440 + start.hour * 60 + start.minute - leadMinutes;
      const shiftedDay = ((Math.floor(total / 1440) % 7) + 7) % 7;
      const minuteOfDay = ((total % 1440) + 1440) % 1440;
      const weekday = shiftedDay;
      const id = `outage-${String(schedule.id).replace(/[^a-zA-Z0-9_-]/g, '_')}-${weekday}`;
      plan.push({ id, utility: schedule.utility, scheduleId: schedule.id, weekday, hour: Math.floor(minuteOfDay / 60), minute: minuteOfDay % 60 });
    }
  }
  return plan;
}

export async function requestReminderPermissions() {
  if (Platform.OS === 'web') return false;
  if (Notifications.setNotificationChannelAsync) {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Outage reminders', importance: 4,
      vibrationPattern: [0, 250, 250, 250], lightColor: '#F5C518',
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return Boolean(requested.granted);
}

export async function scheduleAllReminders(schedules, settings = {}) {
  if (Platform.OS === 'web') return [];
  const existing = await Notifications.getAllScheduledNotificationsAsync();
  const taskReminders = existing.filter((item) => item.content?.data?.taskId);
  await Notifications.cancelAllScheduledNotificationsAsync();
  const allowed = await requestReminderPermissions();
  if (!allowed) return [];
  const language = settings.language || 'en';
  const scheduled = [];
  for (const reminder of buildReminderPlan(schedules, settings)) {
    const message = getOutageMessage(reminder.utility, language);
    const identifier = await Notifications.scheduleNotificationAsync({
      identifier: reminder.id,
      content: { ...message, data: { utility: reminder.utility, scheduleId: reminder.scheduleId } },
      // Expo uses 1=Sunday ... 7=Saturday; contract plan uses 0=Sunday ... 6=Saturday.
      trigger: { type: Notifications.SchedulableTriggerInputTypes?.WEEKLY || 'weekly', weekday: reminder.weekday + 1, hour: reminder.hour, minute: reminder.minute, channelId: CHANNEL_ID },
    });
    scheduled.push({ ...reminder, notificationId: identifier });
  }
  // Keep task reminders when weekly outage schedules are rebuilt.
  for (const taskReminder of taskReminders) {
    await Notifications.scheduleNotificationAsync({
      identifier: taskReminder.identifier,
      content: taskReminder.content,
      trigger: taskReminder.trigger,
    });
  }
  return scheduled;
}

export async function cancelTaskReminder(taskId) {
  if (Platform.OS === 'web') return;
  const target = `task-${String(taskId).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const notifications = await Notifications.getAllScheduledNotificationsAsync();
  const match = notifications.find((item) => item.identifier === target || item.content?.data?.taskId === taskId);
  if (match) await Notifications.cancelScheduledNotificationAsync(match.identifier);
}

export async function scheduleTaskReminder(task, language = 'en') {
  if (Platform.OS === 'web') return null;
  if (!task?.plannedAt) return null;
  const when = new Date(task.plannedAt);
  if (Number.isNaN(when.getTime()) || when <= new Date()) return null;
  const granted = await requestReminderPermissions();
  if (!granted) return null;
  await cancelTaskReminder(task.id);
  const identifier = await Notifications.scheduleNotificationAsync({
    identifier: `task-${String(task.id).replace(/[^a-zA-Z0-9_-]/g, '_')}`,
    content: { title: language === 'ur' ? 'کام کا وقت' : 'Task reminder', body: task.name, data: { taskId: task.id } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes?.DATE || 'date', date: when, channelId: CHANNEL_ID },
  });
  return identifier;
}

export async function scheduleTestReminder(language = 'en') {
  if (Platform.OS === 'web') return null;
  const granted = await requestReminderPermissions();
  if (!granted) return null;
  return Notifications.scheduleNotificationAsync({
    content: { title: language === 'ur' ? 'آزمائشی یاد دہانی' : 'Test reminder', body: language === 'ur' ? 'مقامی اطلاع موصول ہو گئی۔' : 'Your local notification arrived.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL || 'timeInterval', seconds: 10, channelId: CHANNEL_ID },
  });
}
