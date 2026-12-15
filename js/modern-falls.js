(function () {
  const G = window.Game;
  if (!G.modern || !G.vec) return;
  const { K, LW, rng, vnoise } = G.gfx;
  const { layer, lin, ellipse, crown, trunk, branch, pine, leaf, fern, tuft, flower, boulder, rockSlope, range } = G.vec;
  const W = G.W;
  const L = G.light;
  const TAU = Math.PI * 2;

  const T = { x: 28, w: 11, climbX: 38, perchX: 48, hangX: 80, tipX: 106, branchY: 80, hangY: 85, facing: -1 };
  const WFX = 208;
  const TOP = 34;
  const BOT = 124;
  const W0 = 9;
  const W1 = 15;
  const POOL_TOP = 124;
  const CAVE = { x0: 172, x1: 256, apex: 70, floor: 120 };
  const CX = (CAVE.x0 + CAVE.x1) / 2;
  const SHELF = 116;
  const PILLAR = { edge: 134, top: 62 };
  const SLAB = { ax: 168, ay: 86, bx: 142, by: 128, hw: 7 };
  const STONES = [[111, 152], [130, 147], [149, 142], [168, 138], [188, 134]];
  const ROCK = { x: WFX, y: 132 };
  const CHEST = { x: 248, y: SHELF };
  const CRYSTALS = [[CAVE.x0 + 14, 'c'], [CAVE.x0 + 26, 'c'], [CAVE.x1 - 18, 'v'], [CAVE.x1 - 30, 'v']];

  const SH = [[124, 112], [134, 105], [150, 98], [166, 94], [182, 90]];
  function shoreBase(y) {
    if (y <= SH[0][0]) return SH[0][1];
    for (let i = 0; i < SH.length - 1; i++) {
      const [y0, x0] = SH[i];
      const [y1, x1] = SH[i + 1];
      if (y <= y1) {
        const u = (y - y0) / (y1 - y0);
        return x0 + (x1 - x0) * u * u * (3 - 2 * u);
      }
    }
    return SH[SH.length - 1][1];
  }
  const shoreX = (y) => shoreBase(y) + 1.6 * Math.sin(y * 0.55) + 1.0 * Math.sin(y * 1.3 + 1.1);
  const waterTop = (x) => POOL_TOP + 0.5 * Math.sin(x * 0.31) + 0.4 * Math.sin(x * 0.93 + 1);
  G.fallsShoreX = shoreX;
  const shorePts = [];
  for (let y = POOL_TOP - 1; y <= 182; y += 0.5) shorePts.push([shoreX(y), y]);

  const ridge = (x) => 24 + 14 * Math.sin(x * 0.02 + 0.9) + 4 * Math.sin(x * 0.09 + 2) + 1.5 * Math.sin(x * 0.31) - 10 * Math.exp(-Math.pow((x - WFX) / 60, 2));
  const cliffTop = (x) => {
    const d = Math.abs(x - WFX);
    if (d >= 24) return ridge(x);
    const edge = ridge(WFX + 24 * (x >= WFX ? 1 : -1));
    const t = d / 24;
    return TOP + (edge - TOP) * t * t;
  };
  const caveShape = () => {
    const p = new Path2D();
    p.moveTo(CAVE.x0, CAVE.floor + 4);
    p.bezierCurveTo(CAVE.x0, CAVE.apex + 22, CX - 24, CAVE.apex, CX, CAVE.apex);
    p.bezierCurveTo(CX + 24, CAVE.apex, CAVE.x1, CAVE.apex + 22, CAVE.x1, CAVE.floor + 4);
    p.closePath();
    return p;
  };
  const slabDist = (px, py) => {
    const dx = SLAB.bx - SLAB.ax;
    const dy = SLAB.by - SLAB.ay;
    const t = Math.max(0, Math.min(1, ((px - SLAB.ax) * dx + (py - SLAB.ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - (SLAB.ax + dx * t), py - (SLAB.ay + dy * t));
  };

  const S = {
    id: 'falls',
    k: { mtn: 0.015, far: 0.035, mid: 0.07, fore: -0.12 },
    tree: T,
    bounds: [12, Math.floor(shoreX(150) - 9)],
    waterBounds: [Math.ceil(shoreX(157) + 12), 304],
    shoreX: Math.round(shoreX(150)),
    mist: [96, 250, 0.3],
    exits: { lake: { x: 62, y1: 128 } },
    entry: { lake: { x: 62, y1: 128, facing: 1 } },
    blades: () => false,
    behind: 0,
    behindTarget: 0,
    rings: [],
    chest: { open: 0 },
    fish: null,
    echo: [],
    geo: { WFX, TOP, BOT, CAVE, CX, SHELF, PILLAR, SLAB, STONES, ROCK, CHEST, POOL_TOP, WATER_Y: G.GROUND + 7 },
    ring(x, y) {
      S.rings.push({ x, y, t: 0 });
    },
    onEnter() {
      S.behind = 0;
      S.behindTarget = 0;
    },
  };
  G.scenes.falls = S;

  (function buildMountains() {
    const [c, x] = layer(LW);
    range(x, [[54, 54, 34], [120, 46, 36], [300, 50, 36], [356, 58, 30]], 104, '#9aa6d8', '#c8d6ee', '#f4f8ff');
    range(x, [[88, 52, 38], [150, 40, 40], [214, 34, 44], [276, 44, 36], [330, 52, 34]], 104, '#7c8cc8', '#b6c8e8', '#ffffff');
    S.mtn = c;
  })();

  (function buildFar() {
    const [c, x] = layer(LW);
    const r = rng(23);
    const hill = (px) => 44 + 7 * Math.sin(px * 0.03 + 1) + 3 * Math.sin(px * 0.11);
    x.beginPath();
    x.moveTo(0, 130);
    for (let px = 0; px <= LW; px += 1) x.lineTo(px, hill(px));
    x.lineTo(LW, 130);
    x.closePath();
    x.fillStyle = lin(x, 0, 40, 0, 120, [[0, '#5aa88a'], [1, '#1f4f40']]);
    x.fill();
    for (let row = 0; row < 3; row++) {
      for (let px = -4; px < LW + 4; px += 5 + r() * 3) {
        const y = hill(px) + 1 + row * 6 + r() * 2;
        crown(x, px, y, 3.2 + r() * 1.8, r, row < 1 ? 'far' : 'deep');
      }
    }
    S.far = c;
  })();

  S.mid = layer(LW)[0];

  function crystal(c, x, y, h, w, hue) {
    const cols = hue === 'c' ? ['#e4fdff', '#58d4f0', '#1b7fa8'] : ['#f6e6ff', '#b07af0', '#5f2fa8'];
    c.beginPath();
    c.moveTo(x - w / 2, y);
    c.lineTo(x - w * 0.35, y - h * 0.8);
    c.lineTo(x, y - h);
    c.lineTo(x + w * 0.35, y - h * 0.8);
    c.lineTo(x + w / 2, y);
    c.closePath();
    c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, cols[0]], [0.5, cols[1]], [1, cols[2]]]);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.75)';
    c.lineWidth = 0.3;
    c.beginPath();
    c.moveTo(x - w * 0.12, y - h * 0.2);
    c.lineTo(x - w * 0.12, y - h * 0.85);
    c.stroke();
  }

  function drawCaveInterior(x, r) {
    const p = caveShape();
    x.save();
    x.fillStyle = lin(x, 0, CAVE.apex, 0, CAVE.floor, [[0, '#06121a'], [0.5, '#10303a'], [1, '#235e66']]);
    x.fill(p);
    x.clip(p);
    for (let i = 0; i < 46; i++) {
      const px = CAVE.x0 + r() * (CAVE.x1 - CAVE.x0);
      const py = CAVE.apex + 4 + r() * (CAVE.floor - CAVE.apex - 8);
      ellipse(x, px, py, 3 + r() * 6, 2 + r() * 4, 'rgba(6,20,26,0.55)');
    }
    for (const [gx, gy, rad, col] of [[CAVE.x0 + 18, 108, 22, '110,230,255'], [CAVE.x1 - 22, 106, 22, '190,130,255'], [CX, 110, 34, '120,220,230']]) {
      const g = x.createRadialGradient(gx, gy, 1, gx, gy, rad);
      g.addColorStop(0, `rgba(${col},0.45)`);
      g.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = g;
      x.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
    }
    x.fillStyle = lin(x, 0, SHELF - 8, 0, CAVE.floor + 4, [[0, 'rgba(120,200,210,0)'], [1, 'rgba(120,200,210,0.35)']]);
    x.fillRect(CAVE.x0, SHELF - 8, CAVE.x1 - CAVE.x0, 16);
    for (const [cxp, hue] of CRYSTALS) {
      const h = 9 + r() * 7;
      crystal(x, cxp + (r() - 0.5) * 3, SHELF - 6, h, 4 + r() * 2.5, hue);
      crystal(x, cxp + 4 + r() * 3, SHELF - 5, h * 0.62, 3.2, hue);
    }
    for (let i = 0; i < 20; i++) {
      const px = CAVE.x0 + 6 + r() * (CAVE.x1 - CAVE.x0 - 12);
      const u = (px - CX) / CAVE_RX_();
      const top = CAVE.floor - (CAVE.floor - CAVE.apex) * Math.sqrt(Math.max(0, 1 - u * u)) + 1;
      const len = 3 + r() * 9;
      x.fillStyle = '#0a1c24';
      x.beginPath();
      x.moveTo(px - 1.6, top - 1);
      x.lineTo(px + 1.6, top - 1);
      x.lineTo(px + (r() - 0.5), top + len);
      x.closePath();
      x.fill();
    }
    x.restore();
  }
  function CAVE_RX_() {
    return (CAVE.x1 - CAVE.x0) / 2;
  }

  function drawCaveRim(x, r) {
    const p = caveShape();
    x.save();
    x.strokeStyle = 'rgba(10,26,30,0.85)';
    x.lineWidth = 1.6;
    x.stroke(p);
    x.strokeStyle = 'rgba(150,210,110,0.55)';
    x.lineWidth = 0.7;
    x.translate(0, -1.2);
    x.stroke(p);
    x.restore();
    x.strokeStyle = '#2f8a3c';
    x.lineWidth = 0.6;
    for (let i = 0; i < 12; i++) {
      const px = CAVE.x0 + 4 + r() * (CAVE.x1 - CAVE.x0 - 8);
      const u = (px - CX) / CAVE_RX_();
      const top = CAVE.floor - (CAVE.floor - CAVE.apex) * Math.sqrt(Math.max(0, 1 - u * u));
      const len = 6 + r() * 14;
      x.beginPath();
      x.moveTo(px, top - 1);
      x.quadraticCurveTo(px + 1.4, top + len * 0.6, px + 0.6, top + len);
      x.stroke();
      for (let k = 3; k < len; k += 3.6) leaf(x, px + 0.8, top + k, k % 7 < 3.6 ? 0.5 : 2.6, 2.4, 1, '#5cc85f', '#2a7a34');
    }
    for (let i = 0; i < 6; i++) {
      const px = CAVE.x0 + 6 + r() * (CAVE.x1 - CAVE.x0 - 12);
      const u = (px - CX) / CAVE_RX_();
      const top = CAVE.floor - (CAVE.floor - CAVE.apex) * Math.sqrt(Math.max(0, 1 - u * u));
      crown(x, px, top - 1, 2.2 + r() * 1.6, r, 'mid');
    }
  }

  function drawPillar(x, r) {
    const E = PILLAR.edge;
    const topY = PILLAR.top;
    const edgeX = (y) => E + 1.1 * Math.sin(y * 0.37) + 0.7 * Math.sin(y * 0.91 + 1);
    const outline = (left) => {
      const p = new Path2D();
      p.moveTo(left, 122);
      for (let y = 122; y >= topY; y -= 2) p.lineTo(edgeX(y), y);
      p.lineTo(E - 3, topY - 1.5);
      p.lineTo(E - 12, topY);
      p.lineTo(left, topY + 2);
      p.closePath();
      return p;
    };
    x.save();
    x.fillStyle = lin(x, E - 40, 0, E + 2, 0, [[0, 'rgba(154,156,146,0)'], [0.4, '#9a9c92'], [0.75, '#7a7e78'], [1, '#4d5458']]);
    x.fill(outline(E - 40));
    x.clip(outline(E - 90));
    const rocks = [];
    for (let y = topY + 8; y < 120; y += 7 + r() * 3) {
      for (let k = 0; k < 4; k++) rocks.push([E - 4 - k * 9 + (r() - 0.5) * 3, y + (r() - 0.5) * 2, 6.5 + r() * 2.5, 4.4 + r() * 1.5]);
    }
    rocks.sort((a, b) => a[1] - b[1]);
    for (const [px, py, rx, ry] of rocks) boulder(x, px, py, rx, ry, r, r() < 0.2);
    x.fillStyle = lin(x, 0, 96, 0, 124, [[0, 'rgba(20,40,30,0)'], [1, 'rgba(20,40,30,0.4)']]);
    x.fillRect(E - 46, 96, 50, 28);
    x.restore();
    x.strokeStyle = 'rgba(255,255,255,0.28)';
    x.lineWidth = 0.4;
    x.beginPath();
    for (let y = topY + 2; y < 118; y += 2) {
      const px = edgeX(y) - 0.6;
      if (y === topY + 2) x.moveTo(px, y);
      else x.lineTo(px, y);
    }
    x.stroke();
    ellipse(x, E - 11, topY + 0.2, 12.5, 3.4, '#5ab04a');
    ellipse(x, E - 12, topY - 0.8, 10, 2.3, '#9ad860');
    for (let i = 0; i < 9; i++) tuft(x, E - 21 + r() * 20, topY + 1.6, 2.2 + r() * 2.2, r() < 0.5 ? '#2f8f3c' : '#8ad864');
    crown(x, E - 19, topY - 2, 3.4, r, 'bright');
  }

  function drawShelf(x, r) {
    const p = new Path2D();
    p.moveTo(108, 110);
    p.lineTo(262, 110);
    p.lineTo(267, 119);
    p.lineTo(104, 119);
    p.closePath();
    x.save();
    x.fillStyle = lin(x, 0, 110, 0, 119, [[0, '#9aa49a'], [1, '#5d6a66']]);
    x.fill(p);
    x.clip(p);
    x.fillStyle = lin(x, 0, 110, 0, 119, [[0, 'rgba(24,70,76,0.55)'], [1, 'rgba(24,70,76,0.2)']]);
    x.fillRect(CAVE.x0, 108, CAVE.x1 - CAVE.x0, 12);
    for (let i = 0; i < 90; i++) {
      const px = 106 + r() * 158;
      const py = 110.5 + r() * 8;
      ellipse(x, px, py, 1.2 + r() * 3.2, 0.4 + r() * 0.7, r() < 0.5 ? 'rgba(20,34,36,0.28)' : 'rgba(230,240,230,0.2)');
    }
    for (let i = 0; i < 40; i++) {
      const px = r() < 0.5 ? 108 + r() * (CAVE.x0 - 108) : CAVE.x1 + r() * 10;
      tuft(x, px, 112 + r() * 6, 1.6 + r() * 2.2, r() < 0.5 ? '#2f8f3c' : '#8ad864');
    }
    x.restore();
    const lips = [];
    for (let px = 104; px < 266; px += 7 + r() * 3) lips.push([px, 121 + r() * 1.8, 6 + r() * 3.4, 3.8 + r() * 1.8]);
    for (const [px, py, rx, ry] of lips) boulder(x, px, py, rx, ry, r, r() < 0.35);
    for (const [px, py, rx, ry] of [[100, 126.5, 6, 3.8], [106, 122.4, 5, 3.4], [112, 119.4, 4.6, 3.2]]) boulder(x, px, py, rx, ry, r, true);
    for (let i = 0; i < 12; i++) tuft(x, 106 + r() * 160, 124.5 + r() * 1.5, 2 + r() * 2.2, r() < 0.5 ? '#2f8f3c' : '#8ad864');
  }

  function drawSlab(x, r) {
    const { ax, ay, bx, by } = SLAB;
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;
    const hwA = 7;
    const hwB = 9.5;
    const p = new Path2D();
    p.moveTo(ax + nx * hwA, ay + ny * hwA);
    p.lineTo(bx + nx * hwB, by + ny * hwB);
    p.lineTo(bx - nx * hwB, by - ny * hwB);
    p.lineTo(ax - nx * hwA, ay - ny * hwA);
    p.closePath();
    x.save();
    x.fillStyle = lin(x, ax - nx * 9, ay - ny * 9, ax + nx * 9, ay + ny * 9, [[0, '#d2d6ce'], [0.45, '#9aa6a4'], [1, '#5f6e72']]);
    x.fill(p);
    x.clip(p);
    for (let i = 0; i < 40; i++) {
      const t = r();
      const o = (r() - 0.5) * 15;
      ellipse(x, ax + dx * t + nx * o, ay + dy * t + ny * o, 1 + r() * 2.2, 0.6 + r() * 1.2, r() < 0.5 ? 'rgba(30,44,48,0.3)' : 'rgba(255,255,255,0.22)', Math.atan2(dy, dx));
    }
    x.restore();
    x.strokeStyle = 'rgba(30,40,44,0.55)';
    x.lineWidth = 0.5;
    x.stroke(p);
    for (let i = 0; i < 5; i++) {
      const t = 0.12 + i * 0.2;
      boulder(x, ax + dx * t + nx * (hwA + 1.5), ay + dy * t + ny * (hwA + 1.5), 3.6 + r() * 1.6, 2.8 + r(), r, true);
    }
    for (let i = 0; i < 3; i++) boulder(x, ax - nx * (hwA + 1) + (r() - 0.5) * 2, ay + i * 5 - 2, 4 + r() * 1.5, 3 + r(), r, true);
    crown(x, ax + 3, ay - 3, 3.4, r, 'bright');
  }

  const [treeC, tcx] = layer(W);

  (function buildScene() {
    const [c, x] = layer(W);
    const r = rng(67);

    x.save();
    x.beginPath();
    x.rect(0, 0, W, 134);
    x.clip();
    rockSlope(x, {
      r, seed: 11, x0: 0, x1: W, y0: 8, bottom: 126, top: cliffTop,
      minR: 3.5, maxR: 14, tries: 3400, bushes: 170,
      grow: (py) => 0.7 + 0.5 * Math.max(0, py - 10) / 116,
      skip: (px, py, rx) => {
        if (Math.abs(px - WFX) < 20 + rx * 0.5 && py > TOP - 6) return true;
        const dx = (px - CX) / (CAVE_RX_() + rx * 0.6 + 2);
        const dy = (py - (CAVE.floor + 6)) / (CAVE.floor + 6 - CAVE.apex + rx * 0.5 + 2);
        if (dx * dx + dy * dy < 1 && py < CAVE.floor + 8) return true;
        if (px > 98 && px < PILLAR.edge + rx * 0.6 + 2 && py > PILLAR.top - 6) return true;
        if (px > 98 && px < 270 && py > 105) return true;
        if (slabDist(px, py) < 12 + rx * 0.7) return true;
        return false;
      },
      afterFill: () => {
        const wx0 = WFX - 25;
        const wp = new Path2D();
        wp.moveTo(wx0, cliffTop(wx0) + 6);
        for (let px = wx0; px <= WFX + 25; px += 2) wp.lineTo(px, cliffTop(px) + 1);
        wp.lineTo(WFX + 25, 126);
        wp.lineTo(wx0, 126);
        wp.closePath();
        x.fillStyle = lin(x, 0, TOP, 0, 126, [[0, '#4a6a70'], [0.6, '#2a444a'], [1, '#15292e']]);
        x.fill(wp);
        x.save();
        x.clip(wp);
        x.strokeStyle = 'rgba(8,20,24,0.45)';
        x.lineWidth = 0.5;
        for (let i = 0; i < 14; i++) {
          const px = wx0 + r() * 50;
          x.beginPath();
          x.moveTo(px, TOP);
          x.quadraticCurveTo(px + (r() - 0.5) * 4, 80, px + (r() - 0.5) * 3, 126);
          x.stroke();
        }
        for (let i = 0; i < 30; i++) ellipse(x, wx0 + r() * 50, TOP + r() * 92, 1 + r() * 3, 0.5 + r() * 1.4, r() < 0.5 ? 'rgba(120,190,170,0.25)' : 'rgba(6,16,20,0.3)');
        x.restore();
        drawCaveInterior(x, r);
      },
    });
    drawCaveRim(x, r);
    x.fillStyle = lin(x, 0, 100, 0, 126, [[0, 'rgba(20,40,30,0)'], [1, 'rgba(20,40,30,0.4)']]);
    x.fillRect(0, 100, W, 26);
    x.restore();

    for (let px = 258; px < W + 8; px += 9 + r() * 5) boulder(x, px, 123 + r() * 3, 7 + r() * 5, 4.6 + r() * 2.4, r, r() < 0.5);

    x.beginPath();
    x.moveTo(shoreX(POOL_TOP - 1), waterTop(shoreX(POOL_TOP - 1)));
    for (let px = Math.floor(shoreX(POOL_TOP - 1)); px <= W + 1; px += 1) x.lineTo(px, waterTop(px));
    x.lineTo(W + 1, 182);
    for (let i = shorePts.length - 1; i >= 0; i--) x.lineTo(shorePts[i][0], shorePts[i][1]);
    x.closePath();
    x.fillStyle = lin(x, 0, POOL_TOP, 0, 182, [[0, '#6ccabb'], [0.12, '#3aa69c'], [0.5, '#24807e'], [1, '#175660']]);
    x.fill();
    x.save();
    x.clip();
    const glow = x.createRadialGradient(WFX, POOL_TOP + 4, 1, WFX, POOL_TOP + 4, 52);
    glow.addColorStop(0, 'rgba(210,252,244,0.8)');
    glow.addColorStop(1, 'rgba(210,252,244,0)');
    x.fillStyle = glow;
    x.fillRect(WFX - 60, POOL_TOP, 120, 60);
    x.fillStyle = lin(x, 0, POOL_TOP, 0, POOL_TOP + 12, [[0, 'rgba(40,60,60,0.35)'], [1, 'rgba(40,60,60,0)']]);
    x.fillRect(0, POOL_TOP, W, 12);
    for (let i = 0; i < 36; i++) {
      const py = POOL_TOP + 4 + r() * 54;
      ellipse(x, shoreX(py) + 10 + r() * (W - shoreX(py)), py, 6 + r() * 14, 0.35, 'rgba(190,240,230,0.22)');
    }
    x.strokeStyle = 'rgba(150,230,210,0.45)';
    x.lineWidth = 9;
    x.beginPath();
    shorePts.forEach(([px, py], i) => (i ? x.lineTo(px + 1, py) : x.moveTo(px + 1, py)));
    x.stroke();
    x.restore();

    x.beginPath();
    x.moveTo(-2, POOL_TOP - 1);
    for (const [px, py] of shorePts) x.lineTo(px, py);
    x.lineTo(-2, 182);
    x.closePath();
    x.fillStyle = lin(x, 0, 124, 0, 182, [[0, '#8fe06a'], [0.25, '#56c04c'], [1, '#2a8a3c']]);
    x.fill();
    x.save();
    x.clip();
    for (let i = 0; i < 24; i++) {
      const py = 134 + r() * 46;
      ellipse(x, r() * (shoreX(py) - 14), py, 3 + r() * 6, 0.8 + r() * 1.4, 'rgba(150,110,60,0.28)');
    }
    x.fillStyle = lin(x, 0, 128, 0, 150, [[0, '#d8b880'], [1, '#b08a5a']]);
    x.beginPath();
    x.moveTo(S.exits.lake.x - 3.5, 128);
    x.lineTo(S.exits.lake.x + 3.5, 128);
    x.lineTo(S.exits.lake.x + 9, 152);
    x.lineTo(S.exits.lake.x - 9, 152);
    x.closePath();
    x.fill();
    x.restore();
    const strokeShore = (dx, w, col) => {
      x.strokeStyle = col;
      x.lineWidth = w;
      x.beginPath();
      shorePts.forEach(([px, py], i) => (i ? x.lineTo(px + dx, py) : x.moveTo(px + dx, py)));
      x.stroke();
    };
    strokeShore(-1.6, 4.2, '#d9cb9e');
    strokeShore(-0.4, 2.2, '#9c8e66');
    for (let i = 0; i < 150; i++) {
      const py = 128 + r() * 52;
      const px = r() * (shoreX(py) - 5);
      tuft(x, px, py, 1.6 + r() * 2.4, r() < 0.4 ? '#2f8f3c' : r() < 0.5 ? '#7ad25a' : '#c4ec84');
    }
    for (let i = 0; i < 26; i++) {
      const py = 134 + r() * 42;
      flower(x, r() * (shoreX(py) - 12), py - 3, ['#ffffff', '#ffe45c', '#ffb0d8', '#c0a0ff', '#ff6a7a'][Math.floor(r() * 5)]);
    }
    for (const [py, rw] of [[133, 5], [148, 4], [160, 5], [173, 6]]) boulder(x, shoreX(py) - 1, py, rw * 0.9, rw * 0.6, r, true);
    boulder(x, 9, 130, 9, 6, r, true);

    drawPillar(x, r);
    drawShelf(x, r);
    drawSlab(x, r);

    for (const [sx, sy] of STONES) {
      boulder(x, sx, sy + 2.4, 8.2, 4.6, r, false);
    }
    boulder(x, ROCK.x, ROCK.y + 3.2, 15, 6.6, r, false);
    boulder(x, ROCK.x - 6, ROCK.y + 5.5, 7, 4, r, true);

    for (const [px, py, rx, ry] of [[286, 146, 9, 5], [302, 158, 7, 4], [270, 166, 8, 4.4], [236, 160, 6, 3.4]]) boulder(x, px, py, rx, ry, r, true);

    branch(x, [[T.x - 2, 70], [T.x - 14, 56], [T.x - 28, 46]], 4.2, 1.6);
    branch(x, [[T.x - 2, 62], [T.x + 4, 48], [T.x + 16, 38]], 4.2, 1.6);
    branch(x, [[T.x - 4, 96], [T.x - 18, 90], [T.x - 34, 80]], 3.6, 1.3);
    const canopy = [[-10, 62, 12], [2, 46, 13], [20, 36, 14], [42, 40, 12], [58, 54, 10], [-16, 82, 11], [-2, 70, 13], [16, 60, 13], [38, 62, 12], [54, 74, 9], [-10, 98, 10], [8, 88, 12], [30, 84, 11], [46, 88, 9]];
    for (const [px, py, s] of canopy) crown(x, px, py, s * 0.95, r, 'bright');
    for (const [ex, ey, w] of [[T.x - 15, 152, 4.5], [T.x + 15, 152, 4.5], [T.x - 7, 154, 3.2], [T.x + 8, 154, 3]]) branch(x, [[T.x + (ex < T.x ? -2 : 2), 140], [T.x + (ex - T.x) * 0.45, 148], [ex, ey]], w, 0.8, ['#8a6038', '#4a3020']);
    trunk(x, T.x, 152, 66, T.w + 3, T.w - 4, -5);
    branch(x, [[T.x - 1, T.branchY + 3.6], [60, T.branchY + 2.6], [88, T.branchY + 2.2], [T.tipX + 3, T.branchY + 1.6]], 7, 3);
    branch(x, [[78, T.branchY + 2], [88, T.branchY - 6], [94, T.branchY - 13]], 2, 0.8);
    for (const [ax, ay, len] of [[50, T.branchY + 5, 16], [68, T.branchY + 4.6, 12], [92, T.branchY + 4, 10]]) {
      x.strokeStyle = '#2a7a34';
      x.lineWidth = 0.8;
      x.beginPath();
      x.moveTo(ax, ay);
      x.quadraticCurveTo(ax + 1.5, ay + len * 0.6, ax + 0.5, ay + len);
      x.stroke();
      for (let k = 3; k < len; k += 3.5) leaf(x, ax + 0.8 + Math.sin(k) * 0.6, ay + k, k % 7 < 3.5 ? 0.5 : 2.6, 2.6, 1, '#5cc85f', '#2a7a34');
    }
    for (const [px, py, s] of [[T.tipX + 3, T.branchY - 3, 7], [T.tipX - 4, T.branchY - 6, 5], [T.tipX + 8, T.branchY + 1, 4.5], [94, T.branchY - 15, 5]]) crown(x, px, py, s, r, 'bright');
    ellipse(x, T.x - 3, 112, 1.6, 2.2, '#2a1a0e');
    S.scene = c;
  })();

  (function buildFore() {
    const [c, x] = layer(LW);
    const r = rng(77);
    for (let px = -4; px < 110; px += 1.6) tuft(x, px, 182, 3 + r() * 8, r() < 0.5 ? '#2fa44a' : '#1f7a3a');
    for (let px = -4; px < 110; px += 5) tuft(x, px + r() * 3, 182, 2 + r() * 4, '#c4ec84');
    for (let px = 300; px < LW + 4; px += 2) tuft(x, px, 182, 2 + r() * 6, r() < 0.5 ? '#2fa44a' : '#1f7a3a');
    boulder(x, 340, 181, 15, 9, r, true);
    S.fore = c;
  })();

  const FALL = new Path2D();
  FALL.moveTo(WFX - W0, TOP);
  FALL.lineTo(WFX + W0, TOP);
  FALL.quadraticCurveTo(WFX + W0 + 1.5, (TOP + BOT) / 2, WFX + W1, BOT);
  FALL.lineTo(WFX - W1, BOT);
  FALL.quadraticCurveTo(WFX - W0 - 1.5, (TOP + BOT) / 2, WFX - W0, TOP);
  FALL.closePath();

  function curtain(ctx, a0, a1) {
    if (a0 <= 0.01 && a1 <= 0.01) return;
    const t = G.time;
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.lineCap = 'round';
    const bands = [[TOP - 4, 76, a0], [76, 88, a0 + (a1 - a0) * 0.33], [88, 100, a0 + (a1 - a0) * 0.66], [100, BOT + 3, a1]];
    for (const [y0, y1, a] of bands) {
      if (a <= 0.01) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(WFX - 40, y0, 80, y1 - y0);
      ctx.clip();
      ctx.globalAlpha = a;
      ctx.fillStyle = lin(ctx, WFX - W1, 0, WFX + W1, 0, [[0, 'rgba(90,160,180,0.9)'], [0.25, '#bfeaf2'], [0.5, '#f2fcff'], [0.75, '#bfeaf2'], [1, 'rgba(90,160,180,0.9)']]);
      ctx.fill(FALL);
      ctx.clip(FALL);
      for (let i = 0; i < 16; i++) {
        const u = (i + 0.5) / 16 - 0.5;
        ctx.strokeStyle = i % 3 ? 'rgba(255,255,255,0.8)' : 'rgba(120,190,210,0.6)';
        ctx.lineWidth = 0.4 + (i % 4) * 0.2;
        ctx.setLineDash([4 + (i % 5), 2 + (i % 3) * 1.5]);
        ctx.lineDashOffset = -t * (30 + (i % 4) * 7) - i * 7;
        ctx.beginPath();
        ctx.moveTo(WFX + u * 2 * W0, TOP);
        ctx.lineTo(WFX + u * 2 * W1, BOT);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }
    const am = Math.max(a0, a1);
    ctx.globalAlpha = Math.min(1, am + 0.05);
    ellipse(ctx, WFX, TOP + 0.4, W0 + 1.2, 1.4, 'rgba(255,255,255,0.95)');
    for (let i = 0; i < 12; i++) {
      const u = (t * 0.5 + i * 0.137) % 1;
      const px = WFX - W1 * 1.3 + (((i * 29) % 10) / 10) * W1 * 2.6 + Math.sin(t + i) * 1.5;
      ctx.globalAlpha = (1 - u) * 0.6 * am;
      ellipse(ctx, px, BOT - 1 - u * 12, 1.6 + u * 3, 1.2 + u * 2.4, '#ffffff');
    }
    ctx.globalAlpha = am;
    for (let i = 0; i < 11; i++) {
      const s = 1.5 + 0.6 * Math.sin(t * 6 + i * 2.1);
      ellipse(ctx, WFX - W1 - 2.5 + i * ((W1 * 2 + 5) / 10), BOT + Math.sin(t * 4 + i) * 0.5, s * 1.5, s * 0.85, 'rgba(255,255,255,0.92)');
    }
    ctx.restore();
  }

  function rainbow(ctx) {
    const a = Math.max(0, Math.min(1, (L.daylight - 0.45) * 2)) * 0.38;
    if (a <= 0.01) return;
    const cols = ['#ff5a5a', '#ff9a4a', '#ffe45c', '#6adf6a', '#5ac8ff', '#6a7aff', '#b07aff'];
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.lineCap = 'butt';
    const cx = WFX + 6;
    const cy = 150;
    const segs = 28;
    for (let i = 0; i < cols.length; i++) {
      ctx.strokeStyle = cols[i];
      ctx.lineWidth = 1.5;
      for (let s = 0; s < segs; s++) {
        const u0 = s / segs;
        const u1 = (s + 1.2) / segs;
        ctx.globalAlpha = a * Math.pow(Math.sin(((u0 + u1) / 2) * Math.PI), 0.6) * (0.85 + 0.15 * Math.sin(G.time * 1.3 + s));
        ctx.beginPath();
        ctx.arc(cx, cy, 72 - i * 1.5, Math.PI + u0 * Math.PI, Math.PI + u1 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function caveGlow(ctx) {
    const t = G.time;
    const night = 0.45 + 0.55 * L.night;
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (const [gx, gy, rad, col] of [[CAVE.x0 + 18, 106, 20, '90,200,230'], [CAVE.x1 - 22, 104, 20, '170,110,240']]) {
      const f = night * (0.16 + 0.05 * Math.sin(t * 2 + gx));
      const g = ctx.createRadialGradient(gx, gy, 1, gx, gy, rad);
      g.addColorStop(0, `rgba(${col},${f.toFixed(3)})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
    }
    ctx.restore();
  }

  function drawChest(ctx) {
    const o = S.chest.open;
    const { x, y } = CHEST;
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    if (o > 0.05) {
      const g = ctx.createRadialGradient(x, y - 8, 1, x, y - 8, 20 * o + 4);
      g.addColorStop(0, `rgba(255,226,120,${(0.6 * o).toFixed(2)})`);
      g.addColorStop(1, 'rgba(255,226,120,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 26, y - 34, 52, 52);
    }
    ellipse(ctx, x + 0.6, y + 0.4, 8.2, 1.6, 'rgba(10,20,24,0.4)');
    ctx.fillStyle = lin(ctx, x - 6.5, 0, x + 6.5, 0, [[0, '#9a6a3a'], [1, '#5e3c20']]);
    ctx.fillRect(x - 6.5, y - 5.4, 13, 5.4);
    ctx.fillStyle = '#e6b83a';
    ctx.fillRect(x - 6.5, y - 3.2, 13, 0.9);
    ctx.fillRect(x - 0.7, y - 5.4, 1.4, 5.4);
    if (o > 0.05) {
      const hw = 6.5;
      ctx.fillStyle = lin(ctx, x - hw, 0, x + hw, 0, [[0, '#ffe58a'], [1, '#e6a828']]);
      for (let i = 0; i < 6; i++) ellipse(ctx, x - 4.5 + i * 1.8, y - 5.8 - (i % 2) * 0.8, 1.5, 1, i % 2 ? '#ffd24a' : '#ffe9a0');
      if (o > 0.4) {
        ctx.save();
        ctx.translate(x + 0.5, y - 9 - 3 * o);
        ctx.rotate(-0.35);
        ctx.fillStyle = '#ffd93a';
        ctx.strokeStyle = '#b8860b';
        ctx.lineWidth = 0.35;
        ctx.beginPath();
        ctx.moveTo(-4, 1);
        ctx.quadraticCurveTo(0, 5, 4.2, 0);
        ctx.quadraticCurveTo(0.5, 2.8, -3.5, -0.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.globalAlpha = o;
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 3; i++) {
          const s = 0.5 + 0.5 * Math.sin(G.time * 7 + i * 2);
          ellipse(ctx, x - 6 + i * 6, y - 11 - i, 0.5 + s * 0.7, 0.5 + s * 0.7, '#fff8c0');
        }
      }
    }
    ctx.save();
    ctx.translate(x - 6.5, y - 5.4);
    ctx.rotate(-o * 1.7);
    ctx.fillStyle = lin(ctx, 0, 0, 13, 0, [[0, '#a87442'], [1, '#6a4424']]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(13, 0);
    ctx.lineTo(12.4, -3.2);
    ctx.quadraticCurveTo(6.5, -5.2, 0.6, -3.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e6b83a';
    ctx.fillRect(6, -4.4, 1, 4.4);
    ctx.restore();
    ctx.restore();
  }

  function drawEchoes(ctx) {
    if (!S.echo.length) return;
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.lineCap = 'round';
    for (let i = S.echo.length - 1; i >= 0; i--) {
      const e = S.echo[i];
      e.t += G.dt;
      if (e.t > e.life) {
        S.echo.splice(i, 1);
        continue;
      }
      const u = e.t / e.life;
      for (let k = 0; k < 3; k++) {
        ctx.globalAlpha = (1 - u) * (0.7 - k * 0.2);
        ctx.strokeStyle = '#eafcff';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        const rad = e.r0 + u * e.span + k * 5;
        ctx.arc(e.x, e.y, rad, e.dir > 0 ? -0.8 : Math.PI - 0.8, e.dir > 0 ? 0.8 : Math.PI + 0.8);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawFish(ctx) {
    const f = S.fish;
    if (!f || !f.show) return;
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot || 0);
    ctx.scale(f.dir || 1, 1);
    ellipse(ctx, 0, 0, 3.6, 1.5, '#cfd8e0');
    ellipse(ctx, -0.4, 0.6, 2.6, 0.7, '#f4f8fc');
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.lineTo(-5.6, -1.6);
    ctx.lineTo(-5.6, 1.6);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, 2.2, -0.3, 0.45, 0.45, '#1a2230');
    ctx.restore();
  }

  const amb = { active: false, t: 0, x: 0, y: 140, next: 4 };

  S.drawWater = function (ctx) {
    const t = G.time;
    S.behind += (S.behindTarget - S.behind) * Math.min(1, G.dt * 6);
    if (Math.abs(S.behindTarget - S.behind) < 0.01) S.behind = S.behindTarget;
    const b = S.behind;
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.lineCap = 'round';

    caveGlow(ctx);
    drawChest(ctx);
    curtain(ctx, 0.97 * (1 - b), 0.78 * (1 - b));
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    rainbow(ctx);
    ctx.restore();

    for (let y = POOL_TOP; y < 166; y += 1.6) {
      const u = (y - POOL_TOP) / 42;
      for (let k = -2; k < 3; k++) {
        const px = WFX + k * 8 + Math.sin(t * 2 + y * 0.7 + k) * (2 + u * 6);
        ctx.globalAlpha = Math.max(0, 0.6 - u * 0.6) * (k ? 0.65 : 1);
        ellipse(ctx, px, y, 2.4 + u * 3.4, 0.55, '#ffffff');
      }
    }
    ctx.globalAlpha = 1;

    for (const [sx, sy, rx] of [...STONES.map(([x, y]) => [x, y, 8.4]), [ROCK.x, ROCK.y, 15]]) {
      for (let k = 0; k < 2; k++) {
        const p = (t * 0.5 + k * 0.5 + sx * 0.13) % 1;
        ctx.globalAlpha = (1 - p) * 0.55;
        ctx.strokeStyle = '#eafcf6';
        ctx.lineWidth = 0.45;
        ctx.beginPath();
        ctx.ellipse(sx, sy + 4.4, rx + 1 + p * 4, 1.5 + p * 1.2, 0, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    for (let row = 0; row < 18; row++) {
      const y = POOL_TOP + 3 + row * 3.2;
      const e = shoreX(y) + 6;
      for (let x = 6 + ((row * 17) % 23); x < W + 10; x += 22) {
        const xx = x + Math.sin(t * 0.7 + row + x * 0.05) * 3;
        if (xx < e || Math.abs(xx - WFX) < 16) continue;
        ctx.globalAlpha = 0.3 + 0.22 * Math.sin(t * 1.3 + x + row);
        ellipse(ctx, xx, y, 2 + (row % 4), 0.35, row < 3 ? '#62bfae' : '#bfe8dc');
      }
    }
    ctx.globalAlpha = 1;
    if (L.daylight > 0.3 && L.sun.y < 130) {
      for (let y = POOL_TOP + 1; y < 178; y += 1.8) {
        const x = L.sun.x + Math.sin(t * 3 + y * 0.8) * 2;
        if (x < shoreX(y) + 4) continue;
        ctx.globalAlpha = L.daylight * 0.35 * Math.max(0, 1 - (y - POOL_TOP) / 50);
        ellipse(ctx, x, y, 3 + Math.sin(y + t), 0.4, '#fff8d0');
      }
      ctx.globalAlpha = 1;
    }
    for (let y = POOL_TOP + 1; y < 181; y += 1) {
      const e = shoreX(y);
      const lap = Math.sin(t * 1.6 + y * 0.35);
      if (Math.sin(y * 0.8 + t * 2.1) > -0.3) ellipse(ctx, e + 1.4 + lap * 0.8, y, 0.9, 0.45, '#f4fff8');
      if (Math.sin(y * 0.5 - t * 1.3) > 0.2) ellipse(ctx, e + 3.8 + lap * 0.8, y, 0.9, 0.45, '#c8ece0');
    }

    {
      const { ax, ay, bx, by } = SLAB;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.strokeStyle = 'rgba(230,250,255,0.8)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 2.5]);
      ctx.lineDashOffset = -t * 26;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      for (let i = 0; i < 6; i++) {
        const s = 0.8 + 0.5 * Math.sin(t * 6 + i * 2);
        ctx.globalAlpha = 0.8;
        ellipse(ctx, bx - 5 + i * 2, by + 1 + Math.sin(t * 4 + i) * 0.5, s * 1.4, s * 0.8, '#ffffff');
      }
      ctx.globalAlpha = 1;
    }

    amb.next -= G.dt;
    if (!amb.active && amb.next <= 0) {
      amb.active = true;
      amb.t = 0;
      amb.y = 142 + Math.random() * 30;
      amb.x = 130 + Math.random() * 150;
      amb.next = 6 + Math.random() * 6;
      S.ring(amb.x, amb.y);
    }
    if (amb.active) {
      amb.t += G.dt;
      const u = amb.t / 0.8;
      if (u >= 1) {
        amb.active = false;
        S.ring(amb.x + 14, amb.y);
      } else {
        const fx = amb.x + u * 14;
        const fy = amb.y - Math.sin(u * Math.PI) * 15;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(u < 0.5 ? -0.5 : 0.5);
        ellipse(ctx, 0, 0, 2.6, 1.1, '#cfd8e0');
        ctx.fillStyle = '#ff9a3c';
        ctx.fillRect(-4.2, -1, 1.8, 2);
        ctx.restore();
      }
    }
    drawFish(ctx);
    for (let i = S.rings.length - 1; i >= 0; i--) {
      const rg = S.rings[i];
      rg.t += G.dt;
      if (rg.t > 1.1) {
        S.rings.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = 1 - rg.t / 1.1;
      ctx.strokeStyle = '#e6f8f2';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.ellipse(rg.x, rg.y, 2 + rg.t * 9, (2 + rg.t * 9) * 0.28, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  };

  S.drawOver = function (ctx) {
    const b = S.behind;
    if (b > 0.01) curtain(ctx, 0.88 * b, 0.5 * b);
    drawEchoes(ctx);
  };

  (function linkLake() {
    const Lk = G.scenes.lake;
    if (!Lk) return;
    Lk.exits.falls = { x: 86, y1: 128 };
    Lk.entry.falls = { x: 86, y1: 128, facing: 1 };
    const lx = Lk.scene.getContext('2d');
    lx.save();
    lx.setTransform(K, 0, 0, K, 0, 0);
    lx.fillStyle = lin(lx, 0, 130, 0, 152, [[0, '#d8b880'], [1, '#b08a5a']]);
    lx.beginPath();
    lx.moveTo(86 - 3.5, 130);
    lx.lineTo(86 + 3.5, 130);
    lx.lineTo(86 + 9, 152);
    lx.lineTo(86 - 9, 152);
    lx.closePath();
    lx.fill();
    lx.restore();
  })();
})();
