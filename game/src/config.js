// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A new wave starts this many seconds after the last rock of the old one is cleared. */
export const WAVE_GAP = 2.2;

/** The ship starts with this many lives; a lost ship costs one, and 0 lives is game over. */
export const START_LIVES = 3;

export const SHIP = {
  radius: 16,
  /** Pixels per second at full tilt. */
  speed: 460,
  /** Seconds of acceleration smoothing, so the ship glides instead of snapping. */
  accel: 14,
  /** Seconds between shots at base fire rate. */
  fireCooldown: 0.16,
  /** Seconds of mercy after a hit or a respawn, during which nothing can hurt the ship. */
  invulnerable: 2.0,
  /** Seconds a shield power-up lasts. */
  shieldSeconds: 8,
  /** Seconds a rapid-fire power-up lasts. */
  rapidSeconds: 8,
};

export const BULLET = {
  radius: 4,
  speed: 780,
  /** Enemy bullets are slower, so the player can thread between them. */
  enemySpeed: 260,
};

export const ASTEROID = {
  /** Points by size: large, medium, small. */
  score: [50, 100, 200],
  radius: [52, 32, 18],
  /** Base drift speed by size; waves add a little more. */
  speed: [70, 105, 150],
  /** How many pieces a rock of this size breaks into when shot (large -> 2 medium, medium -> 2 small). */
  splits: [2, 2, 0],
};

export const DRONE = {
  radius: 18,
  hp: 2,
  score: 300,
  speed: 130,
  /** Seconds between its shots, shrinking slightly with the wave. */
  shotCooldown: 2.4,
  /** First drone appears on this wave; one more joins every two waves after. */
  firstWave: 2,
};

export const POWERUP = {
  radius: 14,
  /** Seconds a dropped power-up drifts before it fades out. */
  lifeSeconds: 9,
  /** One in this many destroyed rocks drops something. */
  dropChance: 1 / 9,
};

export const SCORE = {
  waveClear: 250,
  /** Extra life every this many points (once per threshold). */
  extraLifeEvery: 10000,
};

export const PALETTE = {
  panel: 'rgba(8, 10, 26, 0.78)',
  panelEdge: '#2e3a6e',
  text: '#eef1ff',
  muted: '#9aa5d6',
  cyan: '#37f4ff',
  magenta: '#ff4fd8',
  gold: '#ffd94a',
  green: '#5dffa0',
  red: '#ff4f6d',
  ship: '#37f4ff',
  bullet: '#b8fbff',
  enemyBullet: '#ff7a9e',
  rock: '#b9a7ff',
  drone: '#ff4fd8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-void.best';
