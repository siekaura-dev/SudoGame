(function () {
  const G = window.Game;
  const { K, SW, SH, LW, mk, R, rng, disc, foliage, frond, bay, rgb, ditherGrad } = G.gfx;
  const W = G.W;
  const H = G.H;
  const L = G.light;
  const m = G.monkey;

  const T = { x: 96, w: 12, climbX: 106, perchX: 116, hangX: 132, tipX: 146, branchY: 76, hangY: 81, facing: -1 };
  const WFX = 214;
  const WF_TOP = 54;
  const WF_BOT = 108;
  const shoreX = (y) => 166 + 12 * Math.sin(Math.PI * G.clamp((y - 133) / 47, 0, 1));

  const [mtnC, mtx] = mk(LW * K, SH);
  const [farC, fcx] = mk(LW * K, SH);
  const [midC, mdx] = mk(LW * K, SH);
  const [sceneC, bx] = mk(SW, SH);
  const [foreC, fx] = mk(LW * K, SH);

  const WATER = ['#9bdaee', '#66bde2', '#3f9fd2', '#3189bf', '#2873ab', '#1f5c92'].map(rgb);
  function waterPixel(yd, sx, sy) {
    const t = G.clamp((yd - 104) / 76, 0, 1) * (WATER.length - 1);
    const i = Math.min(WATER.length - 2, Math.floor(t));
    return t - i > bay(sx, sy) ? WATER[i + 1] : WATER[i];
  }
  function waterImage(ctx, dx0, dy0, dw, dh, skip) {
    const x0 = Math.round(dx0 * K);
    const y0 = Math.round(dy0 * K);
    const w = Math.round(dw * K);
    const h = Math.round(dh * K);
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const yd = (y0 + y) / K;
      for (let x = 0; x < w; x++) {
        if (skip && skip((x0 + x) / K, yd)) continue;
        const c = waterPixel(yd, x0 + x, y0 + y);
        const k = (y * w + x) * 4;
        img.data[k] = c[0];
        img.data[k + 1] = c[1];
        img.data[k + 2] = c[2];
        img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, x0, y0);
  }
  function pine(ctx, cx, baseY, h, w, pal) {
    pal = pal || ['#173f2e', '#245c40', '#3a8a58', '#6cb87a'];
    R(ctx, '#4a3322', cx - 1, baseY - 3, 2, 4);
    for (let r = 0; r < h; r += 0.7) {
      const tier = (r % 5) / 5;
      const hw = Math.max(0.6, (w / 2) * (r / h) * (0.6 + 0.4 * tier));
      const y = baseY - 3 - (h - r);
      R(ctx, pal[1], cx - hw, y, hw * 2, 0.8);
      R(ctx, pal[2], cx - hw, y, hw * 0.9, 0.8);
      R(ctx, pal[0], cx + hw * 0.5, y, hw * 0.5, 0.8);
      if (tier < 0.12) R(ctx, pal[3], cx - hw, y, hw * 0.6, 0.8);
    }
  }
  function birch(ctx, cx, topY, baseY, r) {
    R(ctx, '#ece9de', cx - 1.5, topY, 3, baseY - topY);
    R(ctx, '#b9b5a6', cx + 0.5, topY, 1, baseY - topY);
    for (let y = topY + 4; y < baseY; y += 5) R(ctx, '#2b2b2b', cx - 1.5 + (y % 2), y, 1.5 + (y % 3), 0.8);
    foliage(ctx, cx, topY, 10, [[-7, 5], [0, -4], [8, 5], [0, 7]], r, ['#2a7a3a', '#4aa04a', '#79c45c', '#aadf7a', '#d8f4a0']);
  }

  (function buildMountains() {
    const r1 = (x) => 36 + 30 * Math.abs(Math.sin(x * 0.017 + 0.3)) + 10 * Math.sin(x * 0.05 + 1) + 5 * Math.sin(x * 0.13);
    let prev = r1(0);
    for (let x = 0; x < LW; x += 0.5) {
      const top = r1(x);
      for (let y = Math.floor(top); y < 112; y += 0.5) {
        const t = (y - 40) / 72;
        const hazy = t > bay(Math.floor(x * K), Math.floor(y * K)) * 1.3;
        let c = hazy ? '#8fa8cc' : '#6b84ae';
        if (top < prev) c = hazy ? '#a9c0de' : '#8aa4cc';
        else if (y - top < 5) c = '#566d98';
        const snow = Math.max(0, (50 - top) * 0.55 + Math.sin(x * 0.45) * 1.2);
        if (y - top < snow) c = top < prev ? '#ffffff' : '#dce8f8';
        R(mtx, c, x, y, 0.5, 0.5);
      }
      prev = top;
    }
    const r2 = (x) => 78 + 18 * Math.abs(Math.sin(x * 0.027 + 2)) + 6 * Math.sin(x * 0.09) + 2 * Math.sin(x * 0.31);
    for (let x = 0; x < LW; x += 0.5) {
      const top = r2(x);
      for (let y = Math.floor(top); y < 112; y += 0.5) {
        const t = (y - top) / (112 - top);
        let c = t > bay(Math.floor(x * K), Math.floor(y * K)) * 1.1 ? '#2f6a5e' : '#437e6c';
        if (y - top < 1.5) c = '#5d9a82';
        R(mtx, c, x, y, 0.5, 0.5);
      }
    }
  })();

  (function buildFar() {
    const r = rng(41);
    for (let x = 0; x < LW; x += 0.5) {
      const top = 98 + 5 * Math.sin(x * 0.08) + 3 * Math.sin(x * 0.21 + 2);
      for (let y = Math.floor(top); y < 106; y += 0.5) {
        const c = y - top < 1.5 ? '#3f8a62' : '#245c46';
        R(fcx, c, x, y, 0.5, 0.5);
      }
    }
    for (let x = 4; x < LW; x += 5 + r() * 4) {
      if (Math.abs(x - WFX) < 24) continue;
      pine(fcx, x, 106, 9 + r() * 8, 7 + r() * 3, ['#122f23', '#1c4a36', '#2f7a50', '#5cae74']);
    }
    waterImage(fcx, 0, 104, LW, 44, null);
    for (let y = 106; y < 114; y += 0.5) {
      for (let x = 0; x < LW; x += 0.5) {
        const dens = (1 - (y - 106) / 8) * 0.55;
        if (dens > bay(Math.floor(x * K), Math.floor(y * K)) && r() < 0.9) R(fcx, '#1b4a3a', x + Math.sin(y * 1.7 + x * 0.1) * 0.6, y, 0.5, 0.5);
      }
    }
    R(fcx, '#c9e8f2', 0, 104, LW, 0.8);
    const cx0 = WFX - 28;
    const cx1 = WFX + 28;
    for (let x = cx0; x <= cx1; x += 0.5) {
      const edge = Math.abs(x - WFX) / 28;
      const top = WF_TOP - 6 + edge * edge * 26 + 3 * Math.sin(x * 0.7);
      for (let y = Math.floor(top); y < 110; y += 0.5) {
        const v = (x - cx0) / 56 + (y - top) / 120 + (r() - 0.5) * 0.12;
        let c = v < 0.25 ? '#a6b4c2' : v < 0.5 ? '#818f9e' : v < 0.75 ? '#627080' : '#465362';
        if (Math.floor(y * 2) % 11 === 0 && r() < 0.5) c = '#39455a';
        if (r() < 0.025) c = '#2d3846';
        R(fcx, c, x, y, 0.5, 0.5);
      }
    }
    for (let i = 0; i < 26; i++) R(fcx, '#4f9a52', WFX - 26 + r() * 52, 70 + r() * 36, 2 + r() * 3, 1);
    foliage(fcx, WFX - 20, WF_TOP - 4, 6, [[0, 0], [-6, 3], [5, 2]], r);
    foliage(fcx, WFX + 22, WF_TOP + 2, 6, [[0, 0], [5, 3], [-5, 2]], r);
    for (const bxp of [-18, -10, 12, 20]) pine(fcx, WFX + bxp, WF_TOP - 4 + Math.abs(bxp) * 0.35, 12, 8, ['#122f23', '#1c4a36', '#2f7a50', '#5cae74']);
  })();

  (function buildMid() {
    const r = rng(53);
    for (const [px, h, w] of [[14, 56, 22], [44, 44, 18], [98, 50, 20], [292, 52, 22], [326, 42, 18]]) pine(mdx, px, 140, h, w);
    for (const bxp of [310, 352]) birch(mdx, bxp, 60 + r() * 8, 140, r);
    R(mdx, '#6a5a3a', 238, 124, 38, 4);
    for (let i = 0; i < 38; i++) R(mdx, i % 3 ? '#8a7a52' : '#a69668', 238 + i, 122 + Math.sin(i * 0.4) * 1.2, 1, 3);
    R(mdx, '#3f8a52', 242, 119, 30, 4);
    pine(mdx, 256, 124, 20, 10);
    pine(mdx, 266, 124, 14, 8);
    foliage(mdx, 245, 126, 5, [[0, 0], [14, 1]], r);
    for (let x = 160; x < 230; x += 6 + r() * 6) {
      for (let k = 0; k < 3; k++) {
        R(mdx, '#6a8a3a', x + k * 1.6, 132 - 8 - k * 2, 1, 8 + k * 2);
        R(mdx, '#7a4a2a', x + k * 1.6, 132 - 12 - k * 2, 1.4, 3);
      }
    }
  })();

  (function buildScene() {
    const r = rng(67);
    ditherGrad(bx, 0, 133, W, 14, ['#4fb050', '#3a9644', '#2f7a3c']);
    R(bx, '#8fe070', 0, 133, W, 1);
    for (let x = 0; x < W; x += 0.7) {
      const h = 1 + Math.floor(r() * 4);
      R(bx, r() < 0.5 ? '#8fe070' : '#6ccc60', x, 133 - h, 0.7, h);
    }
    ditherGrad(bx, 0, 146, W, 34, ['#c9b88a', '#b5a276', '#9c8962', '#85734f']);
    R(bx, '#e0d2a6', 0, 146, W, 1);
    for (let i = 0; i < 380; i++) R(bx, r() < 0.5 ? '#6c5c3c' : '#e8dcb2', r() * W, 148 + r() * 32, 1 + r() * 1.5, 0.7);
    for (let i = 0; i < 26; i++) {
      const x = r() * 150;
      const y = 150 + r() * 26;
      const c = ['#9a9a9a', '#b4b0a6', '#8a8680'][i % 3];
      R(bx, '#4a463c', x, y + 1.4, 3, 1);
      R(bx, c, x, y, 3, 1.6);
      R(bx, '#d8d4c8', x, y, 1.5, 0.8);
    }
    for (const [rx, ry, rw] of [[146, 138, 14], [52, 152, 12], [24, 166, 16]]) {
      R(bx, '#4a4a52', rx, ry + rw * 0.45, rw, rw * 0.3);
      disc(bx, rx + rw / 2, ry + rw * 0.35, rw * 0.5, '#6e6e78');
      disc(bx, rx + rw / 2 - 1, ry + rw * 0.28, rw * 0.35, '#9a9aa6');
      disc(bx, rx + rw / 2 - 2, ry + rw * 0.2, rw * 0.15, '#c8c8d2');
    }
    for (let i = 0; i < 22; i++) {
      const x = Math.floor(r() * 150);
      const col = ['#ffffff', '#ffd93a', '#ff9ad2', '#9ad0ff'][Math.floor(r() * 4)];
      R(bx, '#2a8a3c', x, 131, 1, 3);
      R(bx, col, x - 1, 129, 3, 1);
      R(bx, col, x, 128, 1, 3);
    }

    const sxp = (y) => shoreX(y);
    const x0 = Math.round(150 * K);
    const y0 = Math.round(131 * K);
    const w = SW - x0;
    const h = SH - y0;
    const img = bx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const yd = (y0 + y) / K;
      const edge = sxp(Math.max(133, yd));
      for (let x = 0; x < w; x++) {
        const xd = (x0 + x) / K;
        let c = null;
        if (xd >= edge + 1.4 && yd >= 133) c = waterPixel(yd, x0 + x, y0 + y);
        else if (xd >= edge - 1.2 && xd < edge + 1.4 && yd >= 133) c = xd < edge + 0.2 ? [244, 238, 210] : [226, 208, 160];
        if (!c) continue;
        const k = (y * w + x) * 4;
        img.data[k] = c[0];
        img.data[k + 1] = c[1];
        img.data[k + 2] = c[2];
        img.data[k + 3] = 255;
      }
    }
    const tmp = mk(w, h);
    tmp[1].putImageData(img, 0, 0);
    bx.drawImage(tmp[0], x0, y0);
    for (let i = 0; i < 40; i++) {
      const yy = 138 + r() * 40;
      const xx = shoreX(yy) + 4 + r() * (W - shoreX(yy) - 8);
      R(bx, r() < 0.5 ? '#bfe6f6' : '#1f5c92', xx, yy, 3 + r() * 5, 0.8);
    }
    for (const [lx, ly] of [[232, 160], [276, 168], [250, 174], [296, 152]]) {
      disc(bx, lx, ly, 3, '#2f8a3a');
      disc(bx, lx - 0.5, ly - 0.5, 2, '#4cb04c');
      R(bx, '#1f5c92', lx, ly, 3, 0.8);
      if (lx % 2 === 0) {
        R(bx, '#ff9ad2', lx - 1, ly - 2, 2, 1.4);
        R(bx, '#ffd93a', lx - 0.5, ly - 1.4, 1, 1);
      }
    }
    for (let t = 0; t <= 1; t += 0.02) {
      const y = 148 + (131 - 148) * t;
      const half = 9 + (4 - 9) * t;
      R(bx, '#a58a56', 40 - half, y, half * 2, 1.6);
      R(bx, '#c8b07a', 40 - half * 0.4, y, half * 0.8, 1.6);
      R(bx, '#6ccc60', 40 - half - 1, y, 1, 1);
      R(bx, '#6ccc60', 40 + half, y, 1, 1);
    }

    for (let y = 132; y < 152; y += 0.5) {
      for (let x = 58; x < 136; x += 0.5) {
        const d = Math.abs(x - 96) / 40 + Math.abs(y - 142) / 11;
        if (d < 1 && (1 - d) * 0.55 > bay(Math.floor(x * K), Math.floor(y * K))) R(bx, 'rgba(8,24,30,0.28)', x, y, 0.5, 0.5);
      }
    }

    const tx = T.x - T.w / 2;
    for (let y = 40; y < 150; y += 0.5) {
      const lean = Math.sin((150 - y) * 0.035) * 2.5;
      const flare = y > 132 ? (y - 132) * 0.4 : 0;
      const wdt = T.w - (y < 76 ? (76 - y) * 0.06 : 0);
      R(bx, '#6a5238', tx + lean - flare, y, wdt + flare * 2, 0.5);
      R(bx, '#8f7250', tx + lean - flare, y, 2.5, 0.5);
      R(bx, '#46341f', tx + lean + wdt + flare - 3, y, 3, 0.5);
    }
    for (let i = 0; i < 150; i++) {
      const y = 42 + r() * 106;
      const lean = Math.sin((150 - y) * 0.035) * 2.5;
      R(bx, r() < 0.6 ? '#46341f' : '#a08560', tx + lean + 2 + r() * (T.w - 4), y, 0.8, 2 + r() * 3);
    }
    for (let i = 0; i < 9; i++) R(bx, '#5c9a4a', tx + 8 + r() * 3, 86 + i * 6 + r() * 3, 2, 3);
    disc(bx, 94, 112, 3, '#2e2216');
    disc(bx, 94, 112, 2, '#46341f');
    for (const rx of [-12, 14]) for (let i = 0; i < 9; i++) R(bx, i < 4 ? '#6a5238' : '#46341f', T.x + rx + (rx < 0 ? -i * 0.6 : i * 0.6), 146 + i * 0.35, 3, 1.4);
    ditherGrad(bx, 102, T.branchY, 48, 6, ['#8f7250', '#6a5238', '#46341f']);
    for (let x = 104; x < 148; x += 5 + Math.floor(r() * 4)) R(bx, '#2e2216', x, T.branchY + 1 + Math.floor(r() * 3), 1, 2);
    R(bx, '#6a5238', 128, T.branchY - 3, 2, 3);
    R(bx, '#46341f', 144, T.branchY + 4, 6, 2);
    const WP = ['#1a5a2e', '#2e8a3e', '#5aae4a', '#8ccc5c', '#c4e88a'];
    foliage(bx, 150, 78, 5, [[0, 0], [-3, 4]], r, WP);
    foliage(bx, T.x + 4, 36, 15, [[-30, 10], [-16, -2], [-2, -8], [12, -4], [26, 6], [34, 14], [-4, 12], [14, 14], [-24, 20]], r, WP);
  })();

  (function buildFore() {
    const r = rng(77);
    for (const [cx, cy, s] of [[8, 178, 1], [60, 184, 0.8]]) for (let i = 0; i < 4; i++) frond(fx, cx, cy, -1.2 + i * 0.7, 20 * s, '#14582f', '#3a9a45');
    foliage(fx, 8, 180, 8, [[-4, 2], [5, -2]], r);
    for (const cxp of [LW - 8, LW - 20, LW - 36, LW - 52]) {
      const hh = 30 + ((cxp * 7) % 18);
      for (let y = 0; y < hh; y += 0.7) R(fx, y % 3 ? '#4f7a2a' : '#6a9a3a', cxp + Math.sin(y * 0.1 + cxp) * 0.8, 182 - y, 1.4, 0.7);
      R(fx, '#6a3a1a', cxp - 0.5, 182 - hh - 6, 2.6, 7);
      R(fx, '#8a5a2a', cxp, 182 - hh - 6, 1, 7);
    }
  })();

  const fish = { active: false, t: 0, x: 0, next: 4 };
  const rippleRings = [];
  function ring(c, cx, cy, rad, a) {
    c.globalAlpha = a;
    c.fillStyle = '#e8f6fc';
    for (let k = 0; k < 24; k++) {
      const ang = (k / 24) * Math.PI * 2;
      c.fillRect(Math.round((cx + Math.cos(ang) * rad) * K), Math.round((cy + Math.sin(ang) * rad * 0.28) * K), 1, 1);
    }
    c.globalAlpha = 1;
  }

  function drawWaterfall(c, od) {
    const t = G.time;
    const w = 14;
    for (let xx = 0; xx < w; xx++) {
      for (let yy = WF_TOP; yy < WF_BOT; yy += 0.7) {
        const v = Math.sin(yy * 0.5 - t * 14 + xx * 1.7) + Math.sin(yy * 0.21 - t * 8 + xx * 0.9);
        const col = v > 1.2 ? '#ffffff' : v > 0.3 ? '#d6f1fb' : v > -0.8 ? '#9bd8ee' : '#74c0e4';
        R(c, col, WFX - w / 2 + xx + od, yy, 1, 0.7);
      }
    }
    R(c, '#ffffff', WFX - w / 2 - 1 + od, WF_TOP - 1, w + 2, 1.5);
    for (let i = 0; i < 16; i++) {
      const s = Math.sin(t * 6 + i * 2.3);
      R(c, s > 0 ? '#ffffff' : '#e2f6fc', WFX - 12 + i * 1.6 + od, WF_BOT + Math.sin(t * 4 + i) * 1.6 - 1, 2.2, 1.6);
    }
    for (let i = 0; i < 10; i++) {
      const u = ((t * 0.5 + i * 0.173) % 1);
      c.globalAlpha = (1 - u) * 0.55;
      R(c, '#ffffff', WFX - 10 + ((i * 29) % 20) + Math.sin(t + i) * 2 + od, WF_BOT - 2 - u * 22, 3, 2);
    }
    c.globalAlpha = 1;
  }

  function drawFish(c, od) {
    fish.next -= G.dt;
    if (!fish.active && fish.next <= 0) {
      fish.active = true;
      fish.t = 0;
      fish.x = 120 + Math.random() * 190;
      fish.next = 5 + Math.random() * 5;
      rippleRings.push({ x: fish.x, y: 122, t: 0 });
    }
    if (fish.active) {
      fish.t += G.dt;
      const u = fish.t / 0.8;
      if (u >= 1) {
        fish.active = false;
        rippleRings.push({ x: fish.x + 14, y: 122, t: 0 });
      } else {
        const x = fish.x + u * 14 + od;
        const y = 122 - Math.sin(u * Math.PI) * 15;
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
      ring(c, rg.x + od, rg.y, 2 + rg.t * 9, 1 - rg.t / 1.1);
    }
  }

  function drawShimmer(c, od) {
    const t = G.time;
    for (let row = 0; row < 12; row++) {
      const y = 107 + row * 3.4;
      for (let x = 8 + ((row * 17) % 23); x < LW; x += 27) {
        const xx = x + Math.sin(t * 0.7 + row + x * 0.05) * 3;
        c.globalAlpha = 0.45 + 0.3 * Math.sin(t * 1.3 + x + row);
        R(c, '#e8f6fc', xx + od, y, 4 + (row % 3), 0.8);
      }
    }
    c.globalAlpha = 1;
    if (L.daylight > 0.3 && L.sun.y < 130) {
      const sx = L.sun.x - od - 0;
      for (let y = 106; y < 140; y += 1.6) {
        const wob = Math.sin(t * 3 + y * 0.8) * 2;
        c.globalAlpha = L.daylight * 0.6 * (1 - (y - 106) / 40);
        R(c, '#fff8d0', sx + wob - 3 + od, y, 6 + Math.sin(y + t) * 2, 0.8);
      }
      c.globalAlpha = 1;
    }
  }

  const strands = [];
  for (let i = 0; i < 16; i++) strands.push({ x: 66 + i * 4.4, y: 50 + Math.abs(i - 8) * 0.5, len: 22 + ((i * 7) % 12) });
  for (let i = 0; i < 6; i++) strands.push({ x: 112 + i * 7, y: 80, len: 14 + ((i * 5) % 8) });
  function drawNear(c) {
    const t = G.time;
    for (const s of strands) {
      for (let k = 0; k < s.len; k += 0.8) {
        const sway = Math.sin(t * 0.9 + s.x * 0.2 + k * 0.08) * k * 0.07;
        R(c, k % 5 < 2 ? '#a6e27f' : '#6dbb5a', s.x + sway, s.y + k, 0.9, 0.8);
      }
      R(c, '#c4e88a', s.x + Math.sin(t * 0.9 + s.x * 0.2 + s.len * 0.08) * s.len * 0.07, s.y + s.len, 1.4, 1.2);
    }
    for (let i = 0; i < 12; i++) {
      const rx = shoreX(150) + 6 + i * 11;
      const ry = 138 + (i * 13) % 36;
      c.globalAlpha = 0.55 + 0.3 * Math.sin(t * 1.4 + i);
      R(c, '#e8f6fc', rx + Math.sin(t * 0.8 + i) * 3, ry, 5, 0.8);
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const rx = shoreX(138 + i * 6) - 3;
      for (let k = 0; k < 11; k++) R(c, '#4f7a2a', rx + Math.sin(t * 1.6 + i + k * 0.2) * k * 0.15, 140 + i * 6 - k, 0.9, 1);
      R(c, '#6a3a1a', rx + Math.sin(t * 1.6 + i + 2) * 1.6, 140 + i * 6 - 14, 1.6, 4);
    }
  }

  G.scenes.lake = {
    id: 'lake',
    mtn: mtnC, far: farC, mid: midC, scene: sceneC, fore: foreC,
    k: { mtn: 0.015, far: 0.035, mid: 0.07, fore: -0.12 },
    tree: T,
    bounds: [12, 164],
    waterBounds: [178, 300],
    shoreX: 172,
    mist: [100, 126, 0.42],
    exits: { jungle: { x: 40, y1: 129 } },
    entry: { jungle: { x: 40, y1: 129, facing: 1 } },
    blades: (x) => x < 150,
    drawFar(c, od) {
      drawShimmer(c, od);
      drawWaterfall(c, od);
      drawFish(c, od);
    },
    drawNear,
  };
})();
