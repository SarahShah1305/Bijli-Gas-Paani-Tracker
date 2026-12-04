import { systemPrompt } from './prompts.js';
import { Platform } from 'react-native';
import { auth } from '../data/firebase.js';

// Allow slower mobile connections and Gemini tool-call round trips to complete.
const DEFAULT_TIMEOUT_MS = 60000;

function config() {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  const model = process.env.EXPO_PUBLIC_GEMINI_MODEL;
  if (Platform.OS === 'web' && !apiKey) return { proxy: true };
  if (!apiKey || !model) throw new Error('Gemini is not configured. Add the API key and model to .env.');
  return { apiKey, model, proxy: false };
}

export async function generateGeminiContent({ contents, tools, systemInstruction = systemPrompt, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const { apiKey, model, proxy } = config();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const token = proxy ? await auth?.currentUser?.getIdToken() : null;
    if (proxy && !token) throw new Error('Sign in to use the AI planner.');
    const endpoint = proxy
      ? '/api/gemini'
      : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(proxy ? { Authorization: `Bearer ${token}` } : {}) },
      signal: controller.signal,
      body: JSON.stringify(proxy
        ? { systemInstruction, contents, ...(tools ? { tools } : {}) }
        : { systemInstruction: { parts: [{ text: systemInstruction }] }, contents, ...(tools ? { tools } : {}) }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 429) throw new Error('Gemini is busy or its free-tier limit was reached. Please try again shortly.');
      if (!proxy && (response.status === 401 || response.status === 403)) throw new Error('Gemini rejected the API key. Check the key in .env.');
      throw new Error((typeof payload.error === 'string' ? payload.error : payload.error?.message) || `Gemini request failed (${response.status}).`);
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
