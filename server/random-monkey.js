'use strict';

const API = (process.env.API || 'http://127.0.0.1:8377').replace(/\/+$/, '');
const COUNT = Number(process.env.COUNT) || Infinity;
const MIN_PAUSE = Number(process.env.MIN_PAUSE) || 2;
const MAX_PAUSE = Number(process.env.MAX_PAUSE) || 6;
const TIME_COMMANDS = ['morning', 'noon', 'sunset', 'night', 'freeze-time', 'resume-time'];
const SKIP = new Set(['help', 'go-lake', 'go-jungle', 'go-falls', ...TIME_COMMANDS, ...(process.env.SKIP || '').split(',').map((s) => s.trim()).filter(Boolean)]);
const SWITCH = process.env.SWITCH !== undefined ? Number(process.env.SWITCH) : 0.15;
const ONLY_IN = { snake: 'jungle', chase: 'jungle', gator: 'lake', dive: 'lake' };
for (const id of ['stones', 'shower', 'behind', 'treasure', 'echo', 'cliff-dive', 'slide', 'rainbow', 'fish']) ONLY_IN[id] = 'falls';
const TRAVEL = { jungle: ['go-lake'], lake: ['go-jungle', 'go-falls'], falls: ['go-lake'] };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

async function call(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json;
}

async function waitUntilIdle(limitMs) {
  const end = Date.now() + limitMs;
  while (Date.now() < end) {
    const { state } = await call('GET', '/api/state');
    if (!state.busy) return;
    await sleep(500);
  }
}

async function main() {
  const { commands } = await call('GET', '/api/commands');
  const pool = commands.filter((c) => c.example && !SKIP.has(c.id));
  if (!pool.length) throw new Error('No commands to choose from');
  const byId = new Map(commands.map((c) => [c.id, c]));
  console.log(`Using ${pool.length} commands from ${API}: ${pool.map((c) => c.id).join(', ')}. Press Ctrl+C to stop.`);
  const choose = async () => {
    let scene = null;
    try {
      scene = (await call('GET', '/api/state')).state.scene;
    } catch {}
    const travel = TRAVEL[scene] ? byId.get(pick(TRAVEL[scene])) : null;
    if (travel && travel.example && Math.random() < SWITCH) return travel;
    const here = pool.filter((c) => !ONLY_IN[c.id] || !scene || ONLY_IN[c.id] === scene);
    return pick(here.length ? here : pool);
  };
  let stop = false;
  process.on('SIGINT', () => {
    stop = true;
    console.log('\nStopping.');
    process.exit(0);
  });
  for (let n = 1; n <= COUNT && !stop; n++) {
    const c = await choose();
    try {
      const r = await call('POST', '/api/command', { text: c.example });
      console.log(`${new Date().toLocaleTimeString()}  #${n}  ${c.example}${r.ok ? '' : '  (not understood)'}`);
      await waitUntilIdle(30000);
    } catch (e) {
      console.log(`${new Date().toLocaleTimeString()}  #${n}  ${c.example}  failed: ${e.message}`);
      await sleep(3000);
    }
    await sleep((MIN_PAUSE + Math.random() * Math.max(0, MAX_PAUSE - MIN_PAUSE)) * 1000);
  }
}

main().catch((e) => {
  console.error('Error: ' + e.message);
  process.exit(1);
});
