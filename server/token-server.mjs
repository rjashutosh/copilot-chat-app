/**
 * Token proxy server for Copilot Studio with "Require secured access".
 * Exchanges the Direct Line secret for a conversation token so the secret
 * never goes to the browser.
 *
 * Set DIRECT_LINE_SECRET in .env (from Copilot Studio: Settings > Security > Web channel security).
 * Run: node server/token-server.mjs
 * Then set VITE_COPILOT_TOKEN=http://localhost:3001/api/token in .env
 */

import http from 'http';
import { config } from 'dotenv';

config(); // load .env from project root

const DIRECT_LINE_SECRET = process.env.DIRECT_LINE_SECRET;
const PORT = Number(process.env.TOKEN_SERVER_PORT) || 3001;
const DIRECT_LINE_GENERATE_URL = 'https://directline.botframework.com/v3/directline/tokens/generate';

async function getDirectLineToken() {
  if (!DIRECT_LINE_SECRET) {
    throw new Error('DIRECT_LINE_SECRET is not set');
  }
  const res = await fetch(DIRECT_LINE_GENERATE_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${DIRECT_LINE_SECRET}`,
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Direct Line token request failed: ${res.status} ${text}`);
  }
  const body = await res.json();
  return {
    token: body.token,
    expires_in: body.expires_in ?? 1800,
    conversationId: body.conversationId,
  };
}

const server = http.createServer(async (req, res) => {
  // CORS for SPA origin
  const origin = req.headers.origin;
  if (origin && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url !== '/api/token' && req.url !== '/token') {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found. Use GET /api/token' }));
    return;
  }

  if (req.method !== 'GET') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  try {
    const payload = await getDirectLineToken();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(payload));
  } catch (err) {
    console.error('Token error:', err.message);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err.message }));
  }
});

server.listen(PORT, () => {
  console.log(`Token server: http://localhost:${PORT}/api/token`);
  if (!DIRECT_LINE_SECRET) {
    console.warn('Warning: DIRECT_LINE_SECRET is not set. Add it to .env');
  }
});
