import assert from "node:assert/strict";
import test from "node:test";
import { computeOutageStats } from "./computeOutageStats.mjs";

test("splits a Saturday midnight window across Saturday and Sunday", () => {
  const stats = computeOutageStats([
    { id: "midnight", utility: "electricity", days: [6], start: "23:00", end: "00:30" },
  ]);

  assert.equal(stats.dailyMinutes[6].electricity, 60);
  assert.equal(stats.dailyMinutes[0].electricity, 30);
  assert.equal(stats.weeklyHours.electricity, 1.5);
  assert.deepEqual(stats.worstDay, { day: 6, totalMinutes: 60 });
});

test("does not create a zero-length outage after a window ending at midnight", () => {
  const stats = computeOutageStats([
    { id: "midnight-end", utility: "water", days: [1], start: "23:00", end: "00:00" },
  ]);

  assert.equal(stats.dailyMinutes[1].water, 60);
  assert.equal(stats.dailyMinutes[2].water, 0);
  assert.equal(stats.dailyMinutes[2].windows.length, 0);
});

test("keeps several separated daily windows and their utility totals", () => {
  const stats = computeOutageStats([
    { id: "morning", utility: "gas", days: [2], start: "05:00", end: "06:00" },
    { id: "evening", utility: "gas", days: [2], start: "18:30", end: "20:00" },
    { id: "water", utility: "water", days: [2], start: "12:00", end: "12:45" },
  ]);

  assert.equal(stats.dailyMinutes[2].gas, 150);
  assert.equal(stats.dailyMinutes[2].water, 45);
  assert.equal(stats.dailyMinutes[2].windows.length, 3);
  assert.equal(stats.weeklyHours.gas, 2.5);
});

test("returns a zeroed week and no worst day for an empty schedule list", () => {
  const stats = computeOutageStats([]);

  assert.deepEqual(stats.weeklyHours, { total: 0, electricity: 0, gas: 0, water: 0 });
  assert.equal(stats.dailyMinutes.length, 7);
  assert.ok(stats.dailyMinutes.every((day) => day.totalMinutes === 0 && day.windows.length === 0));
  assert.equal(stats.worstDay, null);
});

test("merges overlapping outages of the same utility without double counting", () => {
  const stats = computeOutageStats([
    { id: "one", utility: "electricity", days: [1], start: "10:00", end: "12:00" },
    { id: "two", utility: "electricity", days: [1], start: "11:00", end: "13:00" },
    { id: "three", utility: "electricity", days: [1], start: "13:00", end: "14:00" },
  ]);

  assert.equal(stats.dailyMinutes[1].electricity, 240);
  assert.equal(stats.dailyMinutes[1].windows.length, 1);
  assert.deepEqual(stats.dailyMinutes[1].windows[0], { utility: "electricity", start: 600, end: 840 });
});

test("counts all seven days of a full-week schedule", () => {
  const stats = computeOutageStats([
    { id: "electricity", utility: "electricity", days: [0, 1, 2, 3, 4, 5, 6], start: "10:00", end: "12:00" },
    { id: "gas", utility: "gas", days: [0, 1, 2, 3, 4, 5, 6], start: "17:00", end: "18:00" },
  ]);

  assert.equal(stats.weeklyHours.electricity, 14);
  assert.equal(stats.weeklyHours.gas, 7);
  assert.equal(stats.weeklyHours.total, 21);
  assert.ok(stats.dailyMinutes.every((day) => day.totalMinutes === 180));
});
