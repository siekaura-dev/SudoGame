(function () {
  const G = window.Game;
  const m = G.monkey;
  const W = G.W;
  const H = G.H;
  const Q = (() => {
    let q = 3;
    try {
      const p = new URLSearchParams(location.search).get('q') || localStorage.getItem('mj.q');
      if (p) q = Math.round(+p);
    } catch (e) {}
    return Math.max(1, Math.min(6, q || 3));
  })();
  const K = 2 * Q;
  const SPS = K / 1.5;
  G.Q = Q;
  const flag = (name) => {
    try {
      const p = new URLSearchParams(location.search).get(name);
      if (p != null) return p === '1';
      return localStorage.getItem('mj.' + name) === '1';
    } catch (e) {
      return false;
    }
  };
  const MODERN = true;
  const SMOOTH = true;
  G.modern = MODERN;
  G.smooth = SMOOTH;
  const MD = (G.modernDraw = {});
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
      const sc = SMOOTH ? [0, 1, 2].map((j) => Math.round(rc[i][j] + (rc[i + 1][j] - rc[i][j]) * f)) : null;
      for (let x = 0; x < w; x++) {
        const c = sc || (f > bay(x, y) ? rc[i + 1] : rc[i]);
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
    if (SMOOTH) {
      ctx.beginPath();
      ctx.arc(cx * K, cy * K, r * K + 0.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    for (let dy = -rr; dy <= rr; dy++) {
      const w = Math.floor(Math.sqrt(rr * rr - dy * dy + rr * 0.4));
      ctx.fillRect(X - w, Y + dy, 2 * w + 1, 1);
    }
  }
  const LEAF = ['#0e4a2b', '#17723b', '#2a9a45', '#5cc85f', '#a6e27f'];
  function hash2(i, j) {
    let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, y) {
    const i = Math.floor(x);
    const j = Math.floor(y);
    let u = x - i;
    let v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const a = hash2(i, j);
    const b = hash2(i + 1, j);
    const c = hash2(i, j + 1);
    const d = hash2(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, y) => 0.55 * vnoise(x, y) + 0.3 * vnoise(x * 2.03 + 17, y * 2.03 + 5) + 0.15 * vnoise(x * 4.1 + 3, y * 4.1 + 11);
  const palCache = new Map();
  const toRGB = (pal) => {
    if (typeof pal[0] !== 'string') return pal;
    const key = pal.join();
    if (!palCache.has(key)) palCache.set(key, pal.map(rgb));
    return palCache.get(key);
  };
  function pick(pal, t, sx, sy) {
    pal = toRGB(pal);
    t = Math.min(0.999, Math.max(0, t)) * (pal.length - 1);
    const i = Math.min(pal.length - 2, Math.floor(t));
    if (SMOOTH) {
      const f = t - i;
      const a = pal[i];
      const b = pal[i + 1];
      const o = SCR[(scrI = (scrI + 1) & 15)];
      o[0] = a[0] + (b[0] - a[0]) * f;
      o[1] = a[1] + (b[1] - a[1]) * f;
      o[2] = a[2] + (b[2] - a[2]) * f;
      o.length = 3;
      return o;
    }
    return t - i > bay(sx, sy) ? pal[i + 1] : pal[i];
  }
  const SCR = Array.from({ length: 16 }, () => [0, 0, 0]);
  let scrI = 0;
  function mixRGB(a, b, t) {
    const o = SCR[(scrI = (scrI + 1) & 15)];
    const r0 = a[0];
    const g0 = a[1];
    const b0 = a[2];
    o[0] = r0 + (b[0] - r0) * t;
    o[1] = g0 + (b[1] - g0) * t;
    o[2] = b0 + (b[2] - b0) * t;
    o.length = 3;
    return o;
  }
  const cssCache = new Map();
  const css = (c) => {
    const k = (c[0] << 16) | (c[1] << 8) | c[2];
    let v = cssCache.get(k);
    if (!v) {
      v = 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
      cssCache.set(k, v);
    }
    return v;
  };
  const mix = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
  function paint(ctx, x0, y0, w, h, fn) {
    const X0 = Math.max(0, Math.floor(x0 * K));
    const Y0 = Math.max(0, Math.floor(y0 * K));
    const X1 = Math.min(ctx.canvas.width, Math.ceil((x0 + w) * K));
    const Y1 = Math.min(ctx.canvas.height, Math.ceil((y0 + h) * K));
    if (X1 <= X0 || Y1 <= Y0) return;
    const img = ctx.getImageData(X0, Y0, X1 - X0, Y1 - Y0);
    const d = img.data;
    const Wp = X1 - X0;
    for (let y = Y0; y < Y1; y++) {
      for (let x = X0; x < X1; x++) {
        const c = fn((x + 0.5) / K, (y + 0.5) / K, x, y);
        if (!c) continue;
        const k = ((y - Y0) * Wp + (x - X0)) * 4;
        if (c.length > 3 && c[3] < 1) {
          const a = c[3];
          if (a <= 0) continue;
          const da = d[k + 3] / 255;
          const oa = a + da * (1 - a);
          d[k] = (c[0] * a + d[k] * da * (1 - a)) / oa;
          d[k + 1] = (c[1] * a + d[k + 1] * da * (1 - a)) / oa;
          d[k + 2] = (c[2] * a + d[k + 2] * da * (1 - a)) / oa;
          d[k + 3] = oa * 255;
          continue;
        }
        d[k] = c[0];
        d[k + 1] = c[1];
        d[k + 2] = c[2];
        d[k + 3] = 255;
      }
    }
    ctx.putImageData(img, X0, Y0);
  }

  function puff(ctx, cx, cy, r, pal, seed) {
    const P = toRGB(pal);
    const amp = Math.min(0.26, 1.4 / r);
    paint(ctx, cx - r - 2, cy - r - 2, 2 * r + 4, 2 * r + 4, (x, y, sx, sy) => {
      const dx = (x - cx) / r;
      const dy = (y - cy) / r;
      const d = Math.sqrt(dx * dx + dy * dy);
      const e = d + (vnoise(x / 1.8 + seed, y / 1.8 - seed) - 0.5) * 2 * amp;
      const pxE = 1 / (r * K);
      if (e > (SMOOTH ? 1 + pxE : 1)) return null;
      const nz = Math.sqrt(Math.max(0, 1 - d * d));
      const leaf = vnoise(x / 1.25 + seed * 3.1, y / 1.05 + seed);
      let l = -dx * 0.45 - dy * 0.75 + nz * 0.5 + (leaf - 0.5) * 0.85;
      if (SMOOTH) {
        l -= 0.5 * G.clamp((e - 0.8) / 0.12, 0, 1);
        let c;
        if (leaf < 0.15 && d < 0.85) c = mixRGB(P[0], pick(P, (l + 0.6) / 1.75, sx, sy), G.clamp((leaf - 0.11) / 0.04, 0, 1));
        else if (leaf > 0.84 && l > 0.5) c = mixRGB(pick(P, (l + 0.6) / 1.75, sx, sy), P[P.length - 1], G.clamp((leaf - 0.84) / 0.04, 0, 1));
        else c = pick(P, (l + 0.6) / 1.75, sx, sy);
        const cov = G.clamp((1 + pxE - e) / (2 * pxE), 0, 1);
        if (cov >= 1) return c;
        const o = SCR[(scrI = (scrI + 1) & 15)];
        o[0] = c[0];
        o[1] = c[1];
        o[2] = c[2];
        o[3] = cov;
        return o;
      }
      if (e > 0.86) l -= 0.5;
      if (leaf < 0.15 && d < 0.85) return P[0];
      if (leaf > 0.84 && l > 0.5) return P[P.length - 1];
      return pick(P, (l + 0.6) / 1.75, sx, sy);
    });
  }
  function foliage(ctx, cx, cy, r, blobs, rnd, pal) {
    pal = pal || LEAF;
    for (const [dx, dy] of blobs) disc(ctx, cx + dx + 0.5, cy + dy + 1.5, r, pal[0]);
    const order = blobs.slice().sort((a, b) => a[1] - b[1]);
    for (const [dx, dy] of order) puff(ctx, cx + dx, cy + dy, r, pal, rnd() * 60);
  }
  function puffs(ctx, list, rnd, pal) {
    pal = pal || LEAF;
    for (const [x, y, r] of list) disc(ctx, x + 0.5, y + 1.5, r, pal[0]);
    for (const [x, y, r] of list.slice().sort((a, b) => a[1] - b[1])) puff(ctx, x, y, r, pal, rnd() * 60);
  }

  const SNOW_L = ['#dfe8f6', '#f2f6fc', '#ffffff'].map(rgb);
  const SNOW_D = ['#9cadcf', '#b3c1dd', '#c8d3ea'].map(rgb);
  const MROCK_L = ['#7a84a0', '#929bb4', '#aab2c6'].map(rgb);
  const MROCK_D = ['#4c5470', '#5c6580', '#6c7690'].map(rgb);
  function mountains(ctx, peaks, baseY, o) {
    o = o || {};
    const haze = rgb(o.haze || '#a9bfdc');
    const hz0 = o.hazeStart != null ? o.hazeStart : baseY - 40;
    const fade = o.fade || 0;
    const w = ctx.canvas.width / K;
    paint(ctx, 0, 0, w, baseY + 1, (x, y, sx, sy) => {
      let top = 1e9;
      let p = null;
      for (const q of peaks) {
        const t = q[1] + Math.abs(x - q[0]) * ((baseY - q[1]) / q[2]);
        if (t < top) {
          top = t;
          p = q;
        }
      }
      const H = baseY - p[1];
      const jag = (vnoise(x / 2.2, p[0]) - 0.5) * 3.6 + (vnoise(x / 0.8, 9) - 0.5) * 1.3;
      top += jag * Math.min(1, (top - p[1]) / 5 + 0.3);
      if (y < top) return null;
      const v = (y - p[1]) / H;
      const k = H / p[2];
      const rx = p[0] + v * p[2] * 0.12 + (vnoise(y / 3, p[0] + 3) - 0.5) * 7 * v;
      const lit = x < rx;
      const sgn = lit ? -1 : 1;
      const u = x - p[0] - (sgn * (y - p[1])) / (k * 1.25);
      const streak = vnoise(u / 1.6 + (lit ? 0 : 40), y / 6);
      const snowFrac = p[3] != null ? p[3] : 0.42;
      const snowLine = p[1] + H * snowFrac + (vnoise(x / 2.4, 4) - 0.5) * 7 + (0.5 - streak) * 16;
      let c;
      if (y < snowLine) c = pick(lit ? SNOW_L : SNOW_D, 0.75 - (streak > 0.64 ? 0.6 : 0) - v * 0.35, sx, sy);
      else c = pick(lit ? MROCK_L : MROCK_D, 0.5 + (streak - 0.5) * 1.2 + (fbm(x / 3, y / 3) - 0.5) * 0.5, sx, sy);
      if (SMOOTH) {
        if (y > hz0) c = mixRGB(c, haze, Math.min(1, ((y - hz0) / (baseY - hz0)) * 0.9));
      } else if (y > hz0 && ((y - hz0) / (baseY - hz0)) * 0.9 > bay(sx, sy)) c = haze;
      return fade ? mix(c, haze, fade) : c;
    });
  }

  const CLIFF = ['#3c3f44', '#53565c', '#6a6d72', '#838588', '#9d9e9e', '#b8b8b4', '#d2d1ca'].map(rgb);
  const MOSSP = ['#3d6a2a', '#578a34', '#76a844', '#9cc658'].map(rgb);
  function worley(x, y, cw, ch) {
    const ci = Math.floor(x / cw);
    const cj = Math.floor(y / ch);
    let d1 = 1e9;
    let d2 = 1e9;
    let fx = 0;
    let fy = 0;
    let id = 0;
    for (let j = cj - 1; j <= cj + 1; j++) {
      for (let i = ci - 1; i <= ci + 1; i++) {
        const px = (i + 0.15 + 0.7 * hash2(i, j)) * cw;
        const py = (j + 0.15 + 0.7 * hash2(j + 91, i - 37)) * ch;
        const d = Math.hypot(x - px, (y - py) * 1.7);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          fx = px;
          fy = py;
          id = hash2(i * 7 + 3, j * 13 + 1);
        } else if (d < d2) d2 = d;
      }
    }
    return { e: d2 - d1, fx, fy, id };
  }
  function rockPixel(x, y, sx, sy, o) {
    o = o || {};
    const bh = o.bh || 5;
    const yy = y + x * (o.tilt != null ? o.tilt : 0.05) + (vnoise(x / 16, 3) - 0.5) * bh * 0.9;
    const j0 = Math.floor(yy / bh);
    const rough = (vnoise(x / 2.6, j0 * 3.7) - 0.5) * 0.5 + (vnoise(x / 0.9, j0 * 5.1) - 0.5) * 0.18;
    const yb = yy / bh + rough;
    const j = Math.floor(yb);
    const f = yb - j;
    const h = hash2(j, 7);
    const h2 = hash2(j, 31);
    const recess = h < 0.28;
    const span = 5 + h2 * 9;
    const jx = (x + h * 37 + (vnoise(y / 3, j) - 0.5) * 2) / span;
    const jf = jx - Math.floor(jx);
    const jointOn = hash2(Math.floor(jx), j + 11) > 0.35;
    let t = 0.42 + (h - 0.5) * 0.34 + (fbm(x / 3.5, y / 2.2) - 0.5) * 0.42 + (o.shade || 0);
    if (recess) t -= 0.2;
    if (o.moss) {
      const m = fbm(x / 7 + 5, j * 1.7);
      if (f < 0.32 && m > 1 - o.moss * 1.2) return pick(MOSSP, 0.55 + (0.32 - f) * 1.4 + (m - 0.6), sx, sy);
      if (f > 0.32 && f < 0.6 && m > 1 - o.moss * 0.55 && vnoise(x / 1.3, y / 0.9) > 0.5) return pick(MOSSP, 0.2 + vnoise(x, y) * 0.4, sx, sy);
    }
    if (f < 0.12) return pick(CLIFF, 0.8 + (h - 0.5) * 0.2 + (o.shade || 0) * 0.5, sx, sy);
    if (f < 0.22) t += 0.22;
    if (f > 0.9) return recess ? CLIFF[0] : CLIFF[1];
    if (f > 0.78) t -= 0.28;
    if (jointOn && jf < 0.06 && f > 0.14) return CLIFF[1];
    if (jointOn && jf < 0.14 && f > 0.14) t += 0.18;
    if (vnoise(x / 1.1, y / 6) > 0.86) t -= 0.18;
    return pick(CLIFF, t, sx, sy);
  }


  function cells(x, y, cs, asp, seed) {
    const ch = cs * asp;
    const ci = Math.floor(x / cs);
    const cj = Math.floor(y / ch);
    let d1 = 1e9;
    let d2 = 1e9;
    let fx = 0;
    let fy = 0;
    let id = 0;
    for (let j = cj - 1; j <= cj + 1; j++) {
      for (let i = ci - 1; i <= ci + 1; i++) {
        const px = (i + 0.1 + 0.8 * hash2(i + seed, j)) * cs;
        const py = (j + 0.1 + 0.8 * hash2(j + seed * 3 + 91, i - 37)) * ch;
        const d = Math.hypot(x - px, (y - py) / asp);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          fx = px;
          fy = py;
          id = hash2(i * 7 + seed, j * 13 + 1);
        } else if (d < d2) d2 = d;
      }
    }
    return { d1, e: d2 - d1, fx, fy, id };
  }
  function rubblePixel(x, y, sx, sy, o) {
    o = o || {};
    const CS = o.cs || 13;
    // warp coordinates so boulder outlines are lumpy, not polygonal
    const wx = x + (vnoise(x / 3.2, y / 3.2) - 0.5) * 3.2;
    const wy = y + (vnoise(x / 3.2 + 40, y / 3.2 + 9) - 0.5) * 3.2;
    const big = cells(wx, wy, CS, 0.78, 1);
    const fine = (o.talus != null && y > o.talus + (vnoise(x / 9, 4) - 0.5) * 8) || big.id < 0.3;
    const small = fine && big.id < 0.12 && !(o.talus != null && y > o.talus);
    const cs = fine ? CS * (small ? 0.62 : 0.52) : CS;
    const c = fine ? cells(wx + 31, wy + 17, cs, 0.82, 5) : big;
    // deep crevices between stones
    if (c.e < 0.55) return CLIFF[0];
    // rounded-boulder shading: estimate a surface normal from the position in the cell
    const ddx = x - c.fx;
    const ddy = (y - c.fy) / 0.8;
    const dl = Math.hypot(ddx, ddy) || 1;
    const u = Math.min(1, c.d1 / (c.d1 + c.e * 0.5));
    const nx = (ddx / dl) * u;
    const ny = (ddy / dl) * u;
    const nz = Math.sqrt(Math.max(0, 1 - u * u));
    const lam = Math.max(0, -nx * 0.5 - ny * 0.62 + nz * 0.6);
    // big soft shadow patches: recesses between piles, overhangs
    const pile = fbm(x / 22 + 3, y / 14 + 7);
    let t = 0.06 + lam * 0.78 + (c.id - 0.5) * 0.22 + (fbm(x / 1.8, y / 1.8) - 0.5) * 0.26 + (o.shade || 0) - Math.max(0, 0.5 - pile) * 0.7;
    // contact shadow under each stone and at its rim
    if (ny > 0.55) t -= (ny - 0.55) * 0.7;
    if (c.e < 1.3) t -= 0.12;
    // sparse cracks and pits
    if (!fine && vnoise(x / 0.9, y / 3.5 + c.id * 30) > 0.9) t -= 0.18;
    if (o.moss) {
      const m = fbm(x / 6 + 5, y / 5 + 2);
      if (ny < -0.35 && m > 1 - o.moss) return pick(MOSSP, 0.3 + (m - (1 - o.moss)) * 2.2 + lam * 0.3, sx, sy);
    }
    return pick(CLIFF, t, sx, sy);
  }

  const BARK = ['#2a1c10', '#432c1a', '#5c4026', '#785632', '#957042', '#b28c58'].map(rgb);
  function limb(ctx, pts, w0, w1, o) {
    o = o || {};
    const P = o.pal ? toRGB(o.pal) : BARK;
    const bez = (t) => {
      let q = pts.map((p) => p.slice());
      while (q.length > 1) {
        const n = [];
        for (let i = 0; i < q.length - 1; i++) n.push([q[i][0] + (q[i + 1][0] - q[i][0]) * t, q[i][1] + (q[i + 1][1] - q[i][1]) * t]);
        q = n;
      }
      return q[0];
    };
    let len = 0;
    let prev = bez(0);
    for (let i = 1; i <= 24; i++) {
      const q = bez(i / 24);
      len += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
      prev = q;
    }
    const steps = Math.ceil(len * 2.4);
    const seed = o.seed || pts[0][0] * 1.7 + pts[0][1];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = bez(t);
      const q1 = bez(Math.min(1, t + 0.01));
      const q0 = bez(Math.max(0, t - 0.01));
      let tx = q1[0] - q0[0];
      let ty = q1[1] - q0[1];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl;
      ty /= tl;
      const nx = -ty;
      const ny = tx;
      const w = (w0 + (w1 - w0) * Math.pow(t, o.taper || 1)) / 2;
      const s = t * len;
      for (let k = -w; k <= w; k += 0.45) {
        const x = p[0] + nx * k;
        const y = p[1] + ny * k;
        const side = k / w;
        const l = (-nx * side * 0.55 - ny * side * 0.85) * 0.9;
        const streak = vnoise(side * w * 1.1 + seed, s / 3);
        let tt = 0.52 + l * 0.42 + (streak - 0.5) * 0.65;
        if (Math.abs(side) > 0.84) tt -= 0.38;
        let c;
        if (o.moss && l > 0 && vnoise(side * 2.5 + seed + 9, s / 4) > 1 - o.moss) c = pick(MOSSP, 0.3 + l, Math.floor(x * K), Math.floor(y * K));
        else c = pick(P, tt, Math.floor(x * K), Math.floor(y * K));
        R(ctx, css(c), x, y, 0.55, 0.55);
      }
    }
  }
  function vine(ctx, x0, y0, x1, y1, sag, rnd) {
    for (let t = 0; t <= 1; t += 0.015) {
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag;
      R(ctx, '#3f7a2e', x, y, 0.8, 0.8);
      if (rnd() < 0.18) {
        R(ctx, '#6aae44', x + (rnd() < 0.5 ? -1 : 0.6), y + 0.4, 1.2, 0.9);
        R(ctx, '#2c5a22', x, y + 1, 0.8, 0.6);
      }
    }
  }
  function pine(ctx, cx, baseY, h, w, pal) {
    pal = pal || ['#123526', '#1d4a34', '#2c6a44', '#4c9a5c'];
    R(ctx, '#3a2a1c', cx - 0.6, baseY - 2.5, 1.2, 3);
    const tiers = Math.max(3, Math.round(h / 4));
    for (let r = 0; r < h; r += 0.55) {
      const tier = ((r / h) * tiers) % 1;
      const hw = Math.max(0.5, (w / 2) * (r / h) * (0.55 + 0.45 * tier));
      const y = baseY - 2.5 - (h - r);
      R(ctx, pal[1], cx - hw, y, hw * 2, 0.6);
      R(ctx, pal[2], cx - hw, y, hw * 0.85, 0.6);
      R(ctx, pal[0], cx + hw * 0.45, y, hw * 0.55, 0.6);
      if (tier > 0.82) R(ctx, pal[0], cx - hw, y, hw * 2, 0.6);
      if (tier < 0.14) R(ctx, pal[3], cx - hw, y, hw * 0.55, 0.6);
    }
  }
  function boulder(ctx, cx, cy, rw, o) {
    o = o || {};
    const rh = rw * (o.flat || 0.62);
    R(ctx, 'rgba(20,24,28,0.45)', cx - rw * 0.55, cy + rh * 0.55, rw * 1.1, 1.2);
    paint(ctx, cx - rw / 2 - 1, cy - rh - 1, rw + 2, rh * 2 + 2, (x, y, sx, sy) => {
      const dx = (x - cx) / (rw / 2);
      const dy = (y - cy) / rh;
      const d = dx * dx + dy * dy + (vnoise(x * 1.3 + cx, y * 1.3) - 0.5) * 0.25;
      if (d > 1 || dy > 0.62) return null;
      let l = -dx * 0.45 - dy * 0.8 + (fbm(x / 1.6 + cx, y / 1.6) - 0.5) * 0.5;
      if (d > 0.78) l -= 0.35;
      if (o.moss && dy < -0.25 && vnoise(x / 1.6 + cy, y / 1.4) > 1 - o.moss) return pick(MOSSP, 0.4 + l * 0.5, sx, sy);
      if (o.wet && dy > 0.38) return pick(CLIFF, 0.2 + l * 0.3, sx, sy);
      return pick(CLIFF, 0.48 + l * 0.42, sx, sy);
    });
  }

  const CLOUDP = ['#9fb6d2', '#c4d4e8', '#e4edf7', '#ffffff'].map(rgb);
  function cloudSprite(seed, w, h) {
    const r = rng(seed);
    const blobs = [];
    const n = 3 + Math.floor(w / 9);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const rad = h * (0.32 + 0.6 * Math.sin(u * Math.PI)) * (0.75 + r() * 0.4);
      blobs.push([w * (0.06 + 0.88 * u) + (r() - 0.5) * 3, h - rad * 0.72, rad]);
    }
    const [c, x] = mk(w * K, (h + 1) * K);
    paint(x, 0, 0, w, h + 1, (px, py, sx, sy) => {
      if (py > h) return null;
      let best = -9;
      for (const [bx0, by0, br] of blobs) {
        const dx = px - bx0;
        const dy = py - by0;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= br) best = Math.max(best, (-dy / br) * 0.8 - (dx / br) * 0.2 + (1 - d / br) * 0.35);
      }
      if (best === -9) return null;
      return pick(CLOUDP, 0.38 + best * 0.62 - (py > h - 1.5 ? 0.35 : 0), sx, sy);
    });
    return { c, w, h };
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

  G.gfx = { K, SW, SH, LW, mk, R, rng, rgb, bay, mixRGB, ditherGrad, disc, foliage, puffs, puff, frond, lerp, hash2, vnoise, fbm, pick, paint, css, mix, mountains, worley, rockPixel, cells, rubblePixel, limb, vine, pine, boulder, CLIFF, MOSSP, BARK };
  G.scenes = {};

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
  const W4 = BW * 4;
  const H4 = BH * 4;
  const [m4c, m4x] = mk(W4, H4);
  const m4img = m4x.createImageData(W4, H4);
  const m4buf = new Uint32Array(m4img.data.buffer);
  function scale2x(src, w, h) {
    const W2 = w * 2;
    const dst = new Uint32Array(W2 * h * 2);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const P = src[y * w + x];
        const A = y > 0 ? src[(y - 1) * w + x] : P;
        const B = x < w - 1 ? src[y * w + x + 1] : P;
        const C = x > 0 ? src[y * w + x - 1] : P;
        const D = y < h - 1 ? src[(y + 1) * w + x] : P;
        let e0 = P;
        let e1 = P;
        let e2 = P;
        let e3 = P;
        if (C === A && C !== D && A !== B) e0 = A;
        if (A === B && A !== C && B !== D) e1 = B;
        if (D === C && D !== B && C !== A) e2 = C;
        if (B === D && B !== A && D !== C) e3 = D;
        const o = y * 2 * W2 + x * 2;
        dst[o] = e0;
        dst[o + 1] = e1;
        dst[o + W2] = e2;
        dst[o + W2 + 1] = e3;
      }
    }
    return dst;
  }
  function outlineWH(buf, w, h) {
    const out = new Uint32Array(buf);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (buf[i]) continue;
        if ((x > 0 && buf[i - 1]) || (x < w - 1 && buf[i + 1]) || (y > 0 && buf[i - w]) || (y < h - 1 && buf[i + w])) out[i] = OUT;
      }
    }
    return out;
  }
  function rimWH(img, w, h, hang) {
    const strength = Math.max(L.daylight * 0.75, L.night * 0.35);
    if (strength < 0.08) return;
    const col = L.daylight > 0.25 ? [255, 232, 160] : [150, 175, 255];
    const dxs = L.dir * m.facing;
    const top = !hang && L.daylight > 0.25 && L.sun.e > 0.35;
    const src = new Uint32Array(img);
    for (let y = 2; y < h - 2; y++) {
      for (let x = 2; x < w - 2; x++) {
        const i = y * w + x;
        const v = src[i];
        if (!v || v === OUT) continue;
        if (src[i + dxs] === OUT || src[i + 2 * dxs] === OUT || (top && (src[i - w] === OUT || src[i - 2 * w] === OUT))) img[i] = mixPx(v, col, strength * 0.65);
      }
    }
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
    if (G.drawMonkeyModern) return G.drawMonkeyModern(ctx);
    const o = (G.poses[m.pose] || G.poses.idle)(m, G.time) || {};
    let buf = compose(o);
    let so = OY;
    let d0 = DOY;
    if (o.hang) {
      buf = mirrorHang(buf);
      so = AY;
      d0 = DAY;
    }
    if (SMOOTH) {
      let s = scale2x(scale2x(buf, BW, BH), BW * 2, BH * 2);
      for (let q = 0; q < 3; q++) s = outlineWH(s, W4, H4);
      rimWH(s, W4, H4, o.hang);
      m4buf.set(s);
      m4x.putImageData(m4img, 0, 0);
    } else {
      buf = upscale(buf, so, d0);
      let img = outline(buf);
      for (let q = 1; q < Q; q++) img = outline(img);
      rimLight(img, o.hang);
      mbuf.set(img);
      mx.putImageData(mimg, 0, 0);
    }

    const ds = 1 - 0.28 * m.depth;
    if (m.loc === 'ground' && !o.hang) {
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
    if (m.loc === 'water') {
      ctx.beginPath();
      ctx.rect(0, 0, SW, Math.round((G.GROUND - 3) * K));
      ctx.clip();
    }
    ctx.translate(Math.round(m.x * K) + (m.facing < 0 ? 1 : 0), Math.round(m.y * K) + Math.round((o.dy || 0) * SPS));
    ctx.scale(m.facing * (1 + sq * 0.5) * ds, (1 - sq) * ds);
    if (!o.hang && m.rot) {
      const step = Math.PI / 6;
      ctx.translate(0, -18 * SPS);
      ctx.rotate(Math.round(m.rot / step) * step);
      ctx.translate(0, 18 * SPS);
    }
    if (SMOOTH) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(m4c, -OX * SPS, -so * SPS, BW * SPS, BH * SPS);
    } else {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(mc, -DOX, -d0);
    }
    ctx.restore();
    if (m.loc === 'water' && m.y < G.GROUND + 26) {
      const wy = (G.GROUND - 3) * K;
      for (let i = 0; i < 3; i++) {
        const rad = ((G.time * 9 + i * 5) % 15) * K * 0.9 + 4;
        ctx.globalAlpha = Math.max(0, 1 - rad / (15 * K)) * 0.8;
        ctx.fillStyle = '#e6f5ff';
        for (let a = 0; a < 28; a++) {
          const ang = (a / 28) * Math.PI * 2;
          ctx.fillRect(Math.round(m.x * K + Math.cos(ang) * rad), Math.round(wy + Math.sin(ang) * rad * 0.25), Q, Q);
        }
      }
      ctx.globalAlpha = 1;
    }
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
        if (SMOOTH || bay(x, y) < dens) {
          const k = (y * SW + x) * 4;
          const c = t > 0.8 ? [255, 190, 110] : [255, 130, 90];
          img.data[k] = c[0];
          img.data[k + 1] = c[1];
          img.data[k + 2] = c[2];
          img.data[k + 3] = SMOOTH ? dens * 255 : 255;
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
    mountains(mtx, [[44, 74, 26, 0.46], [86, 46, 30, 0.42], [120, 40, 49, 0.46], [156, 42, 32, 0.42], [196, 66, 26, 0.4], [262, 82, 30, 0.38], [318, 76, 30, 0.42], [366, 83, 26, 0.4]], 114, { hazeStart: 94 });
  })();

  const WFX = 118;
  const WF_TOP = 88;
  const JCL = { x0: 62, x1: 196 };
  const jCliffTop = (x) => {
    if (x < JCL.x0 || x > JCL.x1) return 999;
    const e = Math.min(x - JCL.x0, JCL.x1 - x);
    let t = 84 + 3 * Math.sin(x * 0.21) + 2 * Math.sin(x * 0.67) + Math.max(0, 12 - e) * 1.6;
    if (Math.abs(x - WFX) < 6) t = WF_TOP;
    return t;
  };
  (function () {
    const r = rng(3);
    const HILL = ['#245e4c', '#2f725a', '#3c866a', '#4f9a7a', '#68b08e'].map(rgb);
    const hillTop = (x) => 96 + 6 * Math.sin(x * 0.07) + 4 * Math.sin(x * 0.19 + 2) + 2 * Math.sin(x * 0.5);
    paint(fcx, 0, 88, LW, 40, (x, y, sx, sy) => {
      const top = hillTop(x);
      if (y < top) return null;
      const d = y - top;
      const blob = vnoise(x / 7, y / 6);
      let t = 0.75 - d / 28 + (blob - 0.5) * 0.5;
      if (d < 1.2) t = 0.98;
      return pick(HILL, t, sx, sy);
    });
    for (let i = 0; i < 18; i++) {
      const x = r() * LW;
      if (x > JCL.x0 - 6 && x < JCL.x1 + 6) continue;
      const y = hillTop(x) + 6 + r() * 12;
      const rad = 4 + r() * 3;
      paint(fcx, x - rad, y - rad, rad * 2, rad * 2, (px, py, sx, sy) => {
        const d = Math.hypot(px - x, py - y) / rad;
        if (d > 1) return null;
        return pick(HILL, 0.55 + (1 - d) * 0.4 - (py - y) / rad * 0.3, sx, sy);
      });
    }
    paint(fcx, JCL.x0, 70, JCL.x1 - JCL.x0, 56, (x, y, sx, sy) => {
      const top = jCliffTop(x);
      if (y < top) return null;
      if (Math.abs(x - WFX) < 6) return pick(CLIFF, 0.12 + (fbm(x / 3, y / 3) - 0.5) * 0.3, sx, sy);
      const inner = Math.abs(x - WFX) < 11 ? -0.18 : 0;
      const e = Math.min(x - JCL.x0, JCL.x1 - x);
      const g = fbm(x / 5 + 11, y / 4 + 3);
      const reach = Math.max(0, 1 - e / 22) * 0.7 + Math.max(0, (y - 104) / 20) * 0.55;
      if (Math.abs(x - WFX) > 10 && g < reach - 0.15) return pick(HILL, 0.3 + g * 0.6 + (fbm(x / 1.6, y / 1.6) - 0.5) * 0.4, sx, sy);
      return rubblePixel(x, y, sx, sy, { cs: 9, moss: 0.32, shade: inner - Math.max(0, (y - 112) / 40), talus: 114 });
    });
    for (let x = JCL.x0 + 4; x < JCL.x1 - 2; x += 2.5 + r() * 3) {
      if (Math.abs(x - WFX) < 9) continue;
      if (r() < 0.55) pine(fcx, x, jCliffTop(x) + 1.5, 5 + r() * 6, 3.5 + r() * 2);
      else puffs(fcx, [[x, jCliffTop(x) - 0.5, 2 + r() * 1.5]], r);
    }
    const HILLP = ['#1d5040', '#245e4c', '#2f725a', '#3c866a', '#4f9a7a', '#68b08e'];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const e = Math.pow(r(), 1.6) * 20;
      const x = side < 0 ? JCL.x0 + e : JCL.x1 - e;
      const y = Math.max(jCliffTop(x) + 4, 96 + r() * 26 - e * 0.4);
      if (y > 124) continue;
      puffs(fcx, [[x, y, 2.4 + r() * 2.4], [x + side * 2.5, y + 1.5, 2 + r() * 2]], r, HILLP);
    }
    for (let x = -2; x < LW + 4; x += 3 + r() * 3) {
      if (x > JCL.x0 + 2 && x < JCL.x1 - 2) continue;
      for (let y = hillTop(x) + 2 + r() * 2; y < 124; y += 4.5 + r() * 2.5) puffs(fcx, [[x + (r() - 0.5) * 2, y, 2.4 + r() * 2.2]], r, HILLP);
    }
    for (let x = JCL.x0 + 2; x < JCL.x1 - 2; x += 4 + r() * 5) {
      if (Math.abs(x - WFX) < 10) continue;
      puffs(fcx, [[x, 120 + r() * 2, 2.6 + r() * 2]], r, HILLP);
    }
    for (let i = 0; i < 9; i++) {
      const x = JCL.x0 + 6 + r() * (JCL.x1 - JCL.x0 - 12);
      const y = 94 + r() * 20;
      if (Math.abs(x - WFX) < 10) continue;
      R(fcx, '#3f7a2e', x, y, 0.8, 6 + r() * 6);
    }
    ditherGrad(fcx, 0, 123, LW, 16, ['#86d4e4', '#5cb4d4', '#4498c4']);
    R(fcx, '#c8eef6', 0, 123, LW, 0.8);
    for (const [x, rw] of [[96, 6], [104, 4], [128, 5], [136, 7], [146, 4], [86, 4], [160, 5]]) boulder(fcx, x, 122.5, rw, { wet: true, moss: 0.25 });
    for (let x = 0; x < LW; x += 1) if (r() < 0.1) R(fcx, '#2d6e7a', x, 124.5 + r() * 3, 2, 0.6);
  })();

  (function () {
    const r = rng(11);
    const MIDL = ['#0f5236', '#1a7a42', '#2fa04c', '#5cc462', '#a6e488'];
    for (const tx of [10, 52, 96, 150, 201, 262, 318, 350]) {
      if (tx === 96 || tx === 150) continue;
      const top = 56 + Math.floor(r() * 20);
      limb(mdx, [[tx, 141], [tx + (r() - 0.5) * 2, (141 + top) / 2], [tx, top + 10]], 5, 3.6, { seed: tx });
      limb(mdx, [[tx, top + 14], [tx - 4, top + 8], [tx - 8, top + 3]], 2.4, 1.2, { seed: tx + 1 });
      limb(mdx, [[tx, top + 14], [tx + 4, top + 7], [tx + 9, top + 4]], 2.4, 1.2, { seed: tx + 2 });
      puffs(mdx, [[tx - 11, top + 5, 9], [tx + 11, top + 5, 9], [tx, top - 5, 10], [tx - 6, top - 1, 9], [tx + 6, top - 1, 9], [tx, top + 8, 9], [tx - 13, top + 10, 6], [tx + 13, top + 10, 6]], r, MIDL);
    }
    for (const [tx, top] of [[66, 62], [90, 70], [146, 66], [170, 58]]) {
      limb(mdx, [[tx, 141], [tx + (r() - 0.5) * 2, (141 + top) / 2], [tx, top + 10]], 5, 3.6, { seed: tx });
      limb(mdx, [[tx, top + 14], [tx - 4, top + 8], [tx - 8, top + 3]], 2.4, 1.2, { seed: tx + 1 });
      limb(mdx, [[tx, top + 14], [tx + 4, top + 7], [tx + 9, top + 4]], 2.4, 1.2, { seed: tx + 2 });
      puffs(mdx, [[tx - 11, top + 5, 9], [tx + 11, top + 5, 9], [tx, top - 5, 10], [tx - 6, top - 1, 9], [tx + 6, top - 1, 9], [tx, top + 8, 9], [tx - 13, top + 10, 6], [tx + 13, top + 10, 6]], r, MIDL);
    }
    for (const px of [30, 124, 232, 292]) {
      if (px === 124) continue;
      const top = 70 + Math.floor(r() * 10);
      for (let y = top; y < 140; y += 0.5) R(mdx, Math.floor(y) % 4 < 2 ? '#7a5a36' : '#5f4429', px + Math.sin(y * 0.05) * 2, y, 3, 0.5);
      for (const a of [-2.8, -2.2, -1.6, -0.9, -0.3, 0.2, 2.9]) frond(mdx, px + 1, top, a, 16, '#1b8744', '#33ad4f');
    }
    for (let x = -4; x < LW; x += 12 + Math.floor(r() * 9)) {
      if (x > 92 && x < 116) continue;
      puffs(mdx, [[x - 5, 133, 5.5], [x + 4, 132.5, 6], [x, 130, 5.5]], r);
    }
  })();

  (function () {
    const r = rng(7);
    const T = G.TREE;
    const GR = ['#23773a', '#2b9140', '#3fae4b', '#5cc85f', '#7bdc6a'].map(rgb);
    paint(bx, 0, 131, W, 16, (x, y, sx, sy) => pick(GR, 0.75 - (y - 133) / 16 + (fbm(x / 5, y / 3) - 0.5) * 0.5, sx, sy));
    R(bx, '#8fe478', 0, 133, W, 0.7);
    for (let x = 0; x < W; x += 0.6) {
      const h = 1 + r() * 4;
      R(bx, r() < 0.4 ? '#8fe478' : r() < 0.6 ? '#2b9140' : '#5cc85f', x, 133 - h + 1, 0.6, h);
    }
    const DIRT = ['#4e3420', '#5e4028', '#704e30', '#86603a', '#9c7448', '#b48a58'].map(rgb);
    paint(bx, 0, 146, W, 34, (x, y, sx, sy) => {
      const n = fbm(x / 7, y / 3.5);
      let t = 0.72 - (y - 146) / 50 + (n - 0.5) * 0.7;
      if (y < 147) t = 0.98;
      if (vnoise(x / 1.4, y / 1.1) > 0.86) t -= 0.35;
      return pick(DIRT, t, sx, sy);
    });
    for (let i = 0; i < 24; i++) {
      const x = r() * W;
      const y = 150 + r() * 26;
      for (let k = 0; k < 5; k++) R(bx, k % 2 ? '#3f9a46' : '#5cc85f', x + k * 0.8 + (r() - 0.5), y - r() * 2.4, 0.6, 1.4 + r() * 1.4);
    }
    for (let i = 0; i < 12; i++) boulder(bx, r() * W, 156 + r() * 20, 3 + r() * 3, {});
    for (let i = 0; i < 30; i++) {
      const x = Math.floor(r() * W);
      const col = ['#ff5a5a', '#ffe45c', '#ffffff', '#ff9ad2', '#b48cff'][Math.floor(r() * 5)];
      R(bx, '#2a8a3c', x, 130, 0.8, 4);
      R(bx, '#3fae4b', x + 0.8, 132, 1.2, 0.8);
      R(bx, col, x - 1, 128, 2.8, 1);
      R(bx, col, x - 0.1, 127, 1, 3);
      R(bx, '#ffd93a', x - 0.1, 128, 1, 1);
    }
    for (let i = 0; i < 8; i++) {
      const x = r() * W;
      if (Math.abs(x - 78) < 14 || Math.abs(x - 250) < 20) continue;
      puffs(bx, [[x, 136, 4], [x + 4, 137, 3.4]], r);
    }
    for (let y = 134; y < 152; y += 0.5) {
      for (let x = 205; x < 296; x += 0.5) {
        const d = Math.abs(x - 250) / 45 + Math.abs(y - 143) / 14;
        if (d < 1 && (1 - d) * 0.6 > bay(Math.floor(x * K), Math.floor(y * K))) R(bx, 'rgba(8,24,30,0.32)', x, y, 0.5, 0.5);
      }
    }
    for (let t = 0; t <= 1; t += 0.01) {
      const y = 147 + (131 - 147) * t;
      const half = 8.5 - 5 * t;
      for (let x = 78 - half; x < 78 + half; x += 0.5) {
        const e = Math.abs(x - 78) / half;
        const c = e > 0.88 ? '#6a8a3a' : e < 0.35 ? '#c09a62' : '#a8824e';
        R(bx, c, x, y, 0.5, 0.5);
      }
    }
    const tx = T.x - T.w / 2;
    limb(bx, [[T.x, 152], [T.x - 1, 110], [T.x + 1, 70], [T.x, 44]], T.w + 2, T.w - 2, { moss: 0.22, seed: 3 });
    for (const [ex, ey, w] of [[T.x - 14, 152, 5], [T.x + 15, 152, 5], [T.x - 7, 153, 3.5], [T.x + 8, 153, 3.5]]) limb(bx, [[T.x + (ex < T.x ? -2 : 2), 141], [T.x + (ex - T.x) * 0.45, 147], [ex, ey]], w, 1, { seed: ex });
    limb(bx, [[T.x - 2, 60], [T.x - 12, 46], [T.x - 22, 36]], 4.2, 2, { seed: 11 });
    limb(bx, [[T.x + 2, 56], [T.x + 12, 42], [T.x + 24, 34]], 4.2, 2, { seed: 12 });
    limb(bx, [[T.x, 48], [T.x + 2, 32], [T.x - 2, 22]], 3.6, 1.6, { seed: 13 });
    limb(bx, [[T.x + 3, 96], [T.x + 16, 92], [T.x + 30, 86]], 3.6, 1.4, { seed: 14 });
    puffs(bx, [[212, 34, 12], [230, 20, 14], [252, 14, 14], [274, 22, 13], [292, 36, 11], [206, 50, 9], [226, 40, 13], [248, 34, 13], [270, 40, 13], [288, 52, 9], [222, 58, 9], [244, 56, 11], [264, 58, 10]], r);
    limb(bx, [[tx + 2, T.branchY + 3], [228, T.branchY + 2.4], [204, T.branchY + 3]], 6, 3, { seed: 15, moss: 0.15 });
    limb(bx, [[224, T.branchY + 2], [216, T.branchY - 4], [211, T.branchY - 9]], 1.8, 0.8, { seed: 16 });
    R(bx, '#2a1c10', T.x - 1, 106, 3, 4);
    R(bx, '#432c1a', T.x, 107, 2, 2);
    vine(bx, 236, T.branchY + 4, 222, T.branchY + 4, 4, r);
    vine(bx, 220, T.branchY + 4, 208, T.branchY + 4, 3, r);
    puffs(bx, [[203, 77, 6], [198, 82, 4.5], [208, 70, 4], [279, 84, 6], [286, 81, 4.5]], r);
    puffs(bx, [[226, 58, 7], [262, 60, 7], [244, 62, 6]], r);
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
        const md = (n - 0.45) * 3 * fade;
        if (SMOOTH ? md > 0 : md > bay(x, y)) {
          const k = (y * mw + x) * 4;
          img.data[k] = 235;
          img.data[k + 1] = 246;
          img.data[k + 2] = 242;
          img.data[k + 3] = SMOOTH ? Math.min(1, md) * 255 : 255;
        }
      }
    }
    mscx.putImageData(img, 0, 0);
  })();

  const tintCol = () => 'rgb(' + L.tint.map((v) => Math.round(v)).join(',') + ')';
  const cloudCol = () => 'rgb(' + L.tint.map((v) => Math.round(lerp(v, 255, 0.3))).join(',') + ')';

  const clouds = [
    { x: 30, y: 14, w: 40, h: 13, s: 3, sp: cloudSprite(5, 40, 13) },
    { x: 150, y: 32, w: 46, h: 14, s: 2, sp: cloudSprite(9, 46, 14) },
    { x: 250, y: 10, w: 30, h: 11, s: 4, sp: cloudSprite(13, 30, 11) },
    { x: 100, y: 54, w: 26, h: 9, s: 1.5, sp: cloudSprite(17, 26, 9) },
  ];
  G.clouds = clouds;
  const [cloudC, cdx] = mk(SW, 80 * K);
  function drawClouds(ctx) {
    cdx.clearRect(0, 0, SW, cloudC.height);
    const put = () => {
      for (const c of clouds) cdx.drawImage(c.sp.c, Math.round(c.x * K), Math.round(c.y * K));
    };
    for (const c of clouds) {
      c.x += c.s * G.dt;
      if (c.x > W + 10) c.x = -c.w - 4;
    }
    put();
    const t = L.tint;
    if (t[0] < 253 || t[1] < 253 || t[2] < 253) {
      cdx.globalCompositeOperation = 'multiply';
      cdx.fillStyle = cloudCol();
      cdx.fillRect(0, 0, SW, cloudC.height);
      cdx.globalCompositeOperation = 'destination-in';
      put();
      cdx.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(cloudC, 0, 0);
  }

  const birds = [{ x: 40, y: 30, v: 18, p: 0 }, { x: 220, y: 22, v: 14, p: 2 }];
  G.birds = birds;
  function drawBirds(ctx) {
    if (L.daylight < 0.3) return;
    for (const b of birds) {
      b.x += b.v * G.dt;
      if (b.x > W + 6) b.x = -6;
      const y = b.y + Math.sin(G.time * 1.3 + b.p) * 4;
      if (MD.bird) {
        MD.bird(ctx, b.x, y, G.time * 4 + b.p);
        continue;
      }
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
        if (MD.star) {
          MD.star(ctx, s, tw);
          continue;
        }
        R(ctx, '#ffffff', s.x, s.y, s.b ? 1.6 : 1, s.b ? 1.6 : 1);
        if (s.b && tw > 0.85) {
          R(ctx, '#ffffff', s.x - 1, s.y + 0.3, 1, 0.6);
          R(ctx, '#ffffff', s.x + 1.6, s.y + 0.3, 1, 0.6);
        }
      }
      ctx.globalAlpha = 1;
    }
    const sun = L.sun;
    if (sun.y < 160 && G.drawSunModern) G.drawSunModern(ctx, sun);
    else if (sun.y < 160) {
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
    if (mo.y < 160 && L.night > 0.05 && MD.moon) MD.moon(ctx, mo, Math.min(1, L.night * 1.5));
    else if (mo.y < 160 && L.night > 0.05) {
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
      if (MD.butterfly) {
        MD.butterfly(ctx, f);
        continue;
      }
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
      if (MD.firefly) {
        MD.firefly(ctx, x, y, a * fl);
        continue;
      }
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
      if (MD.leaf) {
        MD.leaf(ctx, x, l.y, l.ph);
        continue;
      }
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
    for (let yy = WF_TOP; yy < 123; yy += 0.6) {
      const u = (yy - WF_TOP) / (123 - WF_TOP);
      const hw = 4 + u * 2.5;
      for (let xx = -hw; xx < hw; xx += 0.7) {
        const v = Math.sin(yy * 0.5 - t * 15 + xx * 2.1) + Math.sin(yy * 0.2 - t * 9 + xx * 0.8);
        const e = Math.abs(xx) / hw;
        let c = v > 1.0 ? '#ffffff' : v > 0.1 ? '#e2f6fb' : v > -0.9 ? '#a8dcec' : '#78c2de';
        if (e > 0.82 && v < 0.6) c = '#8ab8c8';
        R(ctx, c, WFX + xx + offD, yy, 0.7, 0.6);
      }
    }
    R(ctx, '#ffffff', WFX - 4.5 + offD, WF_TOP - 0.8, 9, 1.2);
    const rx = WFX + 0.8 + offD;
    disc(ctx, rx, 106, 2.6, '#46484c');
    disc(ctx, rx - 0.4, 105.5, 1.9, '#6a6c70');
    disc(ctx, rx - 0.9, 104.9, 0.9, '#8e9094');
    for (let i = 0; i < 6; i++) {
      const s = Math.sin(t * 9 + i * 1.7);
      R(ctx, s > 0 ? '#ffffff' : '#d8f3fb', rx - 3 + i, 103.4 + Math.sin(t * 6 + i) * 0.5, 0.9, 0.9);
      R(ctx, '#e2f6fb', rx - 2.4 + i * 0.6, 109 + ((t * 18 + i * 3) % 6), 0.7, 1);
    }
    for (let i = 0; i < 16; i++) {
      const s = Math.sin(t * 7 + i * 2.1);
      R(ctx, s > 0 ? '#ffffff' : '#d8f3fb', WFX - 10 + i * 1.3 + offD, 121.5 + Math.sin(t * 5 + i) * 1.4, 1.6, 1.2);
    }
    for (let i = 0; i < 10; i++) {
      const u = (t * 0.5 + i * 0.137) % 1;
      ctx.globalAlpha = (1 - u) * 0.55;
      disc(ctx, WFX - 9 + ((i * 29) % 18) + Math.sin(t + i) * 2 + offD, 121 - u * 12, 1 + u * 2, '#ffffff');
    }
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
      if (MD.particle) {
        MD.particle(ctx, p);
        continue;
      }
      ctx.fillStyle = p.c;
      const x = Math.round(p.x * K);
      const y = Math.round(p.y * K);
      if (p.kind === 'spark') {
        const s2 = 2 * Q;
        ctx.fillRect(x, y, s2, s2);
        if (p.life > p.max * 0.4) {
          ctx.fillRect(x - s2, y, s2, s2);
          ctx.fillRect(x + s2, y, s2, s2);
          ctx.fillRect(x, y - s2, s2, s2);
          ctx.fillRect(x, y + s2, s2, s2);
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
    if (MD.bubble) return MD.bubble(ctx, b);
    ctx.save();
    ctx.scale(Q, Q);
    const K = 2;
    const SW = Math.round(G.W * 2);
    const SPS = K / 1.5;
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
    ctx.restore();
  }

  G.render = function (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (G.shakeT > 0) ctx.translate(Math.round((Math.random() - 0.5) * 2 * G.shakeM), Math.round((Math.random() - 0.5) * 2 * G.shakeM));
    const off = (k) => Math.round(-(m.x - W / 2) * k * K) - Math.round(30 * K);
    const offD = (k) => off(k) / K;

    drawSky(ctx);
    drawRays(ctx);

    const S = G.scenes[G.scene];
    const k = S.k;
    wx.clearRect(0, 0, SW, SH);
    wx.drawImage(S.mtn, off(k.mtn), 0);
    wx.drawImage(S.far, off(k.far), 0);
    if (S.drawFar) S.drawFar(wx, offD(k.far), off(k.far));
    drawMist(wx, S.mist ? S.mist[0] : 96, 2, S.mist ? S.mist[2] : 0.3, off(0.05));
    wx.drawImage(S.mid, off(k.mid), 0);
    if (S.drawMid) S.drawMid(wx, offD(k.mid), off(k.mid));
    drawMist(wx, S.mist ? S.mist[1] : 118, -3, 0.28, off(0.09));
    for (const fn of G.hooks.back) fn(wx);
    wx.drawImage(S.scene, 0, 0);
    if (S.drawWater) S.drawWater(wx, offD(k.far));
    for (const fn of G.hooks.ground) fn(wx);
    if (S.drawNear) S.drawNear(wx);
    G.drawMonkey(wx);
    drawFx(wx);
    if (S.drawOver) S.drawOver(wx, offD(k.far));
    wx.drawImage(S.fore, off(k.fore), 0);
    const bo = off(k.fore);
    const bladeOk = S.blades || (() => true);
    for (let x = 0; x < W + 20; x += 2) {
      if (!bladeOk(x)) continue;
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
    const F = G.fade;
    if (F.zoom !== 1) {
      ctx.translate(F.cx * K, F.cy * K);
      ctx.scale(F.zoom, F.zoom);
      ctx.translate(-F.cx * K, -F.cy * K);
    }
    ctx.drawImage(worldC, 0, 0);
    drawFireflies(ctx);
    for (const fn of G.hooks.front) fn(ctx);
    drawBubble(ctx);
    ctx.restore();
    if (F.a > 0) {
      ctx.fillStyle = 'rgba(8,12,30,' + F.a.toFixed(3) + ')';
      ctx.fillRect(0, 0, SW, SH);
    }
  };

  G.scenes.jungle = {
    id: 'jungle',
    mtn: mtnC, far: farC, mid: midC, scene: sceneC, fore: foreC,
    k: { mtn: 0.015, far: 0.035, mid: 0.07, fore: -0.12 },
    tree: G.TREE,
    bounds: [12, W - 12],
    exits: { lake: { x: 78, y1: 129 } },
    entry: { lake: { x: 78, y1: 129, facing: 1 } },
    drawFar(c, od) {
      drawWater(c, od);
      drawSparkles(c, od);
    },
    drawNear(c) {
      if (!G.modern) drawVines(c);
      drawLeaves(c);
      drawButterflies(c);
    },
  };
})();
