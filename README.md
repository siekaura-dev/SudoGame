# Monkey Jungle

Open `index.html` in a browser. Type commands, chain them with "and" / "then":

`climb the tree and do a somersault then hang from your tail`

## Remote control API

Start the server (Node 18 or later, no packages to install), then open the game from it:

```
node server/server.js
open http://127.0.0.1:8377/
```

Set `PORT` to use another port. The server listens on 127.0.0.1 only, so nothing outside this computer can reach it. The game page in the browser connects to the server and runs what the API sends it, so commands work only while a tab has the game open. Opening `index.html` directly still works; the API is simply off then.

| Call | Body | What it does |
|---|---|---|
| `POST /api/command` | `{"text": "climb the tree and wave"}` | Runs the text as if typed. Replies `{"ok", "matched": [command ids], "unknown": [parts not understood]}`. |
| `POST /api/settings` | any of `{"crt": bool, "bloom": bool, "sfx": bool, "freezeTime": bool, "hour": 0-24}` | Changes settings and updates the on-screen buttons. Replies with all settings. CRT is always off: `crt` is accepted but ignored and always reported as `false`. |
| `GET /api/settings` | | Current settings. |
| `GET /api/state` | | Scene, clock, monkey position, pose and location, whether it is busy or asleep, and settings. |
| `GET /api/commands` | | Every command id with its help text and example, including commands from mods. |

```
curl -s -X POST http://127.0.0.1:8377/api/command -H 'Content-Type: application/json' -d '{"text":"go to the lake"}'
curl -s -X POST http://127.0.0.1:8377/api/settings -H 'Content-Type: application/json' -d '{"crt":false,"hour":18.5}'
curl -s http://127.0.0.1:8377/api/state
```

POST bodies must be JSON with `Content-Type: application/json`. Requests from other websites (a foreign `Origin` or `Host` header) are refused, so a page open in your browser cannot drive the monkey. With no game tab open the API answers 503. If the tab does not answer within 3 seconds it answers 504.

`node server/random-monkey.js` makes the monkey do random things in a loop: it picks a random command, waits until the monkey finishes it, pauses, and repeats until Ctrl+C. Options are environment variables: `API` (default `http://127.0.0.1:8377`), `COUNT` (stop after this many), `MIN_PAUSE` and `MAX_PAUSE` (seconds between commands, default 2 and 6) and `SKIP` (comma-separated command ids to leave out, for example `SKIP=sleep,dance`). Commands that change the time of day (`morning`, `noon`, `sunset`, `night`, `freeze-time`, `resume-time`) and `help` are always left out.

`node server/test.js` starts the server and a headless Chrome running the game, and checks every call. Set `CHROME` if Chrome is not at the default macOS path.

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

`js/postfx.js` renders the game canvas through WebGL: bloom (bright pass, two blur levels). The CRT pass (curvature, scanlines, RGB mask) is still in the shader but always off. Tune `G.postfx.threshold`, `G.postfx.bloomAmount`, `G.postfx.bloom`. If WebGL is unavailable the game falls back to the plain 2D canvas.

The game always uses vector art drawn by code: `js/modern.js` (jungle, rigged monkey, sun, clouds, waterfall) and `js/modern-lake.js` (lake). The snake and vine mods draw vector versions when `G.vec` exists.

## Scenes

The world has separate scenes (`G.scenes`, current one in `G.scene`). Each scene supplies its own pre-drawn layers (`mtn`, `far`, `mid`, `scene`, `fore`), parallax factors, its climbable `tree` (with a `facing` for which side the branch is on), walking `bounds`, and optional draw functions (`drawFar`, `drawMid`, `drawNear`). Exits and entries name the trail spot that connects two scenes.

`g.moves.toScene(id)` walks the monkey up the trail into the distance (shrinking with `m.depth`), zooms and fades, swaps the scene, and walks it forward into the new one at normal size. Commands that need a specific scene call it first.

The lake scene lives in `js/scenes/lake.js` (art) and `js/mods/lake.js` (commands): `go to the lake`, `go back to the jungle`, `swim in the lake`, `dive from the tree`. While swimming the monkey's location is `water`; `g.moves.leaveWater()` brings it back to shore, and `toGround`/`toTree` call it automatically.

`g.moves.goScene(id)` finds the route through the scenes' exits (jungle, lake, waterfall) and calls `toScene` for each step, so `go to the waterfall` from the jungle passes through the lake. A scene can also define `drawOver(ctx)`, which is drawn after the monkey and before the foreground layer.

The waterfall scene lives in `js/modern-falls.js` (art, animated water, the see-through curtain) and `js/mods/falls.js` (commands). It is reached from the lake by the new path at the left. Every command below walks to the waterfall first if the monkey is elsewhere, and ends with the monkey back on the bank.

| Command | What happens |
|---|---|
| `go to the waterfall` | Walks there, through the lake if needed. |
| `cross the rocks` | Walks out along the rocks to the base of the falls and back. Sometimes slips into the pool. |
| `take a shower under the waterfall` | Stands under the water, then shakes off. |
| `go behind the waterfall` | Climbs the rock steps, walks along the ledge behind the water into the cave. |
| `look for treasure` | Opens the chest in the cave and eats the golden banana. |
| `shout in the cave` | Shouts and listens to the echo. |
| `dive off the cliff` | Climbs the tall rock and dives into the pool. |
| `slide down the rocks` | Climbs the big boulder with water running over it and slides down its face into the pool. |
| `chase the rainbow` | Daytime only. Leaps for the rainbow and splashes in. |
| `go fishing` | Stands on a stone and tries to catch a fish. |

`swim in the pool` works there too. The scene has no tree (`tree: null`), so `climb the tree` and `hang from your tail` answer "No tree here" and the monkey sleeps on the rocks. The ground is a large platform of flat rocks, and the falls curtain a cave with a rocky arch. While the monkey is on the causeway, the ledge or the climbing rock its location is `rock`, so no ground shadow is drawn and `m.y` is where its feet are. `G.wallEdge` set to an x makes the climb pose grip a vertical rock face at that x instead of a tree trunk.
