// Alligator in the lake. It peeks out of the water, opens its jaws, and Banash bonks it with a stone.
// Reuses the scared, crouch, stonewind, stonethrow and cheer poses and the bonk sound from snake.js, so load it after snake.js.
Game.mod({
  id: 'gator',
  name: 'Alligator',
  init(G) {
    const m = G.monkey;
    const K = G.K;
    const V = G.vec;
    const TAU = Math.PI * 2;
    const A = { state: 'hidden', t: 0, h: 0, open: 0, x: 200, y: 152, bump: 0, nextAuto: 0 };
    const ST = { active: false, t: 0, dur: 0.5, x0: 0, y0: 0, x1: 0, y1: 0, held: null };
    const rings = [];
    const C = { line: '#1c2e16', dark: '#2f4c24', mid: '#4f7a34', light: '#86a850', belly: '#d2c98e', mouth: '#b8404a', throat: '#6a1e28', tongue: '#e57a80', eye: '#f2d23a' };
    // Jaw angles in radians when fully open, and how far the head lifts out of the water as the jaws open.
    const UPPER_OPEN = 0.5;
    const LOWER_OPEN = 0.2;
    const OPEN_LIFT = 4;
    // How far below the surface the head sits while hidden.
    const SINK = 10;

    if (G.audio) {
      G.audio.define('gurgle', ({ noise, tone }) => {
        noise(0.5, 0.08, 'lowpass', 500, 200);
        tone('sine', 160, 90, 0.35, 0.05);
      });
      G.audio.define('snap', ({ tone, noise }) => {
        noise(0.05, 0.14, 'highpass', 2500, 1500);
        tone('square', 260, 120, 0.07, 0.08);
      });
    }

    function setState(s) {
      A.state = s;
      A.t = 0;
    }

    const dirOf = () => (m.x > A.x ? 1 : -1);
    // Local head coordinates: +x toward Banash, y=0 at the waterline when fully risen.
    const lift = () => (1 - A.h) * SINK - OPEN_LIFT * A.open;
    const toWorld = (lx, ly) => ({ x: A.x + dirOf() * lx, y: A.y + lift() + ly });
    const target = () => toWorld(-9, -5);

    function ellipse(ctx, x, y, rx, ry, fill, stroke) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }

    function poly(ctx, pts, fill, stroke) {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }

    function teeth(ctx, x0, x1, y, dy) {
      ctx.fillStyle = '#fbf6e4';
      for (let x = x0; x < x1; x += 2.4) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 0.6, y + dy);
        ctx.lineTo(x + 1.2, y);
        ctx.closePath();
        ctx.fill();
      }
    }

    const rotAbout = (p, c, a) => {
      const s = Math.sin(a);
      const k = Math.cos(a);
      return [c[0] + (p[0] - c[0]) * k - (p[1] - c[1]) * s, c[1] + (p[0] - c[0]) * s + (p[1] - c[1]) * k];
    };

    function drawBody(ctx) {
      const hinge = [-5, -0.4];
      const ua = -UPPER_OPEN * A.open;
      const la = LOWER_OPEN * A.open;
      const dizzy = A.state === 'dizzy' || (A.state === 'sinking' && A.bump);

      // Back and scutes trailing behind the head.
      ellipse(ctx, -27, 1.4, 14, 2.6, C.mid, true);
      for (let i = 0; i < 6; i++) {
        const x = -16 - i * 4.2;
        const hgt = 2.2 - i * 0.22;
        poly(ctx, [[x - 1.6, 0.4], [x - 0.2, -hgt], [x + 1.4, 0.4]], C.dark, true);
        poly(ctx, [[x - 0.7, 0], [x - 0.2, -hgt + 0.7], [x + 0.3, 0]], C.light);
      }

      // Mouth interior between the jaws.
      const upTip = rotAbout([19.5, 0.2], hinge, ua);
      const loTip = rotAbout([18, 0.6], hinge, la);
      poly(ctx, [hinge, upTip, loTip], C.mouth);
      ctx.save();
      ctx.translate(hinge[0], hinge[1]);
      ctx.rotate(la);
      ellipse(ctx, 7, 0.2, 8, 1.1, C.tongue);
      ctx.restore();
      ellipse(ctx, hinge[0] + 1.5, hinge[1] + 0.2, 2.2, 1.2 + A.open, C.throat);

      // Lower jaw.
      ctx.save();
      ctx.translate(hinge[0], hinge[1]);
      ctx.rotate(la);
      ctx.translate(-hinge[0], -hinge[1]);
      teeth(ctx, 1, 16.5, -0.6, -1.3);
      poly(ctx, [[-7, -1], [16, -0.8], [18.5, 0.3], [16.5, 1.8], [-6, 3.2]], C.belly, true);
      ctx.restore();

      // Back of the head with the eye bump. It does not rotate with the jaw.
      const hg = ctx.createLinearGradient(0, -6, 0, 2);
      hg.addColorStop(0, C.light);
      hg.addColorStop(0.55, C.mid);
      hg.addColorStop(1, C.dark);
      ellipse(ctx, -11, -1.4, 8, 4.4, hg, true);
      ellipse(ctx, -9, -5, 2.7, 2.2, C.mid, true);
      if (A.bump) {
        ellipse(ctx, -13.5, -5.4, 1.8, 1.5, C.dark, true);
        ellipse(ctx, -13.5, -5.6, 1.3, 1, '#e89a9a');
      }
      if (dizzy) {
        const a = A.t * 10;
        ellipse(ctx, -8.6, -5.4, 1.4, 1.2, '#ffffff', true);
        ellipse(ctx, -8.6 + Math.cos(a) * 0.5, -5.4 + Math.sin(a) * 0.4, 0.45, 0.45, '#140a05');
      } else {
        ellipse(ctx, -8.6, -5.4, 1.4, 1.2, C.eye, true);
        ellipse(ctx, -8.4, -5.4, 0.35, 1, '#140a05');
        ellipse(ctx, -9, -5.9, 0.3, 0.3, '#ffffff');
        ctx.strokeStyle = C.dark;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.arc(-8.6, -5.2, 1.7, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }

      // Upper jaw, hinged just in front of the eye.
      ctx.save();
      ctx.translate(hinge[0], hinge[1]);
      ctx.rotate(ua);
      ctx.translate(-hinge[0], -hinge[1]);
      teeth(ctx, -1, 17.5, 0.1, 1.4);
      const sg = ctx.createLinearGradient(0, -4.5, 0, 0.5);
      sg.addColorStop(0, C.light);
      sg.addColorStop(1, C.mid);
      ctx.beginPath();
      ctx.moveTo(-7, -4.2);
      ctx.quadraticCurveTo(2, -4, 15, -2.6);
      ctx.quadraticCurveTo(17.5, -4, 19.6, -2.4);
      ctx.quadraticCurveTo(20.6, -0.6, 18.5, 0.3);
      ctx.lineTo(-6, 0.4);
      ctx.closePath();
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 0.5;
      ctx.stroke();
      ellipse(ctx, 17.8, -3.1, 0.5, 0.3, '#140a05');
      for (const [x, y] of [[0, -3.2], [4, -3], [8, -2.7], [2, -1.6], [6, -1.4], [11, -1.8]]) ellipse(ctx, x, y, 0.7, 0.35, C.dark);
      ctx.restore();

      if (dizzy) {
        for (let i = 0; i < 3; i++) {
          const ang = G.time * 5 + (i * TAU) / 3;
          const sx = -9 + Math.cos(ang) * 6;
          const sy = -12 + Math.sin(ang) * 1.6;
          ctx.fillStyle = '#ffe45c';
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const r = k % 2 ? 0.6 : 1.5;
            const aa = (k / 10) * TAU + G.time * 3;
            ctx.lineTo(sx + Math.cos(aa) * r, sy + Math.sin(aa) * r);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    function drawGator(ctx) {
      ctx.save();
      ctx.scale(K, K);
      const place = () => {
        ctx.translate(A.x, A.y + lift());
        ctx.scale(dirOf(), 1);
      };
      // Faint body under the water, then the part above the surface at full strength.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, A.y, G.W, 14);
      ctx.clip();
      ctx.globalAlpha = 0.22;
      place();
      drawBody(ctx);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, G.W, A.y + 0.3);
      ctx.clip();
      place();
      drawBody(ctx);
      ctx.restore();
      // Waterline highlight where the head breaks the surface.
      if (A.h > 0.2) {
        ctx.strokeStyle = 'rgba(236,252,246,' + (0.7 * A.h).toFixed(2) + ')';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.ellipse(A.x - dirOf() * 10, A.y + 0.2, 26 + Math.sin(G.time * 2) * 0.8, 1.2, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawRings(ctx) {
      ctx.save();
      ctx.scale(K, K);
      ctx.strokeStyle = '#e6f8f2';
      ctx.lineWidth = 0.5;
      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        rg.t += G.dt;
        if (rg.t > 1.2) {
          rings.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = 1 - rg.t / 1.2;
        ctx.beginPath();
        ctx.ellipse(rg.x, rg.y, 4 + rg.t * 14, (4 + rg.t * 14) * 0.25, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }

    function bubbles(n) {
      for (let i = 0; i < n; i++) G.fx.emit({ x: A.x + G.rand(-12, 12), y: A.y - 0.5, vx: G.rand(-6, 6), vy: -G.rand(10, 26), g: -4, life: G.rand(0.4, 0.8), c: '#e8f8ff', s: 1 });
    }

    function splash(n) {
      const cols = ['#e8f8ff', '#ffffff', '#9bdaee'];
      for (let i = 0; i < n; i++) G.fx.emit({ x: A.x + G.rand(-8, 8), y: A.y - 1, vx: G.rand(-40, 40), vy: -G.rand(40, 90), g: 220, life: 0.6, c: cols[i % 3], s: 1 });
    }

    function stonePos() {
      const u = Math.min(1, ST.t / ST.dur);
      return { x: ST.x0 + (ST.x1 - ST.x0) * u, y: ST.y0 + (ST.y1 - ST.y0) * u - 14 * 4 * u * (1 - u) };
    }

    function stone(ctx, x, y) {
      ctx.save();
      ctx.scale(K, K);
      if (V) V.stone(ctx, x, y, 2.3, 1.9, false);
      else ellipse(ctx, x, y, 2.3, 1.9, '#9d9e9e', true);
      ctx.restore();
    }

    G.on('update', (dt) => {
      if (G.scene !== 'lake' && A.state !== 'hidden') {
        setState('hidden');
        A.h = 0;
        A.open = 0;
        ST.active = false;
        ST.held = null;
      }
      A.t += dt;
      if (A.state === 'rising') {
        A.h = Math.min(1, A.t / 0.9);
        if (Math.random() < 0.3) bubbles(1);
        if (A.h >= 1) setState('up');
      } else if (A.state === 'up') {
        A.h = 1;
        const ramp = Math.min(1, Math.max(0, (A.t - 0.3) / 0.5));
        A.open = ramp * (0.85 + 0.15 * Math.sin(A.t * 4));
        if (A.t > 14) setState('sinking');
      } else if (A.state === 'dizzy') {
        A.open = Math.max(0, A.open - dt * 10);
        A.h = 1 - 0.15 * Math.min(1, A.t / 0.3);
        if (A.t > 2) setState('sinking');
      } else if (A.state === 'sinking') {
        A.open = Math.max(0, A.open - dt * 3);
        A.h = Math.max(0, 0.85 - A.t / 1.0);
        if (Math.random() < 0.3) bubbles(1);
        if (A.h <= 0) {
          setState('hidden');
          A.bump = 0;
          rings.push({ x: A.x, y: A.y, t: 0 });
        }
      }

      if (ST.active) {
        ST.t += dt;
        if (Math.random() < 0.4) G.fx.sparkle(stonePos().x, stonePos().y, '#c8c8c0');
        if (ST.t >= ST.dur) {
          ST.active = false;
          if (A.state === 'up' || A.state === 'rising') {
            setState('dizzy');
            A.bump = 1;
            const hp = target();
            for (let i = 0; i < 12; i++) G.fx.emit({ x: hp.x, y: hp.y - 2, vx: G.rand(-40, 40), vy: -G.rand(20, 60), g: 90, life: G.rand(0.3, 0.6), c: i % 2 ? '#fff6a8' : '#ffffff', s: 1, kind: 'spark' });
            splash(8);
            G.shake(0.12, 0.6);
            if (G.audio) {
              G.audio.play('bonk');
              G.audio.play('snap');
            }
          }
        }
      }

      if (A.nextAuto === 0) A.nextAuto = G.time + G.rand(45, 90);
      if (
        G.time > A.nextAuto &&
        G.scene === 'lake' &&
        G.wandering &&
        !G.sleeping &&
        !G.queue.length &&
        m.loc === 'ground' &&
        A.state === 'hidden' &&
        G.light.daylight > 0.4
      ) {
        A.nextAuto = G.time + G.rand(70, 150);
        const c = G.commands.find((x) => x.id === 'gator');
        if (c) G.queue.push({ c, args: { text: 'alligator', match: [] } });
      }
    });

    G.on('ground', (ctx) => {
      if (G.scene !== 'lake') return;
      if (A.state !== 'hidden') drawGator(ctx);
      if (rings.length) drawRings(ctx);
    });

    G.on('front', (ctx) => {
      if (G.scene !== 'lake') return;
      if (ST.active) {
        const p = stonePos();
        stone(ctx, p.x, p.y);
      } else if (ST.held) {
        const p = ST.held();
        stone(ctx, p.x, p.y);
      }
    });

    // Pick a spot in open water, well clear of the shore.
    function pickSpot() {
      A.y = 148 + Math.round(G.rand(0, 8));
      A.x = Math.round(G.rand(Math.max(160, G.lakeShoreX(A.y) + 36), 205));
    }

    G.command({
      id: 'gator',
      aliases: [/\b(alligators?|gators?|crocodiles?|crocs?)\b/],
      help: 'An alligator peeks out of the lake and the monkey bonks it with a stone',
      example: 'throw a stone at the alligator',
      priority: 14,
      run: function* (g) {
        if (g.scene !== 'lake') {
          yield* g.moves.toScene('lake');
        }
        yield* g.moves.toGround();
        pickSpot();
        rings.push({ x: A.x, y: A.y, t: 0 });
        setState('rising');
        if (g.audio) g.audio.play('gurgle');
        yield* g.wait(0.9);
        m.facing = A.x > m.x ? 1 : -1;
        m.pose = 'scared';
        g.say('Eek! Gator!');
        yield* g.tween(0.35, (u) => {
          m.y = g.GROUND - 8 * 4 * u * (1 - u);
        });
        m.y = g.GROUND;
        yield* g.wait(0.6, 'scared');
        if (Math.abs(m.x - A.x) > 75) yield* g.walkTo(A.x - 60);
        m.facing = A.x > m.x ? 1 : -1;
        if (A.state === 'hidden' || A.state === 'sinking') return;
        yield* g.wait(0.6, 'crouch');
        if (g.audio) g.audio.play('grab');
        ST.held = () => ({ x: m.x + m.facing * 5.5, y: m.y - 3 });
        yield* g.wait(0.35, 'crouch');
        m.pose = 'stonewind';
        ST.held = () => (g.throwHand && g.throwHand('stonewind')) || { x: m.x - m.facing * 4, y: m.y - 26 };
        yield* g.tween(0.45, (u) => {
          m.squash = 0.18 * u;
        });
        m.pose = 'stonethrow';
        ST.held = null;
        if (g.audio) g.audio.play('whoosh');
        const th = g.throwHand && g.throwHand('stonethrow');
        const hp = target();
        ST.x0 = th ? th.x : m.x + m.facing * 6;
        ST.y0 = th ? th.y : m.y - 24;
        ST.x1 = hp.x;
        ST.y1 = hp.y;
        ST.dur = Math.max(0.45, Math.abs(ST.x1 - ST.x0) / 110);
        ST.t = 0;
        ST.active = true;
        yield* g.tween(0.2, (u) => {
          m.squash = 0.18 - 0.28 * u;
        });
        m.squash = 0;
        while (ST.active) yield;
        g.say('Ha! Bonk!');
        yield* g.wait(1.6, 'cheer');
        while (A.state !== 'hidden') yield;
        g.say('Ook ook!');
        yield* g.wait(0.6, 'idle');
      },
    });
  },
});
