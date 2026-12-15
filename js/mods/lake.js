Game.mod({
  id: 'lake',
  name: 'Lake',
  init(G) {
    const m = G.monkey;
    const rr = G.rand;
    const WATER_Y = G.GROUND + 7;

    G.pose('swim', () => {
      const f = Math.floor(Math.max(0, G.time) * 4) % 2;
      return { hy: -1, mouth: f === 0, armF: [3, f ? -2 : 4, 1], armB: [-2, f ? 4 : -2, 1], dy: Math.round(Math.sin(G.time * 3)) };
    });

    function splash(x, y, n) {
      const cols = ['#e8f8ff', '#ffffff', '#9bdaee'];
      for (let i = 0; i < n; i++) {
        G.fx.emit({ x: x + rr(-7, 7), y, vx: rr(-45, 45), vy: -rr(50, 110), g: 220, life: 0.7, c: cols[i % 3], s: 1 });
      }
    }

    function* enterWater(g, fromTree) {
      const S = g.scenes[g.scene];
      const sx = S.shoreX;
      if (!fromTree) {
        yield* g.walkTo(sx - 12);
        m.facing = 1;
        m.pose = 'crouch';
        yield* g.tween(0.1, (u) => {
          m.squash = 0.25 * u;
        });
        m.pose = 'jump';
        const x0 = m.x;
        yield* g.tween(0.55, (u) => {
          m.x = x0 + (sx + 16 - x0) * u;
          m.y = g.GROUND - 18 * 4 * u * (1 - u) + (WATER_Y - g.GROUND) * u;
          m.squash = -0.1 * (1 - Math.min(1, u * 4));
        });
      }
      m.loc = 'water';
      m.squash = 0;
      m.y = WATER_Y;
      splash(m.x, g.GROUND - 2, 18);
      g.shake(0.15, 0.8);
      if (g.audio) g.audio.play('plop');
      m.pose = 'swim';
    }

    G.command({
      id: 'go-lake',
      aliases: [/\b(go|walk|head|run|explore)\b.*\b(lake|pond|mountains?)\b/, /\bbehind (the )?trees\b/, /\blake\b/, /\bgo (back|straight|away)\b.*\b(back|behind)\b/],
      help: 'Walk back into the distance to the lake (changes the scene)',
      example: 'go to the lake',
      priority: 7,
      run: function* (g) {
        if (g.scene === 'lake') {
          g.say('We are here!');
          return;
        }
        yield* g.moves.goScene('lake');
        g.say('Ooh! Big lake!');
      },
    });

    G.command({
      id: 'go-jungle',
      aliases: [/\b(back|return|go)\b.*\b(jungle|forest|path|home)\b/, /\bleave the (lake|pond)\b/, /\bgo back\b/, /\bcome back\b/],
      help: 'Walk back to the jungle (changes the scene)',
      example: 'go back to the jungle',
      priority: 12,
      run: function* (g) {
        if (g.scene === 'jungle') {
          g.say('Already here!');
          return;
        }
        yield* g.moves.goScene('jungle');
        g.say('Home!');
      },
    });

    G.command({
      id: 'swim',
      aliases: [/\b(swim|paddle|bathe|splash in the (lake|water|pool))\b/, /\bgo in the (lake|water|pool)\b/, /\bjump in the (lake|water|pool)\b/],
      help: 'Jump into the lake and swim around',
      example: 'swim in the lake',
      priority: 11,
      run: function* (g) {
        if (g.scene !== 'lake' && g.scene !== 'falls') {
          yield* g.moves.toScene('lake');
        }
        yield* g.moves.toGround();
        g.say('Splash!');
        yield* enterWater(g, false);
        const b = g.bounds();
        for (let i = 0; i < 3; i++) {
          yield* g.moveTo(rr(b[0] + 14, b[1] - 8), WATER_Y + rr(-2, 4), 24, 'swim');
          if (i === 1) {
            m.pose = 'swim';
            const y0 = m.y;
            yield* g.tween(0.4, (u) => {
              m.y = y0 + 26 * u;
            });
            for (let k = 0; k < 6; k++) g.fx.emit({ x: m.x + rr(-5, 5), y: g.GROUND - 2, vx: rr(-6, 6), vy: -rr(12, 28), g: -4, life: 0.8, c: '#e8f8ff', s: 1 });
            yield* g.wait(0.7, 'swim');
            yield* g.tween(0.4, (u) => {
              m.y = y0 + 26 * (1 - u);
            });
            splash(m.x, g.GROUND - 2, 8);
          }
        }
        g.say('Ook! Fun!');
        yield* g.moves.leaveWater();
        yield* g.wait(1.0, 'idle');
      },
    });

    G.command({
      id: 'dive',
      aliases: [/\b(dive|jump|leap|cannonball)\b.*\b(tree|branch|from)\b/, /\bdive\b/],
      help: 'Climb the tree and dive from the branch into the lake',
      example: 'dive from the tree',
      priority: 13,
      run: function* (g) {
        if (g.scene !== 'lake') {
          yield* g.moves.toScene('lake');
        }
        const T = g.TREE;
        yield* g.moves.toTree();
        yield* g.moveTo(T.tipX, T.branchY, 26, 'walk');
        m.facing = 1;
        g.say('Eeek!');
        yield* g.wait(0.5, 'crouch');
        m.pose = 'flip';
        const x0 = m.x;
        const y0 = m.y;
        const x1 = g.scenes.lake.shoreX + 30;
        yield* g.tween(1.15, (u) => {
          m.x = x0 + (x1 - x0) * u;
          m.y = y0 - 16 * 4 * u * (1 - u) + (WATER_Y - y0) * u * u;
          m.rot = Math.PI * 2 * 1.5 * u;
          if (Math.random() < 0.5) g.fx.sparkle(m.x, m.y - 12, '#ffffff');
        });
        m.rot = 0;
        m.loc = 'water';
        splash(m.x, g.GROUND - 2, 30);
        splash(m.x, g.GROUND - 2, 14);
        g.shake(0.3, 1.6);
        if (g.audio) g.audio.play('plop');
        yield* enterWater(g, true);
        const y1 = m.y;
        yield* g.tween(0.5, (u) => {
          m.y = y1 + 28 * u;
        });
        for (let k = 0; k < 8; k++) g.fx.emit({ x: m.x + rr(-6, 6), y: g.GROUND - 2, vx: rr(-6, 6), vy: -rr(12, 30), g: -4, life: 0.9, c: '#e8f8ff', s: 1 });
        yield* g.wait(0.9, 'swim');
        yield* g.tween(0.5, (u) => {
          m.y = y1 + 28 * (1 - u);
        });
        splash(m.x, g.GROUND - 2, 10);
        g.say('Ook ook! Again?');
        yield* g.moveTo(m.x - 10, WATER_Y, 22, 'swim');
        yield* g.moves.leaveWater();
        yield* g.wait(1, 'idle');
      },
    });
  },
});
