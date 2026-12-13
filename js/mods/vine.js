Game.mod({
  id: 'vine',
  name: 'Vine Swing',
  init(G) {
    const m = G.monkey;
    const rr = G.rand;
    const { R } = G.gfx;
    const SPOTS = {
      jungle: { x: 218, y: 77, L: 32, exit: 'land' },
      lake: { x: 128, y: 84, L: 32, exit: 'water' },
    };
    const GRIP = 29;
    const W = (Math.PI * 2) / 1.8;
    const WATER_Y = G.GROUND + 7;
    const V = { a: 0, va: 0, held: false, amp: 0.05, ph: 0 };
    const LEAVES = ['#6aae44', '#4f9a36', '#86c454'];
    const spot = () => SPOTS[G.scene];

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

    const hand = () => {
      const P = spot();
      return { x: P.x + Math.sin(V.a) * P.L, y: P.y + Math.cos(V.a) * P.L };
    };

    G.on('update', (dt) => {
      if (V.held) return;
      V.ph += dt * W;
      V.amp = Math.max(0.04, V.amp - dt * 0.05);
      const a = V.amp * Math.sin(V.ph);
      V.va = (a - V.a) / Math.max(dt, 1e-4);
      V.a = a;
    });

    G.on('ground', (ctx) => {
      const P = spot();
      if (!P) return;
      const len = P.L + 6;
      const bend = G.clamp(-V.va * 0.06, -0.12, 0.12);
      if (G.vec) {
        // Modern style: smooth vine with leaves (G.vec exists only when STYLE is MODERN).
        const at = (s) => {
          const a = V.a + bend * Math.sin((s / len) * Math.PI);
          return [P.x + Math.sin(a) * s, P.y + Math.cos(a) * s];
        };
        ctx.save();
        ctx.setTransform(G.gfx.K, 0, 0, G.gfx.K, 0, 0);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const [w, col] of [[1.6, '#1d4a18'], [0.9, '#4f9a36'], [0.35, '#9ad86a']]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = w;
          ctx.beginPath();
          for (let s = 0; s <= len; s += 1) {
            const [x, y] = at(s);
            if (s) ctx.lineTo(x, y);
            else ctx.moveTo(x, y);
          }
          ctx.stroke();
        }
        for (let s = 3; s < len; s += 3.4) {
          const [x, y] = at(s);
          const side = Math.floor(s / 3.4) % 2 ? 1 : -1;
          G.vec.leaf(ctx, x, y, side > 0 ? 0.5 + V.a : 2.64 + V.a, 3, 1.1, LEAVES[Math.floor(s) % 3], '#1d4a18');
        }
        const [ex, ey] = at(len);
        G.vec.ellipse(ctx, ex, ey, 1.1, 0.9, '#86c454');
        G.vec.crown(ctx, P.x, P.y - 0.5, 2.6, G.gfx.rng(5), 'bright');
        ctx.restore();
        return;
      }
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

    function splash(x, y, n) {
      const cols = ['#e8f8ff', '#ffffff', '#9bdaee'];
      for (let i = 0; i < n; i++) G.fx.emit({ x: x + rr(-7, 7), y, vx: rr(-45, 45), vy: -rr(50, 110), g: 220, life: 0.7, c: cols[i % 3], s: 1 });
    }

    function* landOnGround(g) {
      const fx0 = m.x;
      const fy0 = m.y;
      m.facing = -1;
      m.pose = 'jump';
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
    }

    function* splashIntoLake(g) {
      const x0 = m.x;
      const y0 = m.y;
      const x1 = g.scenes.lake.shoreX + 32;
      m.facing = 1;
      m.pose = 'flip';
      g.say('Cannonball!');
      yield* g.tween(0.9, (u) => {
        m.x = x0 + (x1 - x0) * u;
        m.y = y0 - 14 * 4 * u * (1 - u) + (WATER_Y - y0) * u * u;
        m.rot = Math.PI * 2 * u;
        if (Math.random() < 0.4) g.fx.sparkle(m.x, m.y - 12, '#ffffff');
      });
      m.rot = 0;
      m.loc = 'water';
      m.y = WATER_Y;
      splash(m.x, g.GROUND - 2, 32);
      splash(m.x, g.GROUND - 2, 16);
      g.shake(0.3, 1.6);
      if (g.audio) g.audio.play('plop');
      m.pose = 'swim';
      yield* g.tween(0.45, (u) => {
        m.y = WATER_Y + 26 * u;
      });
      for (let k = 0; k < 8; k++) g.fx.emit({ x: m.x + rr(-6, 6), y: g.GROUND - 2, vx: rr(-6, 6), vy: -rr(12, 30), g: -4, life: 0.9, c: '#e8f8ff', s: 1 });
      yield* g.wait(0.8, 'swim');
      yield* g.tween(0.45, (u) => {
        m.y = WATER_Y + 26 * (1 - u);
      });
      splash(m.x, g.GROUND - 2, 10);
      if (g.audio) g.audio.play('giggle');
      g.say('Hahaha! Splash!');
      yield* g.moveTo(m.x + 14, WATER_Y, 22, 'swim');
      yield* g.wait(0.6, 'swim');
      yield* g.moves.leaveWater();
      g.say('Again! Ook ook!');
      yield* g.wait(1, 'idle');
    }

    G.command({
      id: 'vine-swing',
      aliases: [/\bswing\b/, /\bvines?\b/, /\btarzan\b/],
      help: 'Grab the vine and swing from the tree, laughing (at the lake, splash into the water)',
      example: 'swing on the vine',
      priority: 12,
      run: function* (g) {
        const P = spot();
        if (!P) {
          g.say('No vines here.');
          return;
        }
        yield* g.moves.toGround();
        yield* g.walkTo(hand().x);
        m.facing = P.exit === 'water' ? 1 : -1;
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
        const toWater = P.exit === 'water';
        const T2 = toWater ? 7.2 : T;
        let t = 0;
        let li = 0;
        let prevSign = 0;
        const step = () => {
          t += g.dt;
          const a = amp(Math.min(t, T)) * Math.sin(W * t);
          V.va = (a - V.a) / Math.max(g.dt, 1e-4);
          V.a = a;
          place();
        };
        while (t < T2) {
          step();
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
        const atEnd = () => Math.abs(V.va) < 0.3 && (toWater ? V.a > 0.15 : V.a < -0.15);
        for (let guard = 0; !atEnd() && guard < 600; guard++) {
          step();
          yield;
        }
        V.held = false;
        V.amp = Math.abs(V.a);
        V.ph = toWater ? Math.PI / 2 : -Math.PI / 2;
        if (g.audio) g.audio.play('whoosh');
        if (toWater) yield* splashIntoLake(g);
        else yield* landOnGround(g);
      },
    });
  },
});
