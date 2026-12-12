Game.mod({
  id: 'chase',
  name: 'Butterfly Chase',
  init(G) {
    const m = G.monkey;

    G.pose('run', () => {
      const f = Math.floor(G.time * 16) % 6;
      const Lg = [[4, 0], [1, -2], [-3, 0], [-2, -5], [2, -5], [5, -2]];
      const lf = Lg[f];
      const lb = Lg[(f + 3) % 6];
      return { legF: lf, legB: lb, armF: [3, f % 3 === 0 ? -2 : 1, 0], armB: [-3, f % 3 === 0 ? 1 : -2, 0], dy: f % 3 === 1 ? -2 : 0, hy: 1, mouth: true };
    });
    G.pose('catch', () => ({ hy: -1, armF: [3, 2, 1], armB: [-1, 2, 1], legF: [2, 0], legB: [0, 0], mouth: Math.floor(G.time * 6) % 2 === 0 }));
    G.pose('pant', () => ({ hy: 2 + (Math.floor(G.time * 6) % 2), armF: [-2, 3, 0], armB: [-2, 3, 0], mouth: true, dy: 1 }));

    function nearest() {
      let best = null;
      for (const f of G.butterflies) {
        if (f.caught) continue;
        if (!best || Math.abs(f.x - m.x) < Math.abs(best.x - m.x)) best = f;
      }
      return best;
    }

    function* pounce(g, f) {
      const x0 = m.x;
      const y0 = m.y;
      const x1 = g.clamp(f.x, 12, g.W - 12);
      m.facing = x1 >= x0 ? 1 : -1;
      m.pose = 'crouch';
      yield* g.tween(0.08, (u) => {
        m.squash = 0.25 * u;
      });
      if (g.audio) g.audio.play('jump');
      m.pose = 'jump';
      m.squash = -0.1;
      let tried = false;
      let got = false;
      yield* g.tween(0.5, (u) => {
        m.x = x0 + (x1 - x0) * u;
        m.y = y0 - 22 * 4 * u * (1 - u);
        m.squash = -0.1 * (1 - Math.min(1, u * 4));
        if (!tried && u > 0.15 && u < 0.85) {
          const hx = m.x + m.facing * 5;
          const hy = m.y - 22;
          if (Math.hypot(f.x - hx, f.y - hy) < 12) {
            tried = true;
            if (Math.random() < 0.45) {
              got = true;
              f.caught = true;
            } else {
              f.vx = (f.x >= m.x ? 1 : -1) * 170;
              f.vy = -90;
            }
          }
        }
      });
      m.y = y0;
      m.squash = 0;
      g.fx.dust(m.x, m.y, 5);
      if (g.audio) g.audio.play('land');
      return got;
    }

    G.command({
      id: 'chase',
      aliases: [/\b(chase|catch|grab|hunt|get|run after)\b.*\b(flies|fly|butterfl\w*|bugs?)\b/, /\bbutterfl\w*\b/, /\bflies\b/],
      help: 'Run around and try to catch the butterflies',
      example: 'chase the flies',
      priority: 5,
      run: function* (g) {
        if (g.scene !== 'jungle') {
          g.say('No butterflies here.');
          return;
        }
        if (g.light.daylight < 0.4) {
          g.say('Too dark. They sleep.');
          return;
        }
        yield* g.moves.toGround();
        g.say('Ook ook ook!');
        g.chasing = true;
        let caught = 0;
        let t = 0;
        let cool = 0;
        while (t < 16 && caught < 2) {
          const f = nearest();
          if (!f) break;
          const dx = f.x - m.x;
          cool -= g.dt;
          if (Math.abs(dx) < 14 && cool <= 0) {
            const got = yield* pounce(g, f);
            cool = 0.6;
            if (got) {
              caught++;
              g.say('Got one!');
              g.fx.sparkle(m.x, m.y - 24, '#ffd93a');
              g.fx.sparkle(m.x + 4, m.y - 28, '#ffffff');
              if (g.audio) g.audio.play('blip');
              yield* g.wait(1.3, 'catch');
              f.caught = false;
              f.vy = -120;
              f.vx = m.facing * 90;
              for (let i = 0; i < 4; i++) g.fx.sparkle(f.x, f.y);
              yield* g.wait(0.3, 'idle');
            } else {
              m.pose = 'idle';
              yield* g.wait(0.15, 'idle');
            }
            continue;
          }
          m.facing = dx >= 0 ? 1 : -1;
          m.pose = 'run';
          m.x = g.clamp(m.x + Math.sign(dx) * 78 * g.dt, 12, g.W - 12);
          t += g.dt;
          yield;
        }
        g.chasing = false;
        g.say(caught ? 'Ook! Fun!' : 'Aww...');
        yield* g.wait(1.8, 'pant');
      },
    });
  },
});
