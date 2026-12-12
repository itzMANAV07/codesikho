import chatHandler from './api/chat.js';

const MAX_BODY_BYTES = 12 * 1024 * 1024;
const requestWindows = new Map();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 40;
const securityHeaders = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(self), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

const addSecurityHeaders = response => {
  const headers = new Headers(response.headers);
  Object.entries(securityHeaders).forEach(([name, value]) => headers.set(name, value));
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
};

const errorResponse = (message, status) => new Response(JSON.stringify({ error: message }), {
  status,
  headers: { 'Content-Type': 'application/json', ...securityHeaders },
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/manifest.json' && request.method === 'GET') {
      const baseResponse = await env.ASSETS.fetch(request);
      if (!baseResponse.ok) return addSecurityHeaders(baseResponse);
      let manifest;
      try { manifest = await baseResponse.clone().json(); }
      catch { return addSecurityHeaders(baseResponse); }
      const requestedTheme = url.searchParams.get('theme');
      const prefersDark = requestedTheme === 'dark' || (requestedTheme !== 'light' && /(?:^|;\s*)codesikho-app-theme=dark(?:;|$)/.test(request.headers.get('Cookie') || ''));
      const color = prefersDark ? '#171b18' : '#f6f5f0';
      manifest.theme_color = color;
      manifest.background_color = color;
      const headers = new Headers(baseResponse.headers);
      headers.set('Content-Type', 'application/manifest+json; charset=utf-8');
      headers.set('Cache-Control', 'private, no-store');
      headers.set('Vary', 'Cookie');
      return addSecurityHeaders(new Response(JSON.stringify(manifest), { status: 200, headers }));
    }
    if (url.pathname !== '/api/chat') return addSecurityHeaders(await env.ASSETS.fetch(request));
    if (!['POST', 'OPTIONS'].includes(request.method)) return errorResponse('Method not allowed', 405);
    const origin = request.headers.get('Origin');
    try { if (origin && new URL(origin).origin !== url.origin) return errorResponse('Cross-origin requests are not allowed', 403); }
    catch { return errorResponse('Invalid request origin', 403); }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: securityHeaders });

    const now = Date.now();
    if (requestWindows.size >= 2000) {
      for (const [key, window] of requestWindows) if (now - window.startedAt >= RATE_WINDOW_MS) requestWindows.delete(key);
      if (requestWindows.size >= 2000) requestWindows.delete(requestWindows.keys().next().value);
    }
    const client = request.headers.get('CF-Connecting-IP') || 'unknown';
    const window = requestWindows.get(client);
    if (!window || now - window.startedAt >= RATE_WINDOW_MS) requestWindows.set(client, { startedAt: now, count: 1 });
    else if (window.count >= RATE_LIMIT) return new Response(JSON.stringify({ error: 'Too many questions. Please wait a minute and try again.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': String(Math.max(1, Math.ceil((window.startedAt + RATE_WINDOW_MS - now) / 1000))), ...securityHeaders },
    });
    else window.count += 1;

    if (!request.headers.get('Content-Type')?.toLowerCase().includes('application/json')) return errorResponse('Send this request as JSON.', 415);

    const declaredLength = Number(request.headers.get('Content-Length') || 0);
    if (declaredLength > MAX_BODY_BYTES) return errorResponse('Request is too large', 413);
    let rawBody;
    try {
      const reader = request.body?.getReader();
      const chunks = [];
      let size = 0;
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > MAX_BODY_BYTES) { await reader.cancel(); return errorResponse('Request is too large', 413); }
          chunks.push(value);
        }
      }
      const bytes = new Uint8Array(size);
      let offset = 0;
      chunks.forEach(chunk => { bytes.set(chunk, offset); offset += chunk.byteLength; });
      rawBody = new TextDecoder().decode(bytes);
    } catch { return errorResponse('Could not read request', 400); }

    const headers = new Headers({ 'Content-Type': 'application/json', ...securityHeaders });
    let response;
    let statusCode = 200;
    const outgoing = {
      setHeader(name, value) { headers.set(name, value); },
      status(code) { statusCode = code; return outgoing; },
      json(value) {
        response = new Response(JSON.stringify(value), { status: statusCode, headers });
        return response;
      },
      end() {
        response = new Response(null, { status: statusCode, headers });
        return response;
      },
    };

    let body;
    try { body = rawBody ? JSON.parse(rawBody) : {}; }
    catch { return errorResponse('Invalid JSON', 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return errorResponse('Invalid request body', 400);

    try {
      await chatHandler({ method: request.method, body, env, url: url.pathname }, outgoing);
    } catch {
      return errorResponse('The chat service is temporarily unavailable', 500);
    }
    return response || errorResponse('No response from the chat route', 500);
  },
};
