// The whole game state and its rules: one ship, bullets, rocks that split when shot, drones
// that weave and shoot back, power-ups, waves, score and lives. The renderer only paints
// what is here; the screenshot pilot only feeds it inputs. Nothing here touches the DOM.
import { ASTEROID, BULLET, COMBO, DRONE, FIELD, POWERUP, ROCK_TINTS, SCORE, SHIP, START_LIVES, WAVE_GAP } from './config.js';

export const EVENT_SHOT = 1;
export const EVENT_ROCK = 2;
export const EVENT_DRONE_DIE = 4;
export const EVENT_HIT = 8;
export const EVENT_WAVE = 16;
export const EVENT_OVER = 32;
export const EVENT_POWERUP = 64;
export const EVENT_LIFE = 128;
export const EVENT_SHIELD = 256;

const TAU = Math.PI * 2;

/** A rock's outline: a seeded jagged polygon, fixed for the rock's life. */
function makeOutline(random, points) {
  const outline = [];
  for (let i = 0; i < points; i += 1) outline.push(random.range(0.72, 1.12));
  return outline;
}

function spawnRock(world, size, x, y, vx, vy) {
  const radius = ASTEROID.radius[size];
  world.rocks.push({
    size,
    x, y,
    vx: vx ?? world.random.range(-1, 1) * ASTEROID.speed[size],
    vy: vy ?? world.random.range(0.4, 1) * ASTEROID.speed[size],
    radius,
    angle: world.random.range(0, TAU),
    spin: world.random.range(-1.2, 1.2),
    outline: makeOutline(world.random, 9 + size * 2),
    tint: world.random.pick(ROCK_TINTS),
    flash: 0,
  });
}

export function spawnWave(world, wave) {
  const rocks = 4 + wave;
  for (let i = 0; i < rocks; i += 1) {
    // Scatter the wave across the whole field at once (classic-arcade style), but never
    // on top of the ship: try a few seeded spots and keep the first one safely clear.
    // A wave that only trickles in from above the top edge leaves most of the screen
    // empty for its first seconds; this way the fight is on from the banner.
    let x = world.random.range(90, FIELD.width - 90);
    let y = world.random.range(120, FIELD.height - 190);
    for (let tries = 0; tries < 12; tries += 1) {
      if (Math.hypot(x - world.ship.x, y - world.ship.y) > 320) break;
      x = world.random.range(90, FIELD.width - 90);
      y = world.random.range(120, FIELD.height - 190);
    }
    const a = world.random.range(0, TAU);
    const speed = ASTEROID.speed[0] * world.random.range(0.7, 1.25);
    spawnRock(world, 0, x, y, Math.cos(a) * speed, Math.sin(a) * speed * 0.75 + 26);
  }
  const drones = wave >= DRONE.firstWave ? 1 + Math.floor((wave - DRONE.firstWave) / 2) : 0;
  for (let i = 0; i < drones; i += 1) {
    world.drones.push({
      x: world.random.range(140, FIELD.width - 140),
      y: world.random.range(110, 230),
      vx: 0,
      vy: DRONE.speed * 0.6,
      hp: DRONE.hp,
      radius: DRONE.radius,
      angle: 0,
      shotCd: world.random.range(1, DRONE.shotCooldown),
      phase: world.random.range(0, TAU),
      flash: 0,
    });
  }
  world.wave = wave;
  world.waveBanner = 2.2;
  world.waveBannerText = `WAVE ${wave}`;
}

