(function () {
  const G = window.Game;
  if (!/^https?:$/.test(location.protocol) || !window.EventSource) return;

  const post = (path, body) =>
    fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {});

  const commandList = () =>
    G.commands
      .slice()
      .sort((a, b) => a._i - b._i)
      .map((c) => ({ id: c.id, help: c.help || '', example: c.example || '' }));

  function snapshot() {
    const m = G.monkey;
    return {
      scene: G.scene,
      clock: G.clockText(),
      monkey: { x: Math.round(m.x * 10) / 10, y: Math.round(m.y * 10) / 10, facing: m.facing, pose: m.pose, loc: m.loc },
      busy: (!!G.current && !G.wandering) || G.queue.length > 0,
      sleeping: !!G.sleeping,
      queued: G.queue.length,
      settings: G.settings.get(),
      commands: commandList(),
    };
  }

  function handle(type, fn) {
    return (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      let result;
      try {
        result = fn(msg);
      } catch (e) {
        result = { ok: false, error: String(e && e.message ? e.message : e) };
      }
      post('/api/game/ack', { id: msg.id, result });
      post('/api/game/state', snapshot());
    };
  }

  const es = new EventSource('/api/events');
  es.addEventListener(
    'command',
    handle('command', (msg) => {
      const r = G.execute(String(msg.text || '').slice(0, 300));
      return Object.assign({}, r, r.ok ? {} : { error: 'No command matched. GET /api/commands lists them.' });
    })
  );
  es.addEventListener(
    'settings',
    handle('settings', (msg) => ({ ok: true, settings: G.settings.set(msg.settings || {}) }))
  );
  es.onopen = () => {
    G.log('Remote control connected', 'sys');
    post('/api/game/state', snapshot());
  };

  setInterval(() => post('/api/game/state', snapshot()), 1000);
})();
