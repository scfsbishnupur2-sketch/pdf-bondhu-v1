import type { IncomingMessage, ServerResponse } from 'node:http';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const origin = String(req.headers.origin || '');
  const allowedStatic = new Set([
    'https://appassets.androidplatform.net',
    'capacitor://localhost',
    'http://localhost',
    'https://oneora.app',
    'https://www.oneora.app',
  ]);
  const isGithubPages = /^https:\/\/[a-z0-9-]+\.github\.io$/i.test(origin);
  if (origin && (allowedStatic.has(origin) || isGithubPages)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, X-Oneora-Key');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(
    JSON.stringify({
      ok: true,
      app: 'ONEORA',
      version: '4.7.0',
      aiConfigured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
      timestamp: new Date().toISOString(),
    })
  );
}
