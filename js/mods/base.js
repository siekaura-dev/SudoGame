Game.mod({
  id: 'base',
  name: 'Jungle Basics',
  init(G) {
    const m = G.monkey;

    G.command({
      id: 'help',
      aliases: [/\bhelp\b/, /\bcommands\b/, /^\?$/],
      help: 'List what the monkey understands',
      example: 'help',
      instant: true,
      priority: 50,
      run: function* (g) {
        g.log('Commands (chain with "and" / "then"):', 'sys');
        for (const c of g.commands) g.log('  ' + (c.example || c.id) + '  - ' + c.help, 'sys');
      },
    });

    G.command({
      id: 'stop',
      aliases: [/\b(stop|stay|freeze|sit|chill)\b/],
      help: 'Clear queued commands and stay put for a bit',
      example: 'stop',
      clearQueue: true,
      run: function* (g) {
        g.say('Ook.');
        yield* g.wait(4, m.loc === 'hang' ? 'hang' : 'idle');
      },
    });

    G.command({
      id: 'walk',
      aliases: [/\b(walk|run|go|move)\s+(left|right)\b/],
      help: 'Walk left or right',
      example: 'walk left',
      run: function* (g, a) {
        yield* g.moves.toFloor();
        const dir = a.match[2] === 'left' ? -1 : 1;
        yield* g.walkTo(m.x + dir * 70, 55);
      },
    });

    G.command({
      id: 'climb',
      aliases: [/\bclimb\b/, /\bgo up\b/, /\bscale\b/],
      help: 'Climb up the tree',
      example: 'climb the tree',
      run: function* (g) {
        yield* g.moves.toTree();
        g.say('Ook ook!');
      },
    });

    G.command({
      id: 'descend',
      aliases: [/\b(climb|come|get|go)\s+(down|off)\b/, /\bdescend\b/],
      help: 'Climb back down to the ground',
      example: 'climb down',
      priority: 10,
      run: function* (g) {
        yield* g.moves.toGround();
      },
    });

    G.command({
      id: 'somersault',
      aliases: [/s[ou]m+er?sault/, /\bflip\b/, /\btumble\b/, /\bbackflip\b/],
      help: 'Do a somersault',
      example: 'do a somersault',
      run: function* (g) {
        if (m.loc === 'hang') yield* g.moves.drop();
        g.say('Wheee!');
        yield* g.jump({ height: 28, dist: m.loc === 'ground' || m.loc === 'beach' ? 30 : 0, sec: 0.9, spin: 1, pose: 'flip' });
        yield* g.wait(0.3, 'idle');
      },
    });

    G.command({
      id: 'hang',
      aliases: [/\bhang\b/, /\btail\b/, /\bdangle\b/],
      help: 'Hang upside down from the branch by its tail',
      example: 'hang from your tail',
      run: function* (g) {
        const T = g.TREE;
        yield* g.moves.toTree();
        if (m.loc === 'hang') return;
        yield* g.moveTo(T.hangX, T.branchY, 30, 'walk');
        m.facing = 1;
        m.pose = 'reach';
        yield* g.tween(0.25, (u) => {
          m.y = T.branchY + (T.hangY - T.branchY) * u;
        });
        m.loc = 'hang';
        if (g.audio) g.audio.play('grab');
        g.say('Eek eek!');
      },
    });

    G.command({
      id: 'drop',
      aliases: [/\bdrop\b/, /\blet go\b/, /\bunhang\b/],
      help: 'Let go of the branch',
      example: 'let go',
      run: function* (g) {
        yield* g.moves.drop();
      },
    });
  },
});
