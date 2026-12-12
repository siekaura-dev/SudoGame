Game.mod({
  id: 'vine',
  name: 'Vine Swing',
  init(G) {
    const m = G.monkey;
    const { R } = G.gfx;
    const P = { x: 218, y: 77 };
    const L = 32;
    const GRIP = 29;
    const W = (Math.PI * 2) / 1.8;
    const V = { a: 0, va: 0, held: false, amp: 0.05, ph: 0 };
    const LEAVES = ['#6aae44', '#4f9a36', '#86c454'];

    if (G.audio) {
      G.audio.define('giggle', ({ tone }) => {
        const f = [880, 1040, 920, 1120, 980];
        f.forEach((hz, i) => tone('square', hz, hz * 0.86, 0.07, 0.045, i * 0.09));
      });
    }

    G.pose('vinehang', () => {
      const k = Math.round(G.clamp(-V.va * 1.4, -2, 2));
      return { hy: 1, armF: [-4, -10, 1], armB: [2, -10, 1], legF: [1 + k, 1], legB: [-1 + k, 1], mouth: Math.floor(G.time * 7) % 2 === 0 };
    });

    const hand = () => ({ x: P.x + Math.sin(V.a) * L, y: P.y + Math.cos(V.a) * L });

    G.on('update', (dt) => {
      if (V.held) return;
      V.ph += dt * W;
      V.amp = Math.max(0.04, V.amp - dt * 0.05);
      const a = V.amp * Math.sin(V.ph);
      V.va = (a - V.a) / Math.max(dt, 1e-4);
      V.a = a;
    });

    G.on('ground', (ctx) => {
      if (G.scene !== 'jungle') return;
      const len = L + 6;
      const bend = G.clamp(-V.va * 0.06, -0.12, 0.12);
      let lx = P.x;
      let ly = P.y;
      for (let s = 0; s <= len; s += 0.6) {
        const u = s / len;
        const a = V.a + bend * Math.sin(u * Math.PI);
        const x = P.x + Math.sin(a) * s;
        const y = P.y + Math.cos(a) * s;
        R(ctx, '#16300f', x - 0.9, y, 2, 0.7);
        R(ctx, '#5c9a3a', x - 0.4, y, 1, 0.7);
        R(ctx, '#8cc860', x - 0.4, y, 0.5, 0.7);
        if (Math.floor(s / 0.6) % 6 === 0 && s > 2) {
          const side = Math.floor(s / 3.6) % 2 ? 1 : -1;
          const lx0 = x + side * 1.1 - (side < 0 ? 2 : 0);
          R(ctx, '#16300f', lx0 - 0.4, y - 0.7, 2.8, 1.8);
          R(ctx, LEAVES[Math.floor(s) % 3], lx0, y - 0.3, 2, 1);
        }
        lx = x;
        ly = y;
      }
      R(ctx, '#86c454', lx - 1, ly - 0.2, 2, 1.2);
      R(ctx, '#4f9a36', P.x - 2, P.y - 1.5, 4, 2.2);
      R(ctx, '#86c454', P.x - 1.2, P.y - 1.8, 1.6, 1);
    });

    function place() {
      const h = hand();
      m.x = h.x;
      m.y = h.y + GRIP;
    }

    G.command({
      id: 'vine-swing',
      aliases: [/\bswing\b/, /\bvines?\b/, /\btarzan\b/],
      help: 'Grab the vine and swing from the tree, laughing',
      example: 'swing on the vine',
      priority: 12,
      run: function* (g) {
        if (g.scene !== 'jungle') {
          g.say('No vines here.');
          return;
        }
        yield* g.moves.toGround();
        yield* g.walkTo(hand().x);
        m.facing = -1;
        g.say('Ooh, a vine!');
        yield* g.wait(0.5, 'reach');
        if (g.audio) g.audio.play('jump');
        m.pose = 'jump';
        const y0 = m.y;
        const x0 = m.x;
        yield* g.tween(0.35, (u) => {
          const h = hand();
          m.x = x0 + (h.x - x0) * u;
          m.y = y0 + (h.y + GRIP - y0) * u;
        });
        if (g.audio) g.audio.play('grip');
        V.held = true;
        m.pose = 'vinehang';

        const T = 9.5;
        const amp = (t) => (t < 2.8 ? 0.7 * (t / 2.8) : t < 6.4 ? 0.7 : 0.7 - 0.45 * ((t - 6.4) / (T - 6.4)));
        const lines = [
          [1.2, 'Wheee!'],
          [3.4, 'Hahaha!'],
          [5.6, 'Hee hee hee!'],
          [7.8, 'Wheee!'],
        ];
        let t = 0;
        let li = 0;
        let prevSign = 0;
        while (t < T) {
          t += g.dt;
          const a = amp(t) * Math.sin(W * t);
          V.va = (a - V.a) / Math.max(g.dt, 1e-4);
          V.a = a;
          place();
          m.facing = V.va < 0 ? -1 : 1;
          const sign = Math.sign(V.a);
          if (sign !== prevSign && prevSign !== 0 && amp(t) > 0.35 && g.audio && Math.random() < 0.6) g.audio.play('giggle');
          prevSign = sign;
          if (li < lines.length && t >= lines[li][0]) {
            g.say(lines[li][1]);
            li++;
          }
          if (amp(t) > 0.5 && Math.random() < 0.06) G.fx.sparkle(m.x, m.y - 14, '#fff6a8');
          yield;
        }
        while (!(Math.abs(V.va) < 0.25 && V.a < -0.15)) {
          t += g.dt;
          const a = amp(Math.min(t, T)) * Math.sin(W * t);
          V.va = (a - V.a) / Math.max(g.dt, 1e-4);
          V.a = a;
          place();
          yield;
        }
        V.held = false;
        V.amp = Math.abs(V.a);
        V.ph = -Math.PI / 2;
        m.pose = 'jump';
        if (g.audio) g.audio.play('whoosh');
        const fx0 = m.x;
        const fy0 = m.y;
        m.facing = -1;
        yield* g.tween(0.45, (u) => {
          m.x = fx0 - 10 * u;
          m.y = fy0 + (g.GROUND - fy0) * u - 6 * 4 * u * (1 - u);
        });
        m.y = g.GROUND;
        if (g.audio) g.audio.play('land');
        yield* g.tween(0.2, (u) => {
          m.squash = 0.25 * (1 - u);
        });
        m.squash = 0;
        g.say('Hahaha! Again!');
        yield* g.wait(1.2, 'idle');
      },
    });
  },
});
