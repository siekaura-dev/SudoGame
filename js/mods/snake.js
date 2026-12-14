Game.mod({
  id: 'snake',
  name: 'Snake',
  init(G) {
    const m = G.monkey;
    const { R, disc, puffs, mk, rng } = G.gfx;
    const K = G.K;
    const S = { state: 'hidden', t: 0, h: 0, x: 160, y: 136, bump: 0, nextAuto: 0 };
    const ST = { active: false, t: 0, dur: 0.5, x0: 0, y0: 0, x1: 0, y1: 0 };
    const SPOTS = [124, 184, 292];
    const BODY = ['#173d14', '#2f7a28', '#4fa83a', '#7cc456'];
    const BELLY = '#d8d070';

    const [bushC, bushX] = mk(30 * K, 20 * K);
    const V = G.vec; // set only when STYLE is MODERN
    if (V) {
      bushX.setTransform(K, 0, 0, K, 0, 0);
      const br = rng(57);
      for (const [x, y, s] of [[9, 13, 4.6], [21, 13, 4.6], [15, 11, 5.6]]) V.crown(bushX, x, y, s, br, 'bright');
    } else puffs(bushX, [[8, 12, 4.4], [15, 9.5, 5.6], [22, 12, 4.4], [10.5, 15, 4], [19.5, 15, 4], [15, 14.5, 4.4]], rng(57));

    if (G.audio) {
      G.audio.define('hiss', ({ noise }) => {
        noise(0.7, 0.07, 'highpass', 3500, 6000);
      });
      G.audio.define('bonk', ({ tone, noise }) => {
        tone('square', 720, 200, 0.12, 0.1);
        tone('sine', 1400, 900, 0.18, 0.06);
        noise(0.06, 0.12, 'lowpass', 1200, 400);
      });
    }

    G.pose('scared', () => ({ hy: -3, armF: [3, 2, 1], armB: [-2, 2, 1], legF: [3, 0], legB: [-2, 0], mouth: true }));
    G.pose('crouch', () => ({ hy: 7, legF: [4, -1], legB: [-3, -1], armF: [5, 9, 0], armB: [-2, 5, 0] }));
    G.pose('stonewind', () => ({ hy: 1, legF: [3, 0], legB: [-2, 0], armF: [-3, 0, 1], armB: [-2, 2, 0] }));
    G.pose('stonethrow', () => ({ hy: -1, legF: [4, 0], legB: [-3, 0], armF: [8, -3, 1], armB: [-3, 2, 0], mouth: true }));
    G.pose('cheer', () => ({ hy: -2 - (Math.floor(G.time * 6) % 2) * 2, armF: [3, 2, 1], armB: [-2, 2, 1], mouth: true }));

    const head = () => {
      const len = 4 + 27 * S.h;
      const wob = S.state === 'dizzy' ? Math.sin(S.t * 11) * 1.6 : 0;
      return { x: S.x + Math.sin(len * 0.22 + G.time * 2) * 2 + wob, y: S.y - len };
    };

    function setState(s) {
      S.state = s;
      S.t = 0;
    }

    G.on('update', (dt) => {
      if (G.scene !== 'jungle' && S.state !== 'hidden') {
        setState('hidden');
        S.h = 0;
        ST.active = false;
      }
      S.t += dt;
      if (S.state === 'rising') {
        S.h = Math.min(1, S.t / 0.7);
        if (S.h >= 1) setState('up');
      } else if (S.state === 'up') {
        S.h = 1;
        if (S.t > 14) setState('sinking');
      } else if (S.state === 'dizzy') {
        S.h = 1 - 0.12 * Math.min(1, S.t / 0.3);
        if (S.t > 1.9) setState('sinking');
      } else if (S.state === 'sinking') {
        S.h = Math.max(0, 0.88 - S.t / 0.9);
        if (S.h <= 0) {
          setState('hidden');
          S.bump = 0;
        }
      }

      if (ST.active) {
        ST.t += dt;
        if (Math.random() < 0.4) G.fx.sparkle(stonePos().x, stonePos().y, '#c8c8c0');
        if (ST.t >= ST.dur) {
          ST.active = false;
          if (S.state === 'up' || S.state === 'rising') {
            setState('dizzy');
            S.bump = 1;
            const hp = head();
            for (let i = 0; i < 12; i++) G.fx.emit({ x: hp.x, y: hp.y - 2, vx: G.rand(-40, 40), vy: -G.rand(20, 60), g: 90, life: G.rand(0.3, 0.6), c: i % 2 ? '#fff6a8' : '#ffffff', s: 1, kind: 'spark' });
            G.shake(0.12, 0.6);
            if (G.audio) G.audio.play('bonk');
          }
        }
      }

      if (S.nextAuto === 0) S.nextAuto = G.time + G.rand(45, 90);
      if (
        G.time > S.nextAuto &&
        G.scene === 'jungle' &&
        G.wandering &&
        !G.sleeping &&
        !G.queue.length &&
        m.loc === 'ground' &&
        S.state === 'hidden' &&
        G.light.daylight > 0.4
      ) {
        S.nextAuto = G.time + G.rand(70, 150);
        const c = G.commands.find((x) => x.id === 'snake');
        if (c) G.queue.push({ c, args: { text: 'snake', match: [] } });
      }
    });

    function stonePos() {
      const u = Math.min(1, ST.t / ST.dur);
      return { u, x: ST.x0 + (ST.x1 - ST.x0) * u, y: ST.y0 + (ST.y1 - ST.y0) * u - 14 * 4 * u * (1 - u) };
    }

    function stone(ctx, x, y) {
      if (V) {
        ctx.save();
        ctx.scale(K, K);
        V.stone(ctx, x, y, 2.3, 1.9, false);
        ctx.restore();
        return;
      }
      disc(ctx, x, y, 2.4, '#2a2c30');
      disc(ctx, x - 0.2, y - 0.2, 1.8, '#9d9e9e');
      R(ctx, '#ffffff', x - 1.1, y - 1.1, 0.8, 0.8);
    }

    function drawSnake(ctx) {
      const len = 4 + 27 * S.h;
      const sway = G.time * 2;
      const wob = S.state === 'dizzy' ? Math.sin(S.t * 11) * 1.6 : 0;
      const pts = [];
      for (let s = 0; s <= len; s += 0.7) {
        const k = s / Math.max(1, len);
        pts.push([S.x + Math.sin(s * 0.22 + sway) * 2 * k + wob * k * k, S.y - s, s]);
      }
      if (V) return drawSnakeVec(ctx, pts, len);
      for (const [x, y] of pts) disc(ctx, x, y, 3, BODY[0]);
      for (const [x, y, s] of pts) {
        const band = Math.floor((len - s) / 3) % 2 === 0;
        disc(ctx, x, y, 2.3, band ? BODY[2] : BODY[1]);
        R(ctx, BELLY, x - 0.3 + (m.x > S.x ? 0.8 : -1.1), y - 0.3, 0.7, 0.7);
        R(ctx, BODY[3], x - 1.3 * (m.x > S.x ? 1 : -1), y - 0.5, 0.6, 0.6);
      }
      const hp = head();
      const dir = m.x > S.x ? 1 : -1;
      const hx = hp.x + dir * 1.2;
      const hy = hp.y - 1;
      disc(ctx, hx, hy, 4, BODY[0]);
      disc(ctx, hx, hy, 3.3, BODY[2]);
      disc(ctx, hx - dir * 0.6, hy - 0.9, 1.4, BODY[3]);
      R(ctx, BELLY, hx + dir * 1.2 - 0.6, hy + 1.2, 1.6, 0.7);
      if (S.bump) {
        disc(ctx, hx - dir * 0.4, hy - 3, 1.4, BODY[0]);
        disc(ctx, hx - dir * 0.4, hy - 3, 1, '#e89a9a');
      }
      const ex = hx + dir * 1.2;
      const ey = hy - 0.8;
      if (S.state === 'dizzy' || (S.state === 'sinking' && S.bump)) {
        const a = S.t * 10;
        for (const ox of [-0.9, 0.9]) {
          R(ctx, '#ffffff', ex + ox - 0.6, ey - 0.6, 1.2, 1.2);
          R(ctx, '#140a05', ex + ox + Math.cos(a) * 0.4 - 0.3, ey + Math.sin(a) * 0.4 - 0.3, 0.6, 0.6);
        }
        for (let i = 0; i < 3; i++) {
          const ang = G.time * 5 + (i * Math.PI * 2) / 3;
          const sx = hx + Math.cos(ang) * 5.5;
          const sy = hy - 6 + Math.sin(ang) * 1.6;
          R(ctx, '#ffe45c', sx - 0.4, sy - 1.2, 0.8, 2.4);
          R(ctx, '#ffe45c', sx - 1.2, sy - 0.4, 2.4, 0.8);
          R(ctx, '#ffffff', sx - 0.3, sy - 0.3, 0.6, 0.6);
        }
      } else {
        R(ctx, '#ffe45c', ex - 0.7, ey - 0.7, 1.4, 1.4);
        R(ctx, '#140a05', ex - 0.2 + dir * 0.2, ey - 0.7, 0.5, 1.4);
        if ((S.state === 'up' || S.state === 'rising') && Math.sin(G.time * 13) > 0.3) {
          const tx = hx + dir * 3;
          R(ctx, '#d83a3a', dir > 0 ? tx : tx - 2.4, hy + 0.6, 2.4, 0.6);
          R(ctx, '#d83a3a', dir > 0 ? tx + 2.4 : tx - 3, hy + 0.1, 0.6, 0.6);
          R(ctx, '#d83a3a', dir > 0 ? tx + 2.4 : tx - 3, hy + 1.1, 0.6, 0.6);
        }
      }
    }

    function drawSnakeVec(ctx, pts, len) {
      const dir = m.x > S.x ? 1 : -1;
      const path = () => {
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      };
      ctx.save();
      ctx.setTransform(K, 0, 0, K, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      path();
      ctx.strokeStyle = BODY[0];
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = V.lin(ctx, S.x - 3, 0, S.x + 3, 0, [[0, BODY[3]], [0.5, BODY[2]], [1, BODY[1]]]);
      ctx.lineWidth = 4.6;
      ctx.stroke();
      ctx.setLineDash([1.6, 1.8]);
      ctx.lineDashOffset = -len;
      ctx.strokeStyle = 'rgba(23,61,20,0.55)';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'butt';
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + dir * 1, y) : ctx.moveTo(x + dir * 1, y)));
      ctx.strokeStyle = BELLY;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      const hp = head();
      const hx = hp.x + dir * 1.2;
      const hy = hp.y - 1;
      V.ellipse(ctx, hx, hy, 4.6, 3.6, BODY[0]);
      const hg = ctx.createRadialGradient(hx - dir * 1, hy - 1.4, 0.3, hx, hy, 4);
      hg.addColorStop(0, BODY[3]);
      hg.addColorStop(0.6, BODY[2]);
      hg.addColorStop(1, BODY[1]);
      V.ellipse(ctx, hx, hy, 4, 3.1, hg);
      V.ellipse(ctx, hx + dir * 1.4, hy + 1.6, 2.2, 0.8, BELLY);
      if (S.bump) {
        V.ellipse(ctx, hx - dir * 0.4, hy - 3.4, 1.6, 1.4, BODY[0]);
        V.ellipse(ctx, hx - dir * 0.4, hy - 3.4, 1.2, 1, '#e89a9a');
      }
      const ex = hx + dir * 1.4;
      const ey = hy - 0.9;
      if (S.state === 'dizzy' || (S.state === 'sinking' && S.bump)) {
        const a = S.t * 10;
        for (const ox of [-1, 1]) {
          V.ellipse(ctx, ex + ox, ey, 0.9, 0.9, '#ffffff');
          V.ellipse(ctx, ex + ox + Math.cos(a) * 0.4, ey + Math.sin(a) * 0.4, 0.4, 0.4, '#140a05');
        }
        for (let i = 0; i < 3; i++) {
          const ang = G.time * 5 + (i * Math.PI * 2) / 3;
          const sx = hx + Math.cos(ang) * 5.5;
          const sy = hy - 6 + Math.sin(ang) * 1.6;
          ctx.fillStyle = '#ffe45c';
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const rr2 = k % 2 ? 0.6 : 1.5;
            const aa = (k / 10) * Math.PI * 2 + G.time * 3;
            ctx.lineTo(sx + Math.cos(aa) * rr2, sy + Math.sin(aa) * rr2);
          }
          ctx.closePath();
          ctx.fill();
        }
      } else {
        V.ellipse(ctx, ex, ey, 1, 1, '#ffe45c');
        V.ellipse(ctx, ex + dir * 0.15, ey, 0.25, 0.8, '#140a05');
        V.ellipse(ctx, ex - 0.3, ey - 0.4, 0.25, 0.25, '#ffffff');
        if ((S.state === 'up' || S.state === 'rising') && Math.sin(G.time * 13) > 0.3) {
          const tx = hx + dir * 3.8;
          ctx.strokeStyle = '#d83a3a';
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(tx, hy + 0.9);
          ctx.lineTo(tx + dir * 2.4, hy + 0.9);
          ctx.lineTo(tx + dir * 3.2, hy + 0.2);
          ctx.moveTo(tx + dir * 2.4, hy + 0.9);
          ctx.lineTo(tx + dir * 3.2, hy + 1.6);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    G.on('ground', (ctx) => {
      if (G.scene !== 'jungle') return;
      if (S.state !== 'hidden') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, G.SW, Math.round((S.y + 2) * K));
        ctx.clip();
        drawSnake(ctx);
        ctx.restore();
      }
      for (const x of SPOTS) ctx.drawImage(bushC, Math.round((x - 15) * K), Math.round((S.y - 8) * K));
    });

    G.on('front', (ctx) => {
      if (G.scene !== 'jungle') return;
      if (ST.active) {
        const p = stonePos();
        stone(ctx, p.x, p.y);
      } else if (ST.held) {
        const p = ST.held();
        stone(ctx, p.x, p.y);
      }
    });

    function pickSpot() {
      const far = SPOTS.filter((x) => Math.abs(x - m.x) > 60);
      const list = far.length ? far : SPOTS;
      return list[Math.floor(Math.random() * list.length)];
    }

    G.command({
      id: 'snake',
      aliases: [/\bsnakes?\b/, /\b(throw|chuck|toss|hurl)\b.*\b(stone|rock|pebble)\b/],
      help: 'A snake peeks out of a bush and the monkey bonks it with a stone',
      example: 'throw a stone at the snake',
      priority: 12,
      run: function* (g) {
        if (g.scene !== 'jungle') {
          g.say('No snakes here.');
          return;
        }
        yield* g.moves.toGround();
        S.x = pickSpot();
        setState('rising');
        if (g.audio) g.audio.play('hiss');
        yield* g.wait(0.5);
        m.facing = S.x > m.x ? 1 : -1;
        m.pose = 'scared';
        if (g.audio) g.audio.play('eek');
        g.say('Eek! Snake!');
        yield* g.tween(0.35, (u) => {
          m.y = g.GROUND - 8 * 4 * u * (1 - u);
        });
        m.y = g.GROUND;
        yield* g.wait(0.6, 'scared');
        const dir = S.x > m.x ? 1 : -1;
        const want = S.x - dir * 52;
        if (Math.abs(m.x - S.x) > 70) yield* g.walkTo(want);
        m.facing = S.x > m.x ? 1 : -1;
        if (S.state === 'hidden' || S.state === 'sinking') {
          return;
        }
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
        const hp = head();
        const th = g.throwHand && g.throwHand('stonethrow');
        ST.x0 = th ? th.x : m.x + m.facing * 6;
        ST.y0 = th ? th.y : m.y - 24;
        ST.x1 = hp.x;
        ST.y1 = hp.y - 1;
        ST.dur = Math.max(0.4, Math.abs(ST.x1 - ST.x0) / 110);
        ST.t = 0;
        ST.active = true;
        yield* g.tween(0.2, (u) => {
          m.squash = 0.18 - 0.28 * u;
        });
        m.squash = 0;
        while (ST.active) yield;
        g.say('Ha! Bonk!');
        yield* g.wait(1.6, 'cheer');
        while (S.state !== 'hidden') yield;
        g.say('Ook ook!');
        yield* g.wait(0.6, 'idle');
      },
    });
  },
});
