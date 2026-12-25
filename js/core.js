(function () {
  const G = (window.Game = {
    W: 320,
    H: 180,
    GROUND: 150,
    time: 0,
    dt: 0,
    TREE: { x: 250, w: 10, climbX: 242, perchX: 234, hangX: 214, branchY: 74, hangY: 79, facing: 1, tipX: 208 },
    scene: 'jungle',
    fade: { a: 0, zoom: 1, cx: 160, cy: 120 },
    C: { dark: '#5a3418', mid: '#8a5128', belly: '#d9a066', face: '#f0c896', black: '#140a05', banana: '#ffd93a' },
    commands: [],
    mods: [],
    poses: {},
    hooks: { back: [], ground: [], front: [], update: [] },
    queue: [],
    current: null,
    wandering: false,
    bubble: null,
    onLog: null,
    monkey: { x: 70, y: 150, facing: 1, pose: 'idle', rot: 0, squash: 0, depth: 0, loc: 'ground' },
  });
  const m = G.monkey;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rand = (a, b) => a + Math.random() * (b - a);
  G.rand = rand;
  G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  G.mod = (def) => {
    G.mods.push(def);
    def.init(G);
  };
  G.pose = (name, fn) => {
    G.poses[name] = fn;
  };
  G.on = (hook, fn) => {
    G.hooks[hook].push(fn);
  };
  G.command = (def) => {
    def.re = def.aliases.map((a) => (a instanceof RegExp ? a : new RegExp('\\b' + esc(a) + '\\b', 'i')));
    def.priority = def.priority || 0;
    def._i = G.commands.length;
    G.commands.push(def);
    G.commands.sort((a, b) => b.priority - a.priority || a._i - b._i);
  };

  G.log = (text, cls) => {
    if (G.onLog) G.onLog(text, cls || '');
  };
  G.say = (text, sec) => {
    G.bubble = { t: text, until: G.time + (sec || 2.2) };
    if (G.audio) G.audio.play(/\?|eek/i.test(text) ? 'eek' : 'ook');
    G.log('🐒 ' + text, 'monkey');
  };

  G.execute = (input) => {
    input = (input || '').trim();
    if (!input) return { ok: false, matched: [], unknown: [] };
    G.log('> ' + input, 'you');
    if (G.audio) G.audio.play('blip');
    const segs = input
      .toLowerCase()
      .split(/\s*(?:,|;|\.|\band then\b|\bthen\b|\band\b)\s*/)
      .filter(Boolean);
    let unknown = false;
    const matched = [];
    const missed = [];
    for (const s of segs) {
      let hit = null;
      for (const c of G.commands) {
        for (const re of c.re) {
          const mt = s.match(re);
          if (mt) {
            hit = { c, mt };
            break;
          }
        }
        if (hit) break;
      }
      if (!hit) {
        unknown = true;
        missed.push(s);
        continue;
      }
      matched.push(hit.c.id);
      const args = { text: s, match: hit.mt };
      if (hit.c.clearQueue) G.queue.length = 0;
      if (hit.c.instant) {
        const it = hit.c.run(G, args);
        while (!it.next().done);
      } else if (G.queue.length < 12) {
        G.queue.push({ c: hit.c, args });
      }
    }
    if (unknown) G.say("Ook? Try 'help'.");
    return { ok: matched.length > 0, matched, unknown: missed };
  };

  G.wait = function* (sec, pose) {
    if (pose) m.pose = pose;
    let t = 0;
    while (t < sec) {
      t += G.dt;
      yield;
    }
  };
  G.tween = function* (sec, fn) {
    let t = 0;
    while (t < sec) {
      t += G.dt;
      fn(Math.min(1, t / sec));
      yield;
    }
    fn(1);
  };
  G.moveTo = function* (x, y, speed, pose) {
    m.pose = pose || 'walk';
    for (;;) {
      const dx = x - m.x;
      const dy = y - m.y;
      const d = Math.hypot(dx, dy);
      const step = (speed || 38) * G.dt;
      if (d <= step) {
        m.x = x;
        m.y = y;
        return;
      }
      m.x += (dx / d) * step;
      m.y += (dy / d) * step;
      if (Math.abs(dx) > 0.5) m.facing = dx > 0 ? 1 : -1;
      yield;
    }
  };
  G.bounds = () => {
    if (m.loc === 'water') return G.scenes[G.scene].waterBounds || [160, 300];
    return G.scenes[G.scene].bounds || [12, G.W - 12];
  };
  G.setScene = (id) => {
    G.scene = id;
    G.TREE = G.scenes[id].tree || null;
    if (G.scenes[id].onEnter) G.scenes[id].onEnter();
  };
  G.floorY = () => G.GROUND - 22 * m.depth;
  G.walkTo = function* (x, speed) {
    const b = G.bounds();
    yield* G.moveTo(G.clamp(x, b[0], b[1]), m.y, speed || 38, 'walk');
  };
  G.fx = {
    list: [],
    emit(p) {
      p.max = p.life;
      p.vx = p.vx || 0;
      p.vy = p.vy || 0;
      p.g = p.g || 0;
      p.s = p.s || 1;
      G.fx.list.push(p);
      if (G.fx.list.length > 300) G.fx.list.shift();
    },
    dust(x, y, n) {
      for (let i = 0; i < (n || 4); i++)
        G.fx.emit({ x: x + rand(-4, 4), y: y - 1, vx: rand(-18, 18), vy: -rand(8, 24), g: 40, life: rand(0.25, 0.5), c: '#dcc59a', s: Math.random() < 0.5 ? 2 : 1 });
    },
    sparkle(x, y, c) {
      G.fx.emit({ x, y, vx: rand(-10, 10), vy: rand(-18, -4), g: 8, life: rand(0.4, 0.8), c: c || '#fff6a8', s: 1, kind: 'spark' });
    },
    update(dt) {
      const l = G.fx.list;
      for (let i = l.length - 1; i >= 0; i--) {
        const p = l[i];
        p.life -= dt;
        if (p.life <= 0) {
          l.splice(i, 1);
          continue;
        }
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    },
  };
  G.shakeT = 0;
  G.shakeM = 0;
  G.shake = (sec, mag) => {
    G.shakeT = sec;
    G.shakeM = mag;
  };

  G.jump = function* (o) {
    o = o || {};
    m.pose = 'crouch';
    yield* G.tween(0.1, (u) => {
      m.squash = 0.28 * u;
    });
    G.fx.dust(m.x, m.y, 3);
    if (G.audio) G.audio.play(o.spin ? 'whoosh' : 'jump');
    m.squash = -0.12;
    const x0 = m.x;
    const y0 = m.y;
    const dist = o.dist || 0;
    const b = G.bounds();
    const x1 = G.clamp(x0 + dist * m.facing, b[0], b[1]);
    m.pose = o.pose || 'jump';
    yield* G.tween(o.sec || 0.8, (u) => {
      m.x = x0 + (x1 - x0) * u;
      m.y = y0 - (o.height || 20) * 4 * u * (1 - u);
      m.rot = (o.spin || 0) * Math.PI * 2 * u;
      m.squash = -0.12 * (1 - Math.min(1, u * 4));
      if (o.spin && Math.random() < 0.6) G.fx.sparkle(m.x, m.y - 12);
    });
    m.y = y0;
    m.rot = 0;
    if (m.loc === 'ground') G.fx.dust(m.x, m.y, 6);
    if (G.audio) G.audio.play('land');
    if ((o.height || 0) >= 15) G.shake(0.18, 1);
    m.pose = 'crouch';
    yield* G.tween(0.14, (u) => {
      m.squash = 0.32 * (1 - u);
    });
    m.squash = 0;
  };

  G.moves = {
    *drop() {
      if (m.loc !== 'hang') return;
      m.pose = 'jump';
      yield* G.tween(0.25, (u) => {
        m.y = G.TREE.hangY + (G.TREE.branchY - G.TREE.hangY) * u;
      });
      m.loc = 'tree';
      m.pose = 'idle';
    },
    *toScene(id) {
      if (G.scene === id || !G.scenes[id]) return;
      const S = G.scenes[G.scene];
      const D = G.scenes[id];
      const ex = S.exits[id];
      const en = D.entry[G.scene];
      const swimOut = ex.mode === 'swim';
      const swimIn = en.mode === 'swim';
      const WY = G.GROUND + 7;
      if (!(swimOut && m.loc === 'water')) yield* G.moves.toGround();
      if (swimOut) {
        if (m.loc !== 'water') yield* G.moves.intoWater();
        yield* G.moveTo(ex.x, WY, 26, 'swim');
      } else {
        yield* G.walkTo(ex.x);
      }
      m.pose = swimOut ? 'swim' : 'walk';
      const y0 = swimOut ? WY : G.GROUND;
      yield* G.tween(2.2, (u) => {
        m.y = y0 + (ex.y1 - y0) * u;
        m.depth = u;
      });
      yield* G.tween(0.7, (u) => {
        G.fade.a = u;
        G.fade.zoom = 1 + 0.4 * u;
        G.fade.cx = ex.x;
        G.fade.cy = ex.y1 - 14;
      });
      G.setScene(id);
      m.x = en.x;
      m.y = en.y1;
      m.depth = 1;
      m.facing = en.facing;
      G.fade.cx = en.x;
      G.fade.cy = en.y1 - 14;
      yield* G.tween(0.8, (u) => {
        G.fade.a = 1 - u;
        G.fade.zoom = 1.4 - 0.4 * u;
      });
      G.fade.a = 0;
      G.fade.zoom = 1;
      m.loc = swimIn ? 'water' : 'ground';
      m.pose = swimIn ? 'swim' : 'walk';
      const y1 = swimIn ? WY : G.GROUND;
      yield* G.tween(2.2, (u) => {
        m.y = en.y1 + (y1 - en.y1) * u;
        m.depth = 1 - u;
      });
      m.y = y1;
      m.depth = 0;
      if (swimIn) yield* G.moves.leaveWater();
      m.loc = 'ground';
    },
    *intoWater() {
      const S = G.scenes[G.scene];
      const sx = S.shoreX || 160;
      yield* G.walkTo(sx - 12);
      m.facing = 1;
      m.pose = 'jump';
      const x0 = m.x;
      yield* G.tween(0.55, (u) => {
        m.x = x0 + (sx + 16 - x0) * u;
        m.y = G.GROUND - 18 * 4 * u * (1 - u) + 7 * u;
      });
      m.loc = 'water';
      m.y = G.GROUND + 7;
      for (let i = 0; i < 16; i++) G.fx.emit({ x: m.x + (Math.random() - 0.5) * 14, y: G.GROUND - 2, vx: (Math.random() - 0.5) * 90, vy: -50 - Math.random() * 60, g: 220, life: 0.7, c: i % 2 ? '#e8f8ff' : '#9bdaee', s: 1 });
      if (G.audio) G.audio.play('plop');
      m.pose = 'swim';
    },
    *goScene(id) {
      if (G.scene === id || !G.scenes[id]) return;
      const prev = { [G.scene]: null };
      const queue = [G.scene];
      while (queue.length) {
        const s = queue.shift();
        if (s === id) break;
        for (const n of Object.keys(G.scenes[s].exits || {})) {
          if (!(n in prev) && G.scenes[n]) {
            prev[n] = s;
            queue.push(n);
          }
        }
      }
      if (!(id in prev)) return;
      const path = [];
      for (let s = id; s !== G.scene; s = prev[s]) path.unshift(s);
      for (const s of path) yield* G.moves.toScene(s);
    },
    *leaveWater() {
      if (m.loc !== 'water') return;
      const S = G.scenes[G.scene];
      const sx = S.shoreX || 160;
      m.pose = 'swim';
      yield* G.moveTo(sx + 14, G.GROUND + 7, 24, 'swim');
      m.pose = 'jump';
      const x0 = m.x;
      yield* G.tween(0.45, (u) => {
        m.x = x0 + (sx - 9 - x0) * u;
        m.y = G.GROUND + 7 + (-7) * u - 12 * 4 * u * (1 - u);
        if (u > 0.5) m.loc = 'ground';
      });
      m.loc = 'ground';
      m.y = G.GROUND;
      G.fx.dust(m.x, m.y, 3);
    },
    *toFloor() {
      if (m.loc === 'ground') return;
      yield* G.moves.toGround();
    },
    *toTree() {
      const T = G.TREE;
      if (!T) {
        G.say('No tree here.');
        return;
      }
      if (m.loc === 'water') yield* G.moves.leaveWater();
      if (m.loc === 'hang') return yield* G.moves.drop();
      if (m.loc === 'tree') return;
      yield* G.walkTo(T.climbX);
      m.facing = T.facing;
      yield* G.moveTo(T.climbX, T.branchY, 32, 'climb');
      yield* G.moveTo(T.perchX, T.branchY, 30, 'walk');
      m.loc = 'tree';
    },
    *toGround() {
      const T = G.TREE;
      if (m.loc === 'water') yield* G.moves.leaveWater();
      if (m.loc === 'hang') yield* G.moves.drop();
      if (m.loc === 'ground' || !T) return;
      yield* G.moveTo(T.climbX, T.branchY, 30, 'walk');
      m.facing = T.facing;
      yield* G.moveTo(T.climbX, G.GROUND, 40, 'climb');
      m.loc = 'ground';
    },
  };

  G.wander = function* () {
    const T = G.TREE;
    if (G.shouldSleep && G.shouldSleep()) return yield* G.sleepLoop();
    if (m.loc === 'hang') return yield* G.wait(1, 'hang');
    if (m.loc === 'water') return yield* G.moves.leaveWater();
    if (m.loc === 'tree') {
      yield* G.moveTo(rand(Math.min(T.hangX, T.perchX), Math.max(T.hangX, T.perchX)), T.branchY, 22, 'walk');
      return yield* G.wait(rand(1, 2.5), 'idle');
    }
    {
      const b = G.bounds();
      yield* G.walkTo(rand(b[0] + 3, b[1] - 3));
    }
    yield* G.wait(rand(0.8, 2.5), Math.random() < 0.3 ? 'scratch' : 'idle');
  };

  G.update = (dt) => {
    G.dt = Math.max(0, Math.min(dt, 0.05));
    G.time += G.dt;
    if (G.current && G.wandering && G.queue.length) {
      G.current = null;
      if (G.sleeping && G.wakeUp) {
        G.sleeping = false;
        G.current = G.wakeUp(false);
        G.wandering = false;
      }
    }
    if (!G.current) {
      if (G.queue.length) {
        const q = G.queue.shift();
        G.current = q.c.run(G, q.args);
        G.wandering = false;
      } else {
        G.current = G.wander();
        G.wandering = true;
      }
    }
    try {
      if (G.current.next().done) G.current = null;
    } catch (e) {
      G.log('Action error: ' + e.message, 'err');
      G.current = null;
      m.rot = 0;
    }
    G.fx.update(G.dt);
    if (G.shakeT > 0) G.shakeT -= G.dt;
    for (const fn of G.hooks.update) fn(G.dt);
  };
})();