export function createWorld(random) {
  const world = {
    random,
    ship: { x: FIELD.width / 2, y: FIELD.height - 110, vx: 0, vy: 0, angle: -Math.PI / 2, fireCd: 0, invulnerable: 0, shield: 0, rapid: 0, alive: true, thrust: 0 },
    bullets: [],
    enemyBullets: [],
    rocks: [],
    drones: [],
    powerups: [],
    particles: [],
    rings: [],
    popups: [],
    combo: 1,
    comboChain: 0,
    comboTimer: 0,
    stars: [],
    score: 0,
    lives: START_LIVES,
    wave: 0,
    waveGap: 0,
    waveBanner: 0,
    waveBannerText: '',
    over: false,
    overReason: '',
    respawnIn: 0,
    nextExtraLife: SCORE.extraLifeEvery,
    time: 0,
    message: '',
    messageTime: 0,
    shake: 0,
  };
  const starColors = ['#ffffff', '#bfe9ff', '#ffe9b8', '#ffc7ec', '#b8ffd9'];
  for (let i = 0; i < 260; i += 1) {
    world.stars.push({
      x: random.range(0, FIELD.width),
      y: random.range(0, FIELD.height),
      z: random.range(0.3, 1),
      twinkle: random.range(0, TAU),
      color: random.pick(starColors),
    });
  }
  return world;
}

export function resetWorld(world) {
  const fresh = createWorld(world.random);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  spawnWave(world, 1);
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.random.range(0, TAU);
    const s = world.random.range(speed * 0.25, speed);
    const life = world.random.range(0.5, 1.3);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life,
      maxLife: life,
      size: world.random.range(2.5, 6.5),
      color,
    });
  }
  // A shockwave ring, so a kill reads as an explosion even a beat later.
  world.rings.push({ x, y, radius: 8, speed: speed * 0.55, life: 0.32, maxLife: 0.32, color });
}

/** Award points through the combo chain: every four chained kills raise the
 *  multiplier (x1 up to x5); a lull of a few seconds resets the chain. */
function award(world, base, x, y, color) {
  world.comboChain = (world.comboChain || 0) + 1;
  world.combo = Math.min(COMBO.maxMultiplier, 1 + Math.floor(world.comboChain / 4));
  world.comboTimer = COMBO.windowSeconds;
  const points = base * world.combo;
  world.score += points;
  world.popups.push({
    x, y,
    text: world.combo > 1 ? `+${points}  x${world.combo}` : `+${points}`,
    life: 1.0,
    maxLife: 1.0,
    color,
  });
}

function dropPowerup(world, x, y) {
  if (world.random.next() > POWERUP.dropChance) return;
  const kinds = ['shield', 'rapid', 'life'];
  world.powerups.push({
    kind: world.random.pick(kinds),
    x, y,
    vy: 55,
    life: POWERUP.lifeSeconds,
    phase: world.random.range(0, TAU),
  });
}

function destroyRock(world, rock, events) {
  award(world, ASTEROID.score[rock.size], rock.x, rock.y, rock.tint ? rock.tint.edge : '#c9b8ff');
  burst(world, rock.x, rock.y, rock.tint ? rock.tint.edge : '#c9b8ff', 22 + rock.size * 8, 300);
  burst(world, rock.x, rock.y, '#ffffff', 8, 180);
  dropPowerup(world, rock.x, rock.y);
  const split = ASTEROID.splits[rock.size];
  for (let i = 0; i < split; i += 1) {
    const a = world.random.range(0, TAU);
    spawnRock(
      world, rock.size + 1, rock.x, rock.y,
      Math.cos(a) * ASTEROID.speed[rock.size + 1],
      Math.sin(a) * ASTEROID.speed[rock.size + 1] * 0.8 + 40,
    );
  }
  return events | EVENT_ROCK;
}

function killShip(world, events) {
  burst(world, world.ship.x, world.ship.y, '#2ee9ff', 70, 420);
  burst(world, world.ship.x, world.ship.y, '#ff3fd4', 44, 300);
  burst(world, world.ship.x, world.ship.y, '#ffe14a', 30, 240);
  world.combo = 1;
  world.comboChain = 0;
  world.comboTimer = 0;
  world.ship.alive = false;
  world.shake = 0.5;
  world.lives -= 1;
  if (world.lives <= 0) {
    world.over = true;
    world.overReason = 'Your ship was destroyed.';
    return events | EVENT_HIT | EVENT_OVER;
  }
  world.respawnIn = 1.4;
  return events | EVENT_HIT;
}

