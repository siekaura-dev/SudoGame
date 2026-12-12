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

  let last = performance.now();
  function frame(now) {
    G.update((now - last) / 1000);
    last = now;
    G.render(ctx);
    PF.draw(G.time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const unlock = () => G.audio.unlock();
  window.addEventListener('keydown', unlock);
  window.addEventListener('pointerdown', unlock);
  const sfx = document.getElementById('sfx');
  sfx.onclick = () => {
    G.audio.unlock();
    G.audio.setOn(!G.audio.on);
    sfx.textContent = 'SFX: ' + (G.audio.on ? 'ON' : 'OFF');
  };
  const clock = document.getElementById('clock');
  setInterval(() => {
    clock.textContent = G.clockText();
  }, 250);
  const crt = document.getElementById('crt');
  const bloom = document.getElementById('bloom');
  crt.onclick = () => {
    let on;
    if (PF.active) on = PF.crt = !PF.crt;
    else on = !frameEl.classList.toggle('nocrt');
    crt.textContent = 'CRT: ' + (on ? 'ON' : 'OFF');
  };
  if (PF.active) {
    bloom.onclick = () => {
      PF.bloom = !PF.bloom;
      bloom.textContent = 'BLOOM: ' + (PF.bloom ? 'ON' : 'OFF');
    };
  } else {
    bloom.style.display = 'none';
  }
  if (location.hash.length > 1) setTimeout(() => G.execute(decodeURIComponent(location.hash.slice(1))), 300);
  input.focus();
})();
