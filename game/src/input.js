// Keyboard and pointer input. Held keys give a steering direction; one-shot presses (fire,
// confirm, pause) are queued as bit flags and taken once by the loop, so a press between two
// frames is never lost and never counted twice. The loop reads one plain input object per
// step, which is also what the screenshot autopilot feeds the world directly.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_FIRE = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const FIRE = new Set(['Space']);

export function blankInput() {
  return { left: false, right: false, up: false, down: false, fire: false, actions: 0 };
}

export function createInput(target) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let fireHeld = false;
  let actions = 0;
  let mouse = { x: 640, y: 360, down: false };

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (FIRE.has(event.code)) { if (!event.repeat) actions |= ACTION_FIRE; fireHeld = true; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (FIRE.has(event.code)) fireHeld = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
    fireHeld = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    mouse = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
      down: true,
    };
    fireHeld = true;
    event.preventDefault();
  });
  window.addEventListener('pointerup', () => {
    mouse.down = false;
    fireHeld = false;
  });
  window.addEventListener('pointermove', (event) => {
    const rect = target.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
  });

  return {
    /** The plain object the loop reads once per step; one-shot flags are cleared on read. */
    read() {
      const input = {
        left, right, up, down,
        fire: fireHeld,
        actions,
        mouseX: mouse.x,
        mouseY: mouse.y,
        mouseDown: mouse.down,
      };
      actions = 0;
      return input;
    },
  };
}
