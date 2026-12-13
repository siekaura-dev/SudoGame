// Modern (vector) art for the lake scene. Only runs when STYLE is MODERN.
// Rebuilds the lake's static layers and replaces its animated water and waterfall.
(function () {
  const G = window.Game;
  if (!G.modern || !G.vec) return;
  const { K, LW, rng, vnoise } = G.gfx;
  const { layer, lin, ellipse, crown, trunk, branch, pine, leaf, tuft, flower, stone, range, fall } = G.vec;
  const W = G.W;
  const L = G.light;
  const TAU = Math.PI * 2;
  const S = G.scenes.lake;
  const T = S.tree;
  const shoreX = G.lakeShoreX;

  // Same layout numbers as js/scenes/lake.js so walking, swimming and mods line up.
  const WFX = 195;
  const WF_TOP = 79;
  const WF_BOT = 127;
  const WATER_TOP = 127;
  const waterTop = (x) => WATER_TOP + 0.6 * Math.sin(x * 0.31) + 0.5 * Math.sin(x * 0.93 + 1);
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
  const shorePts = [];
  for (let y = WATER_TOP - 1; y <= 182; y += 0.5) shorePts.push([shoreX(y), y]);

  (function buildMountains() {
    const [c, x] = layer(LW);
    range(x, [[60, 58, 34], [120, 44, 36], [300, 46, 36], [360, 54, 30]], 104, '#9aa6d8', '#c8d6ee', '#f4f8ff');
    range(x, [[92, 50, 38], [134, 35, 40], [168, 43, 32], [206, 30, 46], [248, 37, 36], [282, 50, 32], [334, 44, 42]], 104, '#7c8cc8', '#b6c8e8', '#ffffff');
    S.mtn = c;
  })();

  (function buildFar() {
    const [c, x] = layer(LW);
    const r = rng(41);
    x.save();
    x.beginPath();
    x.moveTo(0, 130);
    for (let px = 0; px <= LW; px += 1) x.lineTo(px, Math.min(130, cliffTop(px)));
    x.lineTo(LW, 130);
    x.closePath();
    x.fillStyle = '#3a3d42';
    x.fill();
    x.clip();
    const rocks = [];
    for (let y = 12; y < 132; y += 4.4) {
      for (let px = -4; px < LW + 4; px += 5.6) {
        const rx = px + (r() - 0.5) * 3 + ((y / 4.4) % 2) * 2.8;
        if (Math.abs(rx - WFX) < 8 && y > WF_TOP) continue;
        if (y < cliffTop(rx) - 4) continue;
        const big = y > 108 ? 1.25 : 1;
        rocks.push([rx, y + (r() - 0.5) * 1.6, (2.7 + r() * 2) * big, (2.1 + r() * 1.3) * big]);
      }
    }
    for (const [px, py, rx, ry] of rocks) {
      const g = x.createRadialGradient(px - rx * 0.35, py - ry * 0.5, 0.2, px, py, rx * 1.1);
      g.addColorStop(0, r() > 0.5 ? '#d8d6ce' : '#c6c8c6');
      g.addColorStop(0.55, '#8f9294');
      g.addColorStop(1, '#4a4e52');
      ellipse(x, px, py, rx, ry, g, (r() - 0.5) * 0.5);
      if (r() < 0.32) ellipse(x, px - rx * 0.1, py - ry * 0.75, rx * 0.7, ry * 0.35, 'rgba(110,168,72,0.85)');
    }
    // Shade behind the falls, toward the waterline, and near the falls' sides.
    x.fillStyle = lin(x, WFX - 10, 0, WFX + 10, 0, [[0, 'rgba(20,24,28,0)'], [0.3, 'rgba(20,24,28,0.7)'], [0.7, 'rgba(20,24,28,0.7)'], [1, 'rgba(20,24,28,0)']]);
    x.fillRect(WFX - 10, WF_TOP, 20, 52);
    x.fillStyle = lin(x, 0, 100, 0, 130, [[0, 'rgba(20,40,30,0)'], [1, 'rgba(20,40,30,0.5)']]);
    x.fillRect(0, 100, LW, 30);
    x.restore();
    // Greenery: pines and leaf clumps along the cliff tops, a few bushes on the face.
    for (let px = 2; px < LW; px += 2.6 + r() * 3.4) {
      if (Math.abs(px - WFX) < 13) continue;
      const ty = cliffTop(px);
      if (ty > 200) continue;
      if (r() < 0.72) pine(x, px, ty + 1.8, 7 + r() * 9, 4 + r() * 2.5);
      else crown(x, px, ty - 0.5, 2.4 + r() * 1.6, r, 'mid');
    }
    for (let i = 0; i < 26; i++) {
      const px = r() * LW;
      if (Math.abs(px - WFX) < 16) continue;
      const ty = cliffTop(px);
      const y = ty + 8 + r() * (116 - ty - 8);
      if (y > 118) continue;
      crown(x, px, y, 2 + r() * 1.6, r, 'far');
    }
    x.strokeStyle = '#3f7a2e';
    x.lineWidth = 0.6;
    for (let i = 0; i < 14; i++) {
      const px = r() * LW;
      if (Math.abs(px - WFX) < 12) continue;
      const ty = cliffTop(px);
      x.beginPath();
      x.moveTo(px, ty + 2);
      x.quadraticCurveTo(px + 1, ty + 10, px + 0.5, ty + 8 + r() * 12);
      x.stroke();
    }
    for (const [px, rw] of [[176, 6], [184, 4], [210, 7], [222, 5], [168, 4], [234, 5]]) stone(x, px, 125.5, rw * 0.6, rw * 0.42, true);
    S.far = c;
  })();

  (function buildScene() {
    const [c, x] = layer(W);
    const r = rng(67);
    const slopeTop = (px) => 122 - Math.max(0, px - 236) * 0.3 + 1.6 * Math.sin(px * 0.4) + 1.2 * Math.sin(px * 1.3);
    // Grassy slope on the right, behind the water.
    x.beginPath();
    x.moveTo(236, 132);
    for (let px = 236; px <= W; px += 1) x.lineTo(px, slopeTop(px));
    x.lineTo(W, 132);
    x.closePath();
    x.fillStyle = lin(x, 0, 100, 0, 130, [[0, '#9ce070'], [0.4, '#56b848'], [1, '#2f8a3c']]);
    x.fill();
    for (let i = 0; i < 40; i++) {
      const px = 238 + r() * (W - 238);
      tuft(x, px, slopeTop(px) + 2 + r() * 4, 1.6 + r() * 1.6, r() < 0.5 ? '#2f8f3c' : '#7ad25a');
    }
    for (const [px, py, rw, m] of [[248, 121, 7, 1], [262, 118, 9, 1], [280, 114, 8, 1], [298, 110, 10, 1], [314, 106, 8, 1], [272, 124, 6, 0], [292, 122, 7, 1], [308, 120, 6, 0], [242, 125, 5, 0]]) stone(x, px, py, rw * 0.62, rw * 0.45, m);

    // Land on the left, down to the shoreline.
    x.beginPath();
    x.moveTo(-2, WATER_TOP - 1);
    for (const [px, py] of shorePts) x.lineTo(px, py);
    x.lineTo(-2, 182);
    x.closePath();
    x.fillStyle = lin(x, 0, 124, 0, 182, [[0, '#8fe06a'], [0.25, '#56c04c'], [1, '#2a8a3c']]);
    x.fill();
    x.save();
    x.clip();
    for (let i = 0; i < 24; i++) {
      const py = 138 + r() * 40;
      ellipse(x, r() * (shoreX(py) - 14), py, 3 + r() * 6, 0.8 + r() * 1.4, 'rgba(150,110,60,0.28)');
    }
    ellipse(x, 70, 146, 34, 6, 'rgba(20,50,20,0.25)');
    x.restore();
    // Sand and wet sand along the shore.
    const strokeShore = (dx, w, col) => {
      x.strokeStyle = col;
      x.lineWidth = w;
      x.beginPath();
      shorePts.forEach(([px, py], i) => (i ? x.lineTo(px + dx, py) : x.moveTo(px + dx, py)));
      x.stroke();
    };
    strokeShore(-1.6, 4.2, '#d9cb9e');
    strokeShore(-0.4, 2.2, '#9c8e66');

    // Water.
    x.beginPath();
    x.moveTo(shoreX(WATER_TOP - 1), waterTop(shoreX(WATER_TOP - 1)));
    for (let px = Math.floor(shoreX(WATER_TOP - 1)); px <= W + 1; px += 1) x.lineTo(px, waterTop(px));
    x.lineTo(W + 1, 182);
    for (let i = shorePts.length - 1; i >= 0; i--) x.lineTo(shorePts[i][0], shorePts[i][1]);
    x.closePath();
    x.fillStyle = lin(x, 0, WATER_TOP, 0, 182, [[0, '#6ccabb'], [0.12, '#3aa69c'], [0.5, '#24807e'], [1, '#175660']]);
    x.fill();
    x.save();
    x.clip();
    const glow = x.createRadialGradient(WFX, WATER_TOP + 2, 1, WFX, WATER_TOP + 2, 34);
    glow.addColorStop(0, 'rgba(200,250,240,0.7)');
    glow.addColorStop(1, 'rgba(200,250,240,0)');
    x.fillStyle = glow;
    x.fillRect(WFX - 40, WATER_TOP, 80, 40);
    // Cliff reflection band and soft light bands.
    x.fillStyle = lin(x, 0, WATER_TOP, 0, WATER_TOP + 12, [[0, 'rgba(40,60,60,0.35)'], [1, 'rgba(40,60,60,0)']]);
    x.fillRect(0, WATER_TOP, W, 12);
    for (let i = 0; i < 30; i++) {
      const py = WATER_TOP + 4 + r() * 50;
      ellipse(x, shoreX(py) + 10 + r() * (W - shoreX(py)), py, 6 + r() * 14, 0.35, 'rgba(190,240,230,0.22)');
    }
    // Shallow water near the shore.
    x.strokeStyle = 'rgba(150,230,210,0.45)';
    x.lineWidth = 9;
    x.beginPath();
    shorePts.forEach(([px, py], i) => (i ? x.lineTo(px + 1, py) : x.moveTo(px + 1, py)));
    x.stroke();
    x.restore();

    // Grass detail and stones on the land.
    for (let i = 0; i < 160; i++) {
      const py = 128 + r() * 52;
      const px = r() * (shoreX(py) - 5);
      tuft(x, px, py, 1.6 + r() * 2.4, r() < 0.4 ? '#2f8f3c' : r() < 0.5 ? '#7ad25a' : '#c4ec84');
    }
    for (let i = 0; i < 26; i++) {
      const py = 132 + r() * 44;
      flower(x, r() * (shoreX(py) - 12), py - 3, ['#ffffff', '#ffe45c', '#ffb0d8', '#c0a0ff', '#ff6a7a'][Math.floor(r() * 5)]);
    }
    for (let i = 0; i < 10; i++) {
      const py = 140 + r() * 36;
      stone(x, r() * (shoreX(py) - 18), py, 1.4 + r() * 1.4, 1 + r(), false);
    }
    for (const [py, rw] of [[131, 5], [146, 4], [158, 5], [171, 6]]) stone(x, shoreX(py) - 1, py, rw * 0.62, rw * 0.45, true);
    stone(x, 9, 128, 8, 6, true);
    stone(x, 22, 127, 4.4, 3.2, true);

    // The big tree: limbs behind the canopy, canopy, trunk, then the long branch over the water.
    branch(x, [[T.x - 2, 70], [T.x - 14, 56], [T.x - 28, 46]], 4.2, 1.6);
    branch(x, [[T.x - 2, 62], [T.x + 4, 48], [T.x + 16, 38]], 4.2, 1.6);
    branch(x, [[T.x - 4, 96], [T.x - 18, 90], [T.x - 34, 80]], 3.6, 1.3);
    const canopy = [[22, 58, 12], [36, 44, 13], [56, 36, 14], [78, 40, 12], [94, 54, 10], [14, 76, 11], [30, 68, 13], [50, 58, 13], [72, 60, 12], [90, 72, 9], [20, 94, 10], [38, 88, 12], [58, 82, 11], [76, 86, 9], [34, 104, 8], [52, 100, 9]];
    for (const [px, py, s] of canopy) crown(x, px, py, s * 0.95, r, 'bright');
    drawTreeBase(x);
    trunk(x, T.x, 152, 66, T.w + 3, T.w - 4, -5);
    branch(x, [[T.x - 1, T.branchY + 3.6], [96, T.branchY + 2.6], [124, T.branchY + 2.2], [T.tipX + 3, T.branchY + 1.6]], 7, 3);
    branch(x, [[112, T.branchY + 2], [122, T.branchY - 6], [128, T.branchY - 13]], 2, 0.8);
    drawLowLimb(x, r);
    for (const [ax, ay, len] of [[84, T.branchY + 5, 16], [102, T.branchY + 4.6, 12], [126, T.branchY + 4, 10]]) {
      x.strokeStyle = '#2a7a34';
      x.lineWidth = 0.8;
      x.beginPath();
      x.moveTo(ax, ay);
      x.quadraticCurveTo(ax + 1.5, ay + len * 0.6, ax + 0.5, ay + len);
      x.stroke();
      for (let k = 3; k < len; k += 3.5) leaf(x, ax + 0.8 + Math.sin(k) * 0.6, ay + k, k % 7 < 3.5 ? 0.5 : 2.6, 2.6, 1, '#5cc85f', '#2a7a34');
    }
    for (const [px, py, s] of [[T.tipX + 3, T.branchY - 3, 7], [T.tipX - 4, T.branchY - 6, 5], [T.tipX + 8, T.branchY + 1, 4.5], [128, T.branchY - 15, 5]]) crown(x, px, py, s, r, 'bright');
    ellipse(x, T.x - 3, 112, 1.6, 2.2, '#2a1a0e');
    S.scene = c;
  })();

  function drawTreeBase(x) {
    for (const [ex, ey, w] of [[T.x - 15, 152, 4.5], [T.x + 15, 152, 4.5], [T.x - 7, 154, 3.2], [T.x + 8, 154, 3]]) branch(x, [[T.x + (ex < T.x ? -2 : 2), 140], [T.x + (ex - T.x) * 0.45, 148], [ex, ey]], w, 0.8, ['#8a6038', '#4a3020']);
  }
  function drawLowLimb(x, r) {
    branch(x, [[T.x + 2, 124], [86, 126], [108, 129], [130, 127]], 4.6, 1.6);
    for (const [px, py, s] of [[131, 123, 6.5], [124, 120, 4.6], [137, 127, 4.2], [110, 124, 3.8]]) crown(x, px, py, s, r, 'bright');
  }

  // Tree parts that must sit in front of the animated shore foam (drawn in drawNear).
  const [treeC, tcx] = layer(W);
  (function buildTreeOverlay() {
    tcx.save();
    tcx.beginPath();
    tcx.rect(0, 120, W, 80);
    tcx.clip();
    drawTreeBase(tcx);
    trunk(tcx, T.x, 152, 66, T.w + 3, T.w - 4, -5);
    drawLowLimb(tcx, rng(91));
    tcx.restore();
  })();

  (function buildFore() {
    const [c, x] = layer(LW);
    const r = rng(77);
    for (let px = -4; px < 140; px += 1.6) tuft(x, px, 182, 3 + r() * 8, r() < 0.5 ? '#2fa44a' : '#1f7a3a');
    for (let px = -4; px < 140; px += 5) tuft(x, px + r() * 3, 182, 2 + r() * 4, '#c4ec84');
    stone(x, 162, 179, 13, 9, true);
    S.fore = c;
  })();
  S.blades = () => false;

  S.drawFar = function (ctx, od) {
    fall(ctx, od, WFX, WF_TOP, WF_BOT, 6.5, 11.5, [103, 3.6]);
  };

  const fish = { active: false, t: 0, x: 0, y: 140, next: 4 };
  const rings = [];
  S.drawWater = function (ctx, od) {
    const t = G.time;
    const wx = WFX + od;
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.lineCap = 'round';
    // Foam trail spreading out from the falls.
    for (let y = WATER_TOP; y < 160; y += 1.6) {
      const u = (y - WATER_TOP) / 33;
      for (let k = -1; k < 2; k++) {
        const px = wx + k * 7 + Math.sin(t * 2 + y * 0.7 + k) * (2 + u * 5);
        ctx.globalAlpha = Math.max(0, 0.55 - u * 0.55) * (k ? 0.7 : 1);
        ellipse(ctx, px, y, 2.2 + u * 3, 0.55, '#ffffff');
      }
    }
    ctx.globalAlpha = 1;
    // Drifting ripple lines.
    ctx.lineWidth = 0.5;
    for (let row = 0; row < 16; row++) {
      const y = WATER_TOP + 3 + row * 3.2;
      const e = shoreX(y) + 6;
      for (let px0 = 6 + ((row * 17) % 23); px0 < W + 10; px0 += 22) {
        const px = px0 + Math.sin(t * 0.7 + row + px0 * 0.05) * 3;
        if (px < e || Math.abs(px - wx) < 12) continue;
        ctx.globalAlpha = 0.3 + 0.2 * Math.sin(t * 1.3 + px0 + row);
        ctx.strokeStyle = row < 3 ? '#9de0d0' : '#d4f4ea';
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.quadraticCurveTo(px + 2, y - 0.5, px + 3.5 + (row % 4), y);
        ctx.stroke();
      }
    }
    // Sun glitter on the water.
    if (L.daylight > 0.3 && L.sun.y < 130) {
      for (let y = WATER_TOP + 1; y < 178; y += 1.8) {
        const px = L.sun.x + Math.sin(t * 3 + y * 0.8) * 2;
        if (px < shoreX(y) + 4) continue;
        ctx.globalAlpha = L.daylight * 0.45 * Math.max(0, 1 - (y - WATER_TOP) / 50);
        ellipse(ctx, px, y, 2.4 + Math.sin(y + t) * 1, 0.4, '#fff8d0');
      }
    }
    ctx.globalAlpha = 1;
    // Waves lapping at the shore and along the far waterline.
    for (const [dx, a, w, sp] of [[0.9, 0.85, 1.1, 1.6], [3.4, 0.45, 0.8, -1.3]]) {
      ctx.strokeStyle = 'rgba(244,255,248,' + a + ')';
      ctx.lineWidth = w;
      ctx.beginPath();
      let on = false;
      for (const [px, py] of shorePts) {
        if (py < WATER_TOP) continue;
        const show = Math.sin(py * (dx < 2 ? 0.8 : 0.5) + t * 2.1 * Math.sign(sp)) > -0.3;
        const lx = px + dx + Math.sin(t * Math.abs(sp) + py * 0.35) * 0.8;
        if (show && on) ctx.lineTo(lx, py);
        else if (show) ctx.moveTo(lx, py);
        on = show;
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(230,248,242,0.7)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let px = shoreX(124); px < W; px += 1) {
      if (Math.abs(px - wx) < 16 || Math.sin(px * 0.6 + t * 1.8) < 0.3) {
        ctx.moveTo(px + 1, waterTop(px + 1) + 0.3);
        continue;
      }
      ctx.lineTo(px + 1, waterTop(px + 1) + 0.3);
    }
    ctx.stroke();
    // A fish jumps now and then.
    fish.next -= G.dt;
    if (!fish.active && fish.next <= 0) {
      fish.active = true;
      fish.t = 0;
      fish.y = 138 + Math.random() * 30;
      fish.x = shoreX(fish.y) + 22 + Math.random() * Math.max(10, W - shoreX(fish.y) - 50);
      fish.next = 5 + Math.random() * 5;
      rings.push({ x: fish.x, y: fish.y, t: 0 });
    }
    if (fish.active) {
      fish.t += G.dt;
      const u = fish.t / 0.8;
      if (u >= 1) {
        fish.active = false;
        rings.push({ x: fish.x + 14, y: fish.y, t: 0 });
      } else {
        const px = fish.x + u * 14;
        const py = fish.y - Math.sin(u * Math.PI) * 15;
        const ang = Math.atan2(-Math.cos(u * Math.PI) * 15 * Math.PI, 14) * 0.8;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-ang);
        ctx.fillStyle = '#ff9a3c';
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.lineTo(-3.6, -1.4);
        ctx.lineTo(-3.6, 1.4);
        ctx.closePath();
        ctx.fill();
        ellipse(ctx, 0, 0, 2.4, 1, lin(ctx, 0, -1, 0, 1, [[0, '#e8eef4'], [1, '#8a9aa8']]));
        ellipse(ctx, 1.4, -0.2, 0.3, 0.3, '#1a1a1a');
        ctx.restore();
      }
    }
    ctx.strokeStyle = '#e6f8f2';
    ctx.lineWidth = 0.5;
    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      rg.t += G.dt;
      if (rg.t > 1.1) {
        rings.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = 1 - rg.t / 1.1;
      ctx.beginPath();
      ctx.ellipse(rg.x, rg.y, 2 + rg.t * 9, (2 + rg.t * 9) * 0.28, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  };

  S.drawNear = function (ctx) {
    ctx.drawImage(treeC, 0, 0);
  };
})();
