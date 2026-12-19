import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI } from '@google/genai';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  headers: IncomingMessage['headers'];
  method?: string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => VercelResponse;
}

function applyCors(req: VercelRequest, res: VercelResponse): boolean {
  const origin = String(req.headers.origin || '');
  const allowedStatic = new Set([
    'https://appassets.androidplatform.net',
    'capacitor://localhost',
    'http://localhost',
    'https://oneora.app',
    'https://www.oneora.app',
    ...(process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  ]);

  const isGithubPages = /^https:\/\/[a-z0-9-]+\.github\.io$/i.test(origin);
  if (origin && (allowedStatic.has(origin) || isGithubPages)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, X-Oneora-Key');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
}

function sendJson(res: VercelResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function verifyAppKey(req: VercelRequest, res: VercelResponse): boolean {
  const expected = (process.env.ONEORA_APP_KEY || '').trim();
  if (!expected) return true;
  const provided = String(req.headers['x-oneora-key'] || '').trim();
  const expBuf = Buffer.from(expected, 'utf8');
  const provBuf = Buffer.from(provided, 'utf8');
  if (expBuf.length !== provBuf.length || !crypto.timingSafeEqual(expBuf, provBuf)) {
    sendJson(res, 401, { error: 'Unauthorized: invalid or missing X-Oneora-Key header.' });
    return false;
  }
  return true;
}

async function parseJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (applyCors(req, res)) return;

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
    return;
  }

  if (!verifyAppKey(req, res)) return;

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    sendJson(res, 503, {
      error:
        'ONEORA AI is not configured on this server yet (GEMINI_API_KEY missing in Vercel Environment Variables). Offline tools continue working normally.',
    });
    return;
  }

  try {
    const body = await parseJsonBody(req);
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 6000) : '';
    if (!message) {
      sendJson(res, 400, { error: 'Please enter a message or question for ONEORA AI.' });
      return;
    }

    const langRaw = typeof body.language === 'string' ? body.language.toLowerCase() : 'en';
    const langInstruction =
      langRaw === 'bn'
        ? 'Respond clearly in natural Bengali (বাংলা) unless the user asks for another language.'
        : langRaw === 'hi'
          ? 'Respond clearly in natural Hindi (हिन्दी) unless the user asks for another language.'
          : 'Respond clearly in concise, helpful English (or match the user language if they write in Bengali or Hindi).';

    const docName = typeof body.docName === 'string' ? body.docName.trim().slice(0, 120) : '';
    const docContext = typeof body.docContext === 'string' ? body.docContext.trim().slice(0, 24000) : '';
    const template = typeof body.template === 'string' ? body.template.trim().slice(0, 60) : '';

    const systemInstruction = [
      'You are ONEORA AI, the helpful multilingual assistant inside the ONEORA all-in-one productivity, PDF, document, planner, and personal finance app.',
      langInstruction,
      'Be accurate, structured, and practical. Use clean plain text with short sections or bullet points when helpful.',
      'Never invent private user data or live external facts you do not have. For financial/medical/legal topics, provide practical informational guidance.',
    ].join(' ');

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    if (Array.isArray(body.history) && body.history.length > 0) {
      const recentTurns = body.history
        .slice(-8)
        .filter(
          (item): item is { role: string; text: string } =>
            Boolean(item) &&
            typeof (item as { role?: unknown }).role === 'string' &&
            typeof (item as { text?: unknown }).text === 'string'
        )
        .map((t) => `${t.role === 'assistant' ? 'ONEORA AI' : 'User'}: ${t.text.slice(0, 1200)}`)
        .join('\n');
      if (recentTurns) {
        parts.push({ text: `Recent conversation context:\n${recentTurns}` });
      }
    }

    if (docContext) {
      parts.push({
        text: `Attached document context (${docName || 'Document'}):\n"""\n${docContext}\n"""`,
      });
    }

    if (template) {
      parts.push({ text: `Requested writing/analysis mode: ${template}` });
    }

    const allowedImageMimes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    if (
      typeof body.imageBase64 === 'string' &&
      typeof body.imageMimeType === 'string' &&
      allowedImageMimes.has(body.imageMimeType) &&
      body.imageBase64.length <= 7_000_000
    ) {
      const cleanBase64 = body.imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: body.imageMimeType,
          data: cleanBase64,
        },
      });
    }

    parts.push({ text: `User request:\n${message}` });

    const ai = new GoogleGenAI({ apiKey });
    const modelName = (process.env.GEMINI_MODEL || 'gemini-4-hydrogen').trim();
    const response = await ai.models.generateContent({
      model: modelName,
      contents: [{ role: 'user', parts }],
      config: { systemInstruction },
    });

    const reply = (response.text || '').trim();
    if (!reply) {
      sendJson(res, 502, { error: 'ONEORA AI returned an empty response. Please try rephrasing.' });
      return;
    }

    sendJson(res, 200, { reply, model: modelName });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to reach ONEORA AI service right now.';
    console.error('[ONEORA Vercel AI Error]:', msg);
    sendJson(res, 500, { error: `AI request failed: ${msg.slice(0, 240)}` });
  }
}
