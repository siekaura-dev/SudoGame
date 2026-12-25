Game.mod({
  id: 'speech',
  name: 'Speech',
  init(G) {
    const synth = window.speechSynthesis;
    const KEY = 'sudogame.speech';
    G.speech = { on: false, supported: !!synth && typeof window.SpeechSynthesisUtterance === 'function' };

    const pickVoice = () => {
      const list = synth.getVoices();
      return list.find((v) => /^en/i.test(v.lang) && /samantha|google us english|zira|aria/i.test(v.name)) || list.find((v) => /^en/i.test(v.lang)) || null;
    };

    const speak = (text) => {
      if (!G.speech.on || !G.speech.supported) return;
      const clean = String(text).replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, '').replace(/\.{2,}/g, ',').trim();
      if (!clean) return;
      const u = new SpeechSynthesisUtterance(clean);
      const v = pickVoice();
      if (v) u.voice = v;
      u.pitch = 1.7;
      u.rate = 1.1;
      synth.cancel();
      synth.speak(u);
    };

    const baseSay = G.say;
    G.say = (text, sec) => {
      baseSay(text, sec);
      speak(text);
    };

    const setSpeech = (on) => {
      if (!G.speech.supported) {
        G.log('Speech is not supported in this browser.', 'sys');
        return false;
      }
      G.speech.on = on;
      try {
        localStorage.setItem(KEY, on ? '1' : '0');
      } catch (e) {}
      if (!on) synth.cancel();
      return true;
    };

    G.command({
      id: 'speech-on',
      aliases: [/\b(enable|start|turn on|switch on|activate)\s+(the\s+)?(speech|voice|talking)\b/, /\b(speech|voice)\s+on\b/, /\b(speak|talk)\s+(out loud|aloud)\b/, /\bread\s+(it\s+)?aloud\b/],
      help: 'Make the monkey speak out loud',
      example: 'enable speech',
      priority: 30,
      instant: true,
      run: function* (g) {
        if (!setSpeech(true)) return;
        g.log('Speech on', 'sys');
        g.say('Ook ook! I can talk now!');
      },
    });

    G.command({
      id: 'speech-off',
      aliases: [/\b(disable|stop|turn off|switch off|mute)\s+(the\s+)?(speech|voice|talking)\b/, /\b(speech|voice)\s+off\b/, /\bbe quiet\b/],
      help: 'Stop the monkey speaking out loud',
      example: 'disable speech',
      priority: 31,
      instant: true,
      run: function* (g) {
        setSpeech(false);
        g.log('Speech off', 'sys');
      },
    });

    try {
      if (localStorage.getItem(KEY) === '1' && G.speech.supported) G.speech.on = true;
    } catch (e) {}

    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const box = document.getElementById('cmd');
    const input = document.getElementById('prompt');
    if (!box || !input) return;
    const btn = document.createElement('button');
    btn.id = 'mic';
    btn.type = 'button';
    btn.textContent = 'HOLD SPACE';
    btn.title = 'Hold the space bar (or hold this button) and speak. Release to run the command.';
    btn.style.cssText = "font: inherit; font-size: 10px; background: #3b2a5c; color: #ffd93a; border: 0; border-left: 3px solid #0a0713; padding: 0 12px; cursor: pointer; user-select: none;";
    box.appendChild(btn);

    let rec = null;
    let spaceHeld = false;

    const setUi = () => {
      const on = !!rec;
      btn.textContent = on ? 'LISTENING' : 'HOLD SPACE';
      btn.style.background = on ? '#a8323a' : '#3b2a5c';
      input.placeholder = on ? 'listening... release to send' : 'tell the monkey what to do...';
    };

    const submit = () => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    };

    const messages = {
      'no-speech': 'No speech heard. Hold space and speak right away.',
      'audio-capture': 'No microphone found.',
      network: 'Speech service not reachable. Check the internet connection.',
      'not-allowed': 'Microphone access was blocked. Allow it for this page.',
      'service-not-allowed': 'Microphone access was blocked. Allow it for this page.',
    };

    const start = () => {
      if (rec) return;
      if (!Rec) {
        G.log('Voice input is not supported in this browser. Try Chrome or Edge.', 'sys');
        return;
      }
      if (synth) synth.cancel();
      const r = new Rec();
      rec = r;
      r.lang = 'en-US';
      r.continuous = true;
      r.interimResults = true;
      r.onresult = (e) => {
        let text = '';
        for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
        input.value = G.vocab ? G.vocab.normalize(text) : text.trim();
      };
      r.onerror = (e) => {
        if (messages[e.error]) G.log(messages[e.error], 'sys');
      };
      r.onend = () => {
        if (rec === r) rec = null;
        setUi();
        if (input.value.trim()) submit();
      };
      try {
        r.start();
      } catch (e) {
        rec = null;
      }
      setUi();
    };

    const release = () => {
      if (!rec) return;
      try {
        rec.stop();
      } catch (e) {}
    };

    const canTakeSpace = (e) => {
      const t = e.target;
      if (t === input) return input.value === '';
      return !(t && /^(TEXTAREA|SELECT)$/.test(t.tagName)) && !(t && t.isContentEditable);
    };

    window.addEventListener(
      'keydown',
      (e) => {
        if (e.code !== 'Space') return;
        if (spaceHeld) {
          e.preventDefault();
          return;
        }
        if (e.repeat || !canTakeSpace(e)) return;
        e.preventDefault();
        spaceHeld = true;
        start();
      },
      true
    );

    window.addEventListener(
      'keyup',
      (e) => {
        if (e.code !== 'Space' || !spaceHeld) return;
        e.preventDefault();
        spaceHeld = false;
        release();
      },
      true
    );

    window.addEventListener('blur', () => {
      spaceHeld = false;
      release();
    });

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      start();
    });
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointerleave', release);

    G.speech.listening = () => !!rec;
  },
});
