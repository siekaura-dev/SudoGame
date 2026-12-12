(function () {
  const G = window.Game;
  const m = G.monkey;
  const A = (G.audio = { ctx: null, master: null, on: true, noiseBuf: null, rainGain: null, rainLevel: 0 });

  A.unlock = function () {
    if (!A.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        A.ctx = new AC();
      } catch (e) {
        return;
      }
      A.master = A.ctx.createGain();
      A.master.gain.value = A.on ? 0.4 : 0;
      A.master.connect(A.ctx.destination);
      const n = A.ctx.sampleRate * 2;
      A.noiseBuf = A.ctx.createBuffer(1, n, A.ctx.sampleRate);
      const d = A.noiseBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = A.ctx.createBufferSource();
      src.buffer = A.noiseBuf;
      src.loop = true;
      const f = A.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 3200;
      f.Q.value = 0.6;
      A.rainGain = A.ctx.createGain();
      A.rainGain.gain.value = 0;
      src.connect(f);
      f.connect(A.rainGain);
      A.rainGain.connect(A.master);
      src.start();
    }
    if (A.ctx.state === 'suspended') A.ctx.resume();
  };

  A.setOn = function (v) {
    A.on = v;
    if (A.master) A.master.gain.value = v ? 0.4 : 0;
  };

  A.setRain = function (level) {
    A.rainLevel = level;
    if (A.rainGain) A.rainGain.gain.value = level * 0.22;
  };

  function tone(type, f0, f1, dur, vol, delay) {
    const c = A.ctx;
    const t0 = c.currentTime + (delay || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(A.master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, ftype, f0, f1, delay) {
    const c = A.ctx;
    const t0 = c.currentTime + (delay || 0);
    const s = c.createBufferSource();
    s.buffer = A.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = ftype;
    f.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(A.master);
    s.start(t0, Math.random());
    s.stop(t0 + dur + 0.02);
  }

  const R = {
    step: () => noise(0.06, 0.22, 'lowpass', 700, 250),
    grip: () => {
      noise(0.04, 0.18, 'highpass', 2500, 2500);
      tone('square', 190, 120, 0.05, 0.05);
    },
    jump: () => tone('square', 280, 640, 0.16, 0.1),
    land: () => {
      noise(0.14, 0.35, 'lowpass', 500, 120);
      tone('sine', 100, 50, 0.14, 0.25);
    },
    whoosh: () => noise(0.55, 0.2, 'bandpass', 400, 2000),
    ook: () => {
      tone('triangle', 420, 650, 0.09, 0.22);
      tone('triangle', 380, 560, 0.12, 0.22, 0.12);
    },
    eek: () => {
      tone('square', 900, 1300, 0.07, 0.09);
      tone('square', 950, 1500, 0.09, 0.09, 0.09);
      tone('square', 900, 1400, 0.09, 0.09, 0.2);
    },
    grab: () => {
      tone('sine', 200, 720, 0.12, 0.2);
      noise(0.05, 0.12, 'highpass', 3000, 3000, 0.1);
    },
    crunch: () => {
      for (let i = 0; i < 3; i++) noise(0.05, 0.25, 'bandpass', 1600, 900, i * 0.09);
    },
    blip: () => {
      tone('square', 660, 880, 0.06, 0.07);
      tone('square', 880, 1100, 0.06, 0.07, 0.06);
    },
    chirp: () => {
      const b = 2200 + Math.random() * 900;
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) tone('sine', b, b * 1.45, 0.07, 0.06, i * 0.1);
    },
    cricket: () => {
      for (let i = 0; i < 4; i++) tone('sine', 4300, 4300, 0.03, 0.035, i * 0.05);
    },
    splash: () => noise(0.1, 0.1, 'highpass', 4000, 4000),
  };

  A.play = function (name) {
    if (!A.ctx || !A.on || !R[name]) return;
    try {
      R[name]();
    } catch (e) {
      /* ignore */
    }
  };
  A.define = (name, fn) => {
    R[name] = () => fn({ tone, noise, A });
  };

  const NOTES = [392, 440, 523, 587, 659, 587, 523, 440, 392, 330, 392, 523, 659, 784, 659, 523];
  let danceT = 0;
  let danceI = 0;
  let gripT = 0;
  let chirpT = 2;
  G.on('update', (dt) => {
    if (!A.ctx || !A.on) return;
    if (m.pose === 'dance') {
      danceT -= dt;
      if (danceT <= 0) {
        danceT = 0.17;
        const f = NOTES[danceI++ % NOTES.length];
        tone('square', f, f, 0.13, 0.06);
        if (danceI % 2 === 0) tone('triangle', f / 4, f / 4, 0.16, 0.12);
      }
    } else {
      danceI = 0;
    }
    if (m.pose === 'climb') {
      gripT -= dt;
      if (gripT <= 0) {
        gripT = 0.25;
        A.play('grip');
      }
    }
    chirpT -= dt;
    if (chirpT <= 0) {
      const L = G.light;
      if (A.rainLevel < 0.2) {
        if (L.daylight > 0.55) A.play('chirp');
        else if (L.night > 0.6) A.play('cricket');
      }
      chirpT = 1.5 + Math.random() * 4;
    }
  });
})();
