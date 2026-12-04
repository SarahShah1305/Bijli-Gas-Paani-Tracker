import { generateGeminiContent, responseText } from './gemini.js';
import { scheduleParserPrompt } from './prompts.js';

const VALID_UTILITIES = new Set(['electricity', 'gas', 'water']);

function validTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
}

function validateSchedules(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some((key) => key !== 'schedules') || !Array.isArray(value.schedules)) throw new Error('Gemini returned an invalid schedule format. Please try rephrasing.');
  const schedules = value.schedules.map((item) => {
    const expectedKeys = ['utility', 'days', 'start', 'end'];
    if (!item || typeof item !== 'object' || Array.isArray(item) || Object.keys(item).length !== expectedKeys.length || Object.keys(item).some((key) => !expectedKeys.includes(key)) || !VALID_UTILITIES.has(item.utility) || !Array.isArray(item.days) || item.days.length < 1 || item.days.some((day) => !Number.isInteger(day) || day < 0 || day > 6) || !validTime(item.start) || !validTime(item.end)) {
      throw new Error('Gemini returned an incomplete or invalid schedule. Please add the utility, day, and both times.');
    }
    return { utility: item.utility, days: [...new Set(item.days)], start: item.start, end: item.end };
  });
  if (schedules.length > 20) throw new Error('Too many schedule windows were returned. Try a shorter description.');
  return schedules;
}

export async function parseScheduleText(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Type a schedule description first.');
  const response = await generateGeminiContent({
    systemInstruction: scheduleParserPrompt,
    contents: [{ role: 'user', parts: [{ text: text.trim() }] }],
    tools: undefined,
  });
  const raw = responseText(response);
  let parsed;
  try { parsed = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch {
    throw new Error('Gemini could not return valid schedule data. Please try again with clear days and times.');
  }
  return { schedules: validateSchedules(parsed), needsConfirmation: true };
}
