Game.mod({
  id: 'vocab',
  name: 'Vocabulary',
  init(G) {
    const WORDS = {
      tree: ['three', '3', '3rd', 'free', 'tri', 'tray'],
      'freeze time': ['free time', 'free the time', 'three time', 'fees time'],
      'resume time': ['assume time', 'presume time', 'resume the time'],
      'make it day': [
        'make it today', 'make it to day', 'make it daylight', 'make it day light', 'make it daytime', 'make it day time',
        'make it a day', 'make it the day', 'make it light', 'make it bright', 'make a day', 'make day',
        'today', '2day', '2 day', 'to day', 'daylight', 'day light', 'daytime', 'day time', 'the day', 'a day',
      ],
      'make it night': [
        'make it tonight', 'make it to night', 'make it nite', 'make it knight', 'make it dark', 'make it nighttime',
        'make it night time', 'make a night', 'make night', 'tonight', '2night', '2 night', 'to night', 'nighttime', 'night time', 'nite', 'knight', 'dark',
      ],
      sunrise: ['sun rise', 'sun rice', 'sunrice', 'some rise', 'son rise', 'sonrise', 'sunrize'],
      sunset: ['sun set', 'sun sit', 'sunsit', 'some set', 'son set', 'sonset'],
      rain: ['reign', 'rein', 'wrain', 'brain'],
      rainbow: ['rain bow', 'rain bo', 'rainbo', 'rain bough', 'ray bow'],
      banana: ['bananas', 'bannana', 'banan', 'ba nana', 'bandana', 'bananna'],
      climb: ['clame', 'clime', 'climbed', 'climbing', 'clam', 'claim', 'crime', 'clamp', 'climp'],
      jump: ['chump', 'jumped', 'jumping', 'jum', 'gump'],
      dance: ['dans', 'dunce', 'dancing', 'danced', 'dants'],
      wave: ['weave', 'wage', 'waive', 'wafe'],
      swim: ['swiming', 'swimming', 'swam', 'swum', 'swin', 'slim'],
      swing: ['sing', 'wing', 'swig', 'swinging'],
      sleep: ['sheep', 'sleeping', 'sleepy', 'sleap', 'slape'],
      'wake up': ['weak up', 'week up', 'wait up', 'wick up', 'wake app', 'ache up'],
      dive: ['five', '5', 'drive', 'dove', 'dived', 'diving', 'dyve'],
      hang: ['hand', 'hung', 'hanging', 'hanged'],
      drop: ['dropped', 'dropping', 'drap', 'trop'],
      throw: ['grow', 'threw', 'thrown', 'throwing', 'throe', 'trow'],
      stone: ['stones', 'stoned', 'stoan', 'stown'],
      rock: ['rocks'],
      pebble: ['pebbles', 'pebel'],
      snake: ['sneak', 'snaik', 'snayk', 'snaked'],
      alligator: ['aligator', 'alligater', 'allegator', 'alligate', 'elevator', 'alligators'],
      vine: ['wine', 'vain', 'vane'],
      lake: ['lace', 'leak', 'lick', 'lakes'],
      jungle: ['juggle', 'jingle', 'jumble', 'jungel', 'dungle'],
      waterfall: ['water fall', 'water falls', 'water ball', 'water bolt', 'water fault', 'water for all', 'waterfowl', 'water four', 'waterfalls', 'water fell'],
      cave: ['cage', 'gave', 'cafe', 'cape', 'kave', 'caves'],
      treasure: ['pleasure', 'measure', 'treasures', 'tresure', 'trezure', 'treasury'],
      shower: ['tower', 'shaver', 'flower', 'shour', 'showers'],
      cliff: ['clip', 'clef', 'clift', 'cliffs'],
      slide: ['slight', 'side', 'slyde'],
      fish: ['fist', 'fix', 'fits', 'fishes'],
      fishing: ['fixing', 'fishin', 'fission'],
      stop: ['stock', 'shop', 'sop', 'stap', 'stopped', 'stopping'],
      walk: ['work', 'wok', 'wall', 'walked', 'walking', 'wolk'],
      left: ['lift', 'loft', 'laughed', 'lefty', 'lef'],
      right: ['write', 'white', 'ride', 'rite', 'bright', 'wright'],
      somersault: [
        'summer salt', 'somer salt', 'summer sault', 'somer sault', 'sommer sault', 'somersalt', 'summersalt',
        'summersault', 'some a salt', 'summer sold', 'sumer sault', 'sumersault',
      ],
      echo: ['eco', 'ego', 'eko', 'hecko', 'echoes'],
      shout: ['shot', 'south', 'shouting', 'shouted'],
      help: ['halp', 'hep', 'held'],
      enable: ['unable', 'enabled', 'in able'],
      disable: ['disabled', 'dis able', 'this able'],
      speech: ['peach', 'speed', 'speach', 'speeds'],
      flies: ['fries', 'flys', 'flyes', 'flays'],
      butterfly: ['butter fly', 'butter flies', 'batterfly', 'butterflies'],
      puddles: ['poodles', 'poodle', 'paddles', 'puddle', 'pedals', 'muddles'],
      splash: ['splatch', 'flash', 'splat'],
      chase: ['case', 'chess', 'chace'],
      'let go': ['let goat', 'let gold', 'let goal', 'let goes'],
    };

    const RULES = [
      [/\b(go|walk|head|run|swim)\s+(to|in|into|at)\s+(the\s+)?(like|late)\b/g, (m, a, b, c) => a + ' ' + b + ' ' + (c || '') + 'lake'],
      [/\bswing\b(?=.*\b(lake|water|pool|pond)\b)/g, 'swim'],
      [/\bswim\b(?=.*\b(vine|vines|rope)\b)/g, 'swing'],
      [/\bfrom your (tale|tell|towel|tile|toy)\b/g, 'from your tail'],
      [/\b(eight|8|heat|meat|each)\b(?=\s+(a\s+|the\s+|some\s+)?bananas?\b)/g, 'eat'],
      [/\b(enable|disable|mute|start|stop|turn on|turn off)\s+(the\s+)?(choice|boys|voices)\b/g, (m, a, b) => a + ' ' + (b || '') + 'voice'],
      [/\b(mate|maker|mix|may kit|make id|made it)\b(?=\s+(day|night|rain|sunrise|sunset)\b)/g, 'make it'],
      [/\bthe fall\b/g, 'the falls'],
      [/\b(make it )(?:make it )+/g, 'make it '],
    ];

    const CONTEXT = [[/\b(throw|stone|rock|pebble|chuck|toss)\b/, /\bsnack\b/g, 'snake']];

    const heardMap = {};
    const KEYWORDS = new Set();
    let matcher = null;

    const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const rebuild = () => {
      const keys = Object.keys(heardMap).sort((a, b) => b.length - a.length);
      matcher = keys.length ? new RegExp('(?<![a-z])(' + keys.map(escapeRe).join('|') + ')(?![a-z])', 'g') : null;
    };

    const add = (table) => {
      for (const canon of Object.keys(table)) {
        for (const heard of table[canon]) heardMap[heard.toLowerCase()] = canon;
        for (const w of canon.split(/\s+/)) if (w.length >= 5) KEYWORDS.add(w);
      }
      rebuild();
    };

    const rules = RULES.slice();
    const rule = (re, repl) => rules.push([re, repl]);

    let known = null;
    const buildKnown = () => {
      known = new Set();
      for (const c of G.commands) {
        for (const re of c.re) for (const t of re.source.toLowerCase().match(/[a-z]{4,}/g) || []) known.add(t);
        for (const t of (c.example || '').toLowerCase().match(/[a-z]{4,}/g) || []) known.add(t);
      }
    };

    const dist1 = (a, b) => {
      if (Math.abs(a.length - b.length) > 1) return false;
      let i = 0;
      while (i < a.length && i < b.length && a[i] === b[i]) i++;
      if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
      return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
    };

    const fuzzy = (word) => {
      if (word.length < 5 || KEYWORDS.has(word)) return word;
      if (!known) buildKnown();
      if (known.has(word)) return word;
      let hit = null;
      for (const k of KEYWORDS) {
        if (k[0] === word[0] && dist1(word, k)) {
          if (hit && hit !== k) return word;
          hit = k;
        }
      }
      return hit || word;
    };

    const normalize = (input) => {
      let t = String(input || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (!t) return t;
      if (matcher) t = t.replace(matcher, (m) => heardMap[m]);
      for (const [re, repl] of rules) t = t.replace(re, repl);
      for (const [trigger, re, repl] of CONTEXT) if (trigger.test(t)) t = t.replace(re, repl);
      t = t.split(' ').map(fuzzy).join(' ');
      return t.replace(/\s+/g, ' ').trim();
    };

    add(WORDS);
    G.vocab = { add, rule, normalize, words: heardMap };
  },
});
