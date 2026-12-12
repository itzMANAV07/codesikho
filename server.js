const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const chatHandler = require('./api/chat');

const port = Number(process.env.PORT || 8787);
const buildDir = path.resolve(__dirname, 'build');
const maxBodyBytes = 12 * 1024 * 1024;
const limits = new Map();
const mimeTypes = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};
const securityHeaders = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(self), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

const sendJson = (res, status, value, extraHeaders = {}) => {
  res.writeHead(status, { ...securityHeaders, 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders });
  res.end(JSON.stringify(value));
};

const readJson = async req => {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBodyBytes) throw Object.assign(new Error('Request is too large.'), { status: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('Invalid JSON.'), { status: 400 }); }
};

const handleChat = async (req, res) => {
  if (!['POST', 'OPTIONS'].includes(req.method)) return sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST, OPTIONS' });
  if (req.method === 'OPTIONS') { res.writeHead(204, securityHeaders); return res.end(); }
  const origin = req.headers.origin;
  if (origin) {
    try { if (new URL(origin).host !== req.headers.host) return sendJson(res, 403, { error: 'Cross-origin requests are not allowed.' }); }
    catch { return sendJson(res, 403, { error: 'Invalid request origin.' }); }
  }
  if (!req.headers['content-type']?.toLowerCase().includes('application/json')) return sendJson(res, 415, { error: 'Send this request as JSON.' });

  const ip = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  let window = limits.get(ip);
  if (!window || now - window.startedAt >= 60_000) { window = { startedAt: now, count: 0 }; limits.set(ip, window); }
  if (limits.size >= 2000) {
    for (const [key, value] of limits) if (now - value.startedAt >= 60_000) limits.delete(key);
    if (limits.size >= 2000) limits.delete(limits.keys().next().value);
  }
  if (window.count >= 40) return sendJson(res, 429, { error: 'Too many questions. Please wait a minute and try again.' }, { 'Retry-After': String(Math.max(1, Math.ceil((window.startedAt + 60_000 - now) / 1000))) });
  window.count += 1;

  let body;
  try { body = await readJson(req); }
  catch (error) { return sendJson(res, error.status || 400, { error: error.message }); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return sendJson(res, 400, { error: 'Invalid request body.' });

  res.status = status => { res.statusCode = status; return res; };
  res.json = value => { if (!res.headersSent) res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(value)); return res; };
  req.env = { GOOGLE_API_KEY: process.env.GOOGLE_API_KEY, GEMINI_API_KEY: process.env.GEMINI_API_KEY };
  try { await chatHandler({ method: req.method, body, env: req.env }, res); }
  catch { if (!res.headersSent) sendJson(res, 500, { error: 'The chat service is temporarily unavailable.' }); }
};

const serveStatic = async (req, res, pathname) => {
  if (!['GET', 'HEAD'].includes(req.method)) return sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
  let decoded;
  try { decoded = decodeURIComponent(pathname); }
  catch { return sendJson(res, 400, { error: 'Invalid path.' }); }
  if (decoded.includes('\0') || decoded.split('/').some(part => part.startsWith('.') && part !== '.')) return sendJson(res, 404, { error: 'Not found.' });
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  let filePath = path.resolve(buildDir, relative);
  if (filePath !== buildDir && !filePath.startsWith(`${buildDir}${path.sep}`)) return sendJson(res, 404, { error: 'Not found.' });
  try {
    const stats = await fs.promises.stat(filePath);
    if (stats.isDirectory()) filePath = path.join(filePath, 'index.html');
    await fs.promises.access(filePath, fs.constants.R_OK);
  } catch {
    if (path.extname(relative)) return sendJson(res, 404, { error: 'Not found.' });
    filePath = path.join(buildDir, 'index.html');
  }
  try {
    const data = await fs.promises.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const headers = {
      ...securityHeaders,
      'Content-Type': mimeTypes[ext] || 'application/octet-stream',
      'Content-Length': data.length,
      'Cache-Control': /[.-][a-z0-9_-]{8,}\./i.test(path.basename(filePath)) ? 'public, max-age=31536000, immutable' : 'no-cache',
    };
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch { sendJson(res, 404, { error: 'Not found.' }); }
};

http.createServer((req, res) => {
  let parsed;
  try { parsed = new URL(req.url, 'http://localhost'); }
  catch { return sendJson(res, 400, { error: 'Invalid URL.' }); }
  if (parsed.pathname === '/health') { res.writeHead(200, { ...securityHeaders, 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('ok'); }
  if (parsed.pathname === '/api/chat') return handleChat(req, res);
  if (parsed.pathname.startsWith('/api/')) return sendJson(res, 404, { error: 'Not found.' });
  return serveStatic(req, res, parsed.pathname);
}).listen(port, '0.0.0.0', () => console.log(`CodeSikho listening on port ${port}`));