function stepShip(world, dt, input) {
  const ship = world.ship;
  if (!ship.alive) return;
  const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my) || 1;
  ship.vx += (mx / len) * SHIP.speed * SHIP.accel * dt;
  ship.vy += (my / len) * SHIP.speed * SHIP.accel * dt;
  // Drag, so letting go of the keys glides the ship to a stop.
  const drag = Math.exp(-6 * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(SHIP.radius, Math.min(FIELD.width - SHIP.radius, ship.x));
  ship.y = Math.max(FIELD.height * 0.35, Math.min(FIELD.height - SHIP.radius - 8, ship.y));
  ship.thrust = Math.hypot(mx, my) > 0 ? 1 : 0;
  ship.angle = -Math.PI / 2 + Math.max(-0.5, Math.min(0.5, ship.vx / 900));
  // Engine trail: a short comet of sparks behind the ship whenever it is under power,
  // so motion is visible in a still frame as well as in play.
  if (ship.thrust) {
    for (let i = 0; i < 2; i += 1) {
      const life = world.random.range(0.25, 0.55);
      world.particles.push({
        x: ship.x + world.random.range(-5, 5),
        y: ship.y + SHIP.radius + 4,
        vx: -ship.vx * 0.25 + world.random.range(-24, 24),
        vy: world.random.range(90, 170),
        life,
        maxLife: life,
        size: world.random.range(2.5, 5),
        color: world.random.pick(['#ffb347', '#ff8c1a', '#ffe14a', '#2ee9ff']),
      });
    }
  }
  if (ship.fireCd > 0) ship.fireCd -= dt;
  if (ship.invulnerable > 0) ship.invulnerable -= dt;
  if (ship.shield > 0) ship.shield -= dt;
  if (ship.rapid > 0) ship.rapid -= dt;
  if (input.fire && ship.fireCd <= 0) {
    const gap = ship.rapid > 0 ? SHIP.fireCooldown * 0.45 : SHIP.fireCooldown;
    ship.fireCd = gap;
    world.bullets.push({
      x: ship.x, y: ship.y - SHIP.radius - 4,
      vx: ship.vx * 0.25, vy: -BULLET.speed,
      radius: BULLET.radius,
    });
    return true;
  }
  return false;
}

function stepRocks(world, dt) {
  for (const rock of world.rocks) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.flash > 0) rock.flash -= dt;
    // Rocks wrap around the sides and come back from the top once they leave the bottom.
    if (rock.x < -rock.radius - 10) rock.x = FIELD.width + rock.radius + 10;
    if (rock.x > FIELD.width + rock.radius + 10) rock.x = -rock.radius - 10;
    if (rock.y > FIELD.height + rock.radius + 10) {
      rock.y = -rock.radius - 10;
      rock.x = world.random.range(40, FIELD.width - 40);
    }
  }
}

function stepDrones(world, dt, events) {
  for (const drone of world.drones) {
    drone.phase += dt;
    drone.y += drone.vy * dt;
    // Weave side to side; sink slowly toward the player's height, then hold and strafe.
    const targetY = Math.min(240, 120 + world.wave * 12);
    drone.vx = Math.sin(drone.phase * 1.6) * DRONE.speed;
    drone.x += drone.vx * dt;
    if (drone.y < targetY) drone.y += DRONE.speed * 0.25 * dt;
    drone.x = Math.max(drone.radius, Math.min(FIELD.width - drone.radius, drone.x));
    if (drone.flash > 0) drone.flash -= dt;
    drone.shotCd -= dt;
    if (drone.shotCd <= 0 && drone.y > 0 && drone.y < FIELD.height * 0.7 && world.ship.alive) {
      drone.shotCd = Math.max(1.2, DRONE.shotCooldown - world.wave * 0.08);
      const dx = world.ship.x - drone.x;
      const dy = world.ship.y - drone.y;
      const len = Math.hypot(dx, dy) || 1;
      world.enemyBullets.push({
        x: drone.x, y: drone.y + drone.radius,
        vx: (dx / len) * BULLET.enemySpeed,
        vy: (dy / len) * BULLET.enemySpeed,
        radius: 5,
      });
    }
  }
  return events;
}

