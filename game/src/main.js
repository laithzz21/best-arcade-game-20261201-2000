// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps,
// and the renderer paints what is there. The game moves between four screens: title, play,
// paused and game over.
// ?seed=N fixes the random pattern. ?shot=play|swarm|fury|over (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, resetWorld, stepWorld, EVENT_DRONE_DIE, EVENT_HIT, EVENT_LIFE, EVENT_OVER, EVENT_POWERUP, EVENT_ROCK, EVENT_SHIELD, EVENT_SHOT, EVENT_WAVE } from './world.js';
import { ACTION_CONFIRM, ACTION_FIRE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

// What the headless play-test reads: the live world and screen (both paths).
window.__game = { world, screen: SCREEN_TITLE, get best() { return 0; } };

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage off: best lasts this visit only */ }
}

function runShot(name) {
  const scene = stageShot(name, world);
  window.__game.screen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // What the headless play-test reads: the live world and screen.
  window.__game = { world, get screen() { return screen; }, get best() { return best; } };

  function announce(message) { status.textContent = message; }

  function startGame() {
    sound.unlock();
    resetWorld(world);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Neon Void. Blast the rocks, dodge the drones, survive the waves.');
  }

  function playEvents(events) {
    if (events & EVENT_SHOT) sound.shoot();
    if (events & EVENT_ROCK) sound.rock();
    if (events & EVENT_DRONE_DIE) sound.droneDie();
    if (events & EVENT_HIT) sound.hit();
    if (events & EVENT_SHIELD) sound.shield();
    if (events & EVENT_POWERUP) sound.powerup();
    if (events & EVENT_LIFE) sound.extraLife();
    if (events & EVENT_WAVE) sound.wave();
    if (events & EVENT_OVER) sound.over();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const read = input.read();
    if (read.actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (screen === SCREEN_TITLE && (read.actions & ACTION_CONFIRM || read.mouseDown)) startGame();
    else if (screen === SCREEN_OVER && (read.actions & ACTION_CONFIRM || read.mouseDown)) startGame();
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        const events = stepWorld(world, STEP, {
          left: read.left, right: read.right, up: read.up, down: read.down,
          fire: read.fire || (read.actions & ACTION_FIRE) !== 0,
          actions: read.actions,
        });
        playEvents(events);
        accumulator -= STEP;
        if (world.over) {
          screen = SCREEN_OVER;
          if (world.score > best) {
            best = world.score;
            saveBest(best);
          }
          announce(`Game over. Final score ${world.score}.`);
          break;
        }
      }
    }
    renderer.draw(world, screen, best);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
