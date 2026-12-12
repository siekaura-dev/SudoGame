Game.mod({
  id: 'time',
  name: 'Day & Night',
  init(G) {
    const set = (h, line) => ({
      instant: true,
      run: function* (g) {
        g.setHour(h);
        g.cycle = true;
        g.log('Time: ' + line, 'sys');
      },
    });

    G.command(Object.assign({ id: 'morning', aliases: [/\b(morning|sunrise|dawn)\b/], help: 'Jump to sunrise', example: 'sunrise', priority: 15 }, set(6.3, 'sunrise')));
    G.command(Object.assign({ id: 'noon', aliases: [/\b(noon|midday|daytime|make it day)\b/, /^day$/], help: 'Jump to midday', example: 'make it day', priority: 15 }, set(12, 'midday')));
    G.command(Object.assign({ id: 'sunset', aliases: [/\b(sunset|evening|dusk)\b/], help: 'Jump to sunset', example: 'sunset', priority: 15 }, set(18.3, 'sunset')));
    G.command(Object.assign({ id: 'night', aliases: [/\b(night|midnight|moon)\b/], help: 'Jump to night', example: 'make it night', priority: 15 }, set(23, 'night')));

    G.command({
      id: 'freeze-time',
      aliases: [/\b(freeze|pause|stop)\s+(the\s+)?(time|clock|sun)\b/],
      help: 'Stop the day/night cycle',
      example: 'freeze time',
      priority: 30,
      instant: true,
      run: function* (g) {
        g.cycle = false;
        g.log('Time frozen at ' + g.clockText(), 'sys');
      },
    });

    G.command({
      id: 'resume-time',
      aliases: [/\b(resume|unfreeze|start)\s+(the\s+)?(time|clock|sun)\b/, /\btime flows\b/],
      help: 'Resume the day/night cycle',
      example: 'resume time',
      priority: 30,
      instant: true,
      run: function* (g) {
        g.cycle = true;
        g.log('Time flows again', 'sys');
      },
    });
  },
});
