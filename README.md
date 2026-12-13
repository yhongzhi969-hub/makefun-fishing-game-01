# Golden Hour at Gull Pond

An original fishing game for the make.fun bounty "Make the best fishing game".
It runs offline in a desktop browser from its own static files — no network
requests, no libraries, no build step.

## How to play

Open `game/index.html` in desktop Chrome (or serve the folder: `node serve.ts`,
then visit http://localhost:8080).

- **← → / A D** — walk along the dock
- **Space or click on the water** — cast
- **Space or click when the bobber plunges** — strike!
- **Hold Space / mouse button** — reel in. Ease off while the fish surges or
  the line snaps; let it run too far and it escapes.
- **B** — tackle shop (bait and gear, bought with coins you earned)
- **1–5** — buy in the shop · **M** — mute · **Enter** — start / next day

One day runs 6:00 AM to 6:00 PM. Dusk brings the day's catch log: every fish,
its weight and worth, what the day earned, and the shop to spend it in. Dawn
and dusk fish bite best; the legendary Old Whiskers only stirs late in the day.

## Files

- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `game/` — the playable game: `index.html` plus ES modules under `src/`
  (`config`, `random`, `audio`, `world`, `render`, `input`, `shots`, `main`).
  All art is drawn in code and all sounds are synthesised with WebAudio.
- `screenshots/` — four real renders of the game's own code, staged by
  `game/src/shots.js` from the game's real rules (`shots.json` lists them).
- `serve.ts` — a tiny static server for local play-testing.

## Screenshots

1. `1-start.jpg` — title over the pond at golden hour
2. `2-cast.jpg` — line in the water, bobber down, fish circling
3. `3-fight.jpg` — a fish on the end of the line, tension meter live
4. `4-dayend.jpg` — the day's catch log and tackle shop showing the day's worth

## Originality

Every name, species, line of art and sound in this game was made for it:
Sunny Perch, Gull Bluegill, Copper Carp, Moonfin Trout and Old Whiskers are
invented species; the pond, dock and angler are code-drawn; the sounds are
synthesised. Nothing is copied from a commercial game.
