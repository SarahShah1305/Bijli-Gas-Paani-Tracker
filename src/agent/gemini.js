import { systemPrompt } from './prompts.js';

// Allow slower mobile connections and Gemini tool-call round trips to complete.
const DEFAULT_TIMEOUT_MS = 60000;

function config() {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  const model = process.env.EXPO_PUBLIC_GEMINI_MODEL;
  if (!apiKey || !model) throw new Error('Gemini is not configured. Add the API key and model to .env.');
  return { apiKey, model };
}

export async function generateGeminiContent({ contents, tools, systemInstruction = systemPrompt, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const { apiKey, model } = config();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ systemInstruction: { parts: [{ text: systemInstruction }] }, contents, ...(tools ? { tools } : {}) }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 429) throw new Error('Gemini is busy or its free-tier limit was reached. Please try again shortly.');
      if (response.status === 401 || response.status === 403) throw new Error('Gemini rejected the API key. Check the demo key in .env.');
      throw new Error(payload.error?.message || `Gemini request failed (${response.status}).`);
    }
    return payload;
  } catch (error) {
    if (error.name === 'AbortError' || /request has been cancelled|request was cancelled|aborted/i.test(error.message || '')) {
      throw new Error('The Gemini request timed out or was cancelled. Check your connection, then try again.');
    }
    if (error instanceof TypeError) throw new Error('Could not reach Gemini. Check your internet connection.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export function responseParts(response) {
  return response?.candidates?.[0]?.content?.parts || [];
}

export function responseText(response) {
  return responseParts(response).filter((part) => typeof part.text === 'string').map((part) => part.text).join('\n').trim();
}
