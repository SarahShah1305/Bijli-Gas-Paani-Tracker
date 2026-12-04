import { describe, expect, jest, test } from '@jest/globals';
import { getNextOutages } from '../src/reminders/nextOutage.js';
import { buildReminderPlan } from '../src/reminders/scheduler.js';
import { findConflicts, findFreeSlot } from '../src/reminders/conflicts.js';

jest.mock('expo-notifications', () => ({}));

describe('getNextOutages', () => {
  test('finds the next window, including across midnight', () => {
    const now = new Date(2026, 11, 6, 23, 30); // Sunday
    const result = getNextOutages([
      { id: 'night', utility: 'water', days: [0], start: '23:00', end: '01:00' },
    ], now);
    expect(result).toHaveLength(1);
    expect(result[0].isActive).toBe(true);
    expect(result[0].minutesUntilStart).toBe(0);
    expect(result[0].end.getDate()).toBe(7);
  });

  test('chooses the soonest of multiple windows and omits empty utilities', () => {
    const now = new Date(2026, 11, 7, 8, 0);
    const result = getNextOutages([
      { id: 'late', utility: 'electricity', days: [1], start: '12:00', end: '13:00' },
      { id: 'soon', utility: 'electricity', days: [1], start: '09:30', end: '10:00' },
    ], now);
    expect(result.map(({ scheduleId }) => scheduleId)).toEqual(['soon']);
    expect(result[0].minutesUntilStart).toBe(90);
  });

  test('wraps to the next scheduled weekday', () => {
    const now = new Date(2026, 11, 6, 12, 0); // Sunday
    const result = getNextOutages([
      { id: 'monday', utility: 'gas', days: [1], start: '08:00', end: '09:00' },
    ], now);
    expect(result[0].start.getDay()).toBe(1);
  });
});

describe('buildReminderPlan', () => {
  test('shifts a lead time into the previous weekday and honors disabled utilities', () => {
    const result = buildReminderPlan([
      { id: 'early', utility: 'water', days: [1], start: '00:30', end: '02:00' },
      { id: 'off', utility: 'gas', days: [1], start: '10:00', end: '11:00' },
    ], { leadMinutes: 60, enabledUtilities: ['water'] });
    expect(result).toEqual([{ id: 'outage-early-0', utility: 'water', scheduleId: 'early', weekday: 0, hour: 23, minute: 30 }]);
  });

  test('uses a one hour default lead', () => {
    const result = buildReminderPlan([{ id: 'a', utility: 'electricity', days: [6], start: '09:15', end: '10:00' }], {});
    expect(result[0]).toMatchObject({ weekday: 6, hour: 8, minute: 15 });
  });
});

describe('conflict helpers', () => {
  const schedules = [
    { id: 'water-cut', utility: 'water', days: [1], start: '14:00', end: '16:00' },
    { id: 'power-night', utility: 'electricity', days: [0], start: '23:00', end: '01:00' },
  ];

  test('returns overlap dates and ignores tasks without a planned time', () => {
    const task = { id: 'laundry', durationMinutes: 60, needs: ['water'], plannedAt: '2026-12-07T15:00:00' };
    expect(findConflicts(task, schedules)).toEqual([{
      utility: 'water', scheduleId: 'water-cut', overlapStart: new Date(2026, 11, 7, 15, 0), overlapEnd: new Date(2026, 11, 7, 16, 0),
    }]);
    expect(findConflicts({ ...task, plannedAt: null }, schedules)).toEqual([]);
  });

  test('finds earliest free slot after a conflict and handles midnight windows', () => {
    const monday = new Date(2026, 11, 7, 15, 0);
    const free = findFreeSlot({ durationMinutes: 30, needs: ['water'] }, schedules, monday);
    expect(free).toEqual(new Date(2026, 11, 7, 16, 0));

    const sunday = new Date(2026, 11, 6, 23, 30);
    const afterMidnight = findFreeSlot({ durationMinutes: 30, needs: ['electricity'] }, schedules, sunday);
    expect(afterMidnight).toEqual(new Date(2026, 11, 7, 1, 0));
  });
});
