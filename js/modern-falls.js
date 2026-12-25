(function () {
  const G = window.Game;
  if (!G.modern || !G.vec) return;
  const { K, LW, rng, vnoise } = G.gfx;
  const { layer, lin, ellipse, crown, leaf, tuft, boulder, rockSlope, range } = G.vec;
  const W = G.W;
  const L = G.light;
  const TAU = Math.PI * 2;

  const WFX = 160;
  const TOP = 52;
  const BOT = 124;
  const W0 = 82;
  const W1 = 90;
  const POOL_TOP = 124;
  const CAVE = { x0: WFX - 23, x1: WFX + 23, apex: 76, floor: 120 };
  const CX = WFX;
  const SHELF = 116;
  const PILLAR = { edge: 34, top: 62, base: 140 };
  const BOULDER = { cx: 288, cy: 108, rx: 24, ry: 22 };
  const CAUSEWAY = [[126, 156], [140, 151], [149, 146], [161, 141], [165, 134]];
  const ROCK = { x: CAUSEWAY[4][0], y: CAUSEWAY[4][1] };
  const CHEST = { x: WFX + 12, y: SHELF };
  const CRYSTALS = [[CAVE.x0 + 6, 'c'], [CAVE.x0 + 13, 'c'], [CAVE.x1 - 6, 'v'], [CAVE.x1 - 13, 'v']];
  const STEPS = [[58, 133], [63, 127], [68, 122], [74, 118]];

  const SH = [[124, -6], [136, -6], [137, 40], [139, 70], [144, 100], [149, 118], [154, 128], [162, 127], [170, 120], [182, 108]];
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
  const shoreX = (y) => shoreBase(y) + 1.4 * Math.sin(y * 0.55) + 0.9 * Math.sin(y * 1.3 + 1.1);
  const waterTop = (x) => POOL_TOP + 0.5 * Math.sin(x * 0.31) + 0.4 * Math.sin(x * 0.93 + 1);
  G.fallsShoreX = shoreX;
  const shorePts = [];
  for (let y = POOL_TOP - 1; y <= 182; y += 0.5) shorePts.push([shoreX(y), y]);

  const ridge = (x) => 37 + 4 * Math.sin(x * 0.045 + 1) + 2 * Math.sin(x * 0.13);
  const cliffTop = ridge;

  const ARCH_A = (CAVE.x1 - CAVE.x0) / 2;
  const ARCH_B = CAVE.floor - CAVE.apex;
  const archPt = (t, off) => {
    const a = Math.PI + t * Math.PI;
    const n = 1.1 * Math.sin(t * 23) + 0.8 * Math.sin(t * 41 + 1) + (off || 0);
    return [CX + Math.cos(a) * (ARCH_A + n), CAVE.floor - Math.sin(t * Math.PI) * (ARCH_B + n)];
  };
  const archY = (px) => {
    const u = Math.max(-1, Math.min(1, (px - CX) / ARCH_A));
    return CAVE.floor - ARCH_B * Math.sqrt(1 - u * u);
  };
  const caveShape = () => {
    const p = new Path2D();
    p.moveTo(CAVE.x0 - 1, CAVE.floor + 5);
    for (let i = 0; i <= 40; i++) {
      const [x, y] = archPt(i / 40, 0);
      p.lineTo(x, y);
    }
    p.lineTo(CAVE.x1 + 1, CAVE.floor + 5);
    p.closePath();
    return p;
  };
  const bPt = (deg, grow) => {
    const a = (deg * Math.PI) / 180;
    return [BOULDER.cx + Math.cos(a) * (BOULDER.rx + (grow || 0)), BOULDER.cy + Math.sin(a) * (BOULDER.ry + (grow || 0))];
  };

  const S = {
    id: 'falls',
    k: { mtn: 0.015, far: 0.035, mid: 0.07, fore: -0.12 },
    tree: null,
    bounds: [12, Math.floor(shoreX(150) - 9)],
    waterBounds: [Math.ceil(shoreX(157) + 12), 304],
    shoreX: Math.round(shoreX(150)),
    mist: [96, 250, 0.3],
    exits: { lake: { x: 236, y1: 132, mode: 'swim' } },
    entry: { lake: { x: 236, y1: 132, facing: -1, mode: 'swim' } },
    blades: () => false,
    behind: 0,
    behindTarget: 0,
    rings: [],
    chest: { open: 0 },
    fish: null,
    echo: [],
    geo: { WFX, TOP, BOT, W0, W1, CAVE, CX, SHELF, PILLAR, BOULDER, CAUSEWAY, ROCK, CHEST, STEPS, POOL_TOP, WATER_Y: G.GROUND + 7, bPt },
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
    range(x, [[54, 28, 34], [120, 20, 36], [300, 24, 36], [356, 32, 30]], 104, '#9aa6d8', '#c8d6ee', '#f4f8ff');
    range(x, [[88, 26, 38], [150, 12, 40], [214, 8, 44], [276, 18, 36], [330, 26, 34]], 104, '#7c8cc8', '#b6c8e8', '#ffffff');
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
    for (let i = 0; i < 40; i++) {
      const px = CAVE.x0 + r() * (CAVE.x1 - CAVE.x0);
      const py = CAVE.apex + 4 + r() * (CAVE.floor - CAVE.apex - 8);
      ellipse(x, px, py, 3 + r() * 5, 2 + r() * 3.4, 'rgba(6,20,26,0.55)');
    }
    for (const [gx, gy, rad, col] of [[CAVE.x0 + 8, 108, 18, '110,230,255'], [CAVE.x1 - 8, 106, 18, '190,130,255'], [CX, 112, 26, '120,220,230']]) {
      const g = x.createRadialGradient(gx, gy, 1, gx, gy, rad);
      g.addColorStop(0, `rgba(${col},0.45)`);
      g.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = g;
      x.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
    }
    x.fillStyle = lin(x, 0, SHELF - 8, 0, CAVE.floor + 4, [[0, 'rgba(120,200,210,0)'], [1, 'rgba(120,200,210,0.35)']]);
    x.fillRect(CAVE.x0, SHELF - 8, CAVE.x1 - CAVE.x0, 16);
    for (const [cxp, hue] of CRYSTALS) {
      const h = 8 + r() * 7;
      crystal(x, cxp + (r() - 0.5) * 2, SHELF - 6, h, 4 + r() * 2, hue);
      crystal(x, cxp + (hue === 'c' ? 4 : -4) + r() * 2, SHELF - 5, h * 0.62, 3, hue);
    }
    for (let i = 0; i < 16; i++) {
      const px = CAVE.x0 + 4 + r() * (CAVE.x1 - CAVE.x0 - 8);
      const top = archY(px) + 1;
      const len = 3 + r() * 8;
      x.fillStyle = '#0a1c24';
      x.beginPath();
      x.moveTo(px - 1.5, top - 1);
      x.lineTo(px + 1.5, top - 1);
      x.lineTo(px + (r() - 0.5), top + len);
      x.closePath();
      x.fill();
    }
    x.restore();
  }

  function drawArchStones(x, r) {
    const ring = [];
    for (let t = 0.01; t < 1; t += 0.052) {
      const [px, py] = archPt(t, 3.2);
      const key = Math.abs(t - 0.5) < 0.06;
      ring.push([px + (r() - 0.5) * 1.4, py + (r() - 0.5) * 1.4, (key ? 8.5 : 5 + r() * 3.4), (key ? 6 : 3.8 + r() * 2.4)]);
    }
    for (let t = 0.03; t < 1; t += 0.085) {
      const [px, py] = archPt(t, 9);
      ring.push([px + (r() - 0.5) * 3, py + (r() - 0.5) * 2, 6 + r() * 3.6, 4.4 + r() * 2.2]);
    }
    ring.sort((a, b) => a[1] - b[1]);
    for (const [px, py, rx, ry] of ring) boulder(x, px, py, rx, ry, r, r() < 0.35);
    x.strokeStyle = '#2f8a3c';
    x.lineWidth = 0.6;
    for (let i = 0; i < 9; i++) {
      const px = CAVE.x0 + 5 + r() * (CAVE.x1 - CAVE.x0 - 10);
      const top = archY(px) + 1;
      const len = 5 + r() * 12;
      x.beginPath();
      x.moveTo(px, top);
      x.quadraticCurveTo(px + 1.4, top + len * 0.6, px + 0.6, top + len);
      x.stroke();
      for (let k = 3; k < len; k += 3.6) leaf(x, px + 0.8, top + k, k % 7 < 3.6 ? 0.5 : 2.6, 2.4, 1, '#5cc85f', '#2a7a34');
    }
    for (let i = 0; i < 6; i++) {
      const [px, py] = archPt(0.12 + r() * 0.76, 10);
      crown(x, px, py - 1, 2 + r() * 1.6, r, 'mid');
    }
  }

  function drawPillar(x, r) {
    const E = PILLAR.edge;
    const topY = PILLAR.top;
    const base = PILLAR.base;
    const edgeX = (y) => E + 1.8 * Math.sin(y * 0.37) + 1.2 * Math.sin(y * 0.91 + 1);
    const outline = (left) => {
      const p = new Path2D();
      p.moveTo(left, base);
      for (let y = base; y >= topY; y -= 2) p.lineTo(edgeX(y), y);
      p.lineTo(E - 3, topY - 1.5);
      p.lineTo(E - 12, topY);
      p.lineTo(left, topY + 2);
      p.closePath();
      return p;
    };
    x.save();
    x.fillStyle = lin(x, 0, topY, 0, base, [[0, '#5fae48'], [0.5, '#3f8c3c'], [1, '#2a6232']]);
    x.fill(outline(E - 40));
    x.clip(outline(E - 90));
    for (let i = 0; i < 40; i++) tuft(x, E - 36 + r() * 36, topY + 4 + r() * (base - topY - 4), 1.4 + r() * 2, r() < 0.5 ? '#2f8f3c' : '#8ad864');
    const rocks = [];
    for (let i = 0; i < 60 && rocks.length < 16; i++) {
      const big = r() < 0.25;
      const rx = big ? 9 + r() * 5 : 3.5 + r() * 4.5;
      const ry = rx * (0.55 + r() * 0.3);
      const px = E - 4 - r() * 32;
      const py = topY + 6 + r() * (base - topY - 6);
      if (rocks.some((q) => ((px - q[0]) / (rx + q[2])) ** 2 + ((py - q[1]) / (ry + q[3])) ** 2 < 1.1)) continue;
      rocks.push([px, py, rx, ry]);
    }
    rocks.sort((a, b) => a[1] - b[1]);
    for (const [px, py, rx, ry] of rocks) boulder(x, px, py, rx, ry, r, r() < 0.4);
    for (let i = 0; i < 6; i++) crown(x, E - 30 + r() * 26, topY + 8 + r() * (base - topY - 12), 2.2 + r() * 2, r, 'mid');
    x.restore();
    for (let y = topY + 8; y < base - 4; y += 14 + r() * 12) if (r() < 0.7) boulder(x, edgeX(y) - 1 + r() * 2, y, 3.5 + r() * 4, 2.6 + r() * 2.4, r, r() < 0.4);
    x.strokeStyle = 'rgba(255,255,255,0.22)';
    x.lineWidth = 0.4;
    x.beginPath();
    for (let y = topY + 2; y < base - 2; y += 2) {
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
    p.moveTo(72, 110);
    p.lineTo(264, 110);
    p.lineTo(269, 119);
    p.lineTo(68, 119);
    p.closePath();
    x.save();
    x.fillStyle = lin(x, 0, 110, 0, 119, [[0, '#8f9a92'], [1, '#56625f']]);
    x.fill(p);
    x.clip(p);
    x.fillStyle = lin(x, 0, 110, 0, 119, [[0, 'rgba(24,70,76,0.55)'], [1, 'rgba(24,70,76,0.2)']]);
    x.fillRect(CAVE.x0 - 4, 108, CAVE.x1 - CAVE.x0 + 8, 12);
    for (let i = 0; i < 150; i++) {
      const px = 70 + r() * 196;
      const py = 110.5 + r() * 8;
      ellipse(x, px, py, 1.2 + r() * 3.2, 0.4 + r() * 0.7, r() < 0.5 ? 'rgba(20,34,36,0.28)' : 'rgba(230,240,230,0.2)');
    }
    for (let i = 0; i < 24; i++) {
      const px = r() < 0.5 ? 70 + r() * (CAVE.x0 - 74) : CAVE.x1 + 4 + r() * (262 - CAVE.x1 - 4);
      tuft(x, px, 112 + r() * 6, 1.6 + r() * 2.2, r() < 0.5 ? '#2f8f3c' : '#8ad864');
    }
    x.restore();
    const lips = [];
    for (let px = 66; px < 270; px += 7 + r() * 3) lips.push([px, 121 + r() * 1.8, 6 + r() * 3.4, 3.8 + r() * 1.8]);
    for (const [px, py, rx, ry] of lips) boulder(x, px, py, rx, ry, r, r() < 0.35);
    for (const [px, py] of STEPS.slice(0, 3)) boulder(x, px, py + 2.6, 5.2, 3.4, r, true);
    for (let i = 0; i < 10; i++) tuft(x, 70 + r() * 196, 124.5 + r() * 1.5, 2 + r() * 2.2, r() < 0.5 ? '#2f8f3c' : '#8ad864');
  }

  function drawSlideBoulder(x, r) {
    const { cx, cy, rx, ry } = BOULDER;
    for (const [px, py, a, b] of [[cx - rx + 2, cy + ry - 6, 12, 8], [cx + rx - 2, cy + ry - 4, 12, 8], [cx - 6, cy + ry + 1, 14, 6]]) boulder(x, px, py, a, b, r, true);
    ellipse(x, cx, cy + 2, rx - 2, ry - 1, '#4a5558');
    const pieces = [];
    for (let deg = 140; deg <= 400; deg += 15) {
      const [px, py] = bPt(deg + (r() - 0.5) * 6, -5 + (r() - 0.5) * 3);
      pieces.push([px, py, 8 + r() * 5, 5.5 + r() * 4]);
    }
    for (let i = 0; i < 6; i++) {
      const [px, py] = bPt(150 + r() * 240, -14 - r() * 4);
      pieces.push([px, py, 9 + r() * 4, 6 + r() * 3]);
    }
    pieces.sort((a, b) => a[1] - b[1]);
    for (const [px, py, a, b] of pieces) boulder(x, px, py, a, b, r, r() < 0.4);
    for (let i = 0; i < 7; i++) tuft(x, cx - 8 + r() * 26, cy - ry + 3 + r() * 4, 1.8 + r() * 2, r() < 0.5 ? '#2f8f3c' : '#8ad864');
    ellipse(x, cx + 4, 63.5, 6, 1.8, '#3a3426');
    ellipse(x, cx + 4, 62.6, 4.4, 1, 'rgba(120,190,170,0.55)');
    crown(x, cx - 6, 63, 3.2, r, 'bright');
    crown(x, cx + 16, 64, 2.8, r, 'mid');
  }

  const RIVER = { far: 36, hw0: 10 };
  function drawRiver(x, r) {
    const far = RIVER.far;
    const near = TOP;
    const hw0 = RIVER.hw0;
    const hw1 = W0 + 4;
    // Each bank wanders independently so the channel isn't a mirrored, dead-straight trapezoid.
    const bankL = (t) => -(hw0 + (hw1 - hw0) * t) - 2.2 * Math.sin(t * 5.1 + 0.6) - 1.3 * Math.sin(t * 11 + 2.1);
    const bankR = (t) => (hw0 + (hw1 - hw0) * t) + 2.6 * Math.sin(t * 4.3 + 2.4) + 1.1 * Math.sin(t * 9.7 + 0.4);
    const rp = new Path2D();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const y = far + (near + 3 - far) * t;
      const px = WFX + bankL(t);
      i ? rp.lineTo(px, y) : rp.moveTo(px, y);
    }
    for (let i = 40; i >= 0; i--) {
      const t = i / 40;
      const y = far + (near + 3 - far) * t;
      rp.lineTo(WFX + bankR(t), y);
    }
    rp.closePath();
    x.save();
    x.fillStyle = lin(x, 0, far, 0, near + 3, [[0, '#bfeaf0'], [0.45, '#6cc8c6'], [1, '#2f9ea2']]);
    x.fill(rp);
    x.clip(rp);
    for (let i = 0; i < 50; i++) {
      const t = r();
      const y = far + (near - far) * t;
      const l = bankL(t);
      const rr = bankR(t);
      ellipse(x, WFX + l + r() * (rr - l), y, 3 + t * 10 + r() * 6, 0.4 + t * 0.6, r() < 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(20,90,100,0.22)');
    }
    x.restore();
    for (const [side, bank] of [[-1, bankL], [1, bankR]]) {
      let t = 0.02 + r() * 0.04;
      while (t <= 1.0) {
        const y = far + (near + 3 - far) * t;
        const edge = WFX + bank(t);
        const rx = 2.2 + t * 6 + r() * 3.2;
        const ry = 1.6 + t * 3.4 + r() * 1.4;
        // vary how far each rock sits from the bank line, and let some crowd the water
        boulder(x, edge + side * (rx * (0.15 + r() * 0.9)), y + (r() - 0.5) * 3, rx, ry, r, r() < 0.5);
        if (r() < 0.45) boulder(x, edge + side * (rx * 0.9 + r() * 5), y + (r() - 0.5) * 4, rx * (0.6 + r() * 0.5), ry * (0.6 + r() * 0.5), r, r() < 0.5);
        tuft(x, edge + side * (3 + r() * 9), y + (r() - 0.5) * 4, 1.2 + t * 2.2 + r() * 0.8, r() < 0.5 ? '#2f8f3c' : '#8ad864');
        t += 0.045 + r() * 0.07;
      }
    }
    x.fillStyle = lin(x, 0, far - 4, 0, far + 7, [[0, 'rgba(214,240,250,0.95)'], [1, 'rgba(214,240,250,0)']]);
    x.fillRect(WFX - hw0 - 14, far - 4, hw0 * 2 + 28, 11);
  }

  const [lipC, lipX] = layer(W);
  S.lip = lipC;
  S.lipRocks = [];
  (function buildLip() {
    const r = rng(201);
    for (let px = WFX - W0 - 6; px <= WFX + W0 + 6; px += 14 + r() * 16) S.lipRocks.push([px, TOP + 1 + r() * 4, 5 + r() * 6, 4 + r() * 4]);
    for (let i = 0; i < 7; i++) S.lipRocks.push([WFX - W0 + 10 + r() * (W0 * 2 - 20), 58 + r() * 16, 4 + r() * 4, 3 + r() * 3]);
    S.lipRocks.sort((a, b) => a[1] - b[1]);
    for (const [px, py, rx, ry] of S.lipRocks) boulder(lipX, px, py, rx, ry, r, false);
  })();

  (function buildScene() {
    const [c, x] = layer(W);
    const r = rng(67);

    x.save();
    x.beginPath();
    x.rect(0, 0, W, 134);
    x.clip();
    rockSlope(x, {
      r, seed: 11, x0: 0, x1: W, y0: 8, bottom: 126, top: cliffTop,
      minR: 3, maxR: 16, tries: 1300, bushes: 320, gap: 1.0, keep: -0.1, bigP: 0.22,
      grow: (py) => 0.7 + 0.5 * Math.max(0, py - 10) / 116,
      skip: (px, py, rx) => {
        const curtainHalf = W0 + ((W1 - W0) * Math.max(0, Math.min(1, (py - TOP) / (BOT - TOP))));
        if (Math.abs(px - WFX) < curtainHalf + 4 + rx * 0.5 && py > TOP - 8) return true;
        if (Math.abs(px - WFX) < W0 + 18 && py < TOP + 6) return true;
        if (px < PILLAR.edge + rx * 0.6 + 2 && py > PILLAR.top - 6) return true;
        if (px > 52 && px < 272 && py > 105) return true;
        const dx = (px - BOULDER.cx) / (BOULDER.rx + rx * 0.7 + 3);
        const dy = (py - BOULDER.cy) / (BOULDER.ry + rx * 0.7 + 3);
        if (dx * dx + dy * dy < 1) return true;
        return false;
      },
      afterFill: () => {
        const wx0 = WFX - W1 - 4;
        const wp = new Path2D();
        wp.moveTo(WFX - W0 - 2, TOP - 2);
        wp.lineTo(WFX + W0 + 2, TOP - 2);
        wp.lineTo(WFX + W1 + 4, BOT);
        wp.lineTo(WFX + W1 + 4, 126);
        wp.lineTo(WFX - W1 - 4, 126);
        wp.lineTo(WFX - W1 - 4, BOT);
        wp.closePath();
        x.fillStyle = lin(x, 0, TOP, 0, 126, [[0, '#4a6a70'], [0.6, '#2a444a'], [1, '#15292e']]);
        x.fill(wp);
        x.save();
        x.clip(wp);
        x.strokeStyle = 'rgba(8,20,24,0.45)';
        x.lineWidth = 0.5;
        for (let i = 0; i < 44; i++) {
          const px = wx0 + r() * (W1 * 2 + 16);
          x.beginPath();
          x.moveTo(px, TOP);
          x.quadraticCurveTo(px + (r() - 0.5) * 4, 90, px + (r() - 0.5) * 3, 126);
          x.stroke();
        }
        for (let i = 0; i < 90; i++) ellipse(x, wx0 + r() * (W1 * 2 + 16), TOP + r() * 74, 1 + r() * 3, 0.5 + r() * 1.4, r() < 0.5 ? 'rgba(120,190,170,0.25)' : 'rgba(6,16,20,0.3)');
        x.restore();
        drawCaveInterior(x, r);
      },
    });
    drawArchStones(x, r);
    for (const side of [-1, 1]) {
      const edgeX = (py) => WFX + side * (W0 + ((W1 - W0) * Math.max(0, Math.min(1, (py - TOP) / (BOT - TOP)))) + 5);
      let py = TOP - 4;
      while (py < 124) {
        if (r() < 0.55) {
          const bx = edgeX(py) + side * (3 + r() * 14);
          boulder(x, bx, py + r() * 3, 4 + r() * 9, 2.6 + r() * 5.5, r, r() < 0.35);
        }
        py += 10 + r() * 11;
      }
      for (let i = 0; i < 7; i++) {
        const py2 = TOP + r() * 70;
        const bx = edgeX(py2) + side * (6 + r() * 12);
        tuft(x, bx, py2, 1.6 + r() * 2.2, r() < 0.5 ? '#2f8f3c' : '#8ad864');
        if (r() < 0.6) crown(x, bx + side * r() * 4, py2 - 1, 2 + r() * 2, r, 'mid');
      }
    }
    x.fillStyle = lin(x, 0, 100, 0, 126, [[0, 'rgba(20,40,30,0)'], [1, 'rgba(20,40,30,0.4)']]);
    x.fillRect(0, 100, W, 26);
    x.restore();
    drawRiver(x, r);

    for (let px = 252; px < W + 8; px += 9 + r() * 5) boulder(x, px, 123 + r() * 3, 7 + r() * 5, 4.6 + r() * 2.4, r, r() < 0.5);

    drawPillar(x, r);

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
    const glow = x.createRadialGradient(WFX, POOL_TOP + 4, 1, WFX, POOL_TOP + 4, 62);
    glow.addColorStop(0, 'rgba(210,252,244,0.85)');
    glow.addColorStop(1, 'rgba(210,252,244,0)');
    x.fillStyle = glow;
    x.fillRect(WFX - 70, POOL_TOP, 140, 70);
    x.fillStyle = lin(x, 0, POOL_TOP, 0, POOL_TOP + 26, [[0, 'rgba(210,252,244,0.55)'], [1, 'rgba(210,252,244,0)']]);
    x.fillRect(WFX - W1 - 6, POOL_TOP, W1 * 2 + 12, 26);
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
    x.fillStyle = lin(x, 0, 124, 0, 182, [[0, '#2f5a7c'], [0.4, '#244766'], [1, '#162f4a']]);
    x.fill();
    x.save();
    x.clip();
    const slabs = [];
    for (let y = 138; y <= 186; y += 6.4 + r() * 4.5) {
      let px = -10 + r() * 8;
      while (px < shoreX(Math.min(y, 182)) - 2) {
        const rx = 10 + (y - 131) * 0.15 + r() * 7;
        const ry = rx * (0.3 + r() * 0.12);
        if (r() < 0.6) slabs.push([px + rx * 0.5, y + (r() - 0.5) * 3, rx, ry]);
        px += rx * (2.1 + r() * 1.4);
      }
    }
    slabs.sort((a, b) => a[1] - b[1]);
    for (const [px, py, rx, ry] of slabs) boulder(x, px, py, rx, ry, r, r() < 0.3);
    for (let i = 0; i < 6; i++) {
      const py = 140 + r() * 36;
      const px = 10 + r() * (shoreX(py) - 40);
      ellipse(x, px, py, 5 + r() * 7, 1.3 + r() * 1.2, 'rgba(72,170,164,0.85)');
      ellipse(x, px - 1, py - 0.4, 3 + r() * 4, 0.5, 'rgba(210,250,244,0.7)');
    }
    for (let i = 0; i < 26; i++) {
      const py = 134 + r() * 46;
      tuft(x, 4 + r() * (shoreX(py) - 10), py, 1.4 + r() * 2.2, r() < 0.5 ? '#2f8f3c' : '#8ad864');
    }
    x.restore();
    for (let px = -6; px < 132; px += 13 + r() * 10) {
      if (r() < 0.65) {
        let ey = 136;
        while (ey < 156 && shoreX(ey) < px) ey += 0.5;
        boulder(x, px, ey + 1 + r() * 2, 5 + r() * 5, 3 + r() * 2.4, r, r() < 0.5);
      }
    }
    for (let i = 0; i < 10; i++) tuft(x, r() * 120, 138 + r() * 8, 2 + r() * 2, r() < 0.5 ? '#2f8f3c' : '#8ad864');
    x.strokeStyle = 'rgba(18,30,32,0.5)';
    x.lineWidth = 3.2;
    x.beginPath();
    shorePts.forEach(([px, py], i) => (i ? x.lineTo(px - 0.6, py) : x.moveTo(px - 0.6, py)));
    x.stroke();

    drawShelf(x, r);

    for (let i = 0; i < CAUSEWAY.length - 1; i++) {
      const [px, py] = CAUSEWAY[i];
      const rx = [7.5, 6, 7, 5.5][i];
      boulder(x, px + (r() - 0.5) * 1.5, py + 3.2, rx, rx * (0.5 + r() * 0.12), r, i % 2 === 0);
    }
    boulder(x, ROCK.x, ROCK.y + 4, 11, 5, r, false);
    for (const [px, py, rx, ry] of [[148, 132, 8, 4.2], [182, 131, 10, 4.8], [200, 128, 9, 4.2], [128, 128, 6, 3.4], [226, 129, 8, 4.4]]) boulder(x, px, py, rx, ry, r, true);
    for (const [px, py, rx, ry] of [[236, 148, 9, 5], [262, 158, 7, 4], [210, 166, 8, 4.4], [170, 162, 6, 3.4], [196, 150, 5, 3], [300, 150, 8, 4.4]]) boulder(x, px, py, rx, ry, r, true);

    drawSlideBoulder(x, r);

    S.scene = c;
  })();

  (function buildFore() {
    const [c, x] = layer(LW);
    const r = rng(77);
    boulder(x, 340, 181, 15, 9, r, true);
    boulder(x, 4, 183, 18, 8, r, true);
    for (let px = 300; px < LW + 4; px += 3) tuft(x, px, 182, 2 + r() * 5, r() < 0.5 ? '#2fa44a' : '#1f7a3a');
    S.fore = c;
  })();

  const FALL = new Path2D();
  FALL.moveTo(WFX - W0, TOP);
  FALL.lineTo(WFX + W0, TOP);
  FALL.quadraticCurveTo(WFX + W0 + 2, (TOP + BOT) / 2, WFX + W1, BOT);
  FALL.lineTo(WFX - W1, BOT);
  FALL.quadraticCurveTo(WFX - W0 - 2, (TOP + BOT) / 2, WFX - W0, TOP);
  FALL.closePath();

  function sheet(ctx, X, y0, y1, w0, w1, a, t, n, seed) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5;
      ctx.strokeStyle = i % 3 ? 'rgba(255,255,255,0.62)' : 'rgba(120,190,210,0.6)';
      ctx.lineWidth = 0.4 + ((i + seed) % 4) * 0.2;
      ctx.setLineDash([4 + (i % 5), 2 + (i % 3) * 1.5]);
      ctx.lineDashOffset = -t * (30 + (i % 4) * 7) - i * 7;
      ctx.beginPath();
      ctx.moveTo(X + u * 2 * w0, y0);
      ctx.lineTo(X + u * 2 * w1, y1);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function curtain(ctx, a0, a1) {
    if (a0 <= 0.01 && a1 <= 0.01) return;
    const t = G.time;
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.lineCap = 'round';
    const bands = [[TOP - 4, 56, a0], [56, 66, a0 + (a1 - a0) * 0.33], [66, 76, a0 + (a1 - a0) * 0.66], [76, BOT + 3, a1]];
    for (const [y0, y1, a] of bands) {
      if (a <= 0.01) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(WFX - W1 - 10, y0, W1 * 2 + 20, y1 - y0);
      ctx.clip();
      ctx.globalAlpha = a;
      ctx.fillStyle = lin(ctx, WFX - W1, 0, WFX + W1, 0, [[0, 'rgba(90,160,180,0.9)'], [0.22, '#a9dbe6'], [0.5, '#cfeaf2'], [0.78, '#a9dbe6'], [1, 'rgba(90,160,180,0.9)']]);
      ctx.fill(FALL);
      ctx.clip(FALL);
      sheet(ctx, WFX, TOP, BOT, W0, W1, 1, t, 64, 0);
      ctx.restore();
    }
    const am = Math.max(a0, a1);
    ctx.globalAlpha = Math.min(1, am + 0.05);
    ellipse(ctx, WFX, TOP + 0.4, W0 + 1.4, 1.5, 'rgba(235,250,255,0.7)');
    for (let i = 0; i < 46; i++) {
      const u = (t * 0.5 + i * 0.137) % 1;
      const px = WFX - W1 * 1.1 + (((i * 29) % 46) / 46) * W1 * 2.2 + Math.sin(t + i) * 1.5;
      ctx.globalAlpha = (1 - u) * 0.6 * am;
      ellipse(ctx, px, BOT - 1 - u * 14, 1.8 + u * 3.2, 1.3 + u * 2.6, '#ffffff');
    }
    ctx.globalAlpha = am;
    for (let i = 0; i < 40; i++) {
      const s = 1.6 + 0.7 * Math.sin(t * 6 + i * 2.1);
      ellipse(ctx, WFX - W1 - 3 + i * ((W1 * 2 + 6) / 39), BOT + Math.sin(t * 4 + i) * 0.5, s * 1.6, s * 0.9, 'rgba(255,255,255,0.92)');
    }
    ctx.restore();
  }

  function rainbow(ctx) {
    const a = Math.max(0, Math.min(1, (L.daylight - 0.45) * 2)) * 0.26;
    if (a <= 0.01) return;
    const cols = ['#ff5a5a', '#ff9a4a', '#ffe45c', '#6adf6a', '#5ac8ff', '#6a7aff', '#b07aff'];
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.lineCap = 'butt';
    const cx = WFX + 58;
    const cy = 152;
    const segs = 28;
    for (let i = 0; i < cols.length; i++) {
      ctx.strokeStyle = cols[i];
      ctx.lineWidth = 1.5;
      for (let s = 0; s < segs; s++) {
        const u0 = s / segs;
        const u1 = (s + 1.2) / segs;
        ctx.globalAlpha = a * Math.pow(Math.sin(((u0 + u1) / 2) * Math.PI), 0.6) * (0.85 + 0.15 * Math.sin(G.time * 1.3 + s));
        ctx.beginPath();
        ctx.arc(cx, cy, 78 - i * 1.5, Math.PI + u0 * Math.PI, Math.PI + u1 * Math.PI);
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
    for (const [gx, gy, rad, col] of [[CAVE.x0 + 8, 106, 16, '90,200,230'], [CAVE.x1 - 8, 104, 16, '170,110,240']]) {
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

  function drawFlows(ctx) {
    const t = G.time;
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.lineCap = 'round';
    const sx = BOULDER.cx + 4;
    const top = BOULDER.cy - BOULDER.ry;
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * 1.6;
      ctx.strokeStyle = i === 1 ? 'rgba(255,255,255,0.85)' : 'rgba(190,235,245,0.7)';
      ctx.lineWidth = 0.9 + (i === 1 ? 0.6 : 0);
      ctx.setLineDash([3 + i, 2.5]);
      ctx.lineDashOffset = -t * (28 + i * 6);
      ctx.beginPath();
      ctx.moveTo(sx + ox, 64);
      ctx.lineTo(sx + ox + Math.sin(t * 2 + i) * 0.5, top + 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.7 + i * 0.17) % 1;
      ctx.globalAlpha = (1 - u) * 0.7;
      ellipse(ctx, sx + Math.sin(t * 5 + i * 2) * 2, top + 1 - u * 3, 1.4 + u * 1.4, 0.7 + u * 0.6, '#ffffff');
    }
    ctx.globalAlpha = 1;
    for (let k = 0; k < 4; k++) {
      const wob = k * 1.7;
      ctx.strokeStyle = k % 2 ? 'rgba(235,250,255,0.78)' : 'rgba(180,228,240,0.62)';
      ctx.lineWidth = 2.1 - k * 0.2;
      ctx.setLineDash([4 + (k % 2) * 2, 2.5 + k * 0.4]);
      ctx.lineDashOffset = -t * (22 + k * 5);
      ctx.beginPath();
      const steps = 24;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const ang = 256 - k * 4 + (178 - 256 + k * 1) * u;
        const w = Math.sin(u * 7 + t * 2 + wob) * 0.9;
        const [px, py] = bPt(ang, 2.9 + w);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.24;
    ctx.strokeStyle = '#cfeffa';
    ctx.lineWidth = 10;
    ctx.beginPath();
    for (let s = 0; s <= 20; s++) {
      const [px, py] = bPt(250 + (178 - 250) * (s / 20), 1.5);
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    const [bx, by] = bPt(176, 2.5);
    for (let i = 0; i < 12; i++) {
      const u = (t * 0.9 + i * 0.083) % 1;
      const s = 1 + 0.6 * Math.sin(t * 7 + i * 2.3);
      ctx.globalAlpha = (1 - u) * 0.9;
      ellipse(ctx, bx - 2 - Math.sin(i * 2.7) * 5 - u * 5, by + 9 - Math.sin(u * Math.PI) * (7 + (i % 3) * 3), s * 1.5, s * 1.1, '#ffffff');
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 9; i++) {
      const s = 1.2 + 0.6 * Math.sin(t * 6 + i * 2.1);
      ellipse(ctx, bx - 10 + i * 2.6, by + 11 + Math.sin(t * 4 + i) * 0.5, s * 1.5, s * 0.8, 'rgba(255,255,255,0.92)');
    }
    ctx.restore();
  }

  function drawRiverFlow(ctx) {
    const t = G.time;
    const far = RIVER.far;
    const near = TOP + 3;
    const hw0 = RIVER.hw0;
    const hw1 = W0 + 4;
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.lineCap = 'round';
    for (let i = -11; i <= 11; i++) {
      const u = i / 11;
      const k = i + 11;
      ctx.strokeStyle = k % 2 ? 'rgba(255,255,255,0.5)' : 'rgba(210,245,250,0.38)';
      ctx.lineWidth = 0.5 + (k % 3) * 0.15;
      ctx.setLineDash([3 + (k % 4), 4 + (k % 3)]);
      ctx.lineDashOffset = -t * (14 + (k % 4) * 3);
      ctx.beginPath();
      ctx.moveTo(WFX + u * hw0, far + 1);
      ctx.lineTo(WFX + u * hw1, near);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawLip(ctx) {
    const t = G.time;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(S.lip, 0, 0);
    ctx.setTransform(K, 0, 0, K, 0, 0);
    for (const [px, py, rx, ry] of S.lipRocks) {
      for (let i = 0; i < 5; i++) {
        const s = 1.1 + 0.6 * Math.sin(t * 6 + px + i * 2.3);
        ctx.globalAlpha = 0.85;
        ellipse(ctx, px - rx + i * ((rx * 2) / 4) + Math.sin(t * 3 + i) * 0.6, py + ry * 0.7, s * 1.4, s * 0.8, '#ffffff');
      }
    }
    for (let i = 0; i < 70; i++) {
      const px = WFX - W0 + (i / 69) * W0 * 2;
      ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 5 + i);
      ellipse(ctx, px, TOP + 0.5 + Math.sin(t * 4 + i * 1.3) * 0.5, 2 + (i % 3) * 0.5, 0.8, '#ffffff');
    }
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
    drawRiverFlow(ctx);
    curtain(ctx, 0.95 * (1 - b), 0.5 * (1 - b));
    drawLip(ctx);
    rainbow(ctx);

    for (let y = POOL_TOP; y < 170; y += 1.6) {
      const u = (y - POOL_TOP) / 46;
      for (let k = -9; k < 10; k++) {
        const px = WFX + k * 10 + Math.sin(t * 2 + y * 0.7 + k) * (2 + u * 6);
        ctx.globalAlpha = Math.max(0, 0.6 - u * 0.6) * (k ? 0.6 : 1);
        ellipse(ctx, px, y, 2.4 + u * 3.6, 0.55, '#ffffff');
      }
    }
    ctx.globalAlpha = 1;

    for (const [sx, sy] of CAUSEWAY) {
      for (let k = 0; k < 2; k++) {
        const p = (t * 0.5 + k * 0.5 + sx * 0.13) % 1;
        ctx.globalAlpha = (1 - p) * 0.55;
        ctx.strokeStyle = '#eafcf6';
        ctx.lineWidth = 0.45;
        ctx.beginPath();
        ctx.ellipse(sx, sy + 6, 7 + p * 4, 1.6 + p * 1, 0, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    for (let row = 0; row < 18; row++) {
      const y = POOL_TOP + 3 + row * 3.2;
      const e = shoreX(y) + 6;
      for (let x = 6 + ((row * 17) % 23); x < W + 10; x += 22) {
        const xx = x + Math.sin(t * 0.7 + row + x * 0.05) * 3;
        if (xx < e || Math.abs(xx - WFX) < 40) continue;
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

    drawFlows(ctx);

    amb.next -= G.dt;
    if (!amb.active && amb.next <= 0) {
      amb.active = true;
      amb.t = 0;
      amb.y = 146 + Math.random() * 28;
      amb.x = 150 + Math.random() * 130;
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
    if (b > 0.01) {
      curtain(ctx, 0.88 * b, 0.3 * b);
      drawLip(ctx);
    }
    drawEchoes(ctx);
  };

  (function linkLake() {
    const Lk = G.scenes.lake;
    if (!Lk) return;
    Lk.exits.falls = { x: 250, y1: 133, mode: 'swim' };
    Lk.entry.falls = { x: 250, y1: 133, facing: -1, mode: 'swim' };
  })();
})();
