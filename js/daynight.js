(function () {
  const G = window.Game;
  const m = G.monkey;
  const lerp = (a, b, t) => a + (b - a) * t;

  function interp(kf, h) {
    for (let i = 0; i < kf.length - 1; i++) {
      const [h0, v0] = kf[i];
      const [h1, v1] = kf[i + 1];
      if (h >= h0 && h <= h1) {
        const t = (h - h0) / (h1 - h0);
        return v0.map((x, j) => lerp(x, v1[j], t));
      }
    }
    return kf[kf.length - 1][1];
  }

  const TINT = [
    [0, [105, 120, 190]], [5, [105, 120, 190]], [6, [235, 165, 150]], [7.5, [255, 225, 205]],
    [9.5, [255, 255, 255]], [16, [255, 250, 238]], [17.5, [255, 205, 155]], [18.5, [240, 150, 125]],
    [19.7, [140, 115, 165]], [21, [105, 120, 190]], [24, [105, 120, 190]],
  ];
  const SKY = [
    [0, [0, 0, 1]], [5, [0, 0, 1]], [6.2, [0, 1, 0]], [8, [1, 0, 0]], [16.5, [1, 0, 0]],
    [18.3, [0, 1, 0]], [19.8, [0, 0, 1]], [24, [0, 0, 1]],
  ];

  G.hour = 10;
  G.dayLength = 300;
  G.cycle = true;
  G.hourTarget = null;
  const L = (G.light = {
    tint: [255, 255, 255], w: [1, 0, 0], daylight: 1, night: 0, glow: 0,
    sun: { x: 0, y: 200, e: 0 }, moon: { x: 0, y: 200, e: 0 }, dir: 1, shadowLen: 1,
  });

  G.setHour = (h) => {
    G.hourTarget = ((h % 24) + 24) % 24;
  };
  G.clockText = () => {
    const h = Math.floor(G.hour);
    const mi = Math.floor((G.hour - h) * 60);
    return String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0');
  };

  function body(o, u) {
    const e = Math.sin(u * Math.PI);
    o.x = 20 + u * 280;
    o.y = 150 - e * 112;
    o.e = e;
  }

  function compute() {
    const h = G.hour;
    L.tint = interp(TINT, h);
    L.w = interp(SKY, h);
    L.daylight = L.w[0] + 0.5 * L.w[1];
    L.night = L.w[2];
    L.glow = Math.max(0, 1 - Math.abs(h - 18.4) / 1.7, 1 - Math.abs(h - 6.2) / 1.4);
    body(L.sun, ((h - 6 + 24) % 24) / 12);
    body(L.moon, ((h - 18 + 24) % 24) / 12);
    const src = L.daylight > 0.25 ? L.sun : L.moon;
    L.dir = src.x > m.x ? 1 : -1;
    L.shadowLen = L.daylight > 0.25 ? 0.5 + 1.5 * (1 - L.sun.e) : 0.9;
  }

  G.on('update', (dt) => {
    if (G.hourTarget != null) {
      const diff = (G.hourTarget - G.hour + 24) % 24;
      const step = 6 * dt;
      if (diff <= step) {
        G.hour = G.hourTarget;
        G.hourTarget = null;
      } else {
        G.hour = (G.hour + step) % 24;
      }
    } else if (G.cycle) {
      G.hour = (G.hour + (dt * 24) / G.dayLength) % 24;
    }
    compute();
  });
  compute();
})();
