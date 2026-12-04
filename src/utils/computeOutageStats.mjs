const utilities = ["electricity", "gas", "water"];

function timeToMinutes(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function emptyDay(day) {
  return {
    day,
    electricity: 0,
    gas: 0,
    water: 0,
    totalMinutes: 0,
    windows: [],
  };
}

function mergeWindows(windows) {
  const sorted = windows
    .filter((window) => window.end > window.start)
    .sort((first, second) => first.start - second.start || first.end - second.end);
  const merged = [];
  sorted.forEach((window) => {
    const previous = merged[merged.length - 1];
    if (previous && window.start <= previous.end) {
      previous.end = Math.max(previous.end, window.end);
    } else {
      merged.push({ ...window });
    }
  });
  return merged;
}

export function computeOutageStats(schedules = []) {
  const windowsByDay = Array.from({ length: 7 }, () =>
    Object.fromEntries(utilities.map((utility) => [utility, []])),
  );

  schedules.forEach((schedule) => {
    if (!utilities.includes(schedule.utility)) return;
    const start = timeToMinutes(schedule.start);
    const end = timeToMinutes(schedule.end);
    if (start === end) return;

    [...new Set(schedule.days)].forEach((day) => {
      if (end > start) {
        windowsByDay[day][schedule.utility].push({ start, end });
      } else {
        windowsByDay[day][schedule.utility].push({ start, end: 1440 });
        windowsByDay[(day + 1) % 7][schedule.utility].push({ start: 0, end });
      }
    });
  });

  const dailyMinutes = windowsByDay.map((utilityWindows, day) => {
    const result = emptyDay(day);
    utilities.forEach((utility) => {
      const merged = mergeWindows(utilityWindows[utility]);
      result[utility] = merged.reduce((sum, window) => sum + window.end - window.start, 0);
      result.windows.push(
        ...merged.map((window) => ({
          utility,
          start: window.start,
          end: window.end,
        })),
      );
    });
    result.windows.sort((first, second) => first.start - second.start || utilities.indexOf(first.utility) - utilities.indexOf(second.utility));
    result.totalMinutes = utilities.reduce((sum, utility) => sum + result[utility], 0);
    return result;
  });

  const weeklyHours = utilities.reduce(
    (totals, utility) => {
      totals[utility] = dailyMinutes.reduce((sum, day) => sum + day[utility], 0) / 60;
      return totals;
    },
    { total: 0 },
  );
  weeklyHours.total = utilities.reduce((sum, utility) => sum + weeklyHours[utility], 0);

  const busiestDay = dailyMinutes.reduce(
    (busiest, day) => (day.totalMinutes > busiest.totalMinutes ? day : busiest),
    dailyMinutes[0],
  );
  const worstDay = busiestDay.totalMinutes
    ? { day: busiestDay.day, totalMinutes: busiestDay.totalMinutes }
    : null;

  return { weeklyHours, dailyMinutes, worstDay };
}

export default computeOutageStats;
