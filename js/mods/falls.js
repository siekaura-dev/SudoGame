// The waterfall scene: stepping stones, a shower under the falls, a cave behind the water, a cliff dive, a rock slide,
// a rainbow, fishing, a treasure chest and an echo. Every command walks to the waterfall first if the monkey is elsewhere.
// Off the bank the monkey stands with loc 'tree', so no ground shadow is drawn and m.y is exactly where the feet are.
Game.mod({
  id: 'falls',
  name: 'Waterfall',
  init(G) {
    const m = G.monkey;
    const rr = G.rand;
    const S = G.scenes.falls;
    const GEO = S.geo;
    const TAU = Math.PI * 2;
    const WATER_Y = GEO.WATER_Y;
    const BANK_EDGE = 88;
    const STEPS = [[100, 126], [107, 121], [113, 118], [120, 116]];
    const STONES = GEO.STONES;
    const ROCK = GEO.ROCK;
    const SHELF = GEO.SHELF;
    const PILLAR = GEO.PILLAR;
    const SLAB = GEO.SLAB;
    const CHEST = GEO.CHEST;

    const lift = () => {
      if (m.loc !== 'tree') {
        m.loc = 'tree';
        m.y += 4;
      }
    };
    const land = () => {
      if (m.loc === 'tree') {
        m.loc = 'ground';
        m.y -= 4;
      }
    };

    function splash(x, y, n) {
      const cols = ['#e8f8ff', '#ffffff', '#9bdaee'];
      for (let i = 0; i < n; i++) G.fx.emit({ x: x + rr(-7, 7), y, vx: rr(-45, 45), vy: -rr(50, 110), g: 220, life: 0.7, c: cols[i % 3], s: 1 });
    }
    function bubbles(x, n) {
      for (let k = 0; k < n; k++) G.fx.emit({ x: x + rr(-6, 6), y: G.GROUND - 2, vx: rr(-6, 6), vy: -rr(12, 30), g: -4, life: 0.9, c: '#e8f8ff', s: 1 });
    }

    G.on('update', () => {
      if (G.scene !== 'falls') return;
      const near = Math.abs(m.x - GEO.WFX) < 22;
      S.behindTarget = near && (m.y < 120 || S.showering) ? 1 : 0;
    });

    function* hop(g, x, y, h) {
      const x0 = m.x;
      const y0 = m.y;
      if (Math.abs(x - x0) > 0.5) m.facing = x > x0 ? 1 : -1;
      m.pose = 'crouch';
      yield* g.tween(0.1, (u) => {
        m.squash = 0.25 * u;
      });
      m.pose = 'jump';
      if (g.audio) g.audio.play('jump');
      const dur = 0.32 + Math.hypot(x - x0, y - y0) * 0.007;
      yield* g.tween(dur, (u) => {
        m.x = x0 + (x - x0) * u;
        m.y = y0 + (y - y0) * u - (h === undefined ? 9 : h) * 4 * u * (1 - u);
        m.squash = -0.1 * (1 - Math.min(1, u * 4));
      });
      m.x = x;
      m.y = y;
      m.squash = 0;
      if (g.audio) g.audio.play('land');
      m.pose = 'idle';
      if (y > 130) S.ring(x, y + 4);
    }

    function* arrive(g) {
      if (g.scene !== 'falls') yield* g.moves.goScene('falls');
      if (m.loc === 'water') yield* g.moves.leaveWater();
      yield* g.moves.toGround();
    }

    function* toShelf(g) {
      yield* g.walkTo(BANK_EDGE);
      m.facing = 1;
      yield* g.moveTo(95, 134, 36, 'walk');
      lift();
      for (const [x, y] of STEPS) yield* hop(g, x, y, 6);
    }
    function* fromShelf(g) {
      for (let i = STEPS.length - 2; i >= 0; i--) yield* hop(g, STEPS[i][0], STEPS[i][1], 6);
      yield* hop(g, 94, 138, 6);
      land();
      yield* g.moveTo(BANK_EDGE, g.GROUND, 36, 'walk');
      m.y = g.GROUND;
      m.pose = 'idle';
    }
    function* along(g, x, speed) {
      yield* g.moveTo(x, SHELF, speed || 36, 'walk');
    }

    function* hopOut(g, n) {
      yield* g.walkTo(BANK_EDGE);
      m.facing = 1;
      lift();
      for (let i = 0; i < n; i++) {
        if (i < STONES.length) yield* hop(g, STONES[i][0], STONES[i][1], 8);
        else yield* hop(g, ROCK.x, ROCK.y, 8);
      }
    }
    function* hopBack(g, from) {
      for (let i = Math.min(from, STONES.length) - 1; i >= 0; i--) yield* hop(g, STONES[i][0], STONES[i][1], 8);
      yield* hop(g, BANK_EDGE + 2, 154, 8);
      land();
      m.x = BANK_EDGE + 2;
      m.y = g.GROUND;
      m.pose = 'idle';
    }

    function* plunge(g, depth) {
      m.loc = 'water';
      m.squash = 0;
      m.rot = 0;
      m.y = WATER_Y;
      splash(m.x, g.GROUND - 2, 24);
      g.shake(0.2, 1);
      if (g.audio) g.audio.play('plop');
      m.pose = 'swim';
      if (depth) {
        const y1 = m.y;
        yield* g.tween(0.5, (u) => {
          m.y = y1 + depth * u;
        });
        bubbles(m.x, 8);
        yield* g.wait(0.8, 'swim');
        yield* g.tween(0.5, (u) => {
          m.y = y1 + depth * (1 - u);
        });
        splash(m.x, g.GROUND - 2, 8);
      }
    }
    function* swimOut(g) {
      yield* g.moves.leaveWater();
      m.pose = 'idle';
    }

    G.command({
      id: 'go-falls',
      aliases: [/\b(waterfalls?|falls)\b/],
      help: 'Walk to the big waterfall (changes the scene)',
      example: 'go to the waterfall',
      priority: 16,
      run: function* (g) {
        if (g.scene === 'falls') {
          g.say('Look at all that water!');
          return;
        }
        yield* g.moves.goScene('falls');
        g.say('Wow! Huge waterfall!');
      },
    });

    G.command({
      id: 'stones',
      aliases: [/\bstepping\b/, /\bcross\b/, /\bhop\b.*\bstones?\b/],
      help: 'Hop across the stepping stones to the rock under the falls and back',
      example: 'cross the stepping stones',
      priority: 17,
      run: function* (g) {
        yield* arrive(g);
        const n = STONES.length;
        const slipAt = Math.random() < 0.3 ? 3 : -1;
        yield* g.walkTo(BANK_EDGE);
        m.facing = 1;
        lift();
        for (let i = 0; i <= n; i++) {
          if (i === slipAt) {
            const sx = STONES[i][0];
            const sy = STONES[i][1];
            yield* hop(g, sx, sy, 8);
            m.pose = 'scared';
            g.say('Whoa!');
            const x0 = m.x;
            yield* g.tween(0.6, (u) => {
              m.rot = Math.sin(u * 22) * 0.35 * (1 - u * 0.4);
              m.x = x0 + 4 * u;
            });
            m.rot = 0;
            yield* g.tween(0.35, (u) => {
              m.y = sy + (WATER_Y - sy) * u * u;
              m.x += 0.3;
            });
            yield* plunge(g, 0);
            g.say('Eek! Slippery!');
            yield* g.wait(0.4, 'swim');
            yield* swimOut(g);
            yield* g.wait(0.8, 'idle');
            return;
          }
          if (i < n) yield* hop(g, STONES[i][0], STONES[i][1], 8);
          else yield* hop(g, ROCK.x, ROCK.y, 8);
        }
        g.say('Ook! So loud!');
        yield* g.wait(1.2, 'wave');
        yield* hopBack(g, n);
        yield* g.wait(0.6, 'idle');
      },
    });

    G.command({
      id: 'shower',
      aliases: [/\bshower\b/, /\bstand under\b/, /\bwash\b/],
      help: 'Stand under the waterfall and shake off afterwards',
      example: 'take a shower under the waterfall',
      priority: 18,
      run: function* (g) {
        yield* arrive(g);
        yield* hopOut(g, STONES.length + 1);
        m.facing = -1;
        S.showering = true;
        if (g.audio) g.audio.play('whoosh');
        g.say('Cold! Cold!');
        m.pose = 'dance';
        yield* g.tween(2.6, (u) => {
          if (Math.random() < 0.6) G.fx.emit({ x: m.x + rr(-9, 9), y: m.y - 30 + rr(-6, 6), vx: rr(-14, 14), vy: rr(10, 40), g: 140, life: 0.6, c: '#e8f8ff', s: 1 });
        });
        S.showering = false;
        m.pose = 'idle';
        g.say('Brrr!');
        yield* g.tween(0.9, (u) => {
          m.rot = Math.sin(u * 40) * 0.16 * (1 - u);
          m.squash = Math.sin(u * 40) * 0.06;
          if (Math.random() < 0.8) G.fx.emit({ x: m.x + rr(-6, 6), y: m.y - 20 + rr(-8, 8), vx: rr(-60, 60), vy: -rr(5, 40), g: 160, life: 0.5, c: '#ffffff', s: 1 });
        });
        m.rot = 0;
        m.squash = 0;
        yield* g.wait(0.4, 'idle');
        yield* hopBack(g, STONES.length);
      },
    });

    G.command({
      id: 'behind',
      aliases: [/\bbehind\b.*\b(waterfalls?|falls|water|curtain)\b/, /\bcave\b/, /\bthrough the (waterfalls?|falls)\b/],
      help: 'Climb up and walk behind the waterfall into the cave',
      example: 'go behind the waterfall',
      priority: 19,
      run: function* (g) {
        yield* arrive(g);
        yield* toShelf(g);
        g.say('A secret path!');
        yield* along(g, GEO.WFX - 24);
        m.facing = 1;
        yield* along(g, GEO.WFX + 28, 32);
        g.say('Behind the waterfall!');
        yield* g.wait(1.0, 'wave');
        m.facing = -1;
        yield* along(g, GEO.WFX - 18, 30);
        yield* g.wait(0.6, 'idle');
        m.facing = 1;
        yield* along(g, GEO.WFX - 24, 36);
        yield* along(g, STEPS[3][0], 38);
        yield* fromShelf(g);
        yield* g.wait(0.5, 'idle');
      },
    });

    G.command({
      id: 'treasure',
      aliases: [/\b(treasure|chest|gems?|jewels?)\b/],
      help: 'Open the treasure chest in the cave and eat the golden banana',
      example: 'look for treasure',
      priority: 19,
      run: function* (g) {
        yield* arrive(g);
        yield* toShelf(g);
        g.say('Is there treasure?');
        yield* along(g, GEO.WFX - 24);
        yield* along(g, CHEST.x - 14, 32);
        m.facing = 1;
        yield* g.wait(0.5, 'crouch');
        if (g.audio) g.audio.play('blip');
        yield* g.tween(0.9, (u) => {
          S.chest.open = u;
          if (Math.random() < 0.5) g.fx.sparkle(CHEST.x + rr(-6, 6), CHEST.y - 10 - rr(0, 8), '#fff2a0');
        });
        g.say('Treasure!');
        yield* g.wait(0.9, 'cheer');
        m.pose = 'eat';
        let n = 0;
        yield* g.tween(3.2, (u) => {
          if (u > n / 5 && n < 5) {
            n++;
            if (g.audio) g.audio.play('crunch');
          }
        });
        g.say('Golden banana! Yum!');
        yield* g.wait(0.6, 'idle');
        yield* g.tween(0.6, (u) => {
          S.chest.open = 1 - u;
        });
        S.chest.open = 0;
        m.facing = -1;
        yield* along(g, GEO.WFX - 24, 36);
        yield* along(g, STEPS[3][0], 38);
        yield* fromShelf(g);
      },
    });

    G.command({
      id: 'echo',
      aliases: [/\becho\b/, /\b(shout|yell|holler)\b/],
      help: 'Shout in the cave and listen to the echo',
      example: 'shout in the cave',
      priority: 20,
      run: function* (g) {
        yield* arrive(g);
        yield* toShelf(g);
        yield* along(g, GEO.WFX - 24);
        yield* along(g, GEO.WFX + 24, 32);
        m.facing = 1;
        yield* g.wait(0.5, 'idle');
        g.say('Ooo-ook!', 1.6);
        m.pose = 'cheer';
        S.echo.push({ x: m.x + 9, y: m.y - 26, dir: 1, r0: 3, span: 20, life: 0.9, t: 0 });
        yield* g.wait(1.0, 'cheer');
        S.echo.push({ x: GEO.CAVE.x1 - 2, y: m.y - 24, dir: -1, r0: 3, span: 18, life: 0.9, t: 0 });
        g.say('...ook!', 1.2);
        m.pose = 'watch';
        yield* g.wait(1.1, 'watch');
        S.echo.push({ x: GEO.CAVE.x1 - 2, y: m.y - 24, dir: -1, r0: 3, span: 12, life: 0.9, t: 0 });
        g.say('...ook...', 1.2);
        yield* g.wait(1.3, 'watch');
        g.say('Ha! It answers!');
        yield* g.wait(0.8, 'wave');
        m.facing = -1;
        yield* along(g, GEO.WFX - 24, 36);
        yield* along(g, STEPS[3][0], 38);
        yield* fromShelf(g);
      },
    });

    G.command({
      id: 'cliff-dive',
      aliases: [/\bcliff\b/, /\b(dive|jump|leap)\b.*\b(waterfalls?|falls|pool)\b/],
      help: 'Climb the rock above the cave and dive into the pool',
      example: 'dive off the cliff',
      priority: 18,
      run: function* (g) {
        yield* arrive(g);
        yield* toShelf(g);
        yield* along(g, PILLAR.edge + 9);
        m.facing = -1;
        g.say('Up we go!');
        G.wallEdge = PILLAR.edge;
        yield* g.moveTo(PILLAR.edge + 9, PILLAR.top + 9, 22, 'climb');
        G.wallEdge = null;
        m.pose = 'jump';
        const x0 = m.x;
        const y0 = m.y;
        yield* g.tween(0.35, (u) => {
          m.x = x0 + (PILLAR.edge - 10 - x0) * u;
          m.y = y0 + (PILLAR.top - y0) * u - 6 * 4 * u * (1 - u);
        });
        m.x = PILLAR.edge - 10;
        m.y = PILLAR.top;
        m.facing = 1;
        g.say('Eeek! So high!');
        yield* g.wait(0.9, 'scared');
        yield* g.wait(0.5, 'crouch');
        m.pose = 'flip';
        const dx0 = m.x;
        const dy0 = m.y;
        const dx1 = 168;
        yield* g.tween(1.35, (u) => {
          m.x = dx0 + (dx1 - dx0) * u;
          m.y = dy0 - 18 * 4 * u * (1 - u) + (WATER_Y - dy0) * u * u;
          m.rot = TAU * 1.5 * u;
          if (Math.random() < 0.5) g.fx.sparkle(m.x, m.y - 12, '#ffffff');
        });
        m.rot = 0;
        splash(m.x, g.GROUND - 2, 30);
        yield* plunge(g, 26);
        g.say('Ook ook! Again?');
        yield* swimOut(g);
        yield* g.wait(0.8, 'idle');
      },
    });

    G.command({
      id: 'slide',
      aliases: [/\bslide\b/, /\bwater ?slide\b/],
      help: 'Climb the wet rock slab and slide down into the pool',
      example: 'slide down the rocks',
      priority: 18,
      run: function* (g) {
        yield* arrive(g);
        yield* toShelf(g);
        const dx = SLAB.bx - SLAB.ax;
        const dy = SLAB.by - SLAB.ay;
        const yShelf = SHELF;
        const xAt = (y) => SLAB.ax + dx * ((y - SLAB.ay) / dy);
        yield* along(g, xAt(yShelf) + 3);
        m.facing = 1;
        g.say('A water slide!');
        yield* g.moveTo(xAt(SLAB.ay + 6) + 3, SLAB.ay + 6, 24, 'walk');
        m.facing = -1;
        yield* g.wait(0.5, 'crouch');
        if (g.audio) g.audio.play('whoosh');
        m.pose = 'crouch';
        const sx = m.x;
        const sy = m.y;
        const ex = SLAB.bx + 2;
        const ey = SLAB.by - 4;
        yield* g.tween(1.3, (u) => {
          const e = Math.pow(u, 1.7);
          m.x = sx + (ex - sx) * e;
          m.y = sy + (ey - sy) * e;
          m.rot = 0.55;
          if (Math.random() < 0.5) g.fx.emit({ x: m.x + 3, y: m.y, vx: rr(-10, 10), vy: -rr(5, 25), g: 120, life: 0.4, c: '#ffffff', s: 1 });
        });
        m.rot = 0;
        const px = m.x;
        const py = m.y;
        yield* g.tween(0.4, (u) => {
          m.x = px - 8 * u;
          m.y = py - 10 * 4 * u * (1 - u) + (WATER_Y - py) * u * u;
        });
        yield* plunge(g, 0);
        g.say('Wheee!');
        yield* g.wait(0.4, 'swim');
        yield* swimOut(g);
        yield* g.wait(0.6, 'idle');
      },
    });

    G.command({
      id: 'rainbow',
      aliases: [/\brainbow\b/],
      help: 'Chase the rainbow in the mist (daytime only)',
      example: 'chase the rainbow',
      priority: 18,
      run: function* (g) {
        yield* arrive(g);
        if (g.light.daylight < 0.5) {
          g.say('No rainbow in the dark.');
          return;
        }
        yield* hopOut(g, 2);
        m.facing = 1;
        g.say('Ooh! A rainbow!');
        yield* g.wait(1.0, 'reach');
        m.pose = 'reach';
        const x0 = m.x;
        const y0 = m.y;
        yield* g.tween(0.7, (u) => {
          m.x = x0 + 11 * u;
          m.y = y0 - 9 * 4 * u * (1 - u) + (WATER_Y - y0) * u * u;
          if (Math.random() < 0.6) g.fx.sparkle(m.x + 6, m.y - 20, ['#ff9a9a', '#ffe45c', '#9ad8ff'][Math.floor(Math.random() * 3)]);
        });
        yield* plunge(g, 0);
        g.say('Ook? Gone!');
        yield* g.wait(0.5, 'swim');
        yield* swimOut(g);
        yield* g.wait(0.6, 'idle');
      },
    });

    G.command({
      id: 'fish',
      aliases: [/\bfish(ing)?\b/],
      help: 'Stand on a stone and try to catch a fish',
      example: 'go fishing',
      priority: 18,
      run: function* (g) {
        yield* arrive(g);
        yield* hopOut(g, 3);
        m.facing = 1;
        yield* g.wait(0.4, 'crouch');
        g.say('Come here, fishy...');
        S.ring(m.x + 16, m.y + 8);
        yield* g.wait(1.0, 'crouch');
        const fx = m.x + 20;
        const fy = m.y + 10;
        const f = (S.fish = { show: true, x: fx, y: fy, rot: 0, dir: 1 });
        S.ring(fx, fy);
        yield* g.tween(0.8, (u) => {
          f.x = fx + u * 12;
          f.y = fy - Math.sin(u * Math.PI) * 15;
          f.rot = u < 0.5 ? -0.6 : 0.6;
          if (u > 0.55 && m.pose !== 'reach') m.pose = 'reach';
        });
        const caught = Math.random() < 0.6;
        const x0 = m.x;
        const y0 = m.y;
        if (caught) {
          m.pose = 'jump';
          yield* g.tween(0.3, (u) => {
            m.x = x0 + 3 * u;
            f.x = m.x + 8 + 4 * u;
            f.y = m.y - 8 - 6 * u;
            f.rot = -0.3;
          });
          g.say('Got one!');
          if (g.audio) g.audio.play('jump');
          m.pose = 'cheer';
          yield* g.tween(1.3, (u) => {
            f.x = m.x + 7;
            f.y = m.y - 25 + Math.sin(u * 20) * 0.8;
            f.rot = Math.sin(u * 24) * 0.4;
          });
          g.say('Bye bye, fishy!');
          m.pose = 'throw';
          const fx0 = f.x;
          const fy0 = f.y;
          yield* g.tween(0.7, (u) => {
            f.x = fx0 + 22 * u;
            f.y = fy0 - 12 * 4 * u * (1 - u) + (m.y + 9 - fy0) * u * u;
            f.rot = u * 5;
          });
          S.ring(f.x, m.y + 9);
          splash(f.x, m.y + 8, 8);
          if (g.audio) g.audio.play('plop');
          f.show = false;
        } else {
          m.pose = 'jump';
          yield* g.tween(0.35, (u) => {
            m.x = x0 + 4 * u;
            m.y = y0 - 5 * 4 * u * (1 - u);
            f.x += 1.2;
            f.y += 2.4;
          });
          S.ring(f.x, f.y);
          f.show = false;
          m.pose = 'scared';
          g.say('Aww! It got away!');
          yield* g.wait(0.9, 'scared');
          yield* g.tween(0.25, (u) => {
            m.x = x0 + 4 * (1 - u);
          });
        }
        S.fish = null;
        m.y = y0;
        yield* g.wait(0.6, 'idle');
        yield* hopBack(g, 2);
      },
    });
  },
});
