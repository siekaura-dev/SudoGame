(function () {
  const $ = (id) => document.getElementById(id);
  const talk = $('talk');
  const heard = $('heard');
  const statusEl = $('status');
  const logEl = $('log');
  const hintsEl = $('hints');
  const typed = $('typed');
  const handsFree = $('handsfree');
  const { fixTranscript } = window.VoiceFix;

  let audio = null;
  function beep(ok) {
    try {
      audio = audio || new AudioContext();
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = 'square';
      o.frequency.value = ok ? 880 : 220;
      g.gain.setValueAtTime(0.06, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + (ok ? 0.12 : 0.3));
      o.connect(g).connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + 0.3);
    } catch {}
  }

  function log(text, cls) {
    const li = document.createElement('li');
    li.className = cls || '';
    li.textContent = text;
    logEl.prepend(li);
    while (logEl.children.length > 30) logEl.lastChild.remove();
  }

  async function call(method, path, body) {
    const res = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = {};
    try {
      data = await res.json();
    } catch {}
    return { status: res.status, data };
  }

  async function sendCommand(raw, source) {
    const text = fixTranscript(raw);
    if (!text) return;
    const shown = text === String(raw).toLowerCase().trim() ? `"${text}"` : `"${raw}" -> "${text}"`;
    try {
      const { status, data } = await call('POST', '/api/command', { text: text.slice(0, 300) });
      if (status === 200 && data.ok) {
        const miss = data.unknown && data.unknown.length ? `, skipped: ${data.unknown.join(' / ')}` : '';
        log(`${source} ${shown}: ${data.matched.join(', ')}${miss}`, 'ok');
        beep(true);
      } else {
        log(`${source} ${shown}: ${data.error || 'not understood'}`, 'bad');
        beep(false);
      }
    } catch (e) {
      log(`${source} ${shown}: server not reachable`, 'bad');
      beep(false);
    }
  }

  let lastCmds = '';
  async function refresh() {
    try {
      const { status, data } = await call('GET', '/api/state');
      if (status === 200 && data.connected) {
        const s = data.state;
        statusEl.textContent = `Game connected: ${s.scene}, ${s.clock}${s.sleeping ? ', sleeping' : ''}${s.busy ? ', busy' : ''}`;
        statusEl.className = 'ok';
        const cmds = (s.commands || []).filter((c) => c.example && c.id !== 'help');
        const key = cmds.map((c) => c.example).join('|');
        if (key !== lastCmds) {
          lastCmds = key;
          hintsEl.innerHTML = '';
          for (const c of cmds) {
            const b = document.createElement('button');
            b.textContent = c.example;
            b.title = c.help;
            b.onclick = () => sendCommand(c.example, 'tap');
            hintsEl.append(b);
          }
        }
      } else {
        statusEl.textContent = 'Waiting for the game: open the game page on this server.';
        statusEl.className = 'bad';
      }
    } catch {
      statusEl.textContent = 'Server not reachable.';
      statusEl.className = 'bad';
    }
  }
  refresh();
  setInterval(refresh, 2000);

  $('typedform').onsubmit = (e) => {
    e.preventDefault();
    sendCommand(typed.value, 'typed');
    typed.value = '';
  };

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    talk.disabled = true;
    handsFree.disabled = true;
    heard.textContent = 'This browser has no speech recognition. Use Chrome, or type below.';
    return;
  }

  const rec = new SR();
  rec.lang = 'en-US';
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  let listening = false;
  let wantOn = false;
  let finalText = '';

  rec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) {
        const t = r[0].transcript.trim();
        if (handsFree.checked) sendCommand(t, 'voice');
        else finalText += ' ' + t;
      } else interim += r[0].transcript;
    }
    heard.textContent = (finalText + ' ' + interim).trim() || '...';
  };
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      wantOn = false;
      heard.textContent = 'Microphone access was blocked. Allow it in the address bar and try again.';
    } else if (e.error !== 'no-speech' && e.error !== 'aborted') heard.textContent = 'Speech error: ' + e.error;
  };
  rec.onstart = () => {
    listening = true;
    talk.classList.add('on');
  };
  rec.onend = () => {
    listening = false;
    talk.classList.remove('on');
    if (wantOn) {
      try {
        rec.start();
      } catch {}
      return;
    }
    const t = finalText.trim();
    finalText = '';
    if (t) sendCommand(t, 'voice');
  };

  function start() {
    if (wantOn) return;
    wantOn = true;
    finalText = '';
    heard.textContent = 'Listening...';
    if (!listening) {
      try {
        rec.start();
      } catch {}
    }
  }
  function stop() {
    if (handsFree.checked) return;
    wantOn = false;
    if (listening) rec.stop();
  }

  talk.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    start();
  });
  talk.addEventListener('pointerup', stop);
  talk.addEventListener('pointerleave', stop);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && document.activeElement !== typed && !e.repeat) {
      e.preventDefault();
      start();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && document.activeElement !== typed) {
      e.preventDefault();
      stop();
    }
  });
  handsFree.onchange = () => {
    talk.textContent = handsFree.checked ? 'Listening (hands-free)' : 'Hold to talk';
    if (handsFree.checked) start();
    else {
      wantOn = false;
      if (listening) rec.stop();
    }
  };
})();
