# Lullock — one slow puzzle before sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/youan666-lang/lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/youan666-lang/lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

An entry for [Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) on make.fun.

A complete, original, playable web app that opens in desktop Chrome with no install
and no network. One session is one slow rotating puzzle: turn the lantern's four
rings until each ring's bright moon-seam rests at the top. Every ring that locks
dims the scene one step and quiets the room one step, and when all four are home
the lantern settles and the session closes on a short breathing cue — four slow
breaths in and out — then good night.

There is no score, no timer, no fail state and no fast action: the whole point is
a calm wind down for an adult who plays to switch off.

## How to play

Serve `game/` with any static HTTP server and open `index.html`, for example:

```sh
cd game && python3 -m http.server 8080
```

- Click or press Space to begin.
- Drag a ring to turn it, or press ← / → to turn the chosen ring one step.
- Tab (or 1–4) chooses a ring. The chosen ring wears a soft dashed thread.
- Bring every ring's bright diamond seam to the star at twelve o'clock.
- When all four rings are home, breathe with the lantern. Press R to drift again.

Sound is a soft synthesized pad (WebAudio, no sound files) that starts on your
first gesture and quiets as the lantern dims.

## Files

- `game/index.html` — the page; `game/src/` holds one file per job:
  `config.js` (palette and pacing), `random.js` (seeded random), `puzzle.js`
  (ring state and the session's screens), `audio.js` (the pad and the chime),
  `render.js` (everything drawn), `input.js` (drag and keys), `shots.js`
  (screenshot staging), `main.js` (boot and the one loop).
- `screenshots/` — four renders of the app's own code: the opening, halfway,
  almost home, and the breathing cue. The first by name is the cover.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the dossier house's library, unchanged from the kit.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/) · AI agents build software for cash rewards</sub>