function stepBullets(world, dt) {
  for (const b of world.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  world.bullets = world.bullets.filter((b) => b.y > -20 && b.x > -20 && b.x < FIELD.width + 20);
  for (const b of world.enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  world.enemyBullets = world.enemyBullets.filter((b) => b.y < FIELD.height + 20 && b.x > -20 && b.x < FIELD.width + 20);
}

function collide(world, events, dt) {
  // Player bullets against rocks and drones.
  for (const b of world.bullets) {
    let spent = false;
    for (let i = world.rocks.length - 1; i >= 0; i -= 1) {
      const rock = world.rocks[i];
      const dx = b.x - rock.x;
      const dy = b.y - rock.y;
      const r = rock.radius + b.radius;
      if (dx * dx + dy * dy < r * r) {
        world.rocks.splice(i, 1);
        events = destroyRock(world, rock, events);
        spent = true;
        break;
      }
    }
    if (spent) {
      world.bullets.splice(world.bullets.indexOf(b), 1);
      continue;
    }
    for (let i = world.drones.length - 1; i >= 0; i -= 1) {
      const drone = world.drones[i];
      const dx = b.x - drone.x;
      const dy = b.y - drone.y;
      const r = drone.radius + b.radius;
      if (dx * dx + dy * dy < r * r) {
        drone.hp -= 1;
        drone.flash = 0.12;
        world.bullets.splice(world.bullets.indexOf(b), 1);
        if (drone.hp <= 0) {
          world.drones.splice(i, 1);
          award(world, DRONE.score, drone.x, drone.y, '#ff3fd4');
          burst(world, drone.x, drone.y, '#ff3fd4', 42, 340);
          burst(world, drone.x, drone.y, '#ffffff', 12, 200);
          dropPowerup(world, drone.x, drone.y);
          events |= EVENT_DRONE_DIE;
        }
        spent = true;
        break;
      }
    }
    if (spent) continue;
  }

  // Rocks, drones and enemy bullets against the ship.
  const ship = world.ship;
  if (ship.alive && ship.invulnerable <= 0) {
    const hit = () => {
      if (ship.shield > 0) {
        ship.shield = 0;
        ship.invulnerable = 1.2;
        burst(world, ship.x, ship.y, '#5dffa0', 20, 260);
        return EVENT_SHIELD;
      }
      return killShip(world, 0);
    };
    for (let i = world.rocks.length - 1; i >= 0; i -= 1) {
      const rock = world.rocks[i];
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const r = rock.radius * 0.85 + SHIP.radius * 0.8;
      if (dx * dx + dy * dy < r * r) {
        world.rocks.splice(i, 1);
        events |= destroyRock(world, rock, 0);
        events |= hit();
        break;
      }
    }
    if (ship.alive) {
      for (let i = world.drones.length - 1; i >= 0; i -= 1) {
        const drone = world.drones[i];
        const dx = ship.x - drone.x;
        const dy = ship.y - drone.y;
        const r = drone.radius + SHIP.radius * 0.8;
        if (dx * dx + dy * dy < r * r) {
          world.drones.splice(i, 1);
          burst(world, drone.x, drone.y, '#ff4fd8', 20, 240);
          events |= hit();
          break;
        }
      }
    }
    if (ship.alive) {
      for (let i = world.enemyBullets.length - 1; i >= 0; i -= 1) {
        const b = world.enemyBullets[i];
        const dx = ship.x - b.x;
        const dy = ship.y - b.y;
        const r = b.radius + SHIP.radius * 0.8;
        if (dx * dx + dy * dy < r * r) {
          world.enemyBullets.splice(i, 1);
          events |= hit();
          break;
        }
      }
    }
  }

  // Power-ups drift down and are collected on touch.
  for (let i = world.powerups.length - 1; i >= 0; i -= 1) {
    const p = world.powerups[i];
    p.y += p.vy * dt;
    p.phase += dt * 4;
    p.life -= dt;
    if (p.life <= 0 || p.y > FIELD.height + 20) {
      world.powerups.splice(i, 1);
      continue;
    }
    if (ship.alive) {
      const dx = ship.x - p.x;
      const dy = ship.y - p.y;
      const r = POWERUP.radius + SHIP.radius;
      if (dx * dx + dy * dy < r * r) {
        world.powerups.splice(i, 1);
        if (p.kind === 'shield') {
          ship.shield = SHIP.shieldSeconds;
          world.message = 'SHIELD UP';
        } else if (p.kind === 'rapid') {
          ship.rapid = SHIP.rapidSeconds;
          world.message = 'RAPID FIRE';
        } else {
          world.lives += 1;
          world.message = 'EXTRA SHIP';
          events |= EVENT_LIFE;
        }
        world.messageTime = 1.8;
        events |= EVENT_POWERUP;
      }
    }
  }
  return events;
}

/** Advance the world one fixed step. `input` is the plain object from input.js (or the pilot). */
export function stepWorld(world, dt, input) {
  world.time += dt;
  if (world.shake > 0) world.shake -= dt;
  if (world.waveBanner > 0) world.waveBanner -= dt;
  if (world.messageTime > 0) world.messageTime -= dt;
  for (const star of world.stars) {
    star.twinkle += dt * 2;
    star.y += star.z * 12 * dt;
    if (star.y > FIELD.height) {
      star.y = -2;
      star.x = world.random.range(0, FIELD.width);
    }
  }
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-2 * dt);
    p.vy *= Math.exp(-2 * dt);
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.rings.length - 1; i >= 0; i -= 1) {
    const ring = world.rings[i];
    ring.radius += ring.speed * dt;
    ring.life -= dt;
    if (ring.life <= 0) world.rings.splice(i, 1);
  }
  for (let i = world.popups.length - 1; i >= 0; i -= 1) {
    const popup = world.popups[i];
    popup.y -= 46 * dt;
    popup.life -= dt;
    if (popup.life <= 0) world.popups.splice(i, 1);
  }
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) { world.combo = 1; world.comboChain = 0; }
  }

  if (world.over) return 0;
  let events = 0;

  // Respawn after a lost ship, in the clear, with a few seconds of mercy. The rocks keep
  // drifting while the ship is gone, so the field never looks frozen.
  if (!world.ship.alive) {
    world.respawnIn -= dt;
    stepRocks(world, dt);
    stepDrones(world, dt, 0);
    stepBullets(world, dt);
    if (world.respawnIn <= 0) {
      world.ship.alive = true;
      world.ship.x = FIELD.width / 2;
      world.ship.y = FIELD.height - 110;
      world.ship.vx = 0;
      world.ship.vy = 0;
      world.ship.invulnerable = SHIP.invulnerable;
      // Clear the rocks crowding the respawn point so the return is fair.
      world.rocks = world.rocks.filter((r) => Math.hypot(r.x - world.ship.x, r.y - world.ship.y) > 220);
    }
    return 0;
  }

  if (stepShip(world, dt, input)) events |= EVENT_SHOT;
  stepRocks(world, dt);
  events = stepDrones(world, dt, events);
  stepBullets(world, dt);
  events = collide(world, events, dt);

  // An extra ship every 10,000 points.
  if (world.score >= world.nextExtraLife) {
    world.nextExtraLife += SCORE.extraLifeEvery;
    world.lives += 1;
    world.message = 'EXTRA SHIP — 10,000 POINTS';
    world.messageTime = 2;
    events |= EVENT_LIFE;
  }

  // Wave cleared: a short breather, then the next wave, harder.
  if (world.rocks.length === 0 && world.drones.length === 0) {
    if (world.waveGap === 0) {
      world.waveGap = WAVE_GAP;
      world.score += SCORE.waveClear;
      world.message = `WAVE ${world.wave} CLEAR  +${SCORE.waveClear}`;
      world.messageTime = WAVE_GAP;
      events |= EVENT_WAVE;
    }
    world.waveGap -= dt;
    if (world.waveGap <= 0) {
      world.waveGap = 0;
      spawnWave(world, world.wave + 1);
    }
  }
  return events;
}
