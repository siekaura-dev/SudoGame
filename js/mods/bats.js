// Bats. At night a few bats flutter across the sky the way birds do by day.
// The "bats" command sends two bats diving at the monkey, and the monkey fights them off with a stick.
// Reuses the scared, crouch, stonewind, stonethrow and cheer poses and the bonk sound from snake.js, so load it after snake.js.
Game.mod({
  id: 'bats',
  name: 'Bats',
  init(G) {
    const m = G.monkey;
    const K = G.K;
    const L = G.light;
    const W = G.W;
    const TAU = Math.PI * 2;
    const rr = G.rand;

    const C = { body: '#1b1630', wing: '#2b2350', edge: 'rgba(170,180,240,0.55)', ear: '#3a2f63', eye: '#ff6a5a', belly: '#3a3060' };
    const STICK = { len: 17, dark: '#3a2210', mid: '#8a5a2c', light: '#c08a50' };
    // Stick angles are measured from the monkey's facing direction. -90 is straight up, 0 is forward, positive is down.
    const WIND_ANG = (-125 * Math.PI) / 180;
    const HIT_ANG = (-10 * Math.PI) / 180;
    const END_ANG = (25 * Math.PI) / 180;
    const SWING_SEC = 0.2;
    const CONTACT_U = (HIT_ANG - WIND_ANG) / (END_ANG - WIND_ANG);
    const DIVE_SEC = 1.0;
    const NIGHT_MIN = 0.25;

    const ambient = [
      { x: 60, base: 30, v: 26, p: 0.3 },
      { x: 170, base: 44, v: -22, p: 1.7 },
      { x: 250, base: 24, v: 30, p: 2.9 },
      { x: 120, base: 56, v: -18, p: 4.1 },
    ];
    for (const b of ambient) b.y = b.base;

    const S = { active: false, bats: [], stick: { mode: 'off', gx: 0, gy: 0, hand: null, ang: WIND_ANG }, nextAuto: 0 };

    if (G.audio) {
      G.audio.define('flutter', ({ noise }) => {
        noise(0.3, 0.05, 'bandpass', 900, 1700);
        noise(0.25, 0.04, 'bandpass', 1100, 1900);
      });
      G.audio.define('squeak', ({ tone }) => {
        tone('square', 3400, 2300, 0.07, 0.035);
        tone('square', 3000, 2000, 0.07, 0.035, 0.11);
      });
    }

    const nightAlpha = () => G.clamp((L.night - NIGHT_MIN) * 2.5, 0, 1);

    function drawBat(ctx, b, o) {
      const f = Math.sin(G.time * (o.rate || 11) + b.p);
      ctx.save();
      ctx.scale(K, K);
      ctx.translate(b.x, b.y);
      if (o.rot) ctx.rotate(o.rot);
      const sc = o.sc || 1;
      ctx.scale(sc, sc);
      ctx.globalAlpha = o.alpha;
      ctx.lineJoin = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 0.8, -0.6);
        ctx.lineTo(s * 3.5, -2.2 - 2.4 * f);
        ctx.lineTo(s * 7.2, -1.2 - 5.2 * f);
        ctx.quadraticCurveTo(s * 6.4, 0.6 - 3.0 * f, s * 5.2, 0.5 - 2.0 * f);
        ctx.quadraticCurveTo(s * 4.4, 1.8 - 1.8 * f, s * 3.2, 1.0 - 1.2 * f);
        ctx.quadraticCurveTo(s * 2.2, 2.0 - 0.6 * f, s * 0.8, 1.2);
        ctx.closePath();
        ctx.fillStyle = C.wing;
        ctx.fill();
        ctx.strokeStyle = C.edge;
        ctx.lineWidth = 0.25;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(0, 0.3, 1.6, 2.1, 0, 0, TAU);
      ctx.fillStyle = C.body;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0.9, 0.9, 1.2, 0, 0, TAU);
      ctx.fillStyle = C.belly;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -2, 1.3, 0, TAU);
      ctx.fillStyle = C.body;
      ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 0.4, -2.9);
        ctx.lineTo(s * 1.5, -4.3);
        ctx.lineTo(s * 1.4, -2.5);
        ctx.closePath();
        ctx.fillStyle = C.body;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(s * 0.8, -3);
        ctx.lineTo(s * 1.3, -3.8);
        ctx.lineTo(s * 1.3, -2.8);
        ctx.closePath();
        ctx.fillStyle = C.ear;
        ctx.fill();
      }
      if (o.hurt) {
        ctx.strokeStyle = '#ffe45c';
        ctx.lineWidth = 0.3;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 0.7 - 0.3, -2.4);
          ctx.lineTo(s * 0.7 + 0.3, -1.8);
          ctx.moveTo(s * 0.7 + 0.3, -2.4);
          ctx.lineTo(s * 0.7 - 0.3, -1.8);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = C.eye;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(s * 0.55, -2.1, o.angry ? 0.3 : 0.22, 0, TAU);
          ctx.fill();
        }
        if (o.angry) {
          ctx.fillStyle = '#fbf6e4';
          for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(s * 0.35, -1.0);
            ctx.lineTo(s * 0.5, -0.4);
            ctx.lineTo(s * 0.65, -1.0);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }

    const handNow = () => {
      const st = S.stick;
      return st.hand ? st.hand() : null;
    };

    function stickTip(hand, ang, facing) {
      return { x: hand.x + facing * Math.cos(ang) * STICK.len, y: hand.y + Math.sin(ang) * STICK.len };
    }

    function drawStick(ctx) {
      const st = S.stick;
      if (st.mode === 'off') return;
      ctx.save();
      ctx.scale(K, K);
      ctx.lineCap = 'round';
      let a;
      let b;
      let tw = null;
      if (st.mode === 'ground') {
        a = { x: st.gx - 8, y: st.gy + 0.5 };
        b = { x: st.gx + 8, y: st.gy - 1 };
        tw = { x: st.gx + 2, y: st.gy - 0.2, dx: 3, dy: -3 };
      } else {
        const h = handNow();
        if (!h) {
          ctx.restore();
          return;
        }
        const f = m.facing;
        const ux = f * Math.cos(st.ang);
        const uy = Math.sin(st.ang);
        a = { x: h.x - ux * 3, y: h.y - uy * 3 };
        b = { x: h.x + ux * STICK.len, y: h.y + uy * STICK.len };
        let px = -uy;
        let py = ux;
        if (py > 0) {
          px = -px;
          py = -py;
        }
        tw = { x: h.x + ux * STICK.len * 0.55, y: h.y + uy * STICK.len * 0.55, dx: px * 3 + ux * 1.5, dy: py * 3 + uy * 1.5 };
      }
      const path = () => {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      };
      path();
      ctx.strokeStyle = STICK.dark;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      path();
      ctx.strokeStyle = STICK.mid;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      path();
      ctx.strokeStyle = STICK.light;
      ctx.lineWidth = 0.5;
      ctx.stroke();
      if (tw) {
        ctx.beginPath();
        ctx.moveTo(tw.x, tw.y);
        ctx.lineTo(tw.x + tw.dx, tw.y + tw.dy);
        ctx.strokeStyle = STICK.dark;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.strokeStyle = STICK.mid;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
      ctx.restore();
    }

    function orbitTarget(b, t) {
      const ang = b.ang + t * b.w;
      return {
        x: m.x + Math.cos(ang) * 38 + Math.sin(t * 3.1 + b.p) * 4,
        y: m.y - 52 + Math.sin(ang) * 14 + Math.sin(t * 5.3 + b.p * 2) * 3,
      };
    }

    function mkBat(side, idx) {
      return {
        x: side > 0 ? W + 12 : -12,
        y: 20 + idx * 14,
        mode: 'enter',
        t: 0,
        p: rr(0, 6),
        ang: idx ? Math.PI : 0,
        w: idx ? -1.7 : 1.9,
        vx: 0,
        vy: 0,
        rot: 0,
        spin: 0,
        hurt: false,
        alive: true,
        willHit: false,
        P0: null,
        C: null,
      };
    }

    function startDive(b, willHit) {
      const f = m.facing;
      const hand = G.throwHand && G.throwHand('stonethrow');
      const h = hand || { x: m.x + f * 12, y: m.y - 30 };
      b.C = stickTip(h, HIT_ANG, f);
      b.P0 = { x: b.x, y: b.y };
      b.willHit = willHit;
      b.mode = 'dive';
      b.t = 0;
      b.dur = DIVE_SEC;
      if (G.audio) G.audio.play('squeak');
    }

    function knock(b, tip) {
      b.mode = 'knocked';
      b.t = 0;
      b.hurt = true;
      b.vx = m.facing * 55;
      b.vy = -70;
      b.spin = m.facing * 14;
      for (let i = 0; i < 12; i++) {
        G.fx.emit({ x: tip.x, y: tip.y, vx: rr(-45, 45), vy: -rr(20, 60), g: 90, life: rr(0.3, 0.6), c: i % 2 ? '#fff6a8' : '#ffffff', s: 1, kind: 'spark' });
      }
      G.shake(0.12, 0.6);
      if (G.audio) {
        G.audio.play('bonk');
        G.audio.play('squeak');
      }
    }

    function updateBat(b, dt) {
      b.t += dt;
      if (b.mode === 'enter') {
        const tg = orbitTarget(b, G.time);
        const k = Math.min(1, dt * 3);
        b.x += (tg.x - b.x) * k;
        b.y += (tg.y - b.y) * k;
        if (b.t > 0.5 && Math.hypot(tg.x - b.x, tg.y - b.y) < 6) {
          b.mode = 'circle';
          b.t = 0;
        }
      } else if (b.mode === 'circle') {
        const tg = orbitTarget(b, G.time);
        b.x = tg.x;
        b.y = tg.y;
      } else if (b.mode === 'dive') {
        const u = Math.min(1, b.t / b.dur);
        const e = u * u * (3 - 2 * u);
        let x = b.P0.x + (b.C.x - b.P0.x) * e;
        let y = b.P0.y + (b.C.y - b.P0.y) * e + Math.sin(u * TAU * 2) * 2.5 * (1 - u);
        if (!b.willHit && u > 0.72) {
          const d = (u - 0.72) / 0.28;
          y -= d * d * 22;
        }
        b.x = x;
        b.y = y;
        b.rot = G.clamp((b.C.x - b.P0.x) * 0.01, -0.5, 0.5) * (1 - u);
        if (u >= 1 && !b.willHit) {
          b.mode = 'dodge';
          b.t = 0;
          b.vx = Math.sign(b.C.x - b.P0.x || 1) * 70;
          b.vy = -45;
        }
      } else if (b.mode === 'dodge') {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 1 - Math.min(1, dt * 1.5);
        b.rot *= 0.9;
        if (b.t > 0.55) {
          b.mode = 'enter';
          b.t = 0;
        }
      } else if (b.mode === 'knocked') {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vy += 160 * dt;
        b.rot += b.spin * dt;
        if (b.t > 0.7) {
          b.mode = 'flee';
          b.t = 0;
          b.fleeDir = Math.sign(b.x - m.x) || m.facing;
          b.vx = b.fleeDir * 110;
          b.vy = -45;
          b.hurt = false;
        }
      } else if (b.mode === 'flee') {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vy *= 1 - Math.min(1, dt * 0.5);
        b.rot *= 0.88;
        if (b.x < -16 || b.x > W + 16 || b.y < -12) b.alive = false;
      }
    }

    function resetAll() {
      S.active = false;
      S.bats = [];
      S.stick.mode = 'off';
      S.stick.hand = null;
    }

    G.on('update', (dt) => {
      const na = nightAlpha();
      if (na > 0) {
        for (const b of ambient) {
          b.x += b.v * dt * (1 + 0.35 * Math.sin(G.time * 1.7 + b.p));
          if (b.v > 0 && b.x > W + 10) b.x = -10;
          if (b.v < 0 && b.x < -10) b.x = W + 10;
          b.y = b.base + Math.sin(G.time * 2.1 + b.p) * 7 + Math.sin(G.time * 5.3 + b.p * 2) * 2.2;
        }
      }
      if (S.active && !G.current) resetAll();
      for (const b of S.bats) if (b.alive) updateBat(b, dt);

      if (S.nextAuto === 0) S.nextAuto = G.time + rr(60, 120);
      if (
        G.time > S.nextAuto &&
        L.night > 0.6 &&
        !S.active &&
        G.wandering &&
        !G.sleeping &&
        !G.queue.length &&
        m.loc === 'ground' &&
        (G.scene === 'jungle' || G.scene === 'lake')
      ) {
        S.nextAuto = G.time + rr(90, 180);
        const c = G.commands.find((x) => x.id === 'bats');
        if (c) G.queue.push({ c, args: { text: 'bats', match: [] } });
      }
    });

    G.on('front', (ctx) => {
      const na = nightAlpha();
      if (na > 0.02) {
        for (const b of ambient) drawBat(ctx, b, { alpha: na * 0.9, sc: 0.9, rot: G.clamp(b.v * 0.004, -0.15, 0.15) * Math.sin(G.time * 2 + b.p) });
      }
      for (const b of S.bats) {
        if (!b.alive) continue;
        drawBat(ctx, b, { alpha: 1, sc: 1.35, rot: b.rot, hurt: b.hurt, angry: b.mode === 'dive', rate: b.mode === 'knocked' ? 20 : 13 });
      }
      drawStick(ctx);
    });

    G.command({
      id: 'bats',
      aliases: [/\bbats?\b/, /\b(fight|hit|swat|whack)\b.*\b(bats?|stick)\b/, /\bstick\b/],
      help: 'Bats dive at the monkey and the monkey swings a stick at them',
      example: 'bats attack',
      priority: 13,
      run: function* (g) {
        if (g.scene !== 'jungle' && g.scene !== 'lake') {
          g.say('Too slippery for bats here.');
          return;
        }
        yield* g.moves.toGround();
        S.active = true;
        const st = S.stick;
        const face0 = m.facing;
        st.mode = 'ground';
        st.gx = m.x + face0 * 17;
        st.gy = m.y - 1.5;
        st.ang = WIND_ANG;
        st.hand = null;
        S.bats = [mkBat(face0, 0), mkBat(-face0, 1)];
        if (g.audio) g.audio.play('flutter');
        yield* g.wait(0.9);
        if (g.audio) g.audio.play('squeak');
        m.pose = 'scared';
        g.say('Eek! Bats!');
        yield* g.tween(0.35, (u) => {
          m.y = g.GROUND - 8 * 4 * u * (1 - u);
        });
        m.y = g.GROUND;
        yield* g.wait(0.5, 'scared');
        m.facing = face0;
        yield* g.wait(0.5, 'crouch');
        if (g.audio) g.audio.play('grab');
        st.mode = 'hand';
        st.hand = () => ({ x: m.x + m.facing * 5.5, y: m.y - 3 });
        st.ang = -0.5;
        yield* g.wait(0.35, 'crouch');
        m.pose = 'stonewind';
        const holdUp = () => (g.throwHand && g.throwHand('stonewind')) || { x: m.x - m.facing * 4, y: m.y - 26 };
        st.hand = holdUp;
        yield* g.tween(0.35, (u) => {
          st.ang = -0.5 + (WIND_ANG + 0.5) * u;
          m.squash = 0.18 * u;
        });
        g.say('Come on then!');

        const plan = [[0, false], [1, true], [0, true]];
        for (const [idx, willHit] of plan) {
          const b = S.bats[idx];
          if (!b || !b.alive) continue;
          let guard = 0;
          while (b.mode !== 'circle' && guard < 3) {
            guard += g.dt;
            yield;
          }
          yield* g.wait(rr(0.6, 1.0), 'stonewind');
          m.facing = b.x >= m.x ? 1 : -1;
          startDive(b, willHit);
          while (b.mode === 'dive' && b.t < b.dur - SWING_SEC * CONTACT_U) yield;
          m.pose = 'stonethrow';
          st.hand = () => (g.throwHand && g.throwHand('stonethrow')) || { x: m.x + m.facing * 12, y: m.y - 30 };
          if (g.audio) g.audio.play('whoosh');
          let resolved = false;
          yield* g.tween(SWING_SEC, (u) => {
            st.ang = WIND_ANG + (END_ANG - WIND_ANG) * u;
            m.squash = 0.18 - 0.28 * u;
            if (!resolved && u >= CONTACT_U) {
              resolved = true;
              if (willHit && b.mode === 'dive') {
                knock(b, stickTip(st.hand(), HIT_ANG, m.facing));
                g.say('Bonk!');
              } else {
                g.say('Missed!');
              }
            }
          });
          m.squash = 0;
          yield* g.wait(0.35, 'stonethrow');
          m.pose = 'stonewind';
          st.hand = holdUp;
          yield* g.tween(0.3, (u) => {
            st.ang = END_ANG + (WIND_ANG - END_ANG) * u;
            m.squash = 0.18 * u;
          });
        }

        let waited = 0;
        while (S.bats.some((x) => x.alive) && waited < 8) {
          waited += g.dt;
          yield;
        }
        for (const b of S.bats) {
          if (b.alive && b.mode !== 'flee') {
            b.mode = 'flee';
            b.vx = (Math.sign(b.x - m.x) || 1) * 110;
            b.vy = -45;
          }
        }
        m.squash = 0;
        g.say('Ha! Ook ook!');
        st.mode = 'off';
        st.hand = null;
        for (let i = 0; i < 8; i++) g.fx.sparkle(m.x + rr(-8, 8), m.y - rr(14, 30), '#fff6a8');
        yield* g.wait(1.4, 'cheer');
        while (S.bats.some((x) => x.alive)) yield;
        S.bats = [];
        S.active = false;
        yield* g.wait(0.4, 'idle');
      },
    });
  },
});
