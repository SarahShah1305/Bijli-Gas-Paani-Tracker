import { createPublicKey, verify } from 'node:crypto';

const KEY_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let cachedKeys;
let keysExpireAt = 0;

async function firebaseSigningKeys() {
  if (cachedKeys && Date.now() < keysExpireAt) return cachedKeys;
  const response = await fetch(KEY_URL);
  if (!response.ok) throw new Error('Could not verify sign-in. Please try again.');
  const data = await response.json();
  cachedKeys = new Map(data.keys.map((key) => [key.kid, key]));
  const maxAge = Number(response.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1] || 3600);
  keysExpireAt = Date.now() + maxAge * 1000;
  return cachedKeys;
}

async function verifyFirebaseToken(header, projectId) {
  const token = header?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token || !projectId) return false;
  const segments = token.split('.');
  if (segments.length !== 3) return false;
  try {
    const [encodedHeader, encodedPayload, encodedSignature] = segments;
    const tokenHeader = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'));
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (tokenHeader.alg !== 'RS256' || typeof tokenHeader.kid !== 'string') return false;
    if (payload.iss !== `https://securetoken.google.com/${projectId}` || payload.aud !== projectId) return false;
    if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128 || payload.exp * 1000 <= Date.now()) return false;
    const jwk = (await firebaseSigningKeys()).get(tokenHeader.kid);
    if (!jwk) return false;
    const key = createPublicKey({ key: jwk, format: 'jwk' });
    return verify('RSA-SHA256', Buffer.from(`${encodedHeader}.${encodedPayload}`), key, Buffer.from(encodedSignature, 'base64url'));
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST for Gemini requests.' });
  }

  const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID;
  if (!await verifyFirebaseToken(req.headers.authorization, projectId)) {
    return res.status(401).json({ error: 'Please sign in again to use the AI planner.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  if (!apiKey) return res.status(503).json({ error: 'The AI planner is not connected yet.' });

  const body = req.body;
  if (!body || typeof body !== 'object' || typeof body.systemInstruction !== 'string' || !Array.isArray(body.contents)) {
    return res.status(400).json({ error: 'The AI request was incomplete.' });
  }
  if (Buffer.byteLength(JSON.stringify(body), 'utf8') > 64 * 1024) {
    return res.status(413).json({ error: 'That message is too long. Please shorten it and try again.' });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55000);
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ systemInstruction: { parts: [{ text: body.systemInstruction }] }, contents: body.contents, ...(body.tools ? { tools: body.tools } : {}) }),
    });
    const payload = await response.json().catch(() => ({}));
    return res.status(response.status).json(payload);
  } catch (error) {
    return res.status(error.name === 'AbortError' ? 504 : 502).json({ error: error.name === 'AbortError' ? 'Gemini took too long to reply. Please try again.' : 'Could not reach Gemini. Check the connection and try again.' });
  } finally {
    clearTimeout(timeout);
  }
}
