import chatHandler from '../../api/chat.js';

export async function onRequest(context) {
  const { request, env } = context;
  const headers = new Headers({
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  let statusCode = 200;
  let response;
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

  let body = {};
  if (request.method === 'POST') {
    try { body = await request.json(); }
    catch { return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400, headers }); }
  }

  await chatHandler({ method: request.method, body, env, url: new URL(request.url).pathname }, outgoing);
  return response || new Response(JSON.stringify({ error: 'No response from the chat route' }), { status: 500, headers });
}
