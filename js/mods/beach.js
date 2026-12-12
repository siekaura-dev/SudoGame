Game.mod({
  id: 'beach',
  name: 'Beach',
  init(G) {
    const m = G.monkey;
    const rr = G.rand;

    function foam(x, n) {
      const cols = ['#ffffff', '#e8f8fc', '#bfe9f6'];
      for (let i = 0; i < n; i++) {
        G.fx.emit({ x: x + rr(-6, 6), y: 124, vx: rr(-30, 30), vy: -rr(35, 75), g: 190, life: 0.55, c: cols[i % 3], s: 1 });
      }
    }

    function* hop(g) {
      m.pose = 'crouch';
      yield* g.tween(0.07, (u) => {
        m.squash = 0.25 * u;
      });
      m.pose = 'jump';
      const y0 = m.y;
      yield* g.tween(0.4, (u) => {
        m.y = y0 - 14 * 4 * u * (1 - u);
        m.squash = -0.1 * (1 - Math.min(1, u * 4));
      });
      m.y = y0;
      m.squash = 0;
      foam(m.x, 12);
      g.shake(0.08, 0.5);
      if (g.audio) g.audio.play('plop');
      m.pose = 'crouch';
      yield* g.tween(0.1, (u) => {
        m.squash = 0.3 * (1 - u);
      });
      m.squash = 0;
    }

    G.command({
      id: 'beach',
      aliases: [/\b(go|walk|run|head|explore)\b.*\b(beach|shore|seaside|ocean|sea)\b/, /\bbehind (the )?trees\b/, /\b(beach|seaside)\b/],
      help: 'Walk through the trees to the beach',
      example: 'go to the beach',
      priority: 7,
      run: function* (g) {
        if (m.loc === 'beach') {
          g.say('Already here!');
          return;
        }
        yield* g.moves.toBeach();
        g.say('Ooh! Ocean!');
      },
    });

    G.command({
      id: 'leave-beach',
      aliases: [/\b(leave|exit)\b.*\b(beach|shore)\b/, /\bback to (the )?(jungle|path|trees?)\b/, /\bgo back\b/, /\bcome back\b/],
      help: 'Walk back to the jungle path',
      example: 'go back to the jungle',
      priority: 12,
      run: function* (g) {
        if (m.loc !== 'beach') {
          g.say('I am here.');
          return;
        }
        yield* g.moves.fromBeach();
      },
    });

    G.command({
      id: 'waves',
      aliases: [/\b(play|splash|jump|dance|run|swim|paddle|surf)\b.*\b(waves?|sea|ocean|surf|shore|water)\b/, /\bswim\b/],
      help: 'Play in the waves at the beach',
      example: 'play in the waves',
      priority: 11,
      run: function* (g) {
        yield* g.moves.toBeach();
        g.say('Splash time!');
        const pose = g.poses.run ? 'run' : 'walk';
        for (let k = 0; k < 2; k++) {
          yield* g.moveTo(rr(G.BEACH.minX + 6, G.BEACH.maxX - 6), m.y, 60, pose);
          for (let i = 0; i < 2; i++) yield* hop(g);
        }
        g.say('Eek eek! Cold!');
        yield* g.wait(1.2, 'idle');
      },
    });
  },
});
