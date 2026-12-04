import { timeParts } from './nextOutage.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const UTILITIES = ['electricity', 'gas', 'water'];

function windowForDate(schedule, date) {
  const startParts = timeParts(schedule.start);
  const endParts = timeParts(schedule.end);
  if (!startParts || !endParts) return null;
  const start = new Date(date);
  start.setHours(startParts.hour, startParts.minute, 0, 0);
  const end = new Date(date);
  end.setHours(endParts.hour, endParts.minute, 0, 0);
  if (end < start) end.setDate(end.getDate() + 1);
  return { start, end };
}

function occurrences(schedules, needs, from, through) {
  const result = [];
  for (const schedule of schedules || []) {
    if (!needs.includes(schedule.utility) || !UTILITIES.includes(schedule.utility)) continue;
    if (!Array.isArray(schedule.days)) continue;
    const day = new Date(from);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - 1);
    while (day <= through) {
      if (schedule.days.includes(day.getDay())) {
        const interval = windowForDate(schedule, day);
        if (interval && interval.end > from && interval.start < through) {
          result.push({ ...interval, utility: schedule.utility, scheduleId: schedule.id });
        }
      }
      day.setDate(day.getDate() + 1);
    }
  }
  return result.sort((a, b) => a.start - b.start);
}

export function findConflicts(task, schedules) {
  if (!task?.plannedAt) return [];
  const start = new Date(task.plannedAt);
  if (Number.isNaN(start.getTime())) return [];
  const duration = Math.max(0, Number(task.durationMinutes) || 0) * 60000;
  const end = new Date(start.getTime() + duration);
  return occurrences(schedules, task.needs || [], start, end).filter((window) => window.start < end && window.end > start).map((window) => ({
    utility: window.utility,
    scheduleId: window.scheduleId,
    overlapStart: new Date(Math.max(start, window.start)),
    overlapEnd: new Date(Math.min(end, window.end)),
  }));
}

export function findFreeSlot(task, schedules, fromDate) {
  const candidate = new Date(fromDate);
  if (Number.isNaN(candidate.getTime())) return null;
  const durationMs = Math.max(0, Number(task?.durationMinutes) || 0) * 60000;
  const limit = new Date(candidate.getTime() + 7 * DAY_MS);
  const windows = occurrences(schedules, task?.needs || [], candidate, new Date(limit.getTime() + durationMs));

  // Move past each blocking outage, then recheck in case another outage overlaps.
  for (let checks = 0; checks <= windows.length; checks += 1) {
    const end = new Date(candidate.getTime() + durationMs);
    const conflicts = windows.filter((window) => window.start < end && window.end > candidate);
    if (conflicts.length === 0) return candidate <= limit ? candidate : null;
    const nextTime = Math.max(...conflicts.map((window) => window.end.getTime()));
    if (nextTime <= candidate.getTime()) return null;
    candidate.setTime(nextTime);
    if (candidate > limit) return null;
  }
  return null;
}
