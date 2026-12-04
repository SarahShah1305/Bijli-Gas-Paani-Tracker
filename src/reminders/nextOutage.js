const UTILITIES = ['electricity', 'gas', 'water'];

function timeParts(value) {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):([0-5]\d)$/.test(value)) return null;
  const [hour, minute] = value.split(':').map(Number);
  return { hour, minute };
}

function occurrence(schedule, dayOffset, now) {
  const startTime = timeParts(schedule.start);
  const endTime = timeParts(schedule.end);
  if (!startTime || !endTime || !Array.isArray(schedule.days)) return null;

  const date = new Date(now);
  date.setDate(date.getDate() + dayOffset);
  if (!schedule.days.includes(date.getDay())) return null;

  const start = new Date(date);
  start.setHours(startTime.hour, startTime.minute, 0, 0);
  const end = new Date(date);
  end.setHours(endTime.hour, endTime.minute, 0, 0);
  if (end < start) end.setDate(end.getDate() + 1);
  return { start, end };
}

/** Finds the active outage or the soonest upcoming outage for each utility. */
export function getNextOutages(schedules = [], now = new Date()) {
  const choices = new Map();
  for (const schedule of schedules) {
    if (!UTILITIES.includes(schedule.utility)) continue;
    for (let offset = -1; offset <= 7; offset += 1) {
      const time = occurrence(schedule, offset, now);
      if (!time) continue;
      const active = now >= time.start && now < time.end;
      if (!active && time.start < now) continue;
      const previous = choices.get(schedule.utility);
      if (!previous || (active && !previous.isActive) || (active === previous.isActive && time.start < previous.start)) {
        choices.set(schedule.utility, {
          utility: schedule.utility,
          scheduleId: schedule.id,
          start: time.start,
          end: time.end,
          minutesUntilStart: active ? 0 : Math.ceil((time.start - now) / 60000),
          isActive: active,
        });
      }
    }
  }
  return UTILITIES.flatMap((utility) => (choices.has(utility) ? [choices.get(utility)] : []));
}

export { timeParts };
