'use strict';
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = Number(process.env.PORT) || 8399;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = `http://127.0.0.1:${PORT}`;
const kids = [];
let failures = 0;

function req(method, p, body, headers) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : typeof body === 'string' ? body : JSON.stringify(body);
    const h = Object.assign({}, data !== null ? { 'Content-Type': 'application/json' } : {}, headers || {});
    const r = http.request({ host: '127.0.0.1', port: PORT, method, path: p, headers: h }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try {
          json = JSON.parse(text);
        } catch {}
        resolve({ status: res.statusCode, json, text });
      });
    });
    r.on('error', reject);
    if (data !== null) r.write(data);
    r.end();
  });
}

function check(name, cond, detail) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  ' + JSON.stringify(detail)}`);
  if (!cond) failures++;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const v = await fn();
      if (v) return v;
    } catch {}
    await sleep(200);
  }
  return null;
}

async function main() {
  const server = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env: Object.assign({}, process.env, { PORT: String(PORT) }), stdio: 'ignore' });
  kids.push(server);
  check('server starts', await waitFor(async () => (await req('GET', '/')).status === 200, 5000));

  check('state before a game connects is 503', (await req('GET', '/api/state')).status === 503);
  const noGame = await req('POST', '/api/command', { text: 'jump' });
  check('command with no game page is 503', noGame.status === 503, noGame);

  const profile = fs.mkdtempSync(path.join(process.env.KIROCREW_SCRATCH || os.tmpdir(), 'chrome-'));
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', `--user-data-dir=${profile}`, '--remote-debugging-port=0', `${BASE}/`], { stdio: 'ignore' });
  kids.push(chrome);
  const st = await waitFor(async () => {
    const r = await req('GET', '/api/state');
    return r.status === 200 && r.json.connected ? r.json : null;
  }, 15000);
  check('game page connects and reports state', !!st, st);
  if (!st) return;
  check('state has monkey and settings', st.state.monkey && typeof st.state.settings.crt === 'boolean', st.state);

  const cmds = await req('GET', '/api/commands');
  check('commands list includes climb-tree', cmds.status === 200 && cmds.json.commands.some((c) => c.id === 'climb'), cmds.json && cmds.json.commands.map((c) => c.id));

  const ok = await req('POST', '/api/command', { text: 'climb the tree and do a somersault' });
  check('command runs and reports matched ids', ok.status === 200 && ok.json.ok && ok.json.matched.length === 2, ok.json);

  const bad = await req('POST', '/api/command', { text: 'xyzzy plugh' });
  check('unknown command returns ok:false', bad.status === 200 && bad.json.ok === false, bad.json);

  const seen = new Set();
  const onTree = await waitFor(async () => {
    const r = await req('GET', '/api/state');
    seen.add(r.json.state.monkey.loc + '/' + r.json.state.monkey.pose);
    return r.json.state.monkey.loc === 'tree' ? r.json.state : null;
  }, 12000);
  check('monkey reaches the tree', !!onTree, [...seen]);

  const s1 = await req('POST', '/api/settings', { crt: false, sfx: false, freezeTime: true, hour: 18.5 });
  check('settings apply', s1.status === 200 && s1.json.ok && s1.json.settings.crt === false && s1.json.settings.sfx === false && s1.json.settings.freezeTime === true, s1.json);
  const hourOk = await waitFor(async () => {
    const r = await req('GET', '/api/settings');
    return Math.abs(r.json.settings.hour - 18.5) < 0.05 ? r.json.settings : null;
  }, 8000);
  check('hour moves to 18.5 and stays frozen', !!hourOk);
  const s2 = await req('POST', '/api/settings', { crt: true, sfx: true, freezeTime: false });
  check('settings toggle back', s2.json.settings.crt === true && s2.json.settings.sfx === true && s2.json.settings.freezeTime === false, s2.json);

  check('unknown setting is 400', (await req('POST', '/api/settings', { volume: 3 })).status === 400);
  check('wrong setting type is 400', (await req('POST', '/api/settings', { crt: 'yes' })).status === 400);
  check('hour out of range is 400', (await req('POST', '/api/settings', { hour: 30 })).status === 400);
  check('empty command is 400', (await req('POST', '/api/command', { text: '  ' })).status === 400);
  check('too long command is 400', (await req('POST', '/api/command', { text: 'x'.repeat(301) })).status === 400);
  check('bad JSON is 400', (await req('POST', '/api/command', '{nope')).status === 400);
  check('form-encoded body is 415', (await req('POST', '/api/command', 'text=jump', { 'Content-Type': 'application/x-www-form-urlencoded' })).status === 415);
  check('cross-origin POST is 403', (await req('POST', '/api/command', { text: 'jump' }, { Origin: 'https://evil.example' })).status === 403);
  check('foreign Host header is 421', (await req('GET', '/api/state', undefined, { Host: 'evil.example:' + PORT })).status === 421);
  check('.git is not served', (await req('GET', '/.git/config')).status === 404);
  check('path traversal is not served', (await req('GET', '/js/../../etc/passwd')).status === 404);
  check('server folder is not served', (await req('GET', '/server/server.js')).status === 404);
  check('game script is served', (await req('GET', '/js/core.js')).status === 200);
}

main()
  .catch((e) => {
    console.log('FAIL  test crashed: ' + e.message);
    failures++;
  })
  .finally(() => {
    for (const k of kids) k.kill();
    console.log(failures ? `${failures} failed` : 'all passed');
    setTimeout(() => process.exit(failures ? 1 : 0), 300);
  });
