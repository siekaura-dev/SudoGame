(function (root) {
  const FILLER = /^(?:(?:hey|hi|ok|okay|hello)\s+)?(?:(?:monkey|banash)[,!.]?\s+)?(?:(?:can you|could you|will you|please|now)\s+)*/;

  const SOUNDS_LIKE = [
    [/\b(?:some ?assault|summer ?s[ao]ult|somersaults|somer salt|summersault|some salt)\b/g, 'somersault'],
    [/\b(?:climate|climbed|clime|climbing)\b/g, 'climb'],
    [/\b(?:client|clam) (?:the )?tree\b/g, 'climb the tree'],
    [/\b(?:climb|come) down\b/g, 'climb down'],
    [/\bthe three\b/g, 'the tree'],
    [/\b(?:bananas|banana's)\b/g, 'banana'],
    [/\b(?:jumped|jumping|jumps)\b/g, 'jump'],
    [/\b(?:dancing|danced|dances)\b/g, 'dance'],
    [/\b(?:waving|waived|waive)\b/g, 'wave'],
    [/\b(?:swimming|swam|swims)\b/g, 'swim'],
    [/\b(?:diving|dived|dove)\b/g, 'dive'],
    [/\b(?:the lake|the leak|the lick|the late)\b/g, 'the lake'],
    [/\b(?:vain|vane|vines)\b/g, 'vine'],
    [/\b(?:snack|snakes)\b/g, 'snake'],
    [/\b(?:puddle|poodles|paddles)\b/g, 'puddles'],
    [/\b(?:flies|fly's|flys)\b/g, 'flies'],
    [/\b(?:sun rise)\b/g, 'sunrise'],
    [/\b(?:sun set)\b/g, 'sunset'],
    [/\b(?:a sleep|asleep)\b/g, 'sleep'],
    [/\b(?:tale)\b/g, 'tail'],
    [/\b(?:through|threw)\b/g, 'throw'],
    [/\b(?:and than|and them|end then)\b/g, 'and then'],
  ];

  function fixTranscript(text) {
    let t = String(text || '').toLowerCase().trim();
    t = t.replace(/[?!]+$/g, '').replace(/\s+/g, ' ');
    t = t.replace(FILLER, '');
    for (const [re, to] of SOUNDS_LIKE) t = t.replace(re, to);
    return t.trim();
  }

  const api = { fixTranscript };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VoiceFix = api;
})(typeof window !== 'undefined' ? window : this);
