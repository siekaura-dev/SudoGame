# Monkey Jungle

Open `index.html` in a browser. Type commands, chain them with "and" / "then":

`climb the tree and do a somersault then hang from your tail`

## Adding a mod

Create `js/mods/yourmod.js`, then add a `<script>` tag for it in `index.html` before `js/main.js`.

```js
Game.mod({
  id: 'mymod',
  name: 'My Mod',
  init(G) {
    const m = G.monkey;

    G.pose('cheer', () => ({ armF: [1, -7, 1], armB: [-1, -7, 1] }));

    G.command({
      id: 'cheer',
      aliases: ['cheer', /\bhooray\b/],
      help: 'Cheer',
      example: 'cheer',
      run: function* (g) {
        g.say('Hooray!');
        yield* g.wait(2, 'cheer');
      },
    });
  },
});
```

Command actions are generators: `yield*` any of `g.wait(sec, pose)`, `g.walkTo(x)`, `g.moveTo(x, y, speed, pose)`, `g.jump({height, dist, sec, spin, pose})`, `g.tween(sec, fn)`, `g.moves.toTree()`, `g.moves.toGround()`, `g.moves.drop()`.
Other hooks: `G.on('front' | 'back' | 'update', fn)` for scenery and effects, `G.say(text)`, `G.log(text)`.
Command options: `priority` (higher is matched first), `instant` (runs immediately), `clearQueue`.

## Notes for the 640x360 renderer

Game logic and mods use a 320x180 coordinate space. The renderer scales it by `G.K` (2) to a 640x360 canvas (`G.SW`, `G.SH`), so existing commands need no changes. Hooks registered with `G.on('front', ctx => ...)` receive the 640x360 context and must multiply coordinates by `G.K`.

Poses (`G.pose(name, () => opts)`) work in sprite pixels: `legF`/`legB: [dx, dy]`, `armF`/`armB: [dx, dy, raised]`, `hy` (head offset), `dy` (whole body), `mouth`, `sprites: [[name, x, y]]`. Register art with `G.sprite(name, rows)` using the palette letters in `G.palette`.

Other APIs: `G.setHour(h)`, `G.cycle`, `G.dayLength` (seconds per day), `G.light` (current tint, daylight, night), `G.fx.dust/sparkle/emit`, `G.shake(sec, mag)`, `G.audio.play(name)` and `G.audio.define(name, ({tone, noise}) => ...)` for new sounds.

Commands added by the Day & Night mod: `sunrise`, `make it day`, `sunset`, `make it night`, `freeze time`, `resume time`.

## Shader pass

`js/postfx.js` renders the game canvas through WebGL: bloom (bright pass, two blur levels), then CRT (curvature, scanlines, RGB mask, vignette, slight color fringing and flicker). Tune `G.postfx.threshold`, `G.postfx.bloomAmount`, `G.postfx.crt`, `G.postfx.bloom`. If WebGL is unavailable the game falls back to the plain 2D canvas with the CSS scanline overlay.

## Beach (depth walk)

`js/mods/beach.js` adds a beach behind the trees. The monkey has a `depth` (0 on the path, 1 at the beach) and a new location `beach`. While walking in, `m.y` and `m.depth` change together, and the renderer shrinks the monkey by up to 28%. Helpers: `g.moves.toBeach()`, `g.moves.fromBeach()`, `g.moves.toFloor()` (stay on the beach or path, otherwise climb down). `G.bounds()` gives the walking limits for the current location and `G.floorY()` the current floor line. Commands: `go to the beach`, `go back to the jungle`, `play in the waves`.
