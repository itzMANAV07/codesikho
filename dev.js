const http = require('node:http');
const { spawn } = require('node:child_process');
const path = require('node:path');
const chat = require('./api/chat');

const apiPort = Number(process.env.API_PORT || 3001);
const maxBodyBytes = 12 * 1024 * 1024;

const apiServer = http.createServer(async (incoming, outgoing) => {
  if (incoming.url?.split('?')[0] !== '/api/chat') {
    outgoing.writeHead(404, { 'Content-Type': 'application/json' });
    outgoing.end(JSON.stringify({ error: 'Not found' }));
    return;
  }

  if (!['POST', 'OPTIONS'].includes(incoming.method)) {
    outgoing.writeHead(405, { 'Content-Type': 'application/json', Allow: 'POST, OPTIONS' });
    outgoing.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }
  if (incoming.method === 'OPTIONS') { outgoing.writeHead(204); outgoing.end(); return; }
  if (!incoming.headers['content-type']?.toLowerCase().includes('application/json')) {
    outgoing.writeHead(415, { 'Content-Type': 'application/json' });
    outgoing.end(JSON.stringify({ error: 'Send this request as JSON' }));
    return;
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of incoming) {
    size += chunk.length;
    if (size > maxBodyBytes) {
      outgoing.writeHead(413, { 'Content-Type': 'application/json' });
      outgoing.end(JSON.stringify({ error: 'Request is too large' }));
      return;
    }
    chunks.push(chunk);
  }

  try {
    incoming.body = size ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
  } catch {
    outgoing.writeHead(400, { 'Content-Type': 'application/json' });
    outgoing.end(JSON.stringify({ error: 'Invalid JSON' }));
    return;
  }

  outgoing.status = (code) => {
    outgoing.statusCode = code;
    return outgoing;
  };
  outgoing.json = (value) => {
    outgoing.setHeader('Content-Type', 'application/json');
    outgoing.end(JSON.stringify(value));
    return outgoing;
  };

  try {
    await chat(incoming, outgoing);
  } catch (error) {
    console.error('Local chat route failed:', error.message);
    if (!outgoing.headersSent) outgoing.writeHead(500, { 'Content-Type': 'application/json' });
    if (!outgoing.writableEnded) outgoing.end(JSON.stringify({ error: 'The chat route failed' }));
  }
});

const viteCli = path.join(path.dirname(require.resolve('vite/package.json')), 'bin', 'vite.js');
const app = spawn(process.execPath, [viteCli, '--host', '127.0.0.1', '--port', '3000', '--strictPort'], {
  stdio: 'inherit',
  env: { ...process.env },
});

let shuttingDown = false;
const shutdown = (code = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  apiServer.close();
  if (app.exitCode === null) app.kill();
  process.exitCode = code;
};

app.on('error', (error) => {
  console.error('Could not start the Vite development server:', error.message);
  shutdown(1);
});
app.on('exit', (code) => shutdown(code || 0));
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

apiServer.listen(apiPort, '127.0.0.1', () => {
  console.log(`Local chat API listening on http://127.0.0.1:${apiPort}`);
});
