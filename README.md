[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/laithzz21/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/laithzz21/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
<sub>Entered on [make.fun](https://make.fun/?ref=5kda0hwb&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>

# Neon Void — an arcade game

An entry for the make.fun bounty [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000): a complete, original arcade game that runs offline in a desktop browser from its own static files.

**Blast the rocks. Dodge the drones. Survive the void.** You fly the last ship of the Neon Void against endless waves of asteroids that split when you shoot them and hunter drones that weave in and shoot back. Every wave is harder than the last; every 10,000 points earns an extra ship. Three ships, no mercy — how many waves can you clear?

## Play

- **Steer:** arrow keys or WASD, **fire:** SPACE (hold) or mouse click
- **Pause:** P or Escape, **start / fly again:** ENTER or click
- **Rocks:** large 50, medium 100, small 200 points — big rocks split into two smaller ones
- **Drones:** 300 points, appear from wave 2, and they shoot back
- **Orbs:** S shield (8s), R rapid fire (8s), +1 extra ship — dropped by destroyed rocks and drones
- **Waves:** clearing a wave pays +250 and the next one comes harder; an extra ship every 10,000 points

## How it works

Plain canvas 2D, no library: a fixed-step simulation (`game/src/world.js` — ship physics, splitting rocks, drone AI, power-ups, waves, score and lives), a canvas renderer (`game/src/render.js` — neon starfield, glowing rocks and drones, HUD with score across the top, lives in the top-left corner and wave in the top-right), keyboard/mouse input (`game/src/input.js`), synthesized WebAudio sound effects (`game/src/sound.js`, no audio files) and deterministic screenshot scenes (`game/src/shots.js`, `?shot=play|swarm|fury|over&seed=N`).

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/` — the playable game (`index.html` + `src/` ES modules, no network requests).
- `screenshots/` — 4 real renders of the game's own code: wave 1 opening fire, wave 3 with a drone and a shield orb, wave 5 deep in the fight, and the game-over screen showing the final score.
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
