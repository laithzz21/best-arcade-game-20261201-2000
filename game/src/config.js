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
  radius: 19,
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
  radius: 5,
  speed: 820,
  /** Enemy bullets are slower, so the player can thread between them. */
  enemySpeed: 270,
};

export const ASTEROID = {
  /** Points by size: large, medium, small. */
  score: [50, 100, 200],
  radius: [60, 38, 22],
  /** Base drift speed by size; waves add a little more. */
  speed: [70, 105, 150],
  /** How many pieces a rock of this size breaks into when shot (large -> 2 medium, medium -> 2 small). */
  splits: [2, 2, 0],
};

export const DRONE = {
  radius: 23,
  hp: 2,
  score: 300,
  speed: 130,
  /** Seconds between its shots, shrinking slightly with the wave. */
  shotCooldown: 2.4,
  /** First drone appears on this wave; one more joins every two waves after. */
  firstWave: 2,
};

export const POWERUP = {
  radius: 18,
  /** Seconds a dropped power-up drifts before it fades out. */
  lifeSeconds: 10,
  /** One in this many destroyed rocks drops something. */
  dropChance: 1 / 7,
};

/** Kills chained inside this window raise the score multiplier (x1 up to x5). */
export const COMBO = { windowSeconds: 3.5, maxMultiplier: 5 };

export const SCORE = {
  waveClear: 250,
  /** Extra life every this many points (once per threshold). */
  extraLifeEvery: 10000,
};

export const PALETTE = {
  panel: 'rgba(10, 14, 42, 0.88)',
  panelEdge: '#4d63d8',
  text: '#ffffff',
  muted: '#b9c4ff',
  cyan: '#2ee9ff',
  magenta: '#ff3fd4',
  gold: '#ffe14a',
  green: '#3dff8e',
  red: '#ff4160',
  ship: '#2ee9ff',
  bullet: '#d9fdff',
  enemyBullet: '#ff5c8a',
  rock: '#c9b8ff',
  drone: '#ff3fd4',
};

/** Rock tints cycled by the seeded random, so a wave reads violet / teal / amber at a glance. */
export const ROCK_TINTS = [
  { edge: '#c9b8ff', fill: 'rgba(88, 58, 190, 0.88)', crater: 'rgba(225, 214, 255, 0.55)' },
  { edge: '#3fe8d8', fill: 'rgba(10, 105, 115, 0.88)', crater: 'rgba(190, 255, 248, 0.5)' },
  { edge: '#ffb84d', fill: 'rgba(150, 82, 16, 0.88)', crater: 'rgba(255, 230, 190, 0.55)' },
  { edge: '#ff7ad9', fill: 'rgba(140, 28, 110, 0.88)', crater: 'rgba(255, 205, 240, 0.5)' },
];

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-void.best';
