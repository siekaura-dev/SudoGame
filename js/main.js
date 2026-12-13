(function () {
  const G = window.Game;
  const frameEl = document.getElementById('frame');
  let canvas = document.getElementById('screen');
  const PF = G.postfx;
  const gameCanvas = document.createElement('canvas');
  gameCanvas.width = G.SW;
  gameCanvas.height = G.SH;
  let ctx;
  if (PF.init(canvas, gameCanvas)) {
    ctx = gameCanvas.getContext('2d');
    frameEl.classList.add('gl');
  } else {
    const fresh = canvas.cloneNode(false);
    canvas.replaceWith(fresh);
    canvas = fresh;
    canvas.width = G.SW;
    canvas.height = G.SH;
    ctx = canvas.getContext('2d');
  }
  const input = document.getElementById('prompt');
  const logEl = document.getElementById('log');
  const chips = document.getElementById('chips');
  const modsEl = document.getElementById('mods');

  G.onLog = (text, cls) => {
    const d = document.createElement('div');
    d.className = cls;
    d.textContent = text;
    logEl.appendChild(d);
    while (logEl.children.length > 80) logEl.removeChild(logEl.firstChild);
    logEl.scrollTop = logEl.scrollHeight;
  };

  const history = [];
  let hi = 0;
  function submit(text) {
    G.execute(text);
    if (text.trim()) history.push(text);
    hi = history.length;
    input.value = '';
  }
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submit(input.value);
    else if (e.key === 'ArrowUp' && hi > 0) input.value = history[--hi];
    else if (e.key === 'ArrowDown') input.value = hi < history.length - 1 ? history[++hi] : ((hi = history.length), '');
  });

  for (const c of G.commands.slice().sort((a, b) => a._i - b._i)) {
    if (!c.example || c.id === 'help') continue;
    const b = document.createElement('button');
    b.textContent = c.example;
    b.title = c.help;
    b.onclick = () => submit(c.example);
    chips.appendChild(b);
  }
  modsEl.textContent = 'Mods: ' + G.mods.map((x) => x.name).join(' | ');

  G.log('A monkey lives here. Type a command, e.g. "climb the tree and do a somersault". Type "help" for more.', 'sys');

  const loadMs = performance.now();
  const perfEl = document.getElementById('perf');
  const perf = (G.perf = { loadMs, fps: 0, workMs: 0, worstMs: 0, frames: 0 });
  let acc = 0;
  let accN = 0;
  let worst = 0;
  let winStart = performance.now();
  let last = performance.now();
  function frame(now) {
    const t0 = performance.now();
    G.update((now - last) / 1000);
    last = now;
    G.render(ctx);
    PF.draw(G.time);
    const work = performance.now() - t0;
    acc += work;
    accN++;
    worst = Math.max(worst, work);
    perf.frames++;
    if (now - winStart >= 1000) {
      perf.fps = Math.round((accN * 1000) / (now - winStart));
      perf.workMs = acc / accN;
      perf.worstMs = worst;
      perfEl.textContent = `${G.SW}x${G.SH} (q${G.Q}) | ${perf.fps} FPS | frame ${perf.workMs.toFixed(1)} ms (worst ${worst.toFixed(1)}) | startup ${Math.round(loadMs)} ms | ${PF.active ? 'WebGL ' + document.getElementById('screen').width + 'x' + document.getElementById('screen').height : '2D'}`;
      acc = 0;
      accN = 0;
      worst = 0;
      winStart = now;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const resBtn = document.getElementById('res');
  const NAMES = { 1: '360p', 2: '720p', 3: '1080p', 4: '1440p', 5: '1800p', 6: '4K' };
  resBtn.textContent = 'RES: ' + NAMES[G.Q];
  resBtn.onclick = () => {
    const q = (G.Q % 6) + 1;
    try {
      localStorage.setItem('mj.q', String(q));
    } catch (e) {}
    const u = new URL(location.href);
    u.searchParams.set('q', String(q));
    location.href = u.toString();
  };
  const smoothBtn = document.getElementById('smooth');
  smoothBtn.textContent = 'SMOOTH: ' + (G.smooth ? 'ON' : 'OFF');
  if (G.smooth) canvas.style.imageRendering = 'auto';
  smoothBtn.onclick = () => {
    const v = G.smooth ? '0' : '1';
    try {
      localStorage.setItem('mj.smooth', v);
    } catch (e) {}
    const u = new URL(location.href);
    u.searchParams.set('smooth', v);
    location.href = u.toString();
  };
  const styleBtn = document.getElementById('style');
  styleBtn.textContent = 'STYLE: ' + (G.modern ? 'MODERN' : 'RETRO');
  if (G.modern) smoothBtn.style.display = 'none';
  styleBtn.onclick = () => {
    const v = G.modern ? '0' : '1';
    try {
      localStorage.setItem('mj.modern', v);
    } catch (e) {}
    const u = new URL(location.href);
    u.searchParams.set('modern', v);
    location.href = u.toString();
  };
  document.getElementById('full').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (frameEl.requestFullscreen) frameEl.requestFullscreen();
  };
  const unlock = () => G.audio.unlock();
  window.addEventListener('keydown', unlock);
  window.addEventListener('pointerdown', unlock);
  const sfx = document.getElementById('sfx');
  const clock = document.getElementById('clock');
  setInterval(() => {
    clock.textContent = G.clockText();
  }, 250);
  const crt = document.getElementById('crt');
  const bloom = document.getElementById('bloom');
  const crtOn = () => (PF.active ? !!PF.crt : !frameEl.classList.contains('nocrt'));
  G.settings = {
    get() {
      return { crt: crtOn(), bloom: PF.active ? !!PF.bloom : false, sfx: !!G.audio.on, freezeTime: !G.cycle, hour: Math.round(G.hour * 100) / 100 };
    },
    set(s) {
      if (typeof s.sfx === 'boolean') {
        G.audio.setOn(s.sfx);
        sfx.textContent = 'SFX: ' + (G.audio.on ? 'ON' : 'OFF');
      }
      if (typeof s.crt === 'boolean') {
        if (PF.active) PF.crt = s.crt;
        else frameEl.classList.toggle('nocrt', !s.crt);
        crt.textContent = 'CRT: ' + (crtOn() ? 'ON' : 'OFF');
      }
      if (typeof s.bloom === 'boolean' && PF.active) {
        PF.bloom = s.bloom;
        bloom.textContent = 'BLOOM: ' + (PF.bloom ? 'ON' : 'OFF');
      }
      if (typeof s.freezeTime === 'boolean') G.cycle = !s.freezeTime;
      if (typeof s.hour === 'number') G.setHour(s.hour);
      return G.settings.get();
    },
  };
  sfx.onclick = () => {
    G.audio.unlock();
    G.settings.set({ sfx: !G.audio.on });
  };
  crt.onclick = () => G.settings.set({ crt: !crtOn() });
  if (PF.active) bloom.onclick = () => G.settings.set({ bloom: !PF.bloom });
  else bloom.style.display = 'none';
  if (location.hash.length > 1) setTimeout(() => G.execute(decodeURIComponent(location.hash.slice(1))), 300);
  input.focus();
})();
