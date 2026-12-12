Game.mod({
  id: 'extra',
  name: 'Party Tricks',
  init(G) {
    const m = G.monkey;

    G.command({
      id: 'jump',
      aliases: ['jump', 'hop'],
      help: 'Jump up and down',
      example: 'jump',
      run: function* (g) {
        yield* g.moves.toGround();
        for (let i = 0; i < 2; i++) yield* g.jump({ height: 18, dist: 0, sec: 0.5, pose: 'jump' });
      },
    });

    G.command({
      id: 'dance',
      aliases: ['dance', 'boogie'],
      help: 'Dance for a few seconds',
      example: 'dance',
      run: function* (g) {
        yield* g.moves.toGround();
        g.say('Ooh ooh ahh!');
        m.pose = 'dance';
        yield* g.tween(4, () => {
          if (Math.random() < 0.15) g.fx.sparkle(m.x + g.rand(-10, 10), m.y - g.rand(10, 28), '#ff9ad2');
        });
      },
    });

    G.command({
      id: 'wave',
      aliases: ['wave', 'hello', 'hi'],
      help: 'Wave hello',
      example: 'wave',
      run: function* (g) {
        yield* g.moves.toGround();
        g.say('Hello!');
        yield* g.wait(2.5, 'wave');
      },
    });

    G.command({
      id: 'banana',
      aliases: ['banana', 'eat', 'snack'],
      help: 'Eat a banana',
      example: 'eat a banana',
      run: function* (g) {
        yield* g.moves.toGround();
        m.pose = 'eat';
        let n = 0;
        yield* g.tween(3.5, (u) => {
          if (u > n / 6 && n < 6) {
            n++;
            if (g.audio) g.audio.play('crunch');
          }
        });
        g.say('Yum!');
      },
    });
  },
});
