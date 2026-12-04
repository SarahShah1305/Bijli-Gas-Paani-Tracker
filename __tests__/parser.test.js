import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { parseScheduleText } from '../src/agent/parser.js';
import { sendPlannerMessage } from '../src/agent/tools.js';

const originalKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const originalModel = process.env.EXPO_PUBLIC_GEMINI_MODEL;

function responseWithText(text, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => status >= 200 && status < 300
    ? { candidates: [{ content: { parts: [{ text }] } }] }
    : { error: { message: 'API error' } } };
}

describe('parseScheduleText', () => {
  afterEach(() => {
    if (originalKey === undefined) delete process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    else process.env.EXPO_PUBLIC_GEMINI_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.EXPO_PUBLIC_GEMINI_MODEL;
    else process.env.EXPO_PUBLIC_GEMINI_MODEL = originalModel;
    jest.restoreAllMocks();
  });

  test('strictly validates a parsed schedule and requires confirmation', async () => {
    process.env.EXPO_PUBLIC_GEMINI_API_KEY = 'test-key';
    process.env.EXPO_PUBLIC_GEMINI_MODEL = 'test-model';
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(responseWithText('{"schedules":[{"utility":"water","days":[1,4],"start":"14:00","end":"16:00"}]}'));
    const result = await parseScheduleText('Pani Monday aur Thursday 2 se 4 band');
    expect(result).toEqual({ schedules: [{ utility: 'water', days: [1, 4], start: '14:00', end: '16:00' }], needsConfirmation: true });
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  test('rejects malformed and out-of-range model output', async () => {
    process.env.EXPO_PUBLIC_GEMINI_API_KEY = 'test-key';
    process.env.EXPO_PUBLIC_GEMINI_MODEL = 'test-model';
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(responseWithText('not json'));
    await expect(parseScheduleText('gas every day')).rejects.toThrow('valid schedule data');
    globalThis.fetch.mockResolvedValueOnce(responseWithText('{"schedules":[{"utility":"water","days":[8],"start":"24:00","end":"12:00"}]}'));
    await expect(parseScheduleText('invalid time')).rejects.toThrow('incomplete or invalid schedule');
    globalThis.fetch.mockResolvedValueOnce(responseWithText('{"schedules":[{"utility":"water","days":[1],"start":"12:00","end":"14:00","id":"unexpected"}]}'));
    await expect(parseScheduleText('extra field')).rejects.toThrow('incomplete or invalid schedule');
  });

  test('shows a clear rate-limit message', async () => {
    process.env.EXPO_PUBLIC_GEMINI_API_KEY = 'test-key';
    process.env.EXPO_PUBLIC_GEMINI_MODEL = 'test-model';
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 429, json: async () => ({}) });
    await expect(parseScheduleText('water is off')).rejects.toThrow('free-tier limit was reached');
  });

  test('sends current planner data without the account identifier', async () => {
    process.env.EXPO_PUBLIC_GEMINI_API_KEY = 'test-key';
    process.env.EXPO_PUBLIC_GEMINI_MODEL = 'test-model';
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(responseWithText('I can help plan around that.'));
    const now = new Date('2026-12-04T10:30:00.000Z');
    const result = await sendPlannerMessage({
      message: 'What should I do?', uid: 'private-user-42',
      schedules: [{ utility: 'water', days: [1], start: '14:00', end: '16:00' }],
      tasks: [{ name: 'Laundry' }], settings: { language: 'en' }, now,
    });
    const body = JSON.parse(globalThis.fetch.mock.calls[0][1].body);
    const prompt = body.contents[0].parts[0].text;
    expect(result.text).toBe('I can help plan around that.');
    expect(prompt).not.toContain('private-user-42');
    expect(prompt).toContain('currentLocalTime');
    expect(prompt).toContain('"utility":"water"');
  });
});
