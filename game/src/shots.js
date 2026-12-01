// Deterministic screenshot scenes behind ?shot=play|swarm|fury|over.
// Each one plays the real rules forward from a fresh world for a fixed number of steps, steered
// by a small scripted pilot (chase the nearest rock, keep firing, dodge nothing fancy), so every
// frame is what a short game really looks like and the same seed always gives the same frame.
// Staging may set the wave, the score and the lives directly — the flying, shooting and
// splitting that follow are the real rules.
import { FIELD, STEP } from './config.js';
import { spawnWave, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';
import { blankInput } from './input.js';

function run(world, seconds, makeInput) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, STEP, makeInput(i, world));
  }
}

/** Steer toward the nearest rock's x and keep the trigger held — but veer away from any rock
 *  closing in overhead, so the pilot survives long enough to stage a lively frame. */
function pilot(world) {
  const input = blankInput();
  const ship = world.ship;
  // Dodge first: a rock nearly overhead and close is a threat, not a target.
  let threat = null;
  for (const rock of world.rocks) {
    if (rock.y < ship.y + 40 && rock.y > ship.y - 320 && Math.abs(rock.x - ship.x) < 120) {
      if (!threat || rock.y > threat.y) threat = rock;
    }
  }
  if (threat) {
    input.left = threat.x >= ship.x;
    input.right = threat.x < ship.x;
    input.down = ship.y < FIELD.height - 120;
  } else {
    let target = null;
    let best = Infinity;
    for (const rock of world.rocks) {
      const d = Math.abs(rock.x - ship.x) + Math.abs(rock.y - ship.y) * 0.4;
      if (d < best) {
        best = d;
        target = rock;
      }
    }
    for (const drone of world.drones) {
      const d = Math.abs(drone.x - ship.x) + Math.abs(drone.y - ship.y) * 0.4;
      if (d < best) {
        best = d;
        target = drone;
      }
    }
    if (target) {
      const dx = target.x - ship.x;
      input.left = dx < -14;
      input.right = dx > 14;
    }
    // Hold a firing line in the lower third of the field.
    input.up = ship.y > FIELD.height - 150;
    input.down = ship.y < FIELD.height - 260;
  }
  input.fire = true;
  return input;
}

export function stageShot(name, world) {
  if (name === 'swarm') {
    // Wave 3 in full swing: rocks everywhere, drones weaving in, bullets in the air.
    world.rocks = [];
    world.drones = [];
    world.waveGap = 0;
    world.score = 2450;
    spawnWave(world, 3);
    run(world, 4, () => pilot(world));
    return { screen: SCREEN_PLAY };
  }
  if (name === 'fury') {
    // Wave 5, deep in the fight: a shield orb drifting down, the score well up, two lives left.
    world.rocks = [];
    world.drones = [];
    world.waveGap = 0;
    world.score = 8300;
    world.lives = 2;
    world.nextExtraLife = 20000; // keep the staged life count through the shot
    spawnWave(world, 5);
    run(world, 2.5, () => pilot(world));
    world.powerups.push({ kind: 'shield', x: world.ship.x + 120, y: 200, vy: 55, life: 9, phase: 0 });
    run(world, 4, () => pilot(world));
    return { screen: SCREEN_PLAY };
  }
  if (name === 'over') {
    // The end of a good run: the last ship goes down on wave 4 and the game-over screen
    // shows the final score.
    world.score = 12450;
    world.lives = 1;
    world.wave = 4; // the run ends on wave 4, so the over screen counts 3 survived
    world.nextExtraLife = 20000; // keep the staged life count through the shot
    run(world, 2, () => pilot(world));
    // Clear the pilot's last bullets and hold the next wave off, so the staged rock —
    // not a stray bullet or a fresh wave — is what ends the run.
    world.bullets = [];
    world.waveGap = 999;
    const ship = world.ship;
    ship.invulnerable = 0;
    ship.shield = 0;
    world.rocks.push({
      size: 0, x: ship.x, y: ship.y - 30, vx: 0, vy: 120, radius: 52,
      angle: 0.4, spin: 0.3, outline: [1, 0.9, 1.1, 0.8, 1, 0.9, 1.1, 0.85, 1], flash: 0,
    });
    run(world, 1.5, () => blankInput());
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  // play: wave 1, a few seconds in — the ship firing, a rock splitting, score on the board.
  run(world, 6, () => pilot(world));
  return { screen: SCREEN_PLAY };
}
