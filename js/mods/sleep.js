Game.mod({
  id: 'sleep',
  name: 'Sleep',
  init(G) {
    const m = G.monkey;
    G.sleeping = false;
    G.forceSleep = false;
    G.napAt = 0;
    const zs = [];

    if (G.audio) {
      G.audio.define('yawn', ({ tone }) => {
        tone('sawtooth', 320, 170, 0.8, 0.05);
        tone('triangle', 300, 160, 0.8, 0.08);
      });
      G.audio.define('snore', ({ tone, noise }) => {
        noise(0.5, 0.05, 'lowpass', 300, 150);
        tone('sine', 110, 80, 0.45, 0.03);
      });
    }

    G.pose('sleep', () => ({ eyesClosed: true, hy: 8, legF: [3, -1], legB: [-2, -1], armF: [-2, 4, 0], armB: [-3, 4, 0] }));
    G.pose('yawn', () => ({ hy: -2, armF: [3, 2, 1], armB: [-2, 2, 1], legF: [2, 0], legB: [-1, 0], mouth: true }));

    G.shouldSleep = () => {
      if (m.loc === 'hang' && !G.forceSleep && G.light.night < 0.6) return false;
      return G.forceSleep || (G.light.night > 0.6 && G.time > G.napAt);
    };

    G.sleepLoop = function* () {
      if (G.TREE) {
        yield* G.moves.toTree();
        m.facing = G.TREE.facing;
      }
      G.sleeping = true;
      let zt = 0.6;
      let sn = 2;
      while (G.forceSleep || G.light.night > 0.35) {
        m.pose = 'sleep';
        m.squash = 0.22 + 0.025 * Math.sin(G.time * 1.5);
        zt -= G.dt;
        sn -= G.dt;
        if (zt <= 0) {
          zt = 1.3;
          zs.push({ x: m.x + 5, y: m.y - 22, t: 0, big: zs.length % 2 === 0 });
        }
        if (sn <= 0) {
          sn = 3.2;
          if (G.audio) G.audio.play('snore');
        }
        yield;
      }
      G.sleeping = false;
      yield* G.wakeUp(true);
    };

    G.wakeUp = function* (natural) {
      G.sleeping = false;
      m.squash = 0;
      m.pose = 'yawn';
      if (G.audio) G.audio.play('yawn');
      G.say(natural ? 'Good morning!' : 'Yaaawn...');
      yield* G.wait(1.2, 'yawn');
      if (!natural) {
        G.forceSleep = false;
        G.napAt = G.time + 45;
      }
    };

    G.on('update', (dt) => {
      for (let i = zs.length - 1; i >= 0; i--) {
        zs[i].t += dt;
        if (zs[i].t > 2.4) zs.splice(i, 1);
      }
    });

    G.on('front', (ctx) => {
      if (!zs.length) return;
      const K = G.K;
      ctx.textBaseline = 'top';
      for (const z of zs) {
        const u = z.t / 2.4;
        if (G.vec) {
          G.vec.sleepZ(ctx, z.x + u * 14 + Math.sin(z.t * 3) * 2, z.y - u * 26, z.big, Math.min(1, (1 - u) * 1.6));
          continue;
        }
        ctx.globalAlpha = Math.min(1, (1 - u) * 1.6);
        ctx.font = (z.big ? 16 : 8) * G.Q + 'px "Press Start 2P", monospace';
        const x = Math.round((z.x + u * 14 + Math.sin(z.t * 3) * 2) * K);
        const y = Math.round((z.y - u * 26) * K);
        ctx.fillStyle = '#140a05';
        ctx.fillText('Z', x + G.Q, y + G.Q);
        ctx.fillStyle = '#e8f0ff';
        ctx.fillText('Z', x, y);
      }
      ctx.globalAlpha = 1;
    });

    G.command({
      id: 'sleep',
      aliases: [/\b(sleep|nap|snooze|bedtime|go to bed|take a nap)\b/],
      help: 'Go to sleep on the branch (it also sleeps by itself at night)',
      example: 'go to sleep',
      priority: 8,
      run: function* (g) {
        g.forceSleep = true;
        g.say('Yaaawn... Zzz');
      },
    });

    G.command({
      id: 'wake',
      aliases: [/\b(wake|wake up|get up|rise and shine)\b/],
      help: 'Wake the monkey up',
      example: 'wake up',
      priority: 9,
      run: function* (g) {
        g.forceSleep = false;
        g.napAt = g.time + 45;
        g.say("Ook! I'm up!");
      },
    });
  },
});
