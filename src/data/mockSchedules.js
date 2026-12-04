// Sample schedules for ONE area (Latifabad Unit 10, Hyderabad). Matches the shared contract:
// { id, utility, days, start, end }  days: 0 = Sunday ... 6 = Saturday, times HH:mm.
// If end < start the window crosses midnight.
export const mockSchedules = [
  {"id": "sample01", "utility": "electricity", "days": [1,2], "start": "06:00", "end": "07:00"},
  {"id": "sample02", "utility": "electricity", "days": [1], "start": "12:00", "end": "12:30"},
  {"id": "sample03", "utility": "electricity", "days": [1], "start": "18:00", "end": "18:30"},
  {"id": "sample04", "utility": "electricity", "days": [1], "start": "20:00", "end": "23:00"},
  {"id": "sample05", "utility": "electricity", "days": [2], "start": "04:00", "end": "05:00"},
  {"id": "sample06", "utility": "electricity", "days": [2], "start": "14:00", "end": "14:30"},
  {"id": "sample07", "utility": "electricity", "days": [2], "start": "18:00", "end": "19:30"},
  {"id": "sample08", "utility": "electricity", "days": [3], "start": "10:00", "end": "11:00"},
  {"id": "sample09", "utility": "electricity", "days": [0,3], "start": "18:00", "end": "20:30"},
  {"id": "sample10", "utility": "electricity", "days": [4], "start": "10:00", "end": "12:00"},
  {"id": "sample11", "utility": "electricity", "days": [4], "start": "18:00", "end": "19:00"},
  {"id": "sample12", "utility": "electricity", "days": [5], "start": "23:00", "end": "00:30"},
  {"id": "sample13", "utility": "electricity", "days": [6], "start": "18:00", "end": "20:00"},
  {"id": "sample14", "utility": "electricity", "days": [6], "start": "20:00", "end": "22:30"},
  {"id": "sample15", "utility": "electricity", "days": [0], "start": "06:00", "end": "08:30"},
  {"id": "sample16", "utility": "gas", "days": [2], "start": "05:00", "end": "07:00"},
  {"id": "sample17", "utility": "gas", "days": [2], "start": "09:00", "end": "11:00"},
  {"id": "sample18", "utility": "gas", "days": [3], "start": "21:00", "end": "02:00"},
  {"id": "sample19", "utility": "gas", "days": [5], "start": "05:00", "end": "10:00"},
  {"id": "sample20", "utility": "gas", "days": [5], "start": "17:00", "end": "22:00"},
  {"id": "sample21", "utility": "gas", "days": [6], "start": "07:00", "end": "12:00"},
  {"id": "sample22", "utility": "gas", "days": [6], "start": "21:00", "end": "22:00"},
  {"id": "sample23", "utility": "gas", "days": [0], "start": "11:00", "end": "14:00"},
  {"id": "sample24", "utility": "water", "days": [3], "start": "12:00", "end": "13:00"},
  {"id": "sample25", "utility": "water", "days": [3], "start": "14:00", "end": "15:00"},
  {"id": "sample26", "utility": "water", "days": [4], "start": "07:00", "end": "09:00"},
  {"id": "sample27", "utility": "water", "days": [5], "start": "12:00", "end": "16:00"},
  {"id": "sample28", "utility": "water", "days": [6], "start": "05:00", "end": "08:00"},
  {"id": "sample29", "utility": "water", "days": [6], "start": "21:00", "end": "23:00"},
  {"id": "sample30", "utility": "water", "days": [0], "start": "05:00", "end": "09:00"}
];

export default mockSchedules;
