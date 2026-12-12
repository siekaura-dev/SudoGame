'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT) || 8377;
const ACK_TIMEOUT_MS = 3000;
const MAX_BODY = 16 * 1024;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.ttf': 'font/ttf', '.png': 'image/png', '.css': 'text/css; charset=utf-8' };
const SETTING_KEYS = { crt: 'boolean', bloom: 'boolean', sfx: 'boolean', freezeTime: 'boolean', hour: 'number' };

const clients = new Set();
const pending = new Map();
let state = null;
let nextId = 1;

function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}

function hostOk(req) {
  const h = (req.headers.host || '').toLowerCase();
  return h === `127.0.0.1:${PORT}` || h === `localhost:${PORT}`;
}

function originOk(req) {
  const o = req.headers.origin;
  if (!o) return true;
  return o === `http://127.0.0.1:${PORT}` || o === `http://localhost:${PORT}`;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const ct = (req.headers['content-type'] || '').toLowerCase();
    if (!ct.startsWith('application/json')) return reject(Object.assign(new Error('Content-Type must be application/json'), { code: 415 }));
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('Body too large'), { code: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      try {
        const v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Body must be a JSON object');
        resolve(v);
      } catch (e) {
        reject(Object.assign(new Error(e.message || 'Invalid JSON'), { code: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function toGame(type, payload) {
  return new Promise((resolve) => {
    if (clients.size === 0) return resolve({ code: 503, body: { ok: false, error: 'No game page is connected. Open the game in a browser first.' } });
    const id = nextId++;
    const timer = setTimeout(() => {
      pending.delete(id);
      resolve({ code: 504, body: { ok: false, error: 'The game page did not answer in time.' } });
    }, ACK_TIMEOUT_MS);
    pending.set(id, (result) => {
      clearTimeout(timer);
      pending.delete(id);
      resolve({ code: 200, body: result });
    });
    const msg = `event: ${type}\ndata: ${JSON.stringify(Object.assign({ id }, payload))}\n\n`;
    for (const c of clients) c.write(msg);
  });
}

function validateSettings(body) {
  const out = {};
  for (const [k, v] of Object.entries(body)) {
    const want = SETTING_KEYS[k];
    if (!want) throw Object.assign(new Error(`Unknown setting "${k}". Allowed: ${Object.keys(SETTING_KEYS).join(', ')}`), { code: 400 });
    if (typeof v !== want) throw Object.assign(new Error(`Setting "${k}" must be a ${want}`), { code: 400 });
    if (k === 'hour' && !(v >= 0 && v < 24)) throw Object.assign(new Error('Setting "hour" must be between 0 and 24'), { code: 400 });
    out[k] = v;
  }
  if (!Object.keys(out).length) throw Object.assign(new Error('Give at least one setting'), { code: 400 });
  return out;
}

async function api(req, res, url) {
  const route = `${req.method} ${url.pathname}`;
  if (req.method === 'POST' && !originOk(req)) return send(res, 403, { ok: false, error: 'Cross-origin requests are not allowed' });
  try {
    switch (route) {
      case 'GET /api/events': {
        if (!originOk(req)) return send(res, 403, { ok: false, error: 'Cross-origin requests are not allowed' });
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
        res.write(': connected\n\n');
        clients.add(res);
        const ping = setInterval(() => res.write(': ping\n\n'), 15000);
        req.on('close', () => {
          clearInterval(ping);
          clients.delete(res);
        });
        return;
      }
      case 'POST /api/command': {
        const body = await readJson(req);
        if (typeof body.text !== 'string' || !body.text.trim()) return send(res, 400, { ok: false, error: 'Give the command as {"text": "..."}' });
        if (body.text.length > 300) return send(res, 400, { ok: false, error: 'Command text is limited to 300 characters' });
        const r = await toGame('command', { text: body.text });
        return send(res, r.code, r.body);
      }
      case 'POST /api/settings': {
        const settings = validateSettings(await readJson(req));
        const r = await toGame('settings', { settings });
        return send(res, r.code, r.body);
      }
      case 'GET /api/settings':
        return state ? send(res, 200, { ok: true, settings: state.settings }) : send(res, 503, { ok: false, error: 'No game page has reported yet.' });
      case 'GET /api/state':
        return state ? send(res, 200, { ok: true, connected: clients.size > 0, state }) : send(res, 503, { ok: false, connected: clients.size > 0, error: 'No game page has reported yet.' });
      case 'GET /api/commands':
        return state ? send(res, 200, { ok: true, commands: state.commands || [] }) : send(res, 503, { ok: false, error: 'No game page has reported yet.' });
      case 'POST /api/game/ack': {
        const body = await readJson(req);
        const fn = pending.get(body.id);
        if (fn) fn(body.result || { ok: false });
        return send(res, 200, { ok: true });
      }
      case 'POST /api/game/state': {
        const body = await readJson(req);
        state = Object.assign({}, state, body, { reportedAt: new Date().toISOString() });
        return send(res, 200, { ok: true });
      }
      default:
        return send(res, 404, { ok: false, error: `No API route ${route}` });
    }
  } catch (e) {
    return send(res, e.code >= 400 && e.code < 600 ? e.code : 500, { ok: false, error: e.message });
  }
}

function staticFile(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { ok: false, error: 'Method not allowed' });
  let p;
  try {
    p = decodeURIComponent(url.pathname);
  } catch {
    return send(res, 400, { ok: false, error: 'Bad path' });
  }
  if (p === '/') p = '/index.html';
  if (!(p === '/index.html' || p.startsWith('/js/') || p.startsWith('/assets/')) || p.split('/').some((s) => s.startsWith('.'))) return send(res, 404, { ok: false, error: 'Not found' });
  const file = path.resolve(ROOT, '.' + p);
  if (!file.startsWith(ROOT + path.sep)) return send(res, 404, { ok: false, error: 'Not found' });
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, { ok: false, error: 'Not found' });
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}

const server = http.createServer((req, res) => {
  if (!hostOk(req)) return send(res, 421, { ok: false, error: 'Unexpected Host header' });
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname.startsWith('/api/')) return api(req, res, url);
  return staticFile(req, res, url);
});

server.listen(PORT, HOST, () => {
  console.log(`Monkey Jungle server: http://${HOST}:${PORT}/`);
});

module.exports = server;
