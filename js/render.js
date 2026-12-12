(function () {
  const G = window.Game;
  const m = G.monkey;
  const W = G.W;
  const H = G.H;
  const K = 2;
  const SPS = K / 1.5;
  const SW = Math.round(W * K);
  const SH = Math.round(H * K);
  const LW = W + 60;
  G.K = K;
  G.SW = SW;
  G.SH = SH;
  const L = G.light;

  function rng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const mk = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.round(w);
    c.height = Math.round(h);
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return [c, x];
  };
  const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const pack = (h) => {
    const [r, g, b] = rgb(h);
    return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

  const R = (ctx, c, x, y, w, h) => {
    const x0 = Math.round(x * K);
    const y0 = Math.round(y * K);
    ctx.fillStyle = c;
    ctx.fillRect(x0, y0, Math.max(1, Math.round((x + w) * K) - x0), Math.max(1, Math.round((y + h) * K) - y0));
  };

  function ditherGrad(ctx, dx, dy, dw, dh, cols) {
    const x0 = Math.round(dx * K);
    const y0 = Math.round(dy * K);
    const w = Math.round(dw * K);
    const h = Math.round(dh * K);
    const rc = cols.map(rgb);
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const t = (y / Math.max(1, h - 1)) * (rc.length - 1);
      const i = Math.min(rc.length - 2, Math.floor(t));
      const f = t - i;
      for (let x = 0; x < w; x++) {
        const c = f > bay(x, y) ? rc[i + 1] : rc[i];
        const k = (y * w + x) * 4;
        img.data[k] = c[0];
        img.data[k + 1] = c[1];
        img.data[k + 2] = c[2];
        img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, x0, y0);
  }
  function disc(ctx, cx, cy, r, c) {
    const X = Math.round(cx * K);
    const Y = Math.round(cy * K);
    const rr = Math.round(r * K);
    ctx.fillStyle = c;
    for (let dy = -rr; dy <= rr; dy++) {
      const w = Math.floor(Math.sqrt(rr * rr - dy * dy + rr * 0.4));
      ctx.fillRect(X - w, Y + dy, 2 * w + 1, 1);
    }
  }
  const LEAF = ['#0e4a2b', '#17723b', '#2a9a45', '#5cc85f', '#a6e27f'];
  function foliage(ctx, cx, cy, r, blobs, rnd, pal) {
    pal = pal || LEAF;
    for (const [dx, dy] of blobs) disc(ctx, cx + dx + 1, cy + dy + 2, r, pal[0]);
    for (const [dx, dy] of blobs) disc(ctx, cx + dx, cy + dy, r - 1, pal[1]);
    for (const [dx, dy] of blobs) disc(ctx, cx + dx - 1, cy + dy - 2, Math.max(2, r - 4), pal[2]);
    for (const [dx, dy] of blobs) disc(ctx, cx + dx - 2, cy + dy - 3, Math.max(2, r - 7), pal[3]);
    for (const [dx, dy] of blobs) {
      for (let i = 0; i < r * 3; i++) {
        const a = rnd() * Math.PI * 2;
        const d = rnd() * r * 0.85;
        const x = cx + dx + Math.cos(a) * d;
        const y = cy + dy + Math.sin(a) * d;
        const hi = y < cy + dy - r * 0.2;
        R(ctx, hi ? pal[4] : pal[0], x, y, 1.4, 0.8);
      }
    }
  }
  function frond(ctx, x0, y0, ang, len, dark, light) {
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    for (let t = 0; t < len; t += 0.7) {
      const x = x0 + dx * t;
      const y = y0 + dy * t + (t * t) / (len * 1.3);
      R(ctx, dark, x, y, 1.6, 1.6);
      if (Math.floor(t / 0.7) % 2 === 0 && t > 3) {
        const k = Math.max(1, (len - t) * 0.35);
        R(ctx, light, x, y + 1.5, 0.8, k);
        R(ctx, dark, x + 1, y - 1, 0.8, 0.8);
      }
    }
  }

  const sprites = (G.sprites = {});
  const PAL = {
    d: '#4a2a14', D: '#38200f', m: '#7e4d26', l: '#a96b3a', b: '#e2ac78', B: '#f5d6a3',
    w: '#ffffff', k: '#140a05', p: '#c85a5a', y: '#ffd93a', Y: '#d9a21a', g: '#7a5a10',
  };
  const PX = {};
  for (const k in PAL) PX[k] = pack(PAL[k]);
  G.palette = PAL;
  G.sprite = (name, rows) => {
    sprites[name] = { w: rows[0].length, h: rows.length, rows };
  };
  const flipV = (s) => ({ w: s.w, h: s.h, rows: s.rows.slice().reverse() });
  const shade = (s) => ({ w: s.w, h: s.h, rows: s.rows.map((r) => r.replace(/l/g, 'm').replace(/m/g, 'D').replace(/b/g, 'd').replace(/B/g, 'd')) });

  G.sprite('head', [
    '.....dddddddd.....', '...dmmmmmmmmmmd...', '..dmllllmmmmmmmd..', '.dmmlllmmmmmmbbmd.',
    '.dmmmmmmmmbbbbbbmd', 'dmmmmmmmmbddddbbbd', 'dmmmmmmmmbbwkbbbbd', 'dmmmmmmmmbbwkbbbbd',
    'dmmmmmmmbbbbBBBBBd', '.dmmmmmmbbbBBBBkBd', '..dmmmmmbbBpppppBd', '..dmmmmmbbBBBBBBd.',
    '...dmmmmbbbBBBBd..', '....dmmmbbbbbdd...', '.....ddmmmmmdd....', '.......dddddd.....',
  ]);
  G.sprite('headBlink', [
    '.....dddddddd.....', '...dmmmmmmmmmmd...', '..dmllllmmmmmmmd..', '.dmmlllmmmmmmbbmd.',
    '.dmmmmmmmmbbbbbbmd', 'dmmmmmmmmbddddbbbd', 'dmmmmmmmmbbbbbbbbd', 'dmmmmmmmmbbddbbbbd',
    'dmmmmmmmbbbbBBBBBd', '.dmmmmmmbbbBBBBkBd', '..dmmmmmbbBpppppBd', '..dmmmmmbbBBBBBBd.',
    '...dmmmmbbbBBBBd..', '....dmmmbbbbbdd...', '.....ddmmmmmdd....', '.......dddddd.....',
  ]);
  G.sprite('headOpen', [
    '.....dddddddd.....', '...dmmmmmmmmmmd...', '..dmllllmmmmmmmd..', '.dmmlllmmmmmmbbmd.',
    '.dmmmmmmmmbbbbbbmd', 'dmmmmmmmmbddddbbbd', 'dmmmmmmmmbbwkbbbbd', 'dmmmmmmmmbbwkbbbbd',
    'dmmmmmmmbbbbBBBBBd', '.dmmmmmmbbbBBBBkBd', '..dmmmmmbbBkkkkkBd', '..dmmmmmbbBpppppBd.',
    '...dmmmmbbbBBBBd..', '....dmmmbbbbbdd...', '.....ddmmmmmdd....', '.......dddddd.....',
  ]);
  G.sprite('ear', ['.dmmd.', 'dmbbmd', 'dmbbmd', 'dmbbmd', '.dmmd.', '..dd..']);
  G.sprite('torso', [
    '....dmmmmmd....', '..dllmmmmmmmd..', '.dlllmmmmmmmd..', 'dllmmmmmmbbbbmd', 'dlmmmmmmbbBBbmd',
    'dmmmmmmbbBBBBbd', 'dmmmmmmbBBBBBbd', 'dmmmmmmbBBBBBbd', 'dmmmmmmbbBBBBbd', '.dmmmmmmbbbbbd.',
    '.dmmmmmmmmmmmd.', '..dmmmmmmmmmd..', '...ddddddddd...',
  ]);
  G.sprite('arm', ['lmmd', 'lmmd', 'lmmd', 'lmmd', 'mmmd', 'mmmd', 'mmmd', 'mmmd', 'mmmd', 'bbbd', 'bbbd', 'bBbb', 'b.b.']);
  G.sprite('leg', ['lmmd..', 'lmmd..', 'mmmd..', 'mmmd..', 'mmmd..', 'mmmmd.', 'mmbbbd', 'bbbbbb', 'bbbbbb']);
  G.sprite('banana', ['....gg', '...yyY', '..yyyY', '..yyYY', '.yyyY.', '.yyyY.', 'yyyY..', 'yyyY..', 'yyY...', 'gg....']);
  sprites.armUp = flipV(sprites.arm);
  sprites.armBack = shade(sprites.arm);
  sprites.armUpBack = shade(sprites.armUp);
  sprites.legBack = shade(sprites.leg);

  const BW = 84;
  const BH = 96;
  const OX = 42;
  const OY = 64;
  const AY = 20;
  const DW = Math.ceil(BW * SPS);
  const DH = Math.ceil(BH * SPS);
  const DOX = Math.round(OX * SPS);
  const DOY = Math.round(OY * SPS);
  const DAY = Math.round(AY * SPS);
  const [mc, mx] = mk(DW, DH);
  const mimg = mx.createImageData(DW, DH);
  const mbuf = new Uint32Array(mimg.data.buffer);
  const OUT = pack('#1a0d08');

  function put(buf, spr, x, y, ox, oy) {
    for (let j = 0; j < spr.h; j++) {
      const row = spr.rows[j];
      for (let i = 0; i < spr.w; i++) {
        const v = PX[row[i]];
        if (!v) continue;
        const px = ox + x + i;
        const py = oy + y + j;
        if (px >= 0 && px < BW && py >= 0 && py < BH) buf[py * BW + px] = v;
      }
    }
  }

  const TAIL = [[-9, -14], [-11, -14], [-13, -15], [-15, -17], [-16, -20], [-16, -23], [-15, -26], [-14, -29], [-12, -31], [-10, -31], [-9, -29]];
  const TAILPX = { w: 3, h: 3, rows: ['mdd', 'ddd', 'ddd'] };
  let vxf = 0;
  let vy = 0;

  function compose(o) {
    const buf = new Uint32Array(BW * BH);
    const S = sprites;
    const P = (s, x, y) => put(buf, s, x, y, OX, OY);
    const lb = o.legB || [0, 0];
    const lf = o.legF || [0, 0];
    const ab = o.armB || [0, 0, 0];
    const af = o.armF || [0, 0, 0];
    const hy = o.hy || 0;
    if (!o.noTail) {
      TAIL.forEach(([x, y], i) => {
        const dx = G.clamp(-vxf * 0.012 * i, -7, 7) + Math.sin(G.time * 3 - i * 0.6) * i * 0.14;
        const dy = G.clamp(-vy * 0.01 * i, -7, 7);
        P(TAILPX, Math.round(x + dx), Math.round(y + dy));
      });
    }
    P(S.legBack, -6 + lb[0], -9 + lb[1]);
    P(ab[2] ? S.armUpBack : S.armBack, -10 + ab[0], (ab[2] ? -33 : -21) + ab[1]);
    P(S.torso, -7, -22);
    P(S.leg, 1 + lf[0], -9 + lf[1]);
    let head = S.head;
    if (o.mouth) head = S.headOpen;
    else if (o.eyesClosed || G.time % 4.3 < 0.14) head = S.headBlink;
    const ear = Math.floor(G.time * 0.9) % 11 === 0 && G.time % 1.1 < 0.12 ? 1 : 0;
    P(S.ear, -8 + ear, -33 + hy);
    P(head, -5, -36 + hy);
    P(af[2] ? S.armUp : S.arm, 6 + af[0], (af[2] ? -33 : -21) + af[1]);
    if (o.sprites) for (const [n, x, y] of o.sprites) P(S[n], x, y);
    return buf;
  }

  function mirrorHang(src) {
    const dst = new Uint32Array(BW * BH);
    const sw = Math.sin(G.time * 2.2);
    for (let r = 0; r < BH; r++) {
      const r2 = 80 - r;
      if (r2 < 0 || r2 >= BH) continue;
      const sh = Math.round(sw * (r2 - AY) * 0.05);
      for (let c = 0; c < BW; c++) {
        const v = src[r * BW + c];
        const c2 = c + sh;
        if (v && c2 >= 0 && c2 < BW) dst[r2 * BW + c2] = v;
      }
    }
    for (let r = AY - 5; r <= AY + 10; r++) {
      const sh = Math.round(sw * (r - AY) * 0.05);
      const c0 = r < AY ? OX - 3 : OX - 1;
      const c1 = r < AY ? OX + 2 : OX + 1;
      for (let c = c0; c <= c1; c++) dst[r * BW + c + sh] = r >= AY && (c === c0 || r % 3 === 0) ? PX.m : PX.d;
    }
    return dst;
  }

  function upscale(srcBuf, so, d0) {
    const dst = new Uint32Array(DW * DH);
    for (let y = 0; y < DH; y++) {
      const sy = Math.floor((y - d0) / SPS) + so;
      if (sy < 0 || sy >= BH) continue;
      for (let x = 0; x < DW; x++) {
        const sx = Math.floor((x - DOX) / SPS) + OX;
        if (sx < 0 || sx >= BW) continue;
        dst[y * DW + x] = srcBuf[sy * BW + sx];
      }
    }
    return dst;
  }

  function outline(buf) {
    const out = new Uint32Array(buf);
    for (let y = 0; y < DH; y++) {
      for (let x = 0; x < DW; x++) {
        const i = y * DW + x;
        if (buf[i]) continue;
        if ((x > 0 && buf[i - 1]) || (x < DW - 1 && buf[i + 1]) || (y > 0 && buf[i - DW]) || (y < DH - 1 && buf[i + DW])) out[i] = OUT;
      }
    }
    return out;
  }

  function mixPx(v, rgbc, a) {
    const r = v & 255;
    const g = (v >> 8) & 255;
    const b = (v >> 16) & 255;
    return ((255 << 24) | (Math.round(lerp(b, rgbc[2], a)) << 16) | (Math.round(lerp(g, rgbc[1], a)) << 8) | Math.round(lerp(r, rgbc[0], a))) >>> 0;
  }
  function rimLight(img, hang) {
    const strength = Math.max(L.daylight * 0.75, L.night * 0.35);
    if (strength < 0.08) return;
    const col = L.daylight > 0.25 ? [255, 232, 160] : [150, 175, 255];
    const dxs = L.dir * m.facing;
    const top = !hang && L.daylight > 0.25 && L.sun.e > 0.35;
    for (let y = 1; y < DH - 1; y++) {
      for (let x = 1; x < DW - 1; x++) {
        const i = y * DW + x;
        const v = img[i];
        if (!v || v === OUT) continue;
        if (img[i + dxs] === OUT || (top && img[i - DW] === OUT)) img[i] = mixPx(v, col, strength * 0.65);
      }
    }
  }

  const wave = (r, a) => Math.floor(Math.max(0, G.time) * r) % a;
  G.pose('idle', () => ({ hy: wave(2.2, 2) }));
  G.pose('scratch', () => ({ hy: 1, armF: [2 + wave(9, 2) * 2, 4, 1], mouth: wave(3, 2) === 0 }));
  G.pose('walk', () => {
    const f = wave(10, 6);
    const Lg = [[2, 0], [0, 0], [-2, 0], [-1, -3], [1, -3], [3, -1]];
    const lf = Lg[f];
    const lb = Lg[(f + 3) % 6];
    return { legF: lf, legB: lb, armF: [-Math.round(lf[0] * 0.8), 0, 0], armB: [-Math.round(lb[0] * 0.8), 0, 0], dy: f % 3 === 1 ? 1 : 0, hy: f % 3 === 1 ? 1 : 0 };
  });
  G.pose('climb', () => {
    const f = wave(6, 2);
    return { legF: [3, f ? -6 : 0], legB: [2, f ? 0 : -6], armF: [3, f ? -3 : 2, 1], armB: [3, f ? 2 : -3, 1], hy: 2 };
  });
  G.pose('crouch', () => ({ hy: 3, legF: [0, 0], legB: [0, 0], armF: [-2, 2, 0], armB: [-2, 2, 0] }));
  G.pose('jump', () => ({ legF: [3, -6], legB: [0, -6], armF: [2, 0, 1], armB: [-2, 0, 1], mouth: true }));
  G.pose('flip', () => ({ legF: [3, -9], legB: [0, -9], armF: [-3, 2, 0], armB: [-3, 2, 0], hy: 5 }));
  G.pose('reach', () => ({ legF: [2, -4], legB: [0, -4], armF: [1, 0, 1], armB: [-1, 0, 1], mouth: true }));
  G.pose('hang', () => {
    const s = Math.round(Math.sin(G.time * 2.2));
    return { hang: true, noTail: true, armF: [s, 0, 1], armB: [-s, 0, 1], legF: [0, -2], legB: [0, -2], mouth: true };
  });
  G.pose('wave', () => ({ armF: [2, wave(7, 2) ? -2 : 2, 1], mouth: true }));
  G.pose('dance', () => {
    const f = wave(6, 2);
    return { dy: f ? -3 : 0, hy: f ? -1 : 1, armF: [1, f ? -3 : 2, 1], armB: [-1, f ? 2 : -3, 1], legF: [f ? 3 : 0, 0], legB: [f ? 0 : -3, 0], mouth: true };
  });
  G.pose('eat', () => ({ hy: wave(5, 2), armF: [4, 5, 1], sprites: [['banana', 11, -37]], mouth: wave(5, 2) === 1 }));

  G.drawMonkey = function (ctx) {
    const o = (G.poses[m.pose] || G.poses.idle)(m, G.time) || {};
    let buf = compose(o);
    let so = OY;
    let d0 = DOY;
    if (o.hang) {
      buf = mirrorHang(buf);
      so = AY;
      d0 = DAY;
    }
    buf = upscale(buf, so, d0);
    const img = outline(buf);
    rimLight(img, o.hang);
    mbuf.set(img);
    mx.putImageData(mimg, 0, 0);

    const ds = 1 - 0.28 * m.depth;
    if ((m.loc === 'ground' || m.loc === 'beach') && !o.hang) {
      const fl = G.floorY();
      const air = fl - m.y;
      const sw = Math.max(5, Math.round((16 - Math.floor(air / 3)) * ds));
      const off = -L.dir * L.shadowLen * 3 * ds;
      ctx.fillStyle = 'rgba(10,10,30,' + (0.12 + 0.2 * L.daylight).toFixed(2) + ')';
      R(ctx, ctx.fillStyle, m.x - sw / 2 + off, fl, sw, 1);
      R(ctx, ctx.fillStyle, m.x - sw / 2 + 2 + off * 1.3, fl + 1, sw - 4, 1);
    }

    const sq = m.squash || 0;
    ctx.save();
    ctx.translate(Math.round(m.x * K) + (m.facing < 0 ? 1 : 0), Math.round(m.y * K) + Math.round((o.dy || 0) * SPS));
    ctx.scale(m.facing * (1 + sq * 0.5) * ds, (1 - sq) * ds);
    if (!o.hang && m.rot) {
      const step = Math.PI / 6;
      ctx.translate(0, -18 * SPS);
      ctx.rotate(Math.round(m.rot / step) * step);
      ctx.translate(0, 18 * SPS);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(mc, -DOX, -d0);
    ctx.restore();
  };

  const [skyD, sdx] = mk(SW, SH);
  const [skyS, ssx] = mk(SW, SH);
  const [skyN, snx] = mk(SW, SH);
  const [glowC, glx] = mk(SW, SH);
  const [mtnC, mtx] = mk(LW * K, SH);
  const [farC, fcx] = mk(LW * K, SH);
  const [midC, mdx] = mk(LW * K, SH);
  const [sceneC, bx] = mk(SW, SH);
  const [foreC, fx] = mk(LW * K, SH);
  const [beachC, bcx] = mk(LW * K, SH);
  const [mistC, mscx] = mk(LW * K, 60 * K);
  const [worldC, wx] = mk(SW, SH);
  const [tmpC, tmx] = mk(SW, SH);

  ditherGrad(sdx, 0, 0, W, H, ['#2c80cc', '#4aa3e3', '#6dbdee', '#97d6f4', '#c3ebf4', '#f6f0c0', '#f6f0c0']);
  ditherGrad(ssx, 0, 0, W, H, ['#2a1f5c', '#5a2f86', '#a24590', '#e2587a', '#f58a5a', '#ffbf6e', '#ffd98a', '#ffd98a']);
  ditherGrad(snx, 0, 0, W, H, ['#050b2a', '#0a1646', '#10215c', '#18306e', '#223f7c', '#2d4d88', '#2d4d88']);

  (function () {
    const img = glx.createImageData(SW, SH);
    for (let y = 0; y < SH; y++) {
      const t = Math.min(1, y / (140 * K));
      const dens = Math.pow(t, 2.3) * 0.95;
      for (let x = 0; x < SW; x++) {
        if (bay(x, y) < dens) {
          const k = (y * SW + x) * 4;
          const c = t > 0.8 ? [255, 190, 110] : [255, 130, 90];
          img.data[k] = c[0];
          img.data[k + 1] = c[1];
          img.data[k + 2] = c[2];
          img.data[k + 3] = 255;
        }
      }
    }
    glx.putImageData(img, 0, 0);
  })();

  const stars = (function () {
    const r = rng(99);
    return Array.from({ length: 90 }, () => ({ x: r() * W, y: r() * 64, b: r() < 0.2, p: r() * 6 }));
  })();

  (function () {
    const ridge = (x) => 74 + 16 * Math.abs(Math.sin(x * 0.021 + 0.6)) + 6 * Math.sin(x * 0.07 + 1) + 3 * Math.sin(x * 0.19);
    let prev = ridge(0);
    for (let x = 0; x < LW; x += 0.5) {
      const top = ridge(x);
      for (let y = Math.floor(top); y < 140; y += 0.5) {
        const t = (y - 70) / 70;
        const hazy = t > bay(Math.floor(x * K), Math.floor(y * K)) * 1.2;
        let c = hazy ? '#9ec6dc' : '#6f9fc4';
        if (y - top < 2 && top < prev) c = '#a8cde6';
        else if (y - top < 3 && top >= prev) c = '#5b88b0';
        R(mtx, c, x, y, 0.5, 0.5);
      }
      prev = top;
    }
  })();

  const WFX = 318;
  (function () {
    const r = rng(3);
    for (let x = 0; x < LW; x += 0.5) {
      const top = 98 + 7 * Math.sin(x * 0.09) + 5 * Math.sin(x * 0.23 + 2);
      for (let y = Math.floor(top); y < 126; y += 0.5) {
        const t = (y - top) / (126 - top);
        const c = y - top < 2 ? '#56ad8f' : t > bay(Math.floor(x * K), Math.floor(y * K)) * 1.1 ? '#256e5a' : '#3a8c76';
        R(fcx, c, x, y, 0.5, 0.5);
      }
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * LW;
      if (Math.abs(x - WFX) < 24) continue;
      disc(fcx, x, 100 + r() * 10, 6 + Math.floor(r() * 3), '#3a8c76');
      disc(fcx, x - 1, 98 + r() * 10, 4, '#56ad8f');
    }
    fcx.clearRect(Math.round((WFX - 18) * K), Math.round(70 * K), Math.round(36 * K), Math.round(56 * K));
    for (let x = WFX - 17; x <= WFX + 17; x += 0.5) {
      const top = 80 + 5 * Math.abs(Math.sin(x * 0.4)) + (Math.abs(x - WFX) > 12 ? (Math.abs(x - WFX) - 12) * 1.4 : 0);
      for (let y = Math.floor(top); y < 126; y += 0.5) {
        const tt = (x - (WFX - 17)) / 34 + (r() - 0.5) * 0.15;
        const v = tt + (y - top) / 90;
        let c = v < 0.3 ? '#a7b6bf' : v < 0.55 ? '#7d8a94' : v < 0.8 ? '#5e6b76' : '#46515c';
        if (r() < 0.04) c = '#34404a';
        R(fcx, c, x, y, 0.5, 0.5);
      }
    }
    foliage(fcx, WFX - 14, 86, 5, [[0, 0], [-3, 3]], r);
    foliage(fcx, WFX + 14, 86, 5, [[0, 0], [3, 3]], r);
    ditherGrad(fcx, 0, 124, LW, 16, ['#7ccbe0', '#4f9fc8', '#3b84b4']);
    R(fcx, '#2d6e63', 0, 123, LW, 1);
    for (let x = 0; x < LW; x += 1) if (r() < 0.12) R(fcx, '#2d6e63', x, 124 + Math.floor(r() * 3), 2, 1);
  })();


  const BX0 = 64;
  const BX1 = 194;
  const HZ = 104;
  const SHORE = 123;
  (function () {
    const r = rng(33);
    for (const c of [mtx, fcx]) c.clearRect(Math.round((BX0 - 6) * K), Math.round(60 * K), Math.round((BX1 - BX0 + 12) * K), Math.round(80 * K));
    ditherGrad(bcx, BX0, HZ, BX1 - BX0, SHORE - HZ, ['#c8eef8', '#86d6f0', '#52b8e8', '#3199d6', '#3aaed6', '#7fd6d8']);
    R(bcx, '#e4f7fc', BX0, HZ, BX1 - BX0, 1);
    ditherGrad(bcx, BX0, SHORE, BX1 - BX0, 14, ['#c9ae72', '#ecd9a0', '#f4e6b4', '#e8d198']);
    R(bcx, '#b99d64', BX0, SHORE, BX1 - BX0, 2);
    for (let i = 0; i < 160; i++) R(bcx, r() < 0.5 ? '#cdb078' : '#fff4cc', BX0 + r() * (BX1 - BX0), SHORE + 2 + r() * 11, 1, 0.8);
    for (const [sx, sy] of [[96, 130], [140, 127], [118, 132]]) {
      R(bcx, '#e86a3a', sx, sy, 3, 1);
      R(bcx, '#e86a3a', sx + 1, sy - 1, 1, 3);
      R(bcx, '#f59a6a', sx + 1, sy, 1, 1);
    }
    R(bcx, '#f4b6c0', 160, 129, 2, 1.4);
    R(bcx, '#ffffff', 160, 129, 1, 0.8);
    R(bcx, '#6a4a2a', 168, 130, 16, 3);
    R(bcx, '#8a6a42', 168, 130, 16, 1);
    R(bcx, '#4a3320', 168, 132, 16, 1);
    for (let y = 134; y > 100; y -= 0.5) {
      const bend = Math.sin((134 - y) * 0.05) * 4;
      R(bcx, Math.floor(y) % 3 ? '#7a5a36' : '#5f4429', 186 + bend, y, 3, 0.5);
    }
    for (const a of [-2.9, -2.3, -1.7, -1.0, -0.3, 0.2, 2.8]) frond(bcx, 190, 100, a, 18, '#1b8744', '#33ad4f');
    R(bcx, '#6a4a2a', 189, 102, 2, 2);
    R(bcx, '#6a4a2a', 192, 102, 2, 2);
    foliage(bcx, BX0 + 1, 114, 9, [[0, 0], [-2, 8], [3, -5]], r);
    foliage(bcx, BX1 + 1, 118, 9, [[0, 0], [2, 8]], r);
    for (let x = BX0; x < BX1; x += 2.5) {
      const h = 2 + Math.floor(r() * 4);
      R(bcx, r() < 0.5 ? '#5cc85f' : '#2fa44a', x, 136 - h, 1, h);
    }
  })();

  function drawBeach(ctx, o, od) {
    ctx.drawImage(beachC, o, 0);
    const t = G.time;
    for (let i = 0; i < 5; i++) {
      const y = 108 + i * 3.6;
      const ph = t * 0.6 + i;
      for (let x = BX0 + 2; x < BX1; x += 8) {
        const xx = x + Math.sin(ph + x * 0.2) * 2 + ((t * (2 + i * 0.6)) % 8);
        R(ctx, i < 2 ? '#d9f2fa' : '#eefafd', xx + od, y, 3 + ((x * 7 + i * 13) % 4), 1);
      }
    }
    const fy = SHORE - 1 + Math.sin(t * 1.1) * 1.3;
    for (let x = BX0; x < BX1; x += 2) {
      if (Math.sin(x * 0.45 + t * 2) > -0.3) R(ctx, '#ffffff', x + od, fy, 2, 1);
      if (Math.sin(x * 0.3 - t * 1.4) > 0.1) R(ctx, '#d8f0f8', x + od, fy - 2.5, 2, 1);
    }
    const n = Math.floor(t * 5);
    for (let i = 0; i < 12; i++) {
      const h = Math.sin((n + i * 11) * 78.233) * 43758.5453;
      const f = h - Math.floor(h);
      if (f < 0.5) continue;
      R(ctx, '#ffffff', BX0 + (f * 977 % 1) * (BX1 - BX0) + od, HZ + 2 + (f * 131 % 1) * 16, 1.5, 0.8);
    }
    const bx0 = BX0 + ((t * 1.6) % (BX1 - BX0 - 12));
    R(ctx, '#6a4a30', bx0 + od, HZ + 4, 7, 1);
    R(ctx, '#ffffff', bx0 + 3 + od, HZ - 1, 1, 5);
    R(ctx, '#ffffff', bx0 + 4 + od, HZ + 1, 2, 3);
    R(ctx, '#f0f0f0', bx0 + 1 + od, HZ + 2, 2, 2);
  }

  (function () {
    const r = rng(11);
    for (const tx of [10, 52, 201, 262, 318, 350]) {
      const top = 56 + Math.floor(r() * 20);
      R(mdx, '#4a3322', tx - 2, top, 5, 140 - top);
      R(mdx, '#35241a', tx + 1, top, 2, 140 - top);
      R(mdx, '#6a4a30', tx - 2, top, 1, 140 - top);
      foliage(mdx, tx, top, 11, [[-10, 6], [0, -5], [10, 6], [0, 9], [-5, 0], [6, 0]], r, ['#0f5a36', '#1b8744', '#33ad4f', '#69d06a', '#b4eb86']);
    }
    for (const px of [30, 232, 292]) {
      const top = 70 + Math.floor(r() * 10);
      for (let y = top; y < 140; y += 0.5) R(mdx, Math.floor(y) % 4 < 2 ? '#7a5a36' : '#5f4429', px + Math.sin(y * 0.05) * 2, y, 3, 0.5);
      for (const a of [-2.8, -2.2, -1.6, -0.9, -0.3, 0.2, 2.9]) frond(mdx, px + 1, top, a, 16, '#1b8744', '#33ad4f');
    }
    for (let x = -4; x < LW; x += 14 + Math.floor(r() * 10)) {
      if (x > 58 && x < 198) continue;
      foliage(mdx, x, 132, 7, [[-5, 1], [4, 0], [0, -3]], r);
    }
  })();

  (function () {
    const r = rng(7);
    const T = G.TREE;
    ditherGrad(bx, 0, 133, W, 15, ['#3fae4b', '#2b9140', '#23773a']);
    R(bx, '#7bdc6a', 0, 133, W, 1);
    for (let x = 0; x < W; x += 0.7) {
      const h = 1 + Math.floor(r() * 4);
      R(bx, r() < 0.5 ? '#7bdc6a' : '#5cc85f', x, 133 - h, 0.7, h);
    }
    ditherGrad(bx, 0, 146, W, 34, ['#a47a46', '#8a6236', '#6e4a28', '#5a3b20']);
    R(bx, '#c49a5e', 0, 146, W, 1);
    for (let i = 0; i < 360; i++) {
      R(bx, r() < 0.5 ? '#4e331b' : '#b88f58', r() * W, 148 + r() * 32, 1 + r() * 1.5, 0.7);
    }
    for (let i = 0; i < 9; i++) {
      const x = r() * W;
      const y = 156 + r() * 20;
      R(bx, '#3b2a1c', x, y + 2, 5, 1);
      R(bx, '#8d8478', x, y, 5, 2);
      R(bx, '#b9b0a2', x, y, 3, 1);
      R(bx, '#a49b8d', x + 3, y + 1, 2, 1);
    }
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(r() * W);
      const col = ['#ff5a5a', '#ffe45c', '#ffffff', '#ff9ad2'][Math.floor(r() * 4)];
      R(bx, '#2a8a3c', x, 130, 1, 4);
      R(bx, col, x - 1, 128, 3, 1);
      R(bx, col, x, 127, 1, 3);
      R(bx, '#ffd93a', x, 128, 1, 1);
    }
    for (let y = 134; y < 152; y += 0.5) {
      for (let x = 205; x < 296; x += 0.5) {
        const d = Math.abs(x - 250) / 45 + Math.abs(y - 143) / 14;
        if (d < 1 && (1 - d) * 0.6 > bay(Math.floor(x * K), Math.floor(y * K))) R(bx, 'rgba(8,24,30,0.32)', x, y, 0.5, 0.5);
      }
    }
    for (let t = 0; t <= 1; t += 0.02) {
      const x = 122 + (97 - 122) * t;
      const y = 148 + (131 - 148) * t;
      const half = 9 + (5 - 9) * t;
      R(bx, '#9b7545', x - half, y, half * 2, 1.6);
      R(bx, '#b88f58', x - half * 0.4, y, half * 0.8, 1.6);
      R(bx, '#5cc85f', x - half - 1, y, 1, 1);
      R(bx, '#5cc85f', x + half, y, 1, 1);
    }
    const tx = T.x - T.w / 2;
    for (let y = 36; y < 150; y += 0.5) {
      const flare = y > 134 ? (y - 134) * 0.35 : 0;
      R(bx, '#7a4a22', tx - flare, y, T.w + flare * 2, 0.5);
      R(bx, '#a06a36', tx - flare, y, 2, 0.5);
      R(bx, '#563214', tx + T.w + flare - 3, y, 3, 0.5);
    }
    for (let i = 0; i < 130; i++) {
      R(bx, r() < 0.6 ? '#563214' : '#a06a36', tx + 2 + r() * (T.w - 4), 38 + r() * 108, 0.8, 2 + r() * 3);
    }
    for (let i = 0; i < 7; i++) R(bx, '#3d8a3e', tx + r() * 3, 90 + i * 8 + r() * 4, 2, 3);
    R(bx, '#3a210c', T.x - 1, 106, 3, 4);
    R(bx, '#563214', T.x, 107, 2, 2);
    for (const rx of [-9, 11]) {
      for (let i = 0; i < 8; i++) R(bx, i < 4 ? '#7a4a22' : '#563214', T.x + rx + (rx < 0 ? -i * 0.6 : i * 0.6), 146 + i * 0.4, 3, 1.4);
    }
    ditherGrad(bx, 205, T.branchY, tx - 205 + 3, 6, ['#a06a36', '#7a4a22', '#563214']);
    for (let x = 206; x < tx; x += 5 + Math.floor(r() * 4)) R(bx, '#3a210c', x, T.branchY + 1 + Math.floor(r() * 3), 1, 2);
    R(bx, '#563214', 212, T.branchY - 3, 2, 3);
    R(bx, '#563214', 224, T.branchY + 6, 2, 4);
    foliage(bx, 203, 76, 6, [[0, 0], [-4, 6], [3, -5]], r);
    foliage(bx, 225, 85, 4, [[0, 0]], r);
    foliage(bx, T.x, 36, 15, [[-24, 8], [-10, -4], [8, -8], [24, 6], [-8, 14], [12, 14], [32, 14], [-28, 18]], r);
  })();

  (function () {
    const r = rng(21);
    for (const [cx, cy, s] of [[6, 176, 1], [LW - 8, 174, 1], [100, 182, 0.8], [210, 184, 0.8]]) {
      for (let i = 0; i < 4; i++) frond(fx, cx, cy, -1.2 + i * 0.7 + (s < 1 ? 0.2 : 0), 20 * s, '#0e4a2b', '#2a9a45');
    }
    foliage(fx, 6, 178, 8, [[-4, 2], [5, -2]], r);
    foliage(fx, LW - 10, 178, 8, [[-4, 2], [5, -2]], r);
  })();

  (function () {
    const mw = Math.round(LW * K);
    const mh = Math.round(60 * K);
    const img = mscx.createImageData(mw, mh);
    const TAU = Math.PI * 2;
    for (let y = 0; y < mh; y++) {
      const fade = Math.sin((y / mh) * Math.PI);
      for (let x = 0; x < mw; x++) {
        const u = x / mw;
        const v = Math.sin(u * TAU * 2 + y * 0.09) + Math.sin(u * TAU * 3 - y * 0.06 + 1.7) + 0.5 * Math.sin(u * TAU * 5 + y * 0.15);
        const n = (v + 2.5) / 5;
        if ((n - 0.45) * 3 * fade > bay(x, y)) {
          const k = (y * mw + x) * 4;
          img.data[k] = 235;
          img.data[k + 1] = 246;
          img.data[k + 2] = 242;
          img.data[k + 3] = 255;
        }
      }
    }
    mscx.putImageData(img, 0, 0);
  })();

  const tintCol = () => 'rgb(' + L.tint.map((v) => Math.round(v)).join(',') + ')';
  const cloudCol = () => 'rgb(' + L.tint.map((v) => Math.round(lerp(v, 255, 0.3))).join(',') + ')';

  const clouds = [
    { x: 30, y: 18, w: 34, s: 3 }, { x: 150, y: 36, w: 42, s: 2 }, { x: 250, y: 12, w: 28, s: 4 }, { x: 100, y: 58, w: 24, s: 1.5 },
  ];
  function drawClouds(ctx) {
    const c0 = cloudCol();
    const c1 = 'rgba(' + L.tint.map((v) => Math.round(v * 0.82)).join(',') + ',1)';
    for (const c of clouds) {
      c.x += c.s * G.dt;
      if (c.x > W + 10) c.x = -c.w - 4;
      const x = c.x;
      const y = c.y;
      R(ctx, c0, x + 6, y, c.w - 14, 3);
      R(ctx, c0, x + 2, y + 3, c.w - 4, 4);
      R(ctx, c0, x + 10, y - 2, 10, 3);
      R(ctx, c1, x + 1, y + 7, c.w - 2, 2);
      R(ctx, c1, x + 5, y + 9, c.w - 10, 1);
    }
  }

  const birds = [{ x: 40, y: 30, v: 18, p: 0 }, { x: 220, y: 22, v: 14, p: 2 }];
  G.birds = birds;
  function drawBirds(ctx) {
    if (L.daylight < 0.3) return;
    for (const b of birds) {
      b.x += b.v * G.dt;
      if (b.x > W + 6) b.x = -6;
      const y = b.y + Math.sin(G.time * 1.3 + b.p) * 4;
      const up = Math.floor(G.time * 4 + b.p) % 2;
      const pts = up ? [[-2, -1], [-1, 0], [0, 0], [1, 0], [2, -1]] : [[-2, 0], [-1, -1], [0, 0], [1, -1], [2, 0]];
      for (const [dx, dy] of pts) R(ctx, '#2b2b3a', b.x + dx, y + dy, 1, 1);
    }
  }

  function drawSky(ctx) {
    const w = L.w;
    ctx.globalAlpha = 1;
    ctx.drawImage(skyN, 0, 0);
    if (w[2] < 1) {
      ctx.globalAlpha = 1 - w[2];
      ctx.drawImage(skyS, 0, 0);
    }
    const sd = w[0] + w[1];
    if (sd > 0) {
      ctx.globalAlpha = w[0] / sd;
      ctx.drawImage(skyD, 0, 0);
    }
    if (L.glow > 0.02) {
      ctx.globalAlpha = Math.min(1, L.glow * 0.9);
      ctx.drawImage(glowC, 0, 0);
    }
    ctx.globalAlpha = 1;
    const sa = G.clamp((L.night - 0.2) * 1.4, 0, 1);
    if (sa > 0) {
      for (const s of stars) {
        const tw = 0.6 + 0.4 * Math.sin(G.time * 2.5 + s.p);
        ctx.globalAlpha = sa * tw;
        R(ctx, '#ffffff', s.x, s.y, s.b ? 1.6 : 1, s.b ? 1.6 : 1);
        if (s.b && tw > 0.85) {
          R(ctx, '#ffffff', s.x - 1, s.y + 0.3, 1, 0.6);
          R(ctx, '#ffffff', s.x + 1.6, s.y + 0.3, 1, 0.6);
        }
      }
      ctx.globalAlpha = 1;
    }
    const sun = L.sun;
    if (sun.y < 160) {
      const warm = G.clamp(sun.e * 2, 0, 1);
      const col = warm > 0.6 ? '#fff6b0' : '#ffb060';
      for (const [r, a] of [[28, 0.08], [22, 0.1], [17, 0.14]]) {
        ctx.globalAlpha = a;
        disc(ctx, sun.x, sun.y, r, warm > 0.6 ? '#fff8c8' : '#ff9a50');
      }
      ctx.globalAlpha = 1;
      disc(ctx, sun.x, sun.y, 12, col);
      disc(ctx, sun.x, sun.y, 9, warm > 0.6 ? '#ffe45c' : '#ff8a3c');
      disc(ctx, sun.x - 2, sun.y - 2, 4, warm > 0.6 ? '#fffbd0' : '#ffd28a');
    }
    const mo = L.moon;
    if (mo.y < 160 && L.night > 0.05) {
      ctx.globalAlpha = Math.min(1, L.night * 1.5);
      for (const [r, a] of [[22, 0.08], [17, 0.12]]) {
        ctx.globalAlpha = a * Math.min(1, L.night * 1.5);
        disc(ctx, mo.x, mo.y, r, '#cfe0ff');
      }
      ctx.globalAlpha = Math.min(1, L.night * 1.5);
      disc(ctx, mo.x, mo.y, 10, '#f4f1e0');
      disc(ctx, mo.x + 3, mo.y - 1, 8, '#fffdf0');
      for (const [dx, dy, r] of [[-3, -2, 2], [2, 3, 2], [-1, 4, 1], [3, -4, 1]]) disc(ctx, mo.x + dx, mo.y + dy, r, '#d6d3c0');
      ctx.globalAlpha = 1;
    }
    drawClouds(ctx);
    drawBirds(ctx);
  }

  const flies = [0, 1, 2].map((i) => ({
    cx: 60 + i * 80, cy: 118 + i * 4, c: ['#ff9a3c', '#ff6ad0', '#fff25c'][i], p: i * 2,
    ox: 0, oy: 0, vx: 0, vy: 0, x: 60 + i * 80, y: 118, caught: false,
  }));
  G.butterflies = flies;
  G.on('update', (dt) => {
    for (const f of flies) {
      if (f.caught) {
        f.x = m.x + m.facing * 5;
        f.y = m.y - 22;
        continue;
      }
      if (G.chasing) {
        const dx = f.x - m.x;
        const dy = f.y - (m.y - 18);
        const d = Math.hypot(dx, dy);
        if (d < 22) {
          f.vx += (dx / (d || 1)) * 260 * dt;
          f.vy += (dy / (d || 1)) * 200 * dt - 40 * dt;
        }
      }
      f.ox += f.vx * dt;
      f.oy += f.vy * dt;
      f.vx *= Math.pow(0.05, dt);
      f.vy *= Math.pow(0.05, dt);
      f.ox -= f.ox * 0.5 * dt;
      f.oy -= f.oy * 0.5 * dt;
      f.x = G.clamp(f.cx + Math.sin(G.time * 0.7 + f.p) * 40 + f.ox, 14, W - 14);
      f.y = G.clamp(f.cy + Math.sin(G.time * 1.4 + f.p) * 8 + f.oy, 70, 136);
    }
  });
  function drawButterflies(ctx) {
    if (L.daylight < 0.4) return;
    for (const f of flies) {
      const up = Math.floor(G.time * (f.caught ? 12 : 7) + f.p) % 2;
      R(ctx, f.c, f.x - 2, f.y - (up ? 1 : 0), 2, 2);
      R(ctx, f.c, f.x + 1, f.y - (up ? 1 : 0), 2, 2);
      R(ctx, '#2b1a10', f.x, f.y, 1, 2);
    }
  }

  const fireflies = Array.from({ length: 22 }, (_, i) => ({ cx: 20 + ((i * 53) % 290), cy: 96 + ((i * 29) % 48), p: i * 1.7 }));
  function drawFireflies(ctx) {
    const a = G.clamp((L.night - 0.25) * 1.6, 0, 1);
    if (a <= 0) return;
    ctx.globalCompositeOperation = 'lighter';
    for (const f of fireflies) {
      const x = f.cx + Math.sin(G.time * 0.5 + f.p) * 14;
      const y = f.cy + Math.sin(G.time * 0.9 + f.p * 1.3) * 7;
      const fl = Math.max(0, Math.sin(G.time * 2.2 + f.p));
      if (fl < 0.05) continue;
      ctx.globalAlpha = a * fl * 0.22;
      disc(ctx, x, y, 3.2, '#c8ff60');
      ctx.globalAlpha = a * fl;
      R(ctx, '#e8ff9a', x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  const leaves = Array.from({ length: 7 }, (_, i) => ({ x: 215 + i * 11, y: 30 + i * 12, ph: i }));
  function drawLeaves(ctx) {
    for (const l of leaves) {
      l.y += 9 * G.dt;
      if (l.y > 148) {
        l.y = 40;
        l.x = 215 + Math.random() * 70;
      }
      const x = l.x + Math.sin(G.time * 1.6 + l.ph) * 6;
      R(ctx, l.ph % 2 ? '#a6e27f' : '#e6c040', x, l.y, 2, 1);
      R(ctx, '#2a9a45', x + 1, l.y + 1, 1, 1);
    }
  }

  function drawVines(ctx) {
    for (const [ax, ay, len] of [[224, 52, 46], [262, 48, 56], [272, 54, 34], [238, 54, 20]]) {
      for (let k = 0; k < len; k += 0.7) {
        const x = ax + Math.sin(G.time * 1.1 + k * 0.09 + ax) * k * 0.05;
        R(ctx, '#2a8a3c', x, ay + k, 1, 0.8);
        if (Math.floor(k / 0.7) % 10 === 4) {
          R(ctx, '#5cc85f', x + 1, ay + k, 2, 1);
          R(ctx, '#17723b', x - 2, ay + k + 1, 2, 1);
        }
      }
      const ex = ax + Math.sin(G.time * 1.1 + len * 0.09 + ax) * len * 0.05;
      R(ctx, '#5cc85f', ex - 1, ay + len, 3, 2);
    }
  }

  function drawWater(ctx, offD) {
    const t = G.time;
    for (let xx = 0; xx < 8; xx++) {
      for (let yy = 84; yy < 124; yy += 0.7) {
        const v = Math.sin(yy * 0.55 - t * 16 + xx * 1.9) + Math.sin(yy * 0.23 - t * 9 + xx);
        const c = v > 1.1 ? '#ffffff' : v > 0.2 ? '#cfeefa' : v > -0.8 ? '#8fd0ea' : '#6bb8de';
        R(ctx, c, WFX - 4 + xx + offD, yy, 1, 0.7);
      }
    }
    for (let i = 0; i < 12; i++) {
      const s = Math.sin(t * 7 + i * 2.1);
      R(ctx, s > 0 ? '#ffffff' : '#d8f3fb', WFX - 7 + i * 1.2 + offD, 121 + Math.sin(t * 5 + i) * 2, 1.5, 1.2);
    }
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 6; i++) R(ctx, '#ffffff', WFX - 6 + ((t * 3 + i * 3) % 14) + offD, 118 - ((t * 9 + i * 5) % 10), 1, 1);
    ctx.globalAlpha = 1;
  }

  function drawSparkles(ctx, offD) {
    const n = Math.floor(G.time * 6);
    for (let i = 0; i < 9; i++) {
      const h = Math.sin((n + i * 7) * 12.9898) * 43758.5453;
      const f = h - Math.floor(h);
      if (f < 0.45) continue;
      R(ctx, '#ffffff', offD + f * LW, 126 + ((i * 5 + n) % 12), 2, 1);
    }
  }

  function drawMist(ctx, y, speed, alpha, kOff) {
    const mw = mistC.width;
    const a = alpha * (0.55 + 0.6 * L.glow + 0.25 * L.night);
    if (a <= 0.02) return;
    const sx = Math.round(-((G.time * speed * K) % mw) + kOff);
    ctx.globalAlpha = Math.min(0.75, a);
    for (let x = sx - mw; x < SW; x += mw) ctx.drawImage(mistC, x, Math.round(y * K));
    ctx.globalAlpha = 1;
  }

  function drawRays(ctx) {
    const day = L.daylight;
    const col = day > 0.2 ? '255,248,190' : '170,190,255';
    const k = day > 0.2 ? day : L.night * 0.5;
    if (k < 0.05) return;
    const sx = (day > 0.2 ? L.sun.x : L.moon.x) - 50;
    for (const [dx, w, a] of [[0, 16, 0.06], [50, 10, 0.05], [100, 18, 0.045], [160, 12, 0.05]]) {
      const al = (a + 0.02 * Math.sin(G.time * 0.8 + dx)) * k;
      const f = Math.round(al * 1000) / 1000;
      ctx.fillStyle = 'rgba(' + col + ',' + f + ')';
      for (let y = 0; y < 140; y += 0.7) {
        const x = Math.round((sx + dx + y * 0.55) * K);
        ctx.fillRect(x, Math.round(y * K), Math.round(w * K), Math.max(1, Math.round(0.7 * K)));
      }
    }
  }

  function drawFx(ctx) {
    for (const p of G.fx.list) {
      ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.5);
      ctx.fillStyle = p.c;
      const x = Math.round(p.x * K);
      const y = Math.round(p.y * K);
      if (p.kind === 'spark') {
        ctx.fillRect(x, y, 2, 2);
        if (p.life > p.max * 0.4) {
          ctx.fillRect(x - 2, y, 2, 2);
          ctx.fillRect(x + 2, y, 2, 2);
          ctx.fillRect(x, y - 2, 2, 2);
          ctx.fillRect(x, y + 2, 2, 2);
        }
      } else {
        const s = Math.max(1, Math.round(p.s * K));
        ctx.fillRect(x, y, s, s);
      }
    }
    ctx.globalAlpha = 1;
  }

  let stepT = 0;
  let px = m.x;
  let py = m.y;
  G.on('update', (dt) => {
    if (dt > 0) {
      vxf = lerp(vxf, ((m.x - px) / dt) * m.facing, 0.25);
      vy = lerp(vy, (m.y - py) / dt, 0.25);
    }
    px = m.x;
    py = m.y;
    if ((m.pose === 'walk' || m.pose === 'run') && m.loc === 'ground') {
      stepT += dt;
      if (stepT > (m.pose === 'run' ? 0.12 : 0.22)) {
        stepT = 0;
        G.fx.dust(m.x - m.facing * 5, m.y, 1);
        if (G.audio) G.audio.play('step');
      }
    }
  });

  function drawBubble(ctx) {
    const b = G.bubble;
    if (!b || G.time > b.until) return;
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textBaseline = 'top';
    const w = Math.ceil(ctx.measureText(b.t).width) + 10;
    const h = 14;
    const mxs = Math.round(m.x * K);
    const x = G.clamp(Math.round(mxs - w / 2), 4, SW - w - 4);
    const top = m.loc === 'hang' ? m.y * K - 10 : m.y * K - 46 * SPS * (1 - 0.28 * m.depth);
    const y = Math.max(4, Math.round(top - h - 5));
    ctx.fillStyle = '#140a05';
    ctx.fillRect(x - 1, y + 1, w + 2, h - 2);
    ctx.fillRect(x + 1, y - 1, w - 2, h + 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y + 1, w, h - 2);
    ctx.fillRect(x + 1, y, w - 2, h);
    const tx = G.clamp(mxs, x + 5, x + w - 8);
    ctx.fillStyle = '#140a05';
    ctx.fillRect(tx - 1, y + h, 6, 1);
    ctx.fillRect(tx, y + h + 1, 4, 1);
    ctx.fillRect(tx + 1, y + h + 2, 2, 1);
    ctx.fillRect(tx + 2, y + h + 3, 1, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tx, y + h - 1, 4, 2);
    ctx.fillRect(tx + 1, y + h + 1, 2, 1);
    ctx.fillStyle = '#140a05';
    ctx.fillText(b.t, x + 5, y + 3);
  }

  G.render = function (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (G.shakeT > 0) ctx.translate(Math.round((Math.random() - 0.5) * 2 * G.shakeM), Math.round((Math.random() - 0.5) * 2 * G.shakeM));
    const off = (k) => Math.round(-(m.x - W / 2) * k * K) - Math.round(30 * K);
    const offD = (k) => off(k) / K;

    drawSky(ctx);
    drawRays(ctx);

    wx.clearRect(0, 0, SW, SH);
    wx.drawImage(mtnC, off(0.015), 0);
    wx.drawImage(farC, off(0.035), 0);
    drawWater(wx, offD(0.035));
    drawSparkles(wx, offD(0.035));
    drawBeach(wx, off(0.05), offD(0.05));
    drawMist(wx, 96, 2, 0.3, off(0.05));
    wx.drawImage(midC, off(0.07), 0);
    drawMist(wx, 118, -3, 0.28, off(0.09));
    for (const fn of G.hooks.back) fn(wx);
    wx.drawImage(sceneC, 0, 0);
    for (const fn of G.hooks.ground) fn(wx);
    drawVines(wx);
    drawLeaves(wx);
    drawButterflies(wx);
    G.drawMonkey(wx);
    drawFx(wx);
    wx.drawImage(foreC, off(-0.12), 0);
    const bo = off(-0.12);
    for (let x = 0; x < W + 20; x += 2) {
      const sway = Math.sin(G.time * 2 + x * 0.3);
      const h = 4 + ((x * 7) % 5);
      R(wx, x % 4 ? '#1f7a3a' : '#2fa44a', x + bo / K, H - h, 1, h);
      R(wx, '#5cc85f', x + bo / K + sway * 0.8, H - h - 1.5, 1, 2);
    }

    const t = L.tint;
    if (t[0] < 253 || t[1] < 253 || t[2] < 253) {
      tmx.clearRect(0, 0, SW, SH);
      tmx.drawImage(worldC, 0, 0);
      wx.globalCompositeOperation = 'multiply';
      wx.fillStyle = tintCol();
      wx.fillRect(0, 0, SW, SH);
      wx.globalCompositeOperation = 'destination-in';
      wx.drawImage(tmpC, 0, 0);
      wx.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(worldC, 0, 0);
    drawFireflies(ctx);
    for (const fn of G.hooks.front) fn(ctx);
    drawBubble(ctx);
    ctx.restore();
  };
})();
