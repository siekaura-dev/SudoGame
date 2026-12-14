Game.mod({
  id: 'throw',
  name: 'Banana Toss',
  init(G) {
    const m = G.monkey;
    const B = { active: false, t: 0, dur: 2.1, x0: 0, y0: 0, dx: 0, yEnd: 118, apex: 0, trail: 0 };
    let bananaC = null;

    G.audio && G.audio.define('thud', ({ tone, noise }) => {
      noise(0.18, 0.2, 'lowpass', 500, 150);
      tone('sine', 130, 55, 0.16, 0.18);
    });

    G.pose('windup', () => ({
      hy: 1,
      legF: [3, 0],
      legB: [-2, 0],
      armF: [-3, 0, 1],
      armB: [-2, 2, 0],
      sprites: [['banana', 4, -42]],
    }));
    G.pose('throw', () => ({ hy: -1, legF: [4, 0], legB: [-3, 0], armF: [8, -3, 1], armB: [-3, 2, 0], mouth: true }));
    G.pose('watch', () => ({ hy: -2, armF: [3, 9, 1], mouth: Math.floor(G.time * 3) % 2 === 0 }));

    function pos() {
      const u = B.t / B.dur;
      return {
        u,
        x: B.x0 + B.dx * u,
        y: B.y0 + (B.yEnd - B.y0) * u - B.apex * 4 * u * (1 - u),
      };
    }

    G.on('update', (dt) => {
      if (!B.active) return;
      B.t += dt;
      B.trail -= dt;
      const p = pos();
      if (B.trail <= 0) {
        B.trail = 0.05;
        G.fx.sparkle(p.x, p.y, '#ffe45c');
      }
      if (B.t >= B.dur) {
        B.active = false;
        for (let i = 0; i < 10; i++) {
          G.fx.emit({ x: p.x + G.rand(-6, 6), y: p.y, vx: G.rand(-25, 25), vy: -G.rand(10, 40), g: 60, life: G.rand(0.6, 1.1), c: i % 2 ? '#5cc85f' : '#2a9a45', s: 1 });
        }
        if (G.audio) G.audio.play('thud');
        if (G.birds) {
          for (const b of G.birds) {
            b.v0 = b.v0 || b.v;
            b.v = 80;
          }
          setTimeout(() => {
            for (const b of G.birds) b.v = b.v0;
          }, 3500);
        }
      }
    });

    G.on('front', (ctx) => {
      if (!B.active) return;
      if (G.vec) {
        const p = pos();
        const s = (1 - 0.55 * p.u) * 1.4;
        ctx.save();
        ctx.scale(G.K, G.K);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.u * Math.PI * 2 * 4 * m.facing);
        ctx.scale(s, s);
        G.vec.banana(ctx, -3, -5);
        ctx.restore();
        return;
      }
      if (!bananaC) {
        const spr = G.sprites.banana;
        bananaC = document.createElement('canvas');
        bananaC.width = spr.w;
        bananaC.height = spr.h;
        const bc = bananaC.getContext('2d');
        for (let j = 0; j < spr.h; j++) {
          for (let i = 0; i < spr.w; i++) {
            const c = G.palette[spr.rows[j][i]];
            if (!c) continue;
            bc.fillStyle = c;
            bc.fillRect(i, j, 1, 1);
          }
        }
      }
      const p = pos();
      const s = (1 - 0.55 * p.u) * 1.4 * G.Q;
      const step = Math.PI / 4;
      const rot = Math.round((p.u * Math.PI * 2 * 4 * m.facing) / step) * step;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(p.x * G.K), Math.round(p.y * G.K));
      ctx.rotate(rot);
      ctx.scale(s, s);
      ctx.drawImage(bananaC, -bananaC.width / 2, -bananaC.height / 2);
      ctx.restore();
    });

    G.command({
      id: 'throw-banana',
      aliases: [/\b(throw|toss|hurl|fling|launch|chuck)\b.*\bbanana/, /\bbanana\b.*\b(throw|toss|hurl|fling|launch)/],
      help: 'Throw a banana high over the trees',
      example: 'throw the banana over the trees',
      priority: 10,
      run: function* (g) {
        if (m.loc === 'hang') yield* g.moves.drop();
        m.facing = m.x < g.W / 2 ? 1 : -1;
        g.say('Banana time!');
        yield* g.wait(0.3, 'idle');
        m.pose = 'windup';
        yield* g.tween(0.5, (u) => {
          m.squash = 0.2 * u;
        });
        m.pose = 'throw';
        if (g.audio) g.audio.play('whoosh');
        yield* g.tween(0.15, (u) => {
          m.squash = 0.2 - 0.3 * u;
        });
        const room = m.facing > 0 ? g.W - m.x : m.x;
        const th = g.throwHand && g.throwHand('throw');
        B.x0 = th ? th.x : m.x + m.facing * 6;
        B.y0 = th ? th.y : m.y - 24;
        B.dx = m.facing * Math.min(170, Math.max(90, room + 40));
        B.apex = Math.max(40, (B.y0 + B.yEnd) / 2 - 6);
        B.t = 0;
        B.active = true;
        yield* g.tween(0.25, (u) => {
          m.squash = -0.1 * (1 - u);
        });
        m.squash = 0;
        m.pose = 'watch';
        while (B.active) yield;
        g.say('Ooh ooh!');
        yield* g.wait(1.4, 'watch');
        g.say('Ook...');
        yield* g.wait(0.8, 'idle');
      },
    });
  },
});
