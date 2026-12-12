# Shared contracts

All data functions are async and return plain objects.

## Data formats

```js
{ id: "s1", utility: "electricity", days: [1,2,3,4,5,6], start: "09:00", end: "11:00" }
{ id: "t1", name: "Do laundry", durationMinutes: 60, needs: ["electricity","water"], plannedAt: "2026-12-05T15:00:00", usualTime: "15:00" } // plannedAt and usualTime may be null
{ id, scheduleId, date, scheduledStart, actualStart, actualEnd }
{ leadMinutes: 60, enabledUtilities: ["electricity","gas","water"], language: "en" } // language is en or ur
```

Utilities are `electricity`, `gas`, and `water`. Days use 0=Sunday through 6=Saturday. Times are stored as 24-hour `HH:mm`; outage and activity entry screens show 12-hour time with AM/PM. An end earlier than start crosses midnight and belongs to the day it starts on. Task `plannedAt` and `usualTime` may be null. Settings language is `en` or `ur`.

## Firestore layout

`users/{uid}` is the profile document. Collections are `users/{uid}/schedules`, `users/{uid}/tasks`, and `users/{uid}/corrections`.

## Function and screen contracts

- `src/data/schedulesRepo.js`: `listSchedules(uid)`, `addSchedule(uid, schedule)`, `updateSchedule(uid, id, patch)`, `deleteSchedule(uid, id)`, `subscribeSchedules(uid, callback)` returning unsubscribe.
- `src/data/tasksRepo.js`: same five functions for tasks.
- `src/data/correctionsRepo.js`: `addCorrection(uid, correction)`, `listCorrections(uid)`.
- `src/data/profileRepo.js`: `getProfile(uid)`, `saveProfile(uid, profile)`.
- `src/data/localCache.js`: `loadCache(key)`, `saveCache(key, value)`.
- `src/reminders/nextOutage.js`: `getNextOutages(schedules, now)` returns an array with at most one active or next outage per utility: `{ utility, scheduleId, start: Date, end: Date, minutesUntilStart: number, isActive: boolean }`. Active outages have `isActive: true` and `minutesUntilStart: 0`.
- `src/reminders/scheduler.js`: pure `buildReminderPlan(schedules, settings)` returns an array of `{ id, utility, scheduleId, weekday, hour, minute }`; weekdays use 0=Sunday. It skips utilities outside `enabledUtilities`, and shifts weekdays when the lead time crosses midnight. `scheduleAllReminders(schedules, settings)` cancels and reschedules Expo local notifications.
- `src/reminders/conflicts.js`: `findConflicts(task, schedules)` returns an array of `{ utility, scheduleId, overlapStart, overlapEnd }` (empty for a null `plannedAt`). `findFreeSlot(task, schedules, fromDate)` returns the earliest free `Date` at or after `fromDate`, within 7 days, or `null`.
- `src/agent/parser.js`: `parseScheduleText(text)` returns a promise of `{ schedules: [{ utility, days, start, end }], needsConfirmation: true }`. Show the parsed data and get explicit confirmation before saving. Gemini and parser use plain `fetch`, no React Native imports, so they can run in Node 18+.
- `src/screens/TasksScreen.js`: default component with `{ tasks, onAdd, onEdit, onDelete }`.
- `src/screens/InsightsScreen.js`: default component with `{ schedules }`.
- `src/data/mockSchedules.js`: default export, an array.
- `src/i18n/strings.js`: `export const strings = { en: {...}, ur: {...} }` and `export const t = (key, lang = 'en') => strings[lang]?.[key] ?? strings.en[key] ?? key`.
- `src/theme/colors.js`: `export const colors = { electricity: '#F5C518', gas: '#F28C28', water: '#2D8CFF', ... }`.
