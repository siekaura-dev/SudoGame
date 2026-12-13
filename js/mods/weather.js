Game.mod({
  id: 'weather',
  name: 'Weather',
  init(G) {
    const m = G.monkey;
    let raining = false;
    let level = 0;
    const drops = Array.from({ length: 90 }, () => ({ x: Math.random() * G.W, y: Math.random() * G.H, v: 140 + Math.random() * 80 }));
    const PY = 153;
    const puddles = (G.puddles = [
      { x: 42, w: 26, level: 0 },
      { x: 118, w: 34, level: 0 },
      { x: 186, w: 28, level: 0 },
      { x: 288, w: 30, level: 0 },
    ]);
    const ripples = [];
    const vis = (p) => p.x < G.scenes[G.scene].bounds[1] - 6;
    const rr = G.rand;

    if (G.audio) {
      G.audio.define('plop', ({ tone, noise }) => {
        noise(0.2, 0.32, 'bandpass', 1800, 500);
        tone('sine', 520, 150, 0.14, 0.2);
      });
    }

    function ripple(x, y) {
      if (ripples.length < 40) ripples.push({ x, y, t: 0 });
    }
    function inPuddle(x) {
      for (const p of puddles) if (vis(p) && p.level > 0.2 && Math.abs(x - p.x) < (p.w / 2) * p.level) return p;
      return null;
    }
    function splash(x, n) {
      const cols = ['#cfe9ff', '#ffffff', '#8fc8ec'];
      for (let i = 0; i < n; i++) {
        G.fx.emit({ x: x + rr(-6, 6), y: PY - 1, vx: rr(-35, 35), vy: -rr(40, 90), g: 200, life: 0.55, c: cols[i % 3], s: 1 });
      }
      ripple(x - 3, PY + rr(-1, 1));
      ripple(x + 4, PY + rr(-1, 1));
    }

    G.on('update', (dt) => {
      const before = level;
      level = G.clamp(level + (raining ? dt : -dt) * 0.8, 0, 1);
      if (G.audio && Math.abs(level - before) > 0) G.audio.setRain(level);
      for (const p of puddles) {
        if (raining && level > 0.5) p.level = Math.min(1, p.level + dt * 0.04);
        else if (!raining) p.level = Math.max(0, p.level - dt * 0.012);
        if (p.level > 0.2 && raining && Math.random() < dt * 9) ripple(p.x + rr(-0.4, 0.4) * p.w * p.level, PY + rr(-1.5, 1.5));
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].t += dt;
        if (ripples[i].t > 0.9) ripples.splice(i, 1);
      }
      if (m.loc === 'ground' && (m.pose === 'walk' || m.pose === 'run')) {
        const p = inPuddle(m.x);
        if (p && Math.random() < dt * 8) {
          for (let i = 0; i < 3; i++) G.fx.emit({ x: m.x + rr(-4, 4), y: PY - 1, vx: rr(-25, 25), vy: -rr(25, 55), g: 200, life: 0.4, c: '#cfe9ff', s: 1 });
          ripple(m.x, PY + rr(-1, 1));
        }
      }
      if (level <= 0) return;
      for (const d of drops) {
        d.y += d.v * dt;
        d.x -= 20 * dt;
        if (d.y > 146 && Math.random() < 0.5 && d.v > 0) {
          G.fx.emit({ x: d.x, y: d.y, vx: 0, vy: -20, g: 120, life: 0.18, c: '#cfe6ff', s: 1 });
        }
        if (d.y > G.H) {
          d.y = -4;
          d.x = Math.random() * G.W + 20;
        }
      }
    });

    function ellipse(ctx, cx, cy, rx, ry, color) {
      ctx.fillStyle = color;
      for (let dy = -ry; dy <= ry; dy++) {
        const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry * ry + 0.01)));
        ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
      }
    }

    function drawVec(ctx) {
      const V = G.vec;
      ctx.save();
      ctx.scale(G.K, G.K);
      for (const p of puddles) {
        if (p.level < 0.05 || !vis(p)) continue;
        const rx = Math.max(0.8, (p.w / 2) * p.level);
        const ry = Math.max(0.4, 3.3 * p.level);
        V.ellipse(ctx, p.x, PY + 0.6, rx + 1, ry + 0.6, 'rgba(40,25,10,0.35)');
        V.ellipse(ctx, p.x, PY, rx, ry, V.lin(ctx, 0, PY - ry, 0, PY + ry, [[0, '#8cc8ec'], [0.5, '#4a90c4'], [1, '#2f6d9c']]));
        V.ellipse(ctx, p.x - rx * 0.25, PY - ry * 0.4, rx * 0.4, ry * 0.22, 'rgba(255,255,255,0.55)');
      }
      ctx.strokeStyle = '#e6f5ff';
      ctx.lineWidth = 0.4;
      for (const r of ripples) {
        const rad = (0.2 + r.t) * 8;
        ctx.globalAlpha = Math.max(0, 1 - r.t / 0.9) * 0.9;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, rad, rad * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    G.on('ground', (ctx) => {
      if (G.vec) return drawVec(ctx);
      const K = G.K;
      for (const p of puddles) {
        if (p.level < 0.05 || !vis(p)) continue;
        const cx = Math.round(p.x * K);
        const cy = Math.round(PY * K);
        const rx = Math.max(2, Math.round((p.w / 2) * p.level * K));
        const ry = Math.max(1, Math.round(3.3 * p.level * K));
        ellipse(ctx, cx, cy + 1, rx + 2, ry + 1, 'rgba(40,25,10,0.45)');
        ellipse(ctx, cx, cy, rx, ry, '#2f6d9c');
        ellipse(ctx, cx - 1, cy - 1, Math.round(rx * 0.8), Math.max(1, Math.round(ry * 0.6)), '#5aa0cf');
        ellipse(ctx, cx - Math.round(rx * 0.25), cy - Math.round(ry * 0.45), Math.round(rx * 0.35), 1, '#a8d8f4');
        if (Math.floor(G.time * 4 + p.x) % 3 === 0) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx + Math.round(rx * 0.4), cy - G.Q, 2 * G.Q, G.Q);
        }
      }
      for (const r of ripples) {
        const rad = (0.2 + r.t) * 8 * K;
        ctx.globalAlpha = Math.max(0, 1 - r.t / 0.9) * 0.9;
        ctx.fillStyle = '#e6f5ff';
        for (let a = 0; a < 24; a++) {
          const ang = (a / 24) * Math.PI * 2;
          ctx.fillRect(Math.round(r.x * K + Math.cos(ang) * rad), Math.round(r.y * K + Math.sin(ang) * rad * 0.28), G.Q, G.Q);
        }
      }
      ctx.globalAlpha = 1;
    });

    G.on('front', (ctx) => {
      if (level <= 0) return;
      const K = G.K;
      ctx.fillStyle = 'rgba(20,30,60,' + 0.28 * level + ')';
      ctx.fillRect(0, 0, G.SW, G.SH);
      if (G.vec) {
        ctx.save();
        ctx.scale(K, K);
        ctx.strokeStyle = 'rgba(210,230,255,' + 0.7 * level + ')';
        ctx.lineWidth = 0.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const d of drops) {
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - 0.8, d.y + 5);
        }
        ctx.stroke();
        ctx.restore();
        return;
      }
      ctx.fillStyle = 'rgba(200,225,255,' + 0.8 * level + ')';
      for (const d of drops) ctx.fillRect(Math.round(d.x * K), Math.round(d.y * K), G.Q, Math.round(5 * K));
    });

    function* hop(g) {
      m.pose = 'crouch';
      yield* g.tween(0.07, (u) => {
        m.squash = 0.25 * u;
      });
      m.pose = 'jump';
      const y0 = m.y;
      yield* g.tween(0.42, (u) => {
        m.y = y0 - 16 * 4 * u * (1 - u);
        m.squash = -0.1 * (1 - Math.min(1, u * 4));
      });
      m.y = y0;
      m.squash = 0;
      splash(m.x, 12);
      g.shake(0.1, 0.6);
      if (g.audio) g.audio.play('plop');
      m.pose = 'crouch';
      yield* g.tween(0.1, (u) => {
        m.squash = 0.3 * (1 - u);
      });
      m.squash = 0;
    }

    G.command({
      id: 'rain',
      aliases: [/\brain\b/, /\bstorm\b/],
      help: 'Make it rain (puddles form)',
      example: 'make it rain',
      run: function* (g) {
        raining = true;
        g.say('Ook! Wet!');
      },
    });

    G.command({
      id: 'sunny',
      aliases: [/\b(stop|end)\s+(the\s+)?rain\b/, /\bsunny\b/, /\bclear sk(y|ies)\b/],
      help: 'Stop the rain',
      example: 'stop the rain',
      priority: 20,
      run: function* (g) {
        raining = false;
        g.say('Sunshine!');
      },
    });

    G.command({
      id: 'splash',
      aliases: [/\bsplash\b/, /\bpuddles?\b/],
      help: 'Splash in the puddles',
      example: 'splash in the puddles',
      priority: 6,
      run: function* (g) {
        const wet = puddles.filter((p) => p.level > 0.3 && vis(p));
        if (!wet.length) {
          g.say(raining ? 'Puddles not ready!' : 'No puddles. Make it rain!');
          return;
        }
        yield* g.moves.toGround();
        g.say('Splash time!');
        const pose = g.poses.run ? 'run' : 'walk';
        let cur = m.x;
        const left = wet.slice(0, 4);
        while (left.length) {
          left.sort((a, b) => Math.abs(a.x - cur) - Math.abs(b.x - cur));
          const p = left.shift();
          yield* g.moveTo(p.x + rr(-4, 4), m.y, 70, pose);
          cur = m.x;
          for (let i = 0; i < 3; i++) yield* hop(g);
        }
        g.say('Eek eek! Wet!');
        yield* g.wait(1.2, 'idle');
      },
    });
  },
});
