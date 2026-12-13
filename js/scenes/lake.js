(function () {
  const G = window.Game;
  const { K, SW, SH, LW, mk, R, rng, disc, bay, rgb, vnoise, fbm, pick, paint, mountains, rockPixel, rubblePixel, limb, vine, pine, boulder, puffs, CLIFF } = G.gfx;
  const W = G.W;
  const L = G.light;

  const T = { x: 64, w: 11, climbX: 74, perchX: 84, hangX: 120, tipX: 146, branchY: 80, hangY: 85, facing: -1 };
  const WFX = 195;
  const WF_TOP = 79;
  const WF_BOT = 127;
  const WATER_TOP = 127;

  const SHORE = [[122, -4], [124, 20], [130, 38], [136, 60], [142, 94], [148, 118], [155, 132], [165, 144], [181, 154]];
  function shoreBase(y) {
    if (y <= SHORE[0][0]) return -10;
    for (let i = 0; i < SHORE.length - 1; i++) {
      const [y0, x0] = SHORE[i];
      const [y1, x1] = SHORE[i + 1];
      if (y <= y1) {
        const u = (y - y0) / (y1 - y0);
        return x0 + (x1 - x0) * u * u * (3 - 2 * u);
      }
    }
    return SHORE[SHORE.length - 1][1];
  }
  const shoreX = (y) => {
    const b = shoreBase(y);
    if (b < 0) return b;
    const wob = 2.2 * Math.sin(y * 0.55) + 1.4 * Math.sin(y * 1.37 + 1.3) + 3 * Math.exp(-Math.pow((y - 160) / 4, 2)) - 2.4 * Math.exp(-Math.pow((y - 140) / 3, 2));
    return b + wob * Math.min(1, (y - 122) / 6);
  };
  const waterTop = (x) => WATER_TOP + 0.6 * Math.sin(x * 0.31) + 0.5 * Math.sin(x * 0.93 + 1);
  G.lakeShoreX = shoreX;

  const [mtnC, mtx] = mk(LW * K, SH);
  const [farC, fcx] = mk(LW * K, SH);
  const [midC] = mk(LW * K, SH);
  const [sceneC, bx] = mk(SW, SH);
  const [foreC, fx] = mk(LW * K, SH);

  const WATER = ['#1c5c5c', '#226c6a', '#2a7e78', '#36948a', '#48aa9c', '#62bfae'].map(rgb);
  const GRASS = ['#3f7a2c', '#4f8f34', '#62a63c', '#7cbc48', '#9ccf5a', '#c4e07a'].map(rgb);
  const LEAF = ['#1f4a1c', '#2e6626', '#3f8230', '#5c9e3a', '#86bc4e'];

  mountains(mtx, [[92, 50, 38, 0.4], [134, 35, 40, 0.46], [168, 43, 32, 0.42], [206, 30, 46, 0.46], [248, 37, 36, 0.44], [282, 50, 32, 0.4], [334, 44, 42, 0.42]], 100, { hazeStart: 78 });

  const leftTop = (x) => (x < 186 ? Math.min(66 + (x - 120) * 0.05, 22 + Math.max(0, x - 46) * 0.95) + 2.5 * Math.sin(x * 0.19) + 1.5 * Math.sin(x * 0.61) : 999);
  const rightTop = (x) => (x > 204 ? Math.max(14, Math.min(71 - (x - 204) * 0.05, 71 - (x - 262) * 0.85)) + 2.5 * Math.sin(x * 0.17) + 1.5 * Math.sin(x * 0.55) : 999);
  const notch = (x) => (Math.abs(x - WFX) <= 10 ? WF_TOP - 1 + Math.pow(Math.abs(x - WFX) / 10, 2) * -6 : 999);
  const lumps = (x) => -4.2 * Math.max(0, Math.sin(x * 0.29 + 1.1)) - 3 * Math.max(0, Math.sin(x * 0.61 + 0.4)) - 3.4 * Math.pow(vnoise(x / 4.5, 8.2), 3) * 2;
  const cliffTop = (x) => {
    const base = Math.min(leftTop(x), rightTop(x));
    const n = notch(x);
    if (n < 900 && n < base + 3) return n;
    return Math.min(base + lumps(x) + 3, n);
  };

  (function buildFar() {
    const r = rng(41);
    paint(fcx, 0, 6, LW, 124, (x, y, sx, sy) => {
      const top = cliffTop(x);
      if (y < top) return null;
      const dg = Math.abs(x - WFX);
      if (dg < 7.5 && y > WF_TOP) return pick(CLIFF, 0.08 + (fbm(x / 3, y / 3) - 0.5) * 0.3, sx, sy);
      let shade = -Math.max(0, (y - 110) / 36);
      if (dg < 16) shade -= (16 - dg) / 40;
      return rubblePixel(x, y, sx, sy, { cs: 13, moss: 0.3, shade: shade + Math.min(0, (y - top - 6) / 40) * -0.6, talus: 112 });
    });
    for (let x = 2; x < LW; x += 2.6 + r() * 3.4) {
      if (Math.abs(x - WFX) < 13) continue;
      const ty = cliffTop(x);
      if (ty > 200) continue;
      const big = r();
      if (big < 0.75) pine(fcx, x, ty + 1.8, 7 + r() * 9, 4 + r() * 2.5);
      else puffs(fcx, [[x, ty - 0.5, 2.5 + r() * 1.5]], r, LEAF);
    }
    for (let i = 0; i < 30; i++) {
      const x = r() * LW;
      if (Math.abs(x - WFX) < 14) continue;
      const ty = cliffTop(x);
      if (ty > 200) continue;
      const onTop = i < 12;
      const y = onTop ? ty + 1.5 : 108 + r() * 16;
      boulder(fcx, x, y, onTop ? 4 + r() * 5 : 3 + r() * 6, { moss: 0.3 });
    }
    for (let i = 0; i < 22; i++) {
      const x = r() * LW;
      if (Math.abs(x - WFX) < 16) continue;
      const ty = cliffTop(x);
      const y = ty + 8 + r() * (118 - ty - 8);
      if (y > 120) continue;
      puffs(fcx, [[x, y, 1.8 + r() * 1.6], [x + 2.5, y + 0.6, 1.5 + r() * 1.2]], r, LEAF);
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * LW;
      if (Math.abs(x - WFX) < 12) continue;
      const ty = cliffTop(x);
      R(fcx, '#3f7a2e', x, ty + 3 + r() * 20, 0.7, 5 + r() * 10);
    }
    for (const [x, y, rw] of [[176, 125, 6], [184, 126, 4], [210, 125.5, 7], [222, 126, 5], [168, 126, 4], [234, 125, 5]]) boulder(fcx, x, y, rw, { wet: true, moss: 0.2 });
  })();

  (function buildScene() {
    const r = rng(67);
    const SAND = rgb('#cbbf98');
    const WETS = rgb('#7c7458');
    const FOAM = rgb('#e8f8f0');
    const slopeTop = (x) => 122 - Math.max(0, x - 236) * 0.3 + 1.6 * Math.sin(x * 0.4) + 1.2 * Math.sin(x * 1.3);
    paint(bx, 0, 96, W, 84, (x, y, sx, sy) => {
      const e = shoreX(y);
      const wt = waterTop(x);
      if (x > 236 && y >= slopeTop(x) && y < wt + 1.2) {
        const n = fbm(x / 4, y / 3);
        return pick(GRASS, 0.25 + n * 0.6 - (y - slopeTop(x)) / 30, sx, sy);
      }
      if (y < wt) return null;
      const dist = x - e;
      if (dist >= 0 || y < SHORE[0][0]) {
        const yy = y - wt;
        let t = yy < 7 ? 0.15 + yy * 0.04 : 0.95 - (y - WATER_TOP - 7) / 70;
        if (Math.abs(x - WFX) < 22 && yy < 30) t += (1 - Math.abs(x - WFX) / 22) * (1 - yy / 30) * 0.5;
        t += (vnoise(x / 9, y / 1.3) - 0.5) * 0.25;
        let c = pick(WATER, t, sx, sy);
        if (y >= SHORE[0][0] && dist < 8) {
          if (G.smooth) c = G.gfx.mixRGB(c, pick(WATER, 0.98, sx, sy), Math.min(1, (1 - dist / 8) * 0.9));
          else if ((1 - dist / 8) * 0.9 > bay(sx, sy)) c = pick(WATER, 0.98, sx, sy);
          if (dist < 1.4) c = FOAM;
        }
        return c;
      }
      if (dist > -1.6) return SAND;
      if (dist > -2.8) return WETS;
      if (dist > -4.4 && vnoise(x / 1.2, y / 1.2) > 0.45) return pick(CLIFF, 0.45 + vnoise(x, y) * 0.4, sx, sy);
      const n = fbm(x / 6, y / 4);
      if (n > 0.71 && y > 136) return pick(['#6a5032', '#82623c', '#9a7848'], (n - 0.71) * 6, sx, sy);
      return pick(GRASS, 0.82 - (y - 124) / 70 + (n - 0.5) * 0.8, sx, sy);
    });

    for (let i = 0; i < 520; i++) {
      const y = 124 + r() * 56;
      const x = r() * (shoreX(y) - 4);
      const tall = r() * 2.6;
      R(bx, r() < 0.45 ? '#d4eb8a' : r() < 0.5 ? '#3f7a2c' : '#9ccf5a', x, y - tall, 0.6, 0.8 + tall);
    }
    for (let i = 0; i < 26; i++) {
      const y = 132 + r() * 44;
      const x = r() * (shoreX(y) - 12);
      const col = ['#ffffff', '#ffe45c', '#ffb0d8', '#c0a0ff'][Math.floor(r() * 4)];
      R(bx, col, x, y, 1.2, 1);
    }
    for (let i = 0; i < 10; i++) {
      const y = 140 + r() * 36;
      const x = r() * (shoreX(y) - 18);
      boulder(bx, x, y, 1.6 + r() * 1.6, {});
    }
    for (const [x, y, rw, m] of [[248, 121, 7, 0.4], [262, 118, 9, 0.4], [280, 114, 8, 0.5], [298, 110, 10, 0.4], [314, 106, 8, 0.4], [272, 124, 6, 0.2], [292, 122, 7, 0.3], [308, 120, 6, 0.3], [242, 125, 5, 0.2]]) boulder(bx, x, y, rw, { moss: m, wet: y > 120 });
    for (const [yy, rw] of [[131, 5], [146, 4], [158, 5], [171, 6]]) boulder(bx, shoreX(yy) - 1, yy, rw, { wet: true, moss: 0.25 });
    boulder(bx, 9, 128, 13, { moss: 0.35 });
    boulder(bx, 22, 126, 7, { moss: 0.2 });

    for (let y = 136; y < 152; y += 0.5) {
      for (let x = 20; x < 120; x += 0.5) {
        if (x > shoreX(y) - 2) continue;
        const d = Math.abs(x - 70) / 50 + Math.abs(y - 145) / 7;
        if (d < 1 && (1 - d) * 0.6 > bay(Math.floor(x * K), Math.floor(y * K))) R(bx, 'rgba(20,40,20,0.3)', x, y, 0.5, 0.5);
      }
    }

    const canopy = [[22, 58, 12], [36, 44, 13], [56, 36, 14], [78, 40, 12], [94, 54, 10], [14, 76, 11], [30, 68, 13], [50, 58, 13], [72, 60, 12], [90, 72, 9], [20, 94, 10], [38, 88, 12], [58, 82, 11], [76, 86, 9], [34, 104, 8], [52, 100, 9]];
    limb(bx, [[T.x - 2, 70], [T.x - 14, 56], [T.x - 28, 46]], 4.2, 1.8, { seed: 21 });
    limb(bx, [[T.x - 2, 62], [T.x + 4, 48], [T.x + 16, 38]], 4.2, 1.8, { seed: 22 });
    limb(bx, [[T.x - 4, 96], [T.x - 18, 90], [T.x - 34, 80]], 3.6, 1.4, { seed: 23 });
    puffs(bx, canopy, r, LEAF);
    limb(bx, [[T.x, 151], [T.x - 1, 120], [T.x - 3, 96], [T.x - 5, 66]], T.w + 2, T.w - 4, { moss: 0.24, seed: 7 });
    for (const [ex, ey, w] of [[T.x - 13, 151, 5], [T.x + 14, 151, 5], [T.x - 6, 153, 3.5], [T.x + 7, 153, 3.2]]) limb(bx, [[T.x + (ex < T.x ? -2 : 2), 141], [T.x + (ex - T.x) * 0.45, 147], [ex, ey]], w, 1, { seed: ex + 50 });
    limb(bx, [[T.x - 1, T.branchY + 3.6], [96, T.branchY + 2.6], [124, T.branchY + 2.2], [T.tipX + 3, T.branchY + 1.6]], 7, 3, { seed: 24, moss: 0.12 });
    limb(bx, [[112, T.branchY + 2], [122, T.branchY - 6], [128, T.branchY - 13]], 2, 0.8, { seed: 25 });
    limb(bx, [[T.x + 2, 124], [86, 126], [108, 129], [130, 127]], 4.6, 1.6, { seed: 26 });
    vine(bx, 82, T.branchY + 4, 100, T.branchY + 4, 5, r);
    vine(bx, 102, T.branchY + 3.6, 118, T.branchY + 3.6, 4, r);
    vine(bx, 124, T.branchY + 3, 138, T.branchY + 3, 3.5, r);
    vine(bx, 88, 127, 104, 129, 3, r);
    puffs(bx, [[T.tipX + 3, T.branchY - 3, 7], [T.tipX - 4, T.branchY - 6, 5], [T.tipX + 8, T.branchY + 1, 4.5], [128, T.branchY - 15, 5], [131, 123, 7], [124, 120, 5], [137, 127, 4.5], [110, 124, 4]], r, LEAF);
    R(bx, '#2a1c10', T.x - 4, 110, 3, 4);
    R(bx, '#432c1a', T.x - 3, 111, 2, 2);
  })();

  const [treeC, tcx] = mk(SW, SH);
  (function buildTreeOverlay() {
    const r = rng(91);
    tcx.save();
    tcx.beginPath();
    tcx.rect(0, 120 * K, SW, SH);
    tcx.clip();
    limb(tcx, [[T.x, 151], [T.x - 1, 120], [T.x - 3, 96], [T.x - 5, 66]], T.w + 2, T.w - 4, { moss: 0.24, seed: 7 });
    for (const [ex, ey, w] of [[T.x - 13, 151, 5], [T.x + 14, 151, 5], [T.x - 6, 153, 3.5], [T.x + 7, 153, 3.2]]) limb(tcx, [[T.x + (ex < T.x ? -2 : 2), 141], [T.x + (ex - T.x) * 0.45, 147], [ex, ey]], w, 1, { seed: ex + 50 });
    limb(tcx, [[T.x + 2, 124], [86, 126], [108, 129], [130, 127]], 4.6, 1.6, { seed: 26 });
    vine(tcx, 88, 127, 104, 129, 3, r);
    puffs(tcx, [[131, 123, 7], [137, 127, 4.5], [110, 124, 4]], r, LEAF);
    tcx.restore();
  })();

  (function buildFore() {
    const r = rng(77);
    for (let x = -4; x < 140; x += 1.2) {
      const h = 3 + r() * 10;
      const lean = (r() - 0.5) * 3;
      for (let k = 0; k < h; k += 0.6) R(fx, k > h - 2 ? '#d4eb8a' : r() < 0.5 ? '#6aa242' : '#4f8f34', x + lean * (k / h), 182 - k, 0.7, 0.6);
    }
    boulder(fx, 162, 177, 16, { moss: 0.4 });
  })();

  const fish = { active: false, t: 0, x: 0, y: 140, next: 4 };
  const rippleRings = [];
  function ring(c, cx, cy, rad, a) {
    c.globalAlpha = a;
    c.fillStyle = '#e6f8f2';
    for (let k = 0; k < 24; k++) {
      const ang = (k / 24) * Math.PI * 2;
      c.fillRect(Math.round((cx + Math.cos(ang) * rad) * K), Math.round((cy + Math.sin(ang) * rad * 0.28) * K), G.Q, G.Q);
    }
    c.globalAlpha = 1;
  }

  function drawWaterfall(c, od) {
    const t = G.time;
    for (let yy = WF_TOP; yy < WF_BOT; yy += 0.6) {
      const u = (yy - WF_TOP) / (WF_BOT - WF_TOP);
      const hw = 6.5 + u * 5;
      for (let xx = -hw; xx < hw; xx += 0.7) {
        const v = Math.sin(yy * 0.45 - t * 15 + xx * 1.9) + Math.sin(yy * 0.19 - t * 9 + xx * 0.7);
        const edge = Math.abs(xx) / hw;
        let col = v > 1.0 ? '#ffffff' : v > 0.1 ? '#e6f6f4' : v > -0.9 ? '#a8dcd8' : '#6fbcb8';
        if (edge > 0.85 && v < 0.5) col = '#5e9a98';
        R(c, col, WFX + xx + od, yy, 0.7, 0.6);
      }
    }
    R(c, '#ffffff', WFX - 7 + od, WF_TOP - 1, 14, 1.2);
    const rx = WFX + 1 + od;
    disc(c, rx, 103, 3.6, '#46484c');
    disc(c, rx - 0.6, 102.4, 2.6, '#6a6c70');
    disc(c, rx - 1.2, 101.6, 1.2, '#8e9094');
    for (let i = 0; i < 8; i++) {
      const s = Math.sin(t * 9 + i * 1.7);
      R(c, s > 0 ? '#ffffff' : '#d8f2ee', rx - 4 + i, 99.5 + Math.sin(t * 6 + i) * 0.6, 1, 1);
      R(c, '#e6f6f4', rx - 3 + i * 0.8, 107 + ((t * 20 + i * 3) % 8), 0.8, 1.2);
    }
  }

  function drawWater(c, od) {
    const t = G.time;
    const wx = WFX + od;
    for (let y = WATER_TOP; y < 162; y += 1.2) {
      const u = (y - WATER_TOP) / 35;
      c.globalAlpha = Math.max(0, 0.7 - u * 0.7);
      for (let k = -1; k < 2; k++) {
        const x = wx + k * 7 + Math.sin(t * 2 + y * 0.7 + k) * (2 + u * 5);
        R(c, k === 0 ? '#ffffff' : '#bfeee4', x - 2, y, 4 + u * 4, 0.8);
      }
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 28; i++) {
      const s = Math.sin(t * 6 + i * 2.3);
      R(c, s > 0 ? '#ffffff' : '#e2f6f2', wx - 17 + i * 1.25, WF_BOT - 1.2 + Math.sin(t * 4 + i) * 1.3, 2.4, 1.8);
    }
    for (let i = 0; i < 16; i++) {
      const u = (t * 0.45 + i * 0.137) % 1;
      c.globalAlpha = (1 - u) * 0.5;
      disc(c, wx - 16 + ((i * 29) % 32) + Math.sin(t + i) * 3, WF_BOT - 2 - u * 18, 2 + u * 3, '#ffffff');
    }
    c.globalAlpha = 1;

    for (let row = 0; row < 16; row++) {
      const y = WATER_TOP + 3 + row * 3.2;
      const e = shoreX(y) + 6;
      for (let x = 6 + ((row * 17) % 23); x < W + 10; x += 22) {
        const xx = x + Math.sin(t * 0.7 + row + x * 0.05) * 3;
        if (xx < e || Math.abs(xx - wx) < 12) continue;
        c.globalAlpha = 0.35 + 0.25 * Math.sin(t * 1.3 + x + row);
        R(c, row < 3 ? '#62bfae' : '#bfe8dc', xx, y, 3 + (row % 4), 0.7);
      }
    }
    c.globalAlpha = 1;
    if (L.daylight > 0.3 && L.sun.y < 130) {
      for (let y = WATER_TOP + 1; y < 178; y += 1.6) {
        const x = L.sun.x + Math.sin(t * 3 + y * 0.8) * 2 - 3;
        if (x < shoreX(y) + 4) continue;
        c.globalAlpha = L.daylight * 0.4 * Math.max(0, 1 - (y - WATER_TOP) / 50);
        R(c, '#fff8d0', x, y, 5 + Math.sin(y + t) * 2, 0.8);
      }
      c.globalAlpha = 1;
    }

    for (let y = SHORE[0][0] + 1; y < 181; y += 0.9) {
      const e = shoreX(y);
      const lap = Math.sin(t * 1.6 + y * 0.35);
      if (Math.sin(y * 0.8 + t * 2.1) > -0.3) R(c, '#f4fff8', e + 0.8 + lap * 0.8, y, 1.4, 0.9);
      if (Math.sin(y * 0.5 - t * 1.3) > 0.2) R(c, '#c8ece0', e + 3.2 + lap * 0.8, y, 1.4, 0.9);
    }
    for (let x = 0; x < W; x += 1.2) {
      if (Math.abs(x - wx) < 16 || x < shoreX(124)) continue;
      if (Math.sin(x * 0.6 + t * 1.8) > 0.3) R(c, '#e6f8f2', x, waterTop(x) + 0.3, 1.2, 0.7);
    }

    fish.next -= G.dt;
    if (!fish.active && fish.next <= 0) {
      fish.active = true;
      fish.t = 0;
      fish.y = 138 + Math.random() * 30;
      fish.x = shoreX(fish.y) + 22 + Math.random() * Math.max(10, W - shoreX(fish.y) - 50);
      fish.next = 5 + Math.random() * 5;
      rippleRings.push({ x: fish.x, y: fish.y, t: 0 });
    }
    if (fish.active) {
      fish.t += G.dt;
      const u = fish.t / 0.8;
      if (u >= 1) {
        fish.active = false;
        rippleRings.push({ x: fish.x + 14, y: fish.y, t: 0 });
      } else {
        const x = fish.x + u * 14;
        const y = fish.y - Math.sin(u * Math.PI) * 15;
        R(c, '#cfd8e0', x, y, 4, 1.6);
        R(c, '#ff9a3c', x + (u < 0.5 ? -1.5 : 4), y - 0.3, 1.6, 2.2);
        R(c, '#ffffff', x + 1, y, 1, 0.8);
      }
    }
    for (let i = rippleRings.length - 1; i >= 0; i--) {
      const rg = rippleRings[i];
      rg.t += G.dt;
      if (rg.t > 1.1) {
        rippleRings.splice(i, 1);
        continue;
      }
      ring(c, rg.x, rg.y, 2 + rg.t * 9, 1 - rg.t / 1.1);
    }
  }

  const glints = Array.from({ length: 26 }, (_, i) => ({ x: 14 + ((i * 37) % 96), y: 36 + ((i * 23) % 70), p: i * 1.3 }));
  function drawNear(c) {
    const t = G.time;
    c.drawImage(treeC, 0, 0);
    for (const g of glints) {
      const a = Math.sin(t * 1.7 + g.p);
      if (a < 0.6) continue;
      c.globalAlpha = (a - 0.6) * 2;
      R(c, '#e0f0a0', g.x + Math.sin(t + g.p) * 0.6, g.y, 1.4, 1);
    }
    c.globalAlpha = 1;
  }

  G.scenes.lake = {
    id: 'lake',
    mtn: mtnC, far: farC, mid: midC, scene: sceneC, fore: foreC,
    k: { mtn: 0.015, far: 0.035, mid: 0.07, fore: -0.12 },
    tree: T,
    bounds: [12, Math.floor(shoreX(150) - 9)],
    waterBounds: [Math.ceil(shoreX(157) + 12), 304],
    shoreX: Math.round(shoreX(150)),
    mist: [104, 260, 0.3],
    exits: { jungle: { x: 24, y1: 128 } },
    entry: { jungle: { x: 24, y1: 128, facing: 1 } },
    blades: (x) => x < shoreX(176) - 10,
    drawFar(c, od) {
      drawWaterfall(c, od);
    },
    drawWater,
    drawNear,
  };
})();
