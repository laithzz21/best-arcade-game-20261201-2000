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
  // Dodge first: anything closing within a couple of ship-lengths — rock, drone or
  // enemy bullet, from any side — is a threat, not a target.
  let threat = null;
  let threatDist = 230;
  for (const body of [...world.rocks, ...world.drones, ...world.enemyBullets]) {
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (d < threatDist) {
      threatDist = d;
      threat = body;
    }
  }
  if (threat) {
    input.left = threat.x >= ship.x;
    input.right = threat.x < ship.x;
    input.down = threat.y < ship.y && ship.y < FIELD.height - 120;
    input.up = threat.y >= ship.y;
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
  // Whatever the chase does, the staged ship stays in the central band of the
  // frame — a screenshot with the hero squeezed against an edge reads as broken.
  if (ship.x < 470) { input.right = true; input.left = false; }
  if (ship.x > 790) { input.left = true; input.right = false; }
  if (ship.y > FIELD.height - 105) { input.up = true; input.down = false; }
  if (ship.y < FIELD.height - 235) { input.down = true; input.up = false; }
  input.fire = true;
  return input;
}

export function stageShot(name, world) {
  if (name === 'swarm') {
    // Wave 4 in full swing: rocks everywhere, drones weaving in, tracers in the air.
    world.rocks = [];
    world.drones = [];
    world.waveGap = 0;
    world.score = 3400;
    spawnWave(world, 4);
    world.waveBanner = 0; // the banner has done its job; show the fight, not the title card
    run(world, 3.4, () => pilot(world));
    return { screen: SCREEN_PLAY };
  }
  if (name === 'fury') {
    // Wave 6, deep in the fight: shield up, rapid fire running, orbs drifting down,
    // the score well up and two lives left.
    world.rocks = [];
    world.drones = [];
    world.waveGap = 0;
    world.score = 7600;
    world.lives = 2;
    world.nextExtraLife = 30000; // keep the staged life count through the shot
    spawnWave(world, 6);
    world.waveBanner = 0;
    world.ship.shield = 8;
    world.ship.rapid = 8;
    run(world, 1.8, () => pilot(world));
    world.powerups.push({ kind: 'life', x: 300, y: 300, vy: 55, life: 9, phase: 1 });
    run(world, 1.4, () => pilot(world));
    return { screen: SCREEN_PLAY };
  }
  if (name === 'over') {
    // The end of a good run: the last ship goes down on wave 4 and the game-over screen
    // shows the final score.
    world.score = 9800;
    world.lives = 1;
    world.nextExtraLife = 30000; // keep the staged life count through the shot
    spawnWave(world, 4); // the run ends on wave 4, so the over screen counts 3 survived
    world.waveBanner = 0;
    run(world, 2, () => pilot(world));
    // Clear the pilot's last bullets and hold the next wave off, so the staged rock —
    // not a stray bullet or a fresh wave — is what ends the run.
    world.bullets = [];
    world.waveGap = 999;
    const ship = world.ship;
    ship.invulnerable = 0;
    ship.shield = 0;
    world.rocks.push({
      size: 0, x: ship.x, y: ship.y - 30, vx: 0, vy: 120, radius: 60,
      angle: 0.4, spin: 0.3, outline: [1, 0.9, 1.1, 0.8, 1, 0.9, 1.1, 0.85, 1], flash: 0,
      tint: { edge: '#c9b8ff', fill: 'rgba(88, 58, 190, 0.88)', crater: 'rgba(225, 214, 255, 0.55)' },
    });
    // Stop soon after the fatal hit so the ship's explosion still rings the panel.
    run(world, 0.8, () => blankInput());
    world.waveBanner = 0;
    world.messageTime = 0;
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  // play (the cover): wave 2, a few seconds in — the first drone has joined, rocks
  // are splitting under tracer fire and the combo chain is climbing.
  world.rocks = [];
  world.drones = [];
  world.waveGap = 0;
  world.score = 1200;
  spawnWave(world, 2);
  world.waveBanner = 0;
  world.ship.shield = 7; // a shield orb grabbed moments ago — ring visible, one hit absorbed
  run(world, 3.2, () => pilot(world));
  return { screen: SCREEN_PLAY };
}
