[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/laithzz21/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/laithzz21/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
<sub>Entered on [make.fun](https://make.fun/?ref=5kda0hwb&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>

# Neon Void — an arcade game

An entry for the make.fun bounty [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000): a complete, original arcade game that runs offline in a desktop browser from its own static files.

**Blast the rocks. Dodge the drones. Survive the void.** You fly the last ship of the Neon Void against endless waves of tinted asteroids that split when you shoot them and hunter drones that weave in and shoot back, over a layered nebula sky with a ringed planet on the horizon. Waves scatter across the whole field at once, so the fight starts the moment the banner fades. Chain kills without a lull to raise your combo multiplier up to x5; every wave is harder than the last, and every 10,000 points earns an extra ship. Three ships, no mercy — how many waves can you clear?

## Play

- **Steer:** arrow keys or WASD, **fire:** SPACE (hold) or mouse click
- **Pause:** P or Escape, **start / fly again:** ENTER or click
- **Rocks:** large 50, medium 100, small 200 points — big rocks split into two smaller ones
- **Drones:** 300 points, appear from wave 2, and they shoot back
- **Orbs:** S shield (8s), R rapid fire (8s), +1 extra ship — dropped by destroyed rocks and drones
- **Combo:** chained kills raise a score multiplier (every four kills, up to x5); a 3.5s lull — or losing your ship — resets it. Floating popups show what each kill paid
- **Waves:** clearing a wave pays +250 and the next one comes harder; an extra ship every 10,000 points

## How it works

Plain canvas 2D, no library: a fixed-step simulation (`game/src/world.js` — ship physics with an engine trail, splitting tinted rocks, drone AI, power-ups, combo scoring with floating popups, explosion particles and shockwave rings, waves, score and lives), a canvas renderer (`game/src/render.js` — layered nebulae, coloured starfield and a ringed planet, glowing rocks and drones, tracer bullets, HUD with score across the top, lives in the top-left corner, wave in the top-right and a combo pill under the score), keyboard/mouse input (`game/src/input.js`), synthesized WebAudio sound effects (`game/src/sound.js`, no audio files) and deterministic screenshot scenes (`game/src/shots.js`, `?shot=play|swarm|fury|over&seed=N`).

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/` — the playable game (`index.html` + `src/` ES modules, no network requests).
- `screenshots/` — 4 real renders of the game's own code: wave 2 with the first drone, a shield ring and a combo chain; wave 4 mid-explosion; wave 6 deep in the fight with orbs dropping; and the game-over screen showing the final score, with score, lives and wave still in the HUD.
- `shots.json` — the shot list used to take them.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `LICENSE` — MIT.

## Run it

```sh
# serve game/ and open http://localhost:8080 (any static server works)
python3 -m http.server -d game 8080

# hand it in (writes out/dossier.json)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
