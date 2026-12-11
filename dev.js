const http = require('node:http');
const { spawn } = require('node:child_process');
const chat = require('./api/chat');

const apiPort = Number(process.env.API_PORT || 3001);
const maxBodyBytes = 12 * 1024 * 1024;

const apiServer = http.createServer(async (incoming, outgoing) => {
  if (incoming.url?.split('?')[0] !== '/api/chat') {
    outgoing.writeHead(404, { 'Content-Type': 'application/json' });
    outgoing.end(JSON.stringify({ error: 'Not found' }));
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

const app = spawn(process.execPath, [require.resolve('react-scripts/scripts/start')], {
  stdio: 'inherit',
  env: { ...process.env, BROWSER: 'none' },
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
  console.error('Could not start the React development server:', error.message);
  shutdown(1);
});
app.on('exit', (code) => shutdown(code || 0));
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

apiServer.listen(apiPort, '127.0.0.1', () => {
  console.log(`Local chat API listening on http://127.0.0.1:${apiPort}`);
});
