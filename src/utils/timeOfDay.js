export function toTwelveHourTime(value) {
  const match = typeof value === 'string' && value.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return { hour: '09', minute: '00', period: 'AM' };
  const hour24 = Number(match[1]);
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour = hour24 % 12 || 12;
  return { hour: String(hour).padStart(2, '0'), minute: match[2], period };
}

export function toTwentyFourHourTime(hourValue, minuteValue, periodValue) {
  const hour = Number(hourValue);
  const minute = Number(minuteValue);
  const period = String(periodValue).toUpperCase();
  if (!Number.isInteger(hour) || hour < 1 || hour > 12 || !Number.isInteger(minute) || minute < 0 || minute > 59 || !['AM', 'PM'].includes(period)) return null;
  const hour24 = (hour % 12) + (period === 'PM' ? 12 : 0);
  return `${String(hour24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
