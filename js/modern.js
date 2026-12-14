(function () {
  const G = window.Game;
  if (!G.modern) return;
  const m = G.monkey;
  const { K, SW, SH, LW, mk, rng, vnoise } = G.gfx;
  const W = G.W;
  const T = G.scenes.jungle.tree;
  const TAU = Math.PI * 2;

  function layer(w) {
    const [c, x] = mk(w * K, SH);
    x.setTransform(K, 0, 0, K, 0, 0);
    x.imageSmoothingEnabled = true;
    x.lineJoin = 'round';
    x.lineCap = 'round';
    return [c, x];
  }
  function lin(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    return g;
  }
  function blob(c, x, y, r, light, base, dark) {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r);
    g.addColorStop(0, light);
    g.addColorStop(0.55, base);
    g.addColorStop(1, dark);
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
  function ellipse(c, x, y, rx, ry, fill, rot) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    c.fill();
  }
  const LEAVES = {
    bright: ['#b8ec7a', '#4fbf4a', '#1d6e34'],
    mid: ['#8fd86a', '#3aa246', '#175c2e'],
    far: ['#9fd6b6', '#4c9a7a', '#245e4c'],
    deep: ['#7cc49a', '#2f7a5c', '#173f33'],
  };
  function crown(c, cx, cy, s, rnd, pal) {
    const P = LEAVES[pal || 'bright'];
    const parts = [];
    const n = 9 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU;
      const d = Math.sqrt(rnd()) * s * 0.75;
      parts.push([cx + Math.cos(a) * d * 1.25, cy + Math.sin(a) * d * 0.75, s * (0.42 + rnd() * 0.25)]);
    }
    parts.push([cx, cy - s * 0.3, s * 0.6]);
    ellipse(c, cx + s * 0.1, cy + s * 0.55, s * 1.25, s * 0.45, 'rgba(10,40,20,0.25)');
    parts.sort((a, b) => a[1] - b[1]);
    for (const [x, y, r] of parts) blob(c, x + r * 0.08, y + r * 0.12, r, P[2], P[2], P[2]);
    for (const [x, y, r] of parts) blob(c, x, y, r, P[0], P[1], P[2]);
    c.globalAlpha = 0.5;
    for (let i = 0; i < n * 3; i++) {
      const [x, y, r] = parts[Math.floor(rnd() * parts.length)];
      const a = rnd() * TAU;
      ellipse(c, x + Math.cos(a) * r * 0.5 - r * 0.15, y + Math.sin(a) * r * 0.4 - r * 0.25, r * 0.16, r * 0.1, P[0], a);
    }
    c.globalAlpha = 1;
  }
  function trunk(c, x, yb, yt, wb, wt, lean, col) {
    col = col || ['#a87a4e', '#6e4a2c', '#3e2716'];
    c.fillStyle = lin(c, x - wb / 2, 0, x + wb / 2, 0, [[0, col[0]], [0.45, col[1]], [1, col[2]]]);
    c.beginPath();
    c.moveTo(x - wb / 2 - 1.5, yb);
    c.quadraticCurveTo(x - wb / 2, yb - 4, x - wb / 2 + 0.3, yb - 8);
    c.quadraticCurveTo(x - wt / 2 + lean * 0.5, (yb + yt) / 2, x - wt / 2 + lean, yt);
    c.lineTo(x + wt / 2 + lean, yt);
    c.quadraticCurveTo(x + wt / 2 + lean * 0.5, (yb + yt) / 2, x + wb / 2 - 0.3, yb - 8);
    c.quadraticCurveTo(x + wb / 2, yb - 4, x + wb / 2 + 1.5, yb);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(40,24,12,0.35)';
    c.lineWidth = 0.35;
    for (let i = 0; i < 4; i++) {
      const u = (i + 0.5) / 4 - 0.5;
      c.beginPath();
      c.moveTo(x + u * wb * 0.7, yb - 2);
      c.quadraticCurveTo(x + u * (wb + wt) * 0.35 + lean * 0.5, (yb + yt) / 2, x + u * wt * 0.7 + lean, yt + 2);
      c.stroke();
    }
  }
  function branch(c, pts, w0, w1, col) {
    col = col || ['#8a6038', '#5a3a22'];
    const n = 24;
    const bez = (t) => {
      let q = pts.map((p) => p.slice());
      while (q.length > 1) {
        const nn = [];
        for (let i = 0; i < q.length - 1; i++) nn.push([q[i][0] + (q[i + 1][0] - q[i][0]) * t, q[i][1] + (q[i + 1][1] - q[i][1]) * t]);
        q = nn;
      }
      return q[0];
    };
    for (const [lw, cc] of [[1, col[1]], [0.55, col[0]]]) {
      c.strokeStyle = cc;
      for (let i = 0; i < n; i++) {
        const a = bez(i / n);
        const b = bez((i + 1) / n);
        c.lineWidth = (w0 + (w1 - w0) * (i / n)) * lw;
        c.beginPath();
        c.moveTo(a[0], a[1] - (lw < 1 ? (w0 + (w1 - w0) * (i / n)) * 0.18 : 0));
        c.lineTo(b[0], b[1] - (lw < 1 ? (w0 + (w1 - w0) * (i / n)) * 0.18 : 0));
        c.stroke();
      }
    }
  }
  function pine(c, x, base, h, w) {
    c.fillStyle = '#3a2a1c';
    c.fillRect(x - 0.5, base - 2, 1, 2.5);
    for (let i = 0; i < 3; i++) {
      const y0 = base - 2 - (h * i) / 3.2;
      const hw = (w / 2) * (1 - i * 0.24);
      c.fillStyle = lin(c, x - hw, 0, x + hw, 0, [[0, '#3f8a5c'], [0.5, '#24613f'], [1, '#143826']]);
      c.beginPath();
      c.moveTo(x - hw, y0);
      c.quadraticCurveTo(x - hw * 0.3, y0 - h * 0.25, x, y0 - h * 0.48);
      c.quadraticCurveTo(x + hw * 0.3, y0 - h * 0.25, x + hw, y0);
      c.closePath();
      c.fill();
    }
  }
  function leaf(c, x, y, ang, len, wid, col, dark) {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.5, -wid, len, 0);
    c.quadraticCurveTo(len * 0.5, wid, 0, 0);
    c.fill();
    if (dark) {
      c.strokeStyle = dark;
      c.lineWidth = 0.25;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(len * 0.9, 0);
      c.stroke();
    }
    c.restore();
  }
  function fern(c, x, y, ang, len, col, dark) {
    const pts = [];
    for (let t = 0; t <= 1.001; t += 0.05) pts.push([x + Math.cos(ang) * len * t, y + Math.sin(ang) * len * t + t * t * len * 0.5]);
    c.strokeStyle = dark;
    c.lineWidth = 0.8;
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.stroke();
    for (let i = 2; i < pts.length - 1; i++) {
      const [px, py] = pts[i];
      const [qx, qy] = pts[i + 1];
      const a = Math.atan2(qy - py, qx - px);
      const l = len * 0.28 * (1 - i / pts.length) + 1.2;
      leaf(c, px, py, a - 1.1, l, l * 0.28, col, dark);
      leaf(c, px, py, a + 1.1, l, l * 0.28, col, dark);
    }
  }
  function tuft(c, x, y, h, col) {
    c.strokeStyle = col;
    c.lineWidth = 0.45;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(x + i * 0.5, y);
      c.quadraticCurveTo(x + i * 0.9, y - h * 0.6, x + i * 1.6 + 0.4, y - h * (1 - Math.abs(i) * 0.15));
      c.stroke();
    }
  }
  function flower(c, x, y, col) {
    c.strokeStyle = '#2f8a3c';
    c.lineWidth = 0.4;
    c.beginPath();
    c.moveTo(x, y + 3.5);
    c.quadraticCurveTo(x - 0.5, y + 1.5, x, y);
    c.stroke();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      ellipse(c, x + Math.cos(a) * 0.9, y + Math.sin(a) * 0.9, 0.75, 0.75, col);
    }
    ellipse(c, x, y, 0.55, 0.55, '#ffd93a');
  }
  function stone(c, x, y, rx, ry, moss) {
    ellipse(c, x + rx * 0.15, y + ry * 0.75, rx * 1.05, ry * 0.35, 'rgba(20,20,20,0.28)');
    const g = c.createRadialGradient(x - rx * 0.35, y - ry * 0.45, 0.2, x, y, Math.max(rx, ry));
    g.addColorStop(0, '#d8d8d2');
    g.addColorStop(0.5, '#9a9c9c');
    g.addColorStop(1, '#55585c');
    ellipse(c, x, y, rx, ry, g);
    if (moss) {
      c.save();
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, TAU);
      c.clip();
      ellipse(c, x - rx * 0.2, y - ry * 0.9, rx * 0.85, ry * 0.5, 'rgba(110,170,70,0.8)');
      c.restore();
    }
  }

  function boulder(c, x, y, rx, ry, r, moss) {
    const n = 9;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (r() - 0.5) * 0.35;
      const k = 0.8 + r() * 0.24;
      const flat = Math.sin(a) > 0.35 ? 0.88 : 1;
      pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k * flat]);
    }
    const p = new Path2D();
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m0 = mid(pts[n - 1], pts[0]);
    p.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const m = mid(pts[i], pts[(i + 1) % n]);
      p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
    }
    ellipse(c, x + rx * 0.12, y + ry * 0.7, rx * 1.05, ry * 0.45, 'rgba(15,18,22,0.35)');
    const warm = r() > 0.5;
    const g = c.createRadialGradient(x - rx * 0.4, y - ry * 0.5, 0.3, x, y, Math.max(rx, ry) * 1.25);
    g.addColorStop(0, warm ? '#dedbd0' : '#d0d4d4');
    g.addColorStop(0.45, warm ? '#a3a29a' : '#969c9e');
    g.addColorStop(1, warm ? '#5a5a56' : '#4c5258');
    c.fillStyle = g;
    c.fill(p);
    c.save();
    c.clip(p);
    ellipse(c, x + rx * 0.15, y + ry * 0.95, rx * 1.1, ry * 0.55, 'rgba(28,30,34,0.35)');
    ellipse(c, x - rx * 0.38, y - ry * 0.42, rx * 0.34, ry * 0.2, 'rgba(255,255,255,0.22)', -0.3);
    if (moss) {
      ellipse(c, x - rx * 0.1, y - ry * 1.0, rx * 0.95, ry * 0.5, 'rgba(98,160,64,0.9)');
      ellipse(c, x - rx * 0.3, y - ry * 1.05, rx * 0.5, ry * 0.3, 'rgba(150,205,90,0.8)');
    }
    if (r() < 0.4) {
      c.strokeStyle = 'rgba(40,42,46,0.55)';
      c.lineWidth = 0.3;
      c.beginPath();
      const cx = x + (r() - 0.5) * rx;
      c.moveTo(cx, y - ry * 0.3);
      c.lineTo(cx + (r() - 0.5) * rx * 0.4, y + ry * 0.2);
      c.lineTo(cx + (r() - 0.5) * rx * 0.5, y + ry * 0.7);
      c.stroke();
    }
    c.restore();
    c.strokeStyle = 'rgba(30,32,36,0.5)';
    c.lineWidth = 0.3;
    c.stroke(p);
  }

  function rockSlope(c, o) {
    const r = o.r;
    const topAt = (px) => Math.min(o.bottom, o.top(px));
    c.save();
    c.beginPath();
    c.moveTo(o.x0, o.bottom);
    for (let px = o.x0; px <= o.x1; px += 1) c.lineTo(px, topAt(px) + 1);
    c.lineTo(o.x1, o.bottom);
    c.closePath();
    c.fillStyle = lin(c, 0, o.y0, 0, o.bottom, [[0, '#7ccc58'], [0.5, '#4fa444'], [1, '#2c6e36']]);
    c.fill();
    c.clip();
    for (let i = 0; i < (o.x1 - o.x0) * 0.9; i++) {
      const px = o.x0 + r() * (o.x1 - o.x0);
      const py = topAt(px) + r() * (o.bottom - topAt(px));
      ellipse(c, px, py, 2 + r() * 4, 1 + r() * 2, r() < 0.5 ? 'rgba(30,80,30,0.25)' : 'rgba(150,215,100,0.22)');
    }
    for (let i = 0; i < (o.x1 - o.x0) * 0.8; i++) {
      const px = o.x0 + r() * (o.x1 - o.x0);
      const py = topAt(px) + 2 + r() * (o.bottom - topAt(px));
      tuft(c, px, py, 1.4 + r() * 1.6, r() < 0.5 ? '#2f8f3c' : '#8ad864');
    }
    c.restore();
    if (o.afterFill) o.afterFill();
    const rocks = [];
    const fits = (px, py, rx, ry) => {
      for (const q of rocks) {
        const dx = (px - q[0]) / (rx + q[2]);
        const dy = (py - q[1]) / (ry + q[3]);
        if (dx * dx + dy * dy < 0.36) return false;
      }
      return true;
    };
    for (let i = 0; i < o.tries; i++) {
      const px = o.x0 + r() * (o.x1 - o.x0);
      const t = o.top(px);
      if (t > o.bottom - 2) continue;
      let py = t + Math.pow(r(), 0.8) * (o.bottom - t);
      const g = o.grow(py);
      const big = r() < 0.12;
      const rx = (big ? o.maxR * (0.8 + r() * 0.3) : o.minR + (o.maxR - o.minR) * Math.pow(r(), 1.8)) * g;
      const ry = rx * (0.5 + r() * 0.35);
      py = Math.max(py, t + ry * 0.5);
      if (py > o.bottom + ry * 0.3) continue;
      if (o.skip && o.skip(px, py, rx)) continue;
      if (r() > 0.25 + 1.1 * vnoise(px / 16 + o.seed, py / 12)) continue;
      if (!fits(px, py, rx, ry)) continue;
      rocks.push([px, py, rx, ry]);
      if (rx > o.maxR * 0.6 * g) {
        for (let k = 0; k < 2; k++) {
          const sx = px + (r() < 0.5 ? -1 : 1) * rx * (0.8 + r() * 0.4);
          const sr = rx * (0.25 + r() * 0.2);
          const sy = py + ry * (0.35 + r() * 0.4);
          if (!(o.skip && o.skip(sx, sy, sr))) rocks.push([sx, sy, sr, sr * 0.7]);
        }
      }
    }
    rocks.sort((a, b) => a[1] + a[3] - (b[1] + b[3]));
    for (const [px, py, rx, ry] of rocks) boulder(c, px, py, rx, ry, r, r() < 0.4);
    const covered = (px, py) => rocks.some((q) => ((px - q[0]) / q[2]) ** 2 + ((py - q[1]) / q[3]) ** 2 < 0.7);
    for (let i = 0; i < o.bushes; i++) {
      const px = o.x0 + r() * (o.x1 - o.x0);
      const t = o.top(px);
      if (t > o.bottom - 3) continue;
      const py = t + 3 + r() * (o.bottom - t - 3);
      if (covered(px, py) || (o.skip && o.skip(px, py, 3))) continue;
      const s = (1.6 + r() * 2.2) * o.grow(py);
      crown(c, px, py, s, r, r() < 0.5 ? 'mid' : 'far');
      for (let k = 0; k < 2; k++) tuft(c, px + (r() - 0.5) * s * 2, py + s * 0.6, 1.5 + r() * 1.5, r() < 0.5 ? '#2f8f3c' : '#8ad864');
    }
  }

  const J = G.scenes.jungle;
  const WFX = 118;
  const WF_TOP = 88;
  const JCL = { x0: 62, x1: 196 };
  const cliffTop = (x) => {
    const e = Math.min(x - JCL.x0, JCL.x1 - x);
    let t = 84 + 3 * Math.sin(x * 0.21) + 2 * Math.sin(x * 0.67) + Math.max(0, 12 - e) * 1.6;
    if (Math.abs(x - WFX) < 6) t = WF_TOP;
    return t;
  };
  const hillTop = (x) => 96 + 6 * Math.sin(x * 0.07) + 4 * Math.sin(x * 0.19 + 2) + 2 * Math.sin(x * 0.5);

  function range(x, peaks, base, top, bottom, snowTint) {
      const seed = peaks[0][0];
      const prof = (px, qx, qy, hw) => {
        const c = 0.24;
        const t = Math.hypot((px - qx) / hw, c) - c;
        return qy + (base - qy) * (1 - Math.pow(Math.max(0, 1 - t), 1.6));
      };
      const yAt = (px) => {
        let y = base + 20;
        for (const [qx, qy, hw] of peaks) y = Math.min(y, prof(px, qx, qy, hw));
        return y + (vnoise(px / 9, seed) - 0.5) * 2.2 + (vnoise(px / 2.5, seed + 3) - 0.5) * 0.7;
      };
      const sil = new Path2D();
      sil.moveTo(0, base + 20);
      for (let px = 0; px <= LW; px += 0.75) sil.lineTo(px, yAt(px));
      sil.lineTo(LW, base + 20);
      sil.closePath();
      x.save();
      x.fillStyle = lin(x, 0, 30, 0, base, [[0, top], [1, bottom]]);
      x.fill(sil);
      x.clip(sil);
      const order = peaks.slice().sort((a, b) => a[1] - b[1]);
      for (const [qx, qy, hw] of order) {
        const H = base - qy;
        const sy = yAt(qx);
        const light = x.createRadialGradient(qx - hw * 0.35, sy + H * 0.25, 1, qx - hw * 0.35, sy + H * 0.25, hw * 0.9);
        light.addColorStop(0, 'rgba(255,255,255,0.22)');
        light.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = light;
        x.fillRect(qx - hw * 1.3, sy, hw * 1.4, H + 10);
        const snowB = sy + H * (0.3 + 0.06 * Math.sin(qx));
        const snow = new Path2D();
        snow.moveTo(qx - hw, sy - 8);
        snow.lineTo(qx + hw, sy - 8);
        const n = 7;
        let prev = [qx + hw * 0.62, snowB - H * 0.06];
        snow.lineTo(prev[0], prev[1]);
        for (let i = n - 1; i >= 0; i--) {
          const u = i / n - 0.5;
          const px = qx + u * hw * 1.24;
          const drip = (i % 2 ? 1 : -0.4) * H * (0.07 + 0.05 * vnoise(i * 1.7, qx));
          const py = snowB + drip - Math.abs(u) * H * 0.12;
          snow.quadraticCurveTo((prev[0] + px) / 2, Math.max(prev[1], py) + H * 0.03, px, py);
          prev = [px, py];
        }
        snow.closePath();
        x.save();
        x.clip(snow);
        x.fillStyle = lin(x, 0, sy, 0, snowB + H * 0.1, [[0, '#ffffff'], [0.7, snowTint], [1, '#dce8f8']]);
        x.fillRect(qx - hw * 1.2, sy - 8, hw * 2.4, H * 0.6 + 8);
        x.restore();
        const sh = new Path2D();
        sh.moveTo(qx, sy - 1);
        sh.bezierCurveTo(qx + hw * 0.05, sy + H * 0.3, qx + hw * 0.28, sy + H * 0.55, qx + hw * 0.22, base + 4);
        sh.lineTo(qx + hw * 1.3, base + 4);
        sh.lineTo(qx + hw * 1.3, sy - 6);
        sh.closePath();
        x.fillStyle = lin(x, qx, 0, qx + hw, 0, [[0, 'rgba(36,44,110,0.42)'], [1, 'rgba(36,44,110,0.18)']]);
        x.fill(sh);
        x.strokeStyle = 'rgba(255,255,255,0.35)';
        x.lineWidth = 0.35;
        for (let k = 0; k < 3; k++) {
          const ox = -hw * (0.15 + k * 0.17);
          x.beginPath();
          x.moveTo(qx + ox * 0.25, sy + H * (0.12 + k * 0.08));
          x.quadraticCurveTo(qx + ox * 0.8, sy + H * 0.45, qx + ox * 1.05, sy + H * (0.75 + k * 0.05));
          x.stroke();
        }
        x.strokeStyle = 'rgba(30,36,90,0.22)';
        for (let k = 0; k < 2; k++) {
          const ox = hw * (0.35 + k * 0.25);
          x.beginPath();
          x.moveTo(qx + ox * 0.3, sy + H * (0.2 + k * 0.1));
          x.quadraticCurveTo(qx + ox * 0.75, sy + H * 0.5, qx + ox, sy + H * 0.85);
          x.stroke();
        }
      }
      x.fillStyle = lin(x, 0, base - 40, 0, base, [[0, 'rgba(190,214,236,0)'], [1, 'rgba(190,214,236,0.85)']]);
      x.fillRect(0, base - 40, LW, 60);
      x.restore();
      x.strokeStyle = 'rgba(255,255,255,0.35)';
      x.lineWidth = 0.4;
      x.stroke(sil);
  }
  // Animated vector waterfall. ctx is in device pixels; od is the layer offset in game units.
  function fall(ctx, od, X, top, bot, w0, w1, rock) {
    const t = G.time;
    ctx.save();
    ctx.setTransform(K, 0, 0, K, od * K, 0);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(X - w0, top);
    ctx.lineTo(X + w0, top);
    ctx.quadraticCurveTo(X + w0 + 0.5, (top + bot) / 2, X + w1, bot);
    ctx.lineTo(X - w1, bot);
    ctx.quadraticCurveTo(X - w0 - 0.5, (top + bot) / 2, X - w0, top);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, X - w1, 0, X + w1, 0, [[0, 'rgba(90,160,180,0.85)'], [0.25, '#bfeaf2'], [0.5, '#f2fcff'], [0.75, '#bfeaf2'], [1, 'rgba(90,160,180,0.85)']]);
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 14; i++) {
      const u = (i + 0.5) / 14 - 0.5;
      ctx.strokeStyle = i % 3 ? 'rgba(255,255,255,0.75)' : 'rgba(120,190,210,0.6)';
      ctx.lineWidth = 0.4 + (i % 4) * 0.18;
      ctx.setLineDash([3 + (i % 5), 2 + (i % 3) * 1.5]);
      ctx.lineDashOffset = -t * (22 + (i % 4) * 5) - i * 7;
      ctx.beginPath();
      ctx.moveTo(X + u * 2 * w0, top);
      ctx.lineTo(X + u * 2 * w1, bot);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    ellipse(ctx, X, top + 0.3, w0 + 0.6, 0.9, 'rgba(255,255,255,0.95)');
    if (rock) {
      stone(ctx, X + 0.8, rock[0], rock[1], rock[1] * 0.85, false);
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        const s = 0.5 + 0.35 * Math.sin(t * 8 + i * 1.9);
        ellipse(ctx, X + 0.8 + Math.cos(a) * rock[1] * 1.1, rock[0] - rock[1] * 0.4 + Math.sin(a) * rock[1] * 0.5, s, s, 'rgba(255,255,255,0.9)');
      }
    }
    for (let i = 0; i < 12; i++) {
      const u = (t * 0.5 + i * 0.137) % 1;
      const px = X - w1 * 1.3 + ((i * 29) % 10) / 10 * w1 * 2.6 + Math.sin(t + i) * 1.5;
      ctx.globalAlpha = (1 - u) * 0.6;
      ellipse(ctx, px, bot - 1 - u * 10, 1.4 + u * 2.6, 1.1 + u * 2, '#ffffff');
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 9; i++) {
      const s = 1.3 + 0.5 * Math.sin(t * 6 + i * 2.1);
      ellipse(ctx, X - w1 - 2 + i * ((w1 * 2 + 4) / 8), bot + Math.sin(t * 4 + i) * 0.5, s * 1.4, s * 0.8, 'rgba(255,255,255,0.92)');
    }
    ctx.restore();
  }
  G.vec = { layer, lin, blob, ellipse, crown, trunk, branch, pine, leaf, fern, tuft, flower, stone, boulder, rockSlope, range, fall };

  (function buildMountains() {
    const [c, x] = layer(LW);
    range(x, [[262, 70, 34], [318, 64, 34], [366, 72, 30], [20, 72, 30]], 114, '#9aa6d8', '#c8d6ee', '#f4f8ff');
    range(x, [[44, 74, 26], [86, 46, 30], [120, 40, 49], [156, 42, 32], [196, 66, 26], [262, 82, 30], [318, 76, 30], [366, 83, 26]], 114, '#7c8cc8', '#b6c8e8', '#ffffff');
    J.mtn = c;
  })();

  (function buildFar() {
    const [c, x] = layer(LW);
    const r = rng(5);
    x.beginPath();
    x.moveTo(0, 130);
    for (let px = 0; px <= LW; px += 1) x.lineTo(px, hillTop(px));
    x.lineTo(LW, 130);
    x.closePath();
    x.fillStyle = lin(x, 0, 88, 0, 128, [[0, '#5aa88a'], [1, '#1f4f40']]);
    x.fill();
    for (let row = 0; row < 5; row++) {
      for (let px = -4; px < LW + 4; px += 5 + r() * 3) {
        if (px > JCL.x0 + 4 && px < JCL.x1 - 4 && row < 4) continue;
        const y = hillTop(px) + 2 + row * 6 + r() * 2;
        if (y > 125) continue;
        crown(x, px, y, 3.2 + r() * 1.8, r, row < 2 ? 'far' : 'deep');
      }
    }
    x.save();
    x.beginPath();
    x.rect(JCL.x0 - 8, 60, JCL.x1 - JCL.x0 + 16, 64);
    x.clip();
    rockSlope(x, {
      r, seed: 3, x0: JCL.x0, x1: JCL.x1, y0: 84, bottom: 124, top: cliffTop,
      minR: 3.5, maxR: 12, tries: 900, bushes: 70,
      grow: (py) => 0.75 + 0.45 * Math.max(0, py - 84) / 40,
      skip: (px, py, rx) => Math.abs(px - WFX) < 5 + rx * 0.5 && py > WF_TOP - 4,
      afterFill: () => {
        x.fillStyle = lin(x, WFX - 7, 0, WFX + 7, 0, [[0, 'rgba(20,24,28,0)'], [0.3, 'rgba(20,24,28,0.75)'], [0.7, 'rgba(20,24,28,0.75)'], [1, 'rgba(20,24,28,0)']]);
        x.fillRect(WFX - 7, WF_TOP, 14, 40);
      },
    });
    x.fillStyle = lin(x, 0, 110, 0, 124, [[0, 'rgba(20,40,30,0)'], [1, 'rgba(20,40,30,0.4)']]);
    x.fillRect(JCL.x0 - 8, 110, JCL.x1 - JCL.x0 + 16, 14);
    x.restore();
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const e = Math.pow(r(), 1.6) * 20;
      const px = side < 0 ? JCL.x0 + e : JCL.x1 - e;
      const y = Math.max(cliffTop(px) + 4, 96 + r() * 26 - e * 0.4);
      if (y > 124) continue;
      crown(x, px, y, 2.6 + r() * 2, r, 'far');
    }
    for (let px = JCL.x0 + 4; px < JCL.x1 - 2; px += 2.5 + r() * 3) {
      if (Math.abs(px - WFX) < 9) continue;
      if (r() < 0.55) pine(x, px, cliffTop(px) + 1.5, 6 + r() * 6, 4 + r() * 2);
      else crown(x, px, cliffTop(px) - 0.5, 2 + r() * 1.5, r, 'mid');
    }
    x.fillStyle = lin(x, 0, 123, 0, 139, [[0, '#a8e4f0'], [0.4, '#62bcd8'], [1, '#3a86b8']]);
    x.fillRect(0, 123, LW, 16);
    x.fillStyle = 'rgba(255,255,255,0.7)';
    x.fillRect(0, 123, LW, 0.6);
    x.strokeStyle = 'rgba(255,255,255,0.35)';
    x.lineWidth = 0.4;
    for (let i = 0; i < 60; i++) {
      const px = r() * LW;
      const py = 125 + r() * 12;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + 2 + r() * 4, py);
      x.stroke();
    }
    for (const [px, rw] of [[84, 7], [96, 10], [106, 7], [130, 8], [140, 11], [152, 7], [164, 8]]) boulder(x, px, 122.5, rw / 2, rw / 3.2, r, true);
    J.far = c;
  })();

  (function buildMid() {
    const [c, x] = layer(LW);
    const r = rng(11);
    for (const [tx, top] of [[10, 64], [52, 60], [201, 66], [262, 58], [318, 62], [350, 70], [66, 62], [90, 70], [146, 66], [170, 58]]) {
      trunk(x, tx, 142, top + 10, 5, 3.4, (r() - 0.5) * 2);
      branch(x, [[tx, top + 16], [tx - 4, top + 10], [tx - 8, top + 5]], 2, 1);
      branch(x, [[tx, top + 16], [tx + 4, top + 9], [tx + 9, top + 5]], 2, 1);
      crown(x, tx, top + 2, 12, r, 'mid');
    }
    for (const px of [30, 232, 292]) {
      const top = 70 + Math.floor(r() * 10);
      x.strokeStyle = lin(x, px - 2, 0, px + 2, 0, [[0, '#a07a4e'], [1, '#5a3e24']]);
      x.lineWidth = 2.6;
      x.beginPath();
      x.moveTo(px, 141);
      x.quadraticCurveTo(px + 4, (141 + top) / 2, px + 1, top);
      x.stroke();
      for (const a of [-2.8, -2.3, -1.8, -1.2, -0.6, -0.2, 0.3, 2.9]) fern(x, px + 1, top, a, 15, '#3aa84c', '#1d6e34');
    }
    for (let px = -4; px < LW; px += 12 + Math.floor(r() * 9)) {
      if (px > 92 && px < 116) continue;
      crown(x, px, 131, 6, r, 'bright');
    }
    J.mid = c;
  })();

  (function buildScene() {
    const [c, x] = layer(W);
    const r = rng(7);
    x.fillStyle = lin(x, 0, 129, 0, 147, [[0, '#8fe06a'], [0.25, '#4cbf4c'], [1, '#2a8a3c']]);
    x.fillRect(0, 129, W, 18);
    x.fillStyle = lin(x, 0, 145, 0, 180, [[0, '#a07648'], [0.2, '#80583a'], [1, '#4a3222']]);
    x.beginPath();
    x.moveTo(0, 147);
    for (let px = 0; px <= W; px += 4) x.lineTo(px, 146.5 + Math.sin(px * 0.3) * 0.6);
    x.lineTo(W, 180);
    x.lineTo(0, 180);
    x.closePath();
    x.fill();
    for (let i = 0; i < 70; i++) ellipse(x, r() * W, 150 + r() * 30, 3 + r() * 8, 1 + r() * 2, r() < 0.5 ? 'rgba(60,36,20,0.25)' : 'rgba(190,150,100,0.18)');
    x.fillStyle = lin(x, 0, 131, 0, 147, [[0, '#d8b880'], [1, '#b08a5a']]);
    x.beginPath();
    x.moveTo(78 - 3.5, 131);
    x.lineTo(78 + 3.5, 131);
    x.lineTo(78 + 8.5, 147);
    x.lineTo(78 - 8.5, 147);
    x.closePath();
    x.fill();
    for (let i = 0; i < 90; i++) tuft(x, r() * W, 131 + r() * 15, 2 + r() * 3, r() < 0.5 ? '#2f8f3c' : '#6fd25a');
    for (let i = 0; i < 30; i++) flower(x, r() * W, 127.5 + r() * 2, ['#ff5a6a', '#ffe45c', '#ffffff', '#ff9ad2', '#b48cff'][Math.floor(r() * 5)]);
    for (let i = 0; i < 14; i++) tuft(x, r() * W, 152 + r() * 24, 2 + r() * 2, '#4fae4a');
    for (let i = 0; i < 12; i++) stone(x, r() * W, 156 + r() * 20, 1.6 + r() * 1.6, 1.1 + r(), false);
    for (let i = 0; i < 8; i++) {
      const px = r() * W;
      if (Math.abs(px - 78) < 14 || Math.abs(px - 250) < 20) continue;
      crown(x, px, 136, 4.5, r, 'bright');
    }
    for (const [ex, ey, w] of [[T.x - 15, 152, 4], [T.x + 16, 152, 4], [T.x - 8, 153, 3], [T.x + 9, 153, 3]]) branch(x, [[T.x + (ex < T.x ? -2 : 2), 140], [T.x + (ex - T.x) * 0.45, 148], [ex, ey]], w, 0.8, ['#8a6038', '#4a3020']);
    trunk(x, T.x, 153, 40, T.w + 3, T.w - 2, 0);
    branch(x, [[T.x - 2, 60], [T.x - 12, 46], [T.x - 22, 36]], 4, 1.6);
    branch(x, [[T.x + 2, 56], [T.x + 12, 42], [T.x + 24, 34]], 4, 1.6);
    branch(x, [[T.x + 3, 96], [T.x + 16, 92], [T.x + 30, 86]], 3.4, 1.2);
    for (const [px, py, s] of [[212, 36, 13], [236, 20, 15], [262, 16, 15], [284, 28, 13], [298, 46, 10], [222, 52, 11], [250, 40, 14], [276, 48, 12], [240, 60, 9], [266, 62, 9]]) crown(x, px, py, s, r, 'bright');
    branch(x, [[T.x - 4, T.branchY + 3], [228, T.branchY + 2.2], [204, T.branchY + 3]], 6, 3);
    branch(x, [[224, T.branchY + 2], [216, T.branchY - 4], [211, T.branchY - 9]], 1.6, 0.7);
    for (const [px, py, s] of [[204, 76, 5], [200, 81, 4], [279, 84, 5], [286, 80, 4]]) crown(x, px, py, s, r, 'bright');
    ellipse(x, T.x + 0.5, 108, 1.6, 2.2, '#2a1a0e');
    J.scene = c;
  })();

  // The trunk base and roots reach below the walking line, so the tree stands in front of a monkey on the ground.
  // This copy of the lower trunk is drawn over the monkey while it walks past (not while climbing).
  // It starts below the knothole so the hole stays visible.
  const [trunkFrontC, tfx] = layer(W);
  (function buildTrunkFront() {
    tfx.save();
    tfx.beginPath();
    tfx.rect(0, 115, W, 85);
    tfx.clip();
    for (const [ex, ey, w] of [[T.x - 15, 152, 4], [T.x + 16, 152, 4], [T.x - 8, 153, 3], [T.x + 9, 153, 3]]) branch(tfx, [[T.x + (ex < T.x ? -2 : 2), 140], [T.x + (ex - T.x) * 0.45, 148], [ex, ey]], w, 0.8, ['#8a6038', '#4a3020']);
    trunk(tfx, T.x, 153, 40, T.w + 3, T.w - 2, 0);
    tfx.restore();
  })();
  J.drawOverMonkey = function (ctx) {
    if (m.loc === 'ground' && m.pose !== 'climb') ctx.drawImage(trunkFrontC, 0, 0);
  };

  (function buildFore() {
    const [c, x] = layer(LW);
    for (const [cx, cy, s] of [[6, 178, 1], [LW - 8, 176, 1], [100, 184, 0.8], [210, 186, 0.8]]) {
      for (let i = 0; i < 5; i++) fern(x, cx, cy, -2.4 + i * 0.55, 20 * s, '#1f6e3a', '#0e3a20');
    }
    const r = rng(21);
    crown(x, 6, 178, 9, r, 'deep');
    crown(x, LW - 10, 178, 9, r, 'deep');
    for (let px = 0; px < LW; px += 2.2) tuft(x, px, 180.5, 3 + ((px * 7) % 5), (px * 3) % 2 < 1 ? '#1f7a3a' : '#2fa44a');
    J.fore = c;
  })();
  J.blades = () => false;
  J.drawFar = function (ctx, od) {
    fall(ctx, od, WFX, WF_TOP, 123, 4, 6.5, [106, 2.6]);
    ctx.save();
    ctx.setTransform(K, 0, 0, K, od * K, 0);
    for (let i = 0; i < 10; i++) {
      const a = Math.sin(G.time * 2.2 + i * 1.7);
      if (a < 0.5) continue;
      ctx.globalAlpha = (a - 0.5) * 1.6;
      ellipse(ctx, (i * 41) % LW, 126 + ((i * 5) % 11), 1.6, 0.35, '#ffffff');
    }
    ctx.restore();
  };

  // Soft gradient sun (device pixels: the sky ctx has no transform).
  G.drawSunModern = function (ctx, sun) {
    const warm = G.clamp(sun.e * 2, 0, 1) > 0.6;
    const x = sun.x * K, y = sun.y * K;
    const halo = ctx.createRadialGradient(x, y, 0, x, y, 34 * K);
    halo.addColorStop(0, warm ? 'rgba(255,250,210,0.55)' : 'rgba(255,170,90,0.55)');
    halo.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x, y, 34 * K, 0, TAU); ctx.fill();
    const core = ctx.createRadialGradient(x - 3 * K, y - 3 * K, K, x, y, 11 * K);
    core.addColorStop(0, warm ? '#fffbe0' : '#ffe0a8');
    core.addColorStop(0.6, warm ? '#ffe96a' : '#ffa050');
    core.addColorStop(1, warm ? '#ffd23c' : '#ff7a30');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(x, y, 11 * K, 0, TAU); ctx.fill();
  };

  // Puffy vector clouds replace the pixel cloud sprites.
  (G.clouds || []).forEach((cl, i) => {
    const r = rng(31 + i * 7);
    const pad = 4;
    const [c, x] = layer(cl.w + pad * 2);
    const bh = cl.h * 0.45;
    const base = pad + cl.h;
    const n = 3 + Math.floor(cl.w / 10);
    const puffs = [];
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n;
      const rad = cl.h * (0.3 + 0.42 * Math.sin(u * Math.PI)) * (0.8 + r() * 0.35);
      puffs.push([pad + 3 + u * (cl.w - 6), base - bh * 0.6 - rad * 0.55, rad]);
    }
    x.fillStyle = lin(x, 0, pad, 0, base + 2, [[0, '#ffffff'], [0.7, '#f2f7ff'], [1, '#d4e2f4']]);
    x.beginPath();
    for (const [px, py, pr] of puffs) { x.moveTo(px + pr, py); x.arc(px, py, pr, 0, TAU); }
    x.ellipse(pad + cl.w / 2, base - bh * 0.5, cl.w / 2, bh * 0.55, 0, 0, TAU);
    x.fill();
    cl.sp = { c };
    cl.y -= pad;
  });

  const VINES = [[224, 52, 46], [262, 48, 56], [272, 54, 34], [238, 54, 20]];
  const near = J.drawNear;
  J.drawNear = function (ctx) {
    ctx.save();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.lineCap = 'round';
    for (const [ax, ay, len] of VINES) {
      const sw = (k) => Math.sin(G.time * 1.1 + k * 0.09 + ax) * k * 0.05;
      ctx.strokeStyle = '#2a7a34';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      for (let k = 2; k <= len; k += 2) ctx.lineTo(ax + sw(k), ay + k);
      ctx.stroke();
      for (let k = 4; k < len; k += 5) leaf(ctx, ax + sw(k), ay + k, k % 10 < 5 ? 0.5 : 2.6, 3, 1.1, '#5cc85f', '#2a7a34');
    }
    ctx.restore();
    near.call(J, ctx);
  };

  const FUR = { dark: '#4a2812', base: '#7e4a24', light: '#b07440', face: '#f2cfa0', faceD: '#d8a874', line: '#2c1608' };
  let pvx = 0;
  let lastX = m.x;
  G.on('update', (dt) => {
    if (dt > 0) pvx += ((m.x - lastX) / dt - pvx) * 0.2;
    lastX = m.x;
  });

  function ik(sx, sy, tx, ty, a, b, bend) {
    const dx = tx - sx;
    const dy = ty - sy;
    const d = Math.min(a + b - 0.01, Math.max(0.01, Math.hypot(dx, dy)));
    const base = Math.atan2(dy, dx);
    const cosA = (a * a + d * d - b * b) / (2 * a * d);
    const off = Math.acos(Math.max(-1, Math.min(1, cosA)));
    const ang = base + bend * off;
    return [sx + Math.cos(ang) * a, sy + Math.sin(ang) * a];
  }
  function limb(c, s, t, a, b, bend, w, col, endR, endCol, footStyle) {
    const e = ik(s[0], s[1], t[0], t[1], a, b, bend);
    c.strokeStyle = FUR.line;
    c.lineWidth = w + 1.1;
    c.beginPath();
    c.moveTo(s[0], s[1]);
    c.lineTo(e[0], e[1]);
    c.lineTo(t[0], t[1]);
    c.stroke();
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
    c.lineWidth = 1.5;
    if (footStyle) {
      ellipse(c, t[0] + 0.9, t[1] - 0.6, endR * 1.5 + 0.55, endR + 0.45, FUR.line);
      ellipse(c, t[0] + 0.9, t[1] - 0.6, endR * 1.5, endR, endCol);
    } else {
      ellipse(c, t[0], t[1], endR + 0.55, endR + 0.55, FUR.line);
      ellipse(c, t[0], t[1], endR, endR, endCol);
    }
  }
  function shaded(c, x, y, rx, ry, light, base, dark) {
    const g = c.createRadialGradient(x - rx * 0.35, y - ry * 0.45, 0.3, x, y, Math.max(rx, ry) * 1.05);
    g.addColorStop(0, light);
    g.addColorStop(0.6, base);
    g.addColorStop(1, dark);
    ellipse(c, x, y, rx + 0.55, ry + 0.55, FUR.line);
    ellipse(c, x, y, rx, ry, g);
  }
  const spriteCache = {};
  function spriteImg(name) {
    if (spriteCache[name]) return spriteCache[name];
    const s = G.sprites[name];
    const cv = document.createElement('canvas');
    cv.width = s.w;
    cv.height = s.h;
    const cx = cv.getContext('2d');
    for (let j = 0; j < s.h; j++) {
      for (let i = 0; i < s.w; i++) {
        const col = G.palette[s.rows[j][i]];
        if (!col) continue;
        cx.fillStyle = col;
        cx.fillRect(i, j, 1, 1);
      }
    }
    return (spriteCache[name] = cv);
  }

  function drawRig(c, o) {
    const af = o.armF || [0, 0, 0];
    const ab = o.armB || [0, 0, 0];
    const lf = o.legF || [0, 0];
    const lb = o.legB || [0, 0];
    const hy = o.hy || 0;
    const hand = (a, x0) => (a[2] ? [x0 + a[0] + 2, -32 + a[1]] : [x0 + a[0] + 2, -9 + a[1]]);
    const SHF = [4.5, -20];
    const SHB = [-3.5, -20.5];
    const HIPF = [2.5, -10];
    const HIPB = [-2, -10];
    const LIGHT_BACK = '#6a3c1c';

    if (!o.noTail) {
      const sway = Math.sin(G.time * 3) * 1.2;
      const drag = Math.max(-5, Math.min(5, -pvx * m.facing * 0.06));
      c.strokeStyle = FUR.line;
      c.lineWidth = 3.1;
      c.beginPath();
      c.moveTo(-5, -13);
      c.bezierCurveTo(-14 + drag, -12, -19 + drag + sway, -22, -15 + drag + sway, -29);
      c.quadraticCurveTo(-12 + drag + sway, -33, -9 + drag + sway, -30);
      c.stroke();
      c.strokeStyle = FUR.base;
      c.lineWidth = 2;
      c.stroke();
    }
    limb(c, HIPB, [-3 + lb[0], lb[1] - 0.5], 4.8, 5, -1, 3, LIGHT_BACK, 1.3, FUR.faceD, true);
    limb(c, SHB, hand(ab, -10), 6.2, 6.4, ab[2] ? 1 : 1, 2.6, LIGHT_BACK, 1.5, FUR.faceD);
    shaded(c, 0, -15, 6.4, 7.8, FUR.light, FUR.base, FUR.dark);
    ellipse(c, 2, -13.5, 3.6, 5.2, FUR.face);
    limb(c, HIPF, [4 + lf[0], lf[1] - 0.5], 4.8, 5, -1, 3.2, FUR.base, 1.4, FUR.face, true);

    const hx = 4;
    const hyy = -28 + hy;
    shaded(c, hx - 7.5, hyy - 1.5, 2.8, 3, FUR.light, FUR.base, FUR.dark);
    ellipse(c, hx - 7.5, hyy - 1.5, 1.6, 1.8, '#e8a888');
    shaded(c, hx, hyy, 7.6, 7.2, FUR.light, FUR.base, FUR.dark);
    const g = c.createRadialGradient(hx + 3, hyy - 1, 0.5, hx + 3.5, hyy + 0.5, 6);
    g.addColorStop(0, '#fbe2bc');
    g.addColorStop(1, FUR.faceD);
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(hx + 3.4, hyy - 2.2, 2.6, 2.9, 0, 0, TAU);
    c.ellipse(hx + 6.4, hyy - 2.2, 2.4, 2.8, 0, 0, TAU);
    c.fill();
    ellipse(c, hx + 5, hyy + 2.6, 4.2, 3.2, g);
    const blink = o.eyesClosed || G.time % 4.3 < 0.14;
    for (const [ex, er] of [[hx + 3.3, 1.35], [hx + 6.6, 1.55]]) {
      if (blink) {
        c.strokeStyle = FUR.line;
        c.lineWidth = 0.55;
        c.beginPath();
        c.arc(ex, hyy - 2.4, er * 0.9, 0.15 * Math.PI, 0.85 * Math.PI);
        c.stroke();
      } else {
        ellipse(c, ex, hyy - 2.4, er, er * 1.25, '#ffffff');
        ellipse(c, ex + 0.45, hyy - 2.2, er * 0.62, er * 0.8, '#2a160a');
        ellipse(c, ex + 0.75, hyy - 2.8, er * 0.22, er * 0.22, '#ffffff');
      }
    }
    c.strokeStyle = FUR.dark;
    c.lineWidth = 0.6;
    c.beginPath();
    c.moveTo(hx + 1.8, hyy - 4.9);
    c.quadraticCurveTo(hx + 3.3, hyy - 5.8, hx + 4.6, hyy - 5);
    c.moveTo(hx + 5.4, hyy - 5.1);
    c.quadraticCurveTo(hx + 6.8, hyy - 6, hx + 8.1, hyy - 5.1);
    c.stroke();
    ellipse(c, hx + 7.6, hyy + 1.2, 0.45, 0.32, '#3a2010');
    ellipse(c, hx + 8.8, hyy + 1.1, 0.45, 0.32, '#3a2010');
    if (o.mouth) {
      ellipse(c, hx + 6.2, hyy + 3.6, 1.8, 1.3, '#5a1a10');
      ellipse(c, hx + 6.2, hyy + 4.3, 1.1, 0.55, '#e86a6a');
    } else {
      c.strokeStyle = '#5a2a12';
      c.lineWidth = 0.55;
      c.beginPath();
      c.moveTo(hx + 4.3, hyy + 3.2);
      c.quadraticCurveTo(hx + 6.4, hyy + 4.6, hx + 8.4, hyy + 3);
      c.stroke();
    }
    if (o.sprites) {
      for (const [n, sx, sy] of o.sprites) {
        if (n === 'banana') {
          banana(c, sx, sy);
          continue;
        }
        if (!G.sprites[n]) continue;
        const im = spriteImg(n);
        c.drawImage(im, sx, sy, im.width, im.height);
      }
    }
    limb(c, SHF, hand(af, 6), 6.2, 6.4, af[2] ? 1 : 1, 2.8, FUR.base, 1.6, FUR.face);
  }

  G.drawMonkeyModern = function (ctx) {
    const o = (G.poses[m.pose] || G.poses.idle)(m, G.time) || {};
    const S = K / 1.5;
    const ds = 1 - 0.28 * m.depth;
    const L = G.light;
    if (m.loc === 'ground' && !o.hang) {
      const fl = G.floorY();
      const air = Math.max(0, fl - m.y);
      const sw = Math.max(4, (9 - air / 5) * ds);
      ctx.save();
      ctx.setTransform(K, 0, 0, K, 0, 0);
      const g = ctx.createRadialGradient(m.x, fl, 0.2, m.x, fl, sw);
      g.addColorStop(0, 'rgba(10,10,30,' + (0.25 + 0.25 * L.daylight).toFixed(2) + ')');
      g.addColorStop(1, 'rgba(10,10,30,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(m.x, fl, sw, sw * 0.28, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    const sq = m.squash || 0;
    ctx.save();
    if (m.loc === 'water') {
      ctx.beginPath();
      ctx.rect(0, 0, SW, Math.round((G.GROUND - 3) * K));
      ctx.clip();
    }
    ctx.translate(m.x * K, m.y * K + (o.dy || 0) * S);
    ctx.scale(m.facing * (1 + sq * 0.5) * ds * S, (1 - sq) * ds * S);
    if (o.hang) {
      ctx.translate(0, 11);
      ctx.scale(1, -1);
    } else if (m.rot) {
      ctx.translate(0, -18);
      ctx.rotate(m.rot);
      ctx.translate(0, 18);
    }
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.imageSmoothingEnabled = false;
    if (G.drawBanash) G.drawBanash(ctx, o);
    else drawRig(ctx, o);
    ctx.restore();
  };

  // ---- Small things: birds, butterflies, stars, moon, fireflies, leaves, particles, speech bubble ----
  const MD = G.modernDraw;
  const unit = (ctx) => ctx.scale(K, K);

  MD.bird = (ctx, x, y, ph) => {
    const f = Math.sin(ph * Math.PI * 0.5);
    ctx.save();
    unit(ctx);
    ctx.strokeStyle = '#2b2b3a';
    ctx.lineWidth = 0.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 1.2 * f);
    ctx.quadraticCurveTo(x - 1.4, y - 1.6 * f - 0.4, x, y);
    ctx.quadraticCurveTo(x + 1.4, y - 1.6 * f - 0.4, x + 3, y - 1.2 * f);
    ctx.stroke();
    ctx.restore();
  };

  MD.butterfly = (ctx, b) => {
    const flap = Math.abs(Math.sin(G.time * (b.caught ? 24 : 13) + b.p));
    const w = 0.35 + 0.65 * flap;
    ctx.save();
    unit(ctx);
    ctx.translate(b.x, b.y);
    for (const s of [-1, 1]) {
      ellipse(ctx, s * 1.4 * w, -0.8, 1.6 * w, 1.3, b.c, s * 0.5);
      ellipse(ctx, s * 1.1 * w, 0.9, 1.1 * w, 0.85, b.c, -s * 0.4);
      ellipse(ctx, s * 1.5 * w, -1, 0.5 * w, 0.4, 'rgba(255,255,255,0.7)');
    }
    ellipse(ctx, 0, 0.2, 0.35, 1.4, '#2b1a10');
    ctx.strokeStyle = '#2b1a10';
    ctx.lineWidth = 0.2;
    ctx.beginPath();
    ctx.moveTo(0, -1.1);
    ctx.lineTo(-0.7, -2.2);
    ctx.moveTo(0, -1.1);
    ctx.lineTo(0.7, -2.2);
    ctx.stroke();
    ctx.restore();
  };

  MD.star = (ctx, s, tw) => {
    ctx.save();
    unit(ctx);
    const r = s.b ? 0.75 : 0.45;
    ellipse(ctx, s.x, s.y, r, r, '#ffffff');
    if (s.b) {
      ctx.globalAlpha *= 0.5 * tw;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.25;
      ctx.beginPath();
      ctx.moveTo(s.x - 2.2 * tw, s.y);
      ctx.lineTo(s.x + 2.2 * tw, s.y);
      ctx.moveTo(s.x, s.y - 2.2 * tw);
      ctx.lineTo(s.x, s.y + 2.2 * tw);
      ctx.stroke();
    }
    ctx.restore();
  };

  MD.moon = (ctx, mo, a) => {
    ctx.save();
    unit(ctx);
    ctx.globalAlpha = a;
    const halo = ctx.createRadialGradient(mo.x, mo.y, 6, mo.x, mo.y, 26);
    halo.addColorStop(0, 'rgba(200,220,255,0.35)');
    halo.addColorStop(1, 'rgba(200,220,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mo.x, mo.y, 26, 0, TAU);
    ctx.fill();
    const g = ctx.createRadialGradient(mo.x - 3, mo.y - 3, 1, mo.x, mo.y, 10);
    g.addColorStop(0, '#fffef4');
    g.addColorStop(0.7, '#f1eedc');
    g.addColorStop(1, '#d8d4bc');
    ellipse(ctx, mo.x, mo.y, 10, 10, g);
    for (const [dx, dy, r] of [[-3, -2, 2], [2, 3, 2.2], [-1, 4.5, 1.1], [3.5, -4, 1.2], [-5, 2, 1]]) {
      ellipse(ctx, mo.x + dx, mo.y + dy, r, r, 'rgba(170,165,140,0.35)');
      ellipse(ctx, mo.x + dx + 0.3, mo.y + dy + 0.3, r * 0.7, r * 0.7, 'rgba(255,255,240,0.25)');
    }
    ctx.restore();
  };

  MD.firefly = (ctx, x, y, a) => {
    ctx.save();
    unit(ctx);
    const g = ctx.createRadialGradient(x, y, 0, x, y, 3.6);
    g.addColorStop(0, 'rgba(240,255,170,' + a + ')');
    g.addColorStop(0.3, 'rgba(200,255,96,' + a * 0.4 + ')');
    g.addColorStop(1, 'rgba(200,255,96,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 3.6, 0, TAU);
    ctx.fill();
    ctx.restore();
  };

  MD.leaf = (ctx, x, y, ph) => {
    ctx.save();
    unit(ctx);
    leaf(ctx, x, y, Math.sin(G.time * 2 + ph) * 1.2 + ph, 2.6, 1.1, ph % 2 ? '#a6e27f' : '#e6c040', '#2a7a34');
    ctx.restore();
  };

  MD.particle = (ctx, p) => {
    ctx.save();
    unit(ctx);
    ctx.fillStyle = p.c;
    if (p.kind === 'spark') {
      const r = p.life > p.max * 0.4 ? 1.8 : 1;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const rr2 = k % 2 ? r * 0.3 : r;
        const a = (k / 8) * TAU;
        ctx.lineTo(p.x + 0.5 + Math.cos(a) * rr2, p.y + 0.5 + Math.sin(a) * rr2);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      const r = Math.max(0.35, p.s * 0.55);
      ctx.beginPath();
      ctx.arc(p.x + r, p.y + r, r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };

  const BUBBLE_FONT = '600 5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  MD.bubble = (ctx, b) => {
    ctx.save();
    unit(ctx);
    ctx.font = BUBBLE_FONT;
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(b.t).width;
    const w = tw + 7;
    const h = 8.5;
    const x = G.clamp(m.x - w / 2, 2, W - w - 2);
    const top = m.loc === 'hang' ? m.y - 5 : m.y - (46 / 1.5) * (1 - 0.28 * m.depth);
    const y = Math.max(2, top - h - 4);
    const tx = G.clamp(m.x, x + 4, x + w - 4);
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(x + 3, y);
      ctx.arcTo(x + w, y, x + w, y + h, 3);
      ctx.arcTo(x + w, y + h, x, y + h, 3);
      ctx.lineTo(tx + 1.8, y + h);
      ctx.lineTo(tx - 0.4, y + h + 2.6);
      ctx.lineTo(tx - 1.6, y + h);
      ctx.arcTo(x, y + h, x, y, 3);
      ctx.arcTo(x, y, x + w, y, 3);
      ctx.closePath();
    };
    ctx.save();
    ctx.translate(0.5, 0.7);
    shape();
    ctx.fillStyle = 'rgba(20,10,5,0.25)';
    ctx.fill();
    ctx.restore();
    shape();
    ctx.fillStyle = lin(ctx, 0, y, 0, y + h, [[0, '#ffffff'], [1, '#eef4fa']]);
    ctx.fill();
    ctx.strokeStyle = '#3a2a1c';
    ctx.lineWidth = 0.45;
    ctx.stroke();
    ctx.fillStyle = '#2a1a10';
    ctx.fillText(b.t, x + 3.5, y + h / 2 + 0.2);
    ctx.restore();
  };

  // Vector banana in the 6x10 box the pixel sprite used.
  function banana(c, x, y) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.moveTo(5, 1);
    c.quadraticCurveTo(7.2, 6, 1, 9.6);
    c.quadraticCurveTo(4.2, 5.4, 4.2, 1.2);
    c.closePath();
    c.fillStyle = lin(c, 2, 0, 7, 0, [[0, '#fff27a'], [0.55, '#ffd23a'], [1, '#d89a1a']]);
    c.fill();
    c.strokeStyle = '#7a4a10';
    c.lineWidth = 0.35;
    c.stroke();
    c.strokeStyle = '#5a8a2a';
    c.lineWidth = 0.9;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(4.6, 1.1);
    c.lineTo(5.4, 0.2);
    c.stroke();
    ellipse(c, 1, 9.6, 0.5, 0.4, '#4a3010');
    c.restore();
  }
  G.vec.banana = banana;

  const SLEEP_FONT = 'bold {s}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  G.vec.sleepZ = (ctx, x, y, big, a) => {
    ctx.save();
    unit(ctx);
    ctx.globalAlpha = a;
    ctx.font = SLEEP_FONT.replace('{s}', big ? 9 : 5.5);
    ctx.textBaseline = 'top';
    ctx.lineWidth = big ? 1.2 : 0.8;
    ctx.strokeStyle = 'rgba(40,50,90,0.8)';
    ctx.lineJoin = 'round';
    ctx.strokeText('Z', x, y);
    ctx.fillStyle = '#eef4ff';
    ctx.fillText('Z', x, y);
    ctx.restore();
  };
})();
