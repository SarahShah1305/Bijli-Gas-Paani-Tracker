import { findConflicts, findFreeSlot } from '../reminders/conflicts.js';
import { getNextOutages } from '../reminders/nextOutage.js';
import { generateGeminiContent, responseParts, responseText } from './gemini.js';
import { systemPrompt } from './prompts.js';

const utilityEnum = ['electricity', 'gas', 'water'];
const functionDeclarations = [
  { name: 'add_schedule', description: 'Add one new utility outage schedule after showing it for confirmation.', parameters: { type: 'OBJECT', properties: { utility: { type: 'STRING', enum: utilityEnum }, days: { type: 'ARRAY', items: { type: 'INTEGER' } }, start: { type: 'STRING', description: '24-hour HH:mm' }, end: { type: 'STRING', description: '24-hour HH:mm' } }, required: ['utility', 'days', 'start', 'end'] } },
  { name: 'create_task', description: 'Create a task with an optional planned local date and time.', parameters: { type: 'OBJECT', properties: { name: { type: 'STRING' }, durationMinutes: { type: 'INTEGER' }, needs: { type: 'ARRAY', items: { type: 'STRING', enum: utilityEnum } }, plannedAt: { type: 'STRING', description: 'ISO local date-time, or empty string' } }, required: ['name', 'durationMinutes', 'needs', 'plannedAt'] } },
  { name: 'suggest_plan', description: 'Check a planned task for outage conflicts and suggest an earliest free time.', parameters: { type: 'OBJECT', properties: { name: { type: 'STRING' }, durationMinutes: { type: 'INTEGER' }, needs: { type: 'ARRAY', items: { type: 'STRING', enum: utilityEnum } }, plannedAt: { type: 'STRING', description: 'ISO local date-time' } }, required: ['name', 'durationMinutes', 'needs', 'plannedAt'] } },
  { name: 'get_next_outages', description: 'Read the next active or upcoming outage for each utility.', parameters: { type: 'OBJECT', properties: {}, required: [] } },
];

export const plannerTools = [{ functionDeclarations }];

function checkTask(args) {
  if (typeof args.name !== 'string' || !args.name.trim() || !Number.isInteger(args.durationMinutes) || args.durationMinutes < 1 || args.durationMinutes > 1440 || !Array.isArray(args.needs) || args.needs.some((item) => !utilityEnum.includes(item)) || (args.plannedAt && (typeof args.plannedAt !== 'string' || Number.isNaN(new Date(args.plannedAt).getTime())))) {
    throw new Error('The task details were incomplete. Please provide a name, duration, and required utilities.');
  }
}

function checkSchedule(args) {
  if (!utilityEnum.includes(args.utility) || !Array.isArray(args.days) || !args.days.length || args.days.some((day) => !Number.isInteger(day) || day < 0 || day > 6) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(args.start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(args.end)) {
    throw new Error('The schedule needs a utility, valid weekdays, and 24-hour start and end times.');
  }
}

export async function executePlannerTool(name, args, context) {
  if (!context?.uid) throw new Error('Sign in before saving a schedule or task.');
  switch (name) {
    case 'add_schedule': {
      checkSchedule(args);
      // The model may propose an item, but only the user's explicit confirmation saves it.
      return { requiresConfirmation: true, schedule: { utility: args.utility, days: [...new Set(args.days)], start: args.start, end: args.end } };
    }
    case 'create_task': {
      checkTask(args);
      const { addTask } = await import('../data/tasksRepo.js');
      const task = await addTask(context.uid, { name: args.name.trim(), durationMinutes: args.durationMinutes, needs: [...new Set(args.needs)], plannedAt: args.plannedAt || null });
      return { saved: true, task };
    }
    case 'suggest_plan': {
      checkTask(args);
      const task = { ...args, plannedAt: args.plannedAt || null };
      const conflicts = findConflicts(task, context.schedules || []);
      const freeSlot = conflicts.length ? findFreeSlot(task, context.schedules || [], new Date(task.plannedAt)) : null;
      return { conflicts, freeSlot: freeSlot?.toISOString() || null };
    }
    case 'get_next_outages':
      return { outages: getNextOutages(context.schedules || [], new Date(context.now || Date.now())) };
    default: throw new Error(`Unknown planner tool: ${name}`);
  }
}

export async function confirmPlannerSchedule(uid, schedule) {
  checkSchedule(schedule);
  const { addSchedule } = await import('../data/schedulesRepo.js');
  return addSchedule(uid, { utility: schedule.utility, days: [...new Set(schedule.days)], start: schedule.start, end: schedule.end });
}

export async function sendPlannerMessage({ message, uid, schedules, tasks, settings, now = new Date() }) {
  const currentTime = new Date(now);
  const toolContext = { uid, schedules: schedules || [], tasks: tasks || [], settings: settings || {}, now: currentTime.toISOString() };
  // Do not send the user's account identifier to Gemini; only send the planner state it needs.
  const state = { schedules: toolContext.schedules, tasks: toolContext.tasks, settings: toolContext.settings, currentLocalTime: currentTime.toString(), currentIsoTime: currentTime.toISOString() };
  const contextText = `Current app state (use this in your answer): ${JSON.stringify(state)}\nUser message: ${message}`;
  const history = [{ role: 'user', parts: [{ text: contextText }] }];
  const actions = [];
  let response = await generateGeminiContent({ contents: history, tools: plannerTools, systemInstruction: systemPrompt });

  // Gemini can request more than one tool round (for example, inspect outages,
  // then check a suggested task). Continue the conversation until it returns
  // natural language instead of treating a second tool call as an empty reply.
  for (let round = 0; round < 4; round += 1) {
    const candidate = response?.candidates?.[0]?.content;
    const functionCalls = responseParts(response).map((part) => part.functionCall).filter(Boolean);
    if (!functionCalls.length) return { text: responseText(response) || noTextReply(response), actions };
    if (!candidate) return { text: noTextReply(response), actions };

    history.push(candidate);
    const responses = [];
    for (const call of functionCalls) {
      try {
        const result = await executePlannerTool(call.name, call.args || {}, toolContext);
        actions.push({ name: call.name, result });
        responses.push({ functionResponse: { name: call.name, response: { result } } });
      } catch (error) {
        actions.push({ name: call.name, error: error.message });
        responses.push({ functionResponse: { name: call.name, response: { error: error.message } } });
      }
    }
    history.push({ role: 'user', parts: responses });
    response = await generateGeminiContent({ contents: history, tools: plannerTools, systemInstruction: systemPrompt });
  }
  return { text: responseText(response) || 'I finished checking your request, but the planner did not give a final message. Please try asking in a shorter way.', actions };
}

function noTextReply(response) {
  const blockReason = response?.promptFeedback?.blockReason;
  if (blockReason) return 'I could not answer that request. Please rephrase it and try again.';
  const finishReason = response?.candidates?.[0]?.finishReason;
  if (finishReason === 'MAX_TOKENS') return 'That reply was too long to finish. Please try a shorter question.';
  if (finishReason === 'SAFETY') return 'I could not answer that request. Please rephrase it and try again.';
  return 'Gemini returned no written reply. Please try again, or ask a shorter question.';
}

export async function refreshContext(uid) {
  const { listSchedules } = await import('../data/schedulesRepo.js');
  return listSchedules(uid);
}
