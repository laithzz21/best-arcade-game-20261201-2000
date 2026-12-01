// The canvas renderer: a neon starfield, jagged glowing rocks, weaving drones, the ship and its
// bullets, particles, and the HUD — score across the top, lives in the top-left corner, wave
// in the top-right — plus the title, pause and game-over screens. It only paints; the rules
// live in world.js. The playfield is a fixed 1280x720 logical area, scaled to the window.
import { FIELD, FONT, PALETTE, POWERUP, SHIP } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let view = { scale: 1, ox: 0, oy: 0 };

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const scale = Math.min(w / FIELD.width, h / FIELD.height);
    view = { scale: scale * dpr, ox: (w - FIELD.width * scale) / 2 * dpr, oy: (h - FIELD.height * scale) / 2 * dpr };
  }
  window.addEventListener('resize', resize);
  resize();

  function text(str, x, y, size, color, align = 'center', weight = 700) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function glowText(str, x, y, size, color, align = 'center', weight = 800) {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    text(str, x, y, size, color, align, weight);
    ctx.restore();
  }

  function drawBackground(world) {
    ctx.fillStyle = '#05060f';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Two soft nebulae, fixed in the sky so the field has depth behind the action.
    const neb1 = ctx.createRadialGradient(300, 160, 0, 300, 160, 420);
    neb1.addColorStop(0, 'rgba(80, 40, 160, 0.28)');
    neb1.addColorStop(1, 'rgba(80, 40, 160, 0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const neb2 = ctx.createRadialGradient(1020, 560, 0, 1020, 560, 380);
    neb2.addColorStop(0, 'rgba(20, 90, 120, 0.26)');
    neb2.addColorStop(1, 'rgba(20, 90, 120, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of world.stars) {
      const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(star.twinkle));
      ctx.globalAlpha = a * star.z;
      ctx.fillStyle = '#dfe6ff';
      ctx.fillRect(star.x, star.y, star.z * 2.2, star.z * 2.2);
    }
    ctx.globalAlpha = 1;
  }

  function drawRock(rock) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    for (let i = 0; i < rock.outline.length; i += 1) {
      const a = (i / rock.outline.length) * TAU;
      const r = rock.radius * rock.outline[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = rock.flash > 0 ? '#ffffff' : 'rgba(46, 32, 90, 0.85)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.rock;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = PALETTE.rock;
    ctx.shadowBlur = 12;
    ctx.stroke();
    // A crater or two, so a rock reads as a rock and not a blob.
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(185, 167, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-rock.radius * 0.25, -rock.radius * 0.1, rock.radius * 0.22, 0, TAU);
    ctx.arc(rock.radius * 0.3, rock.radius * 0.28, rock.radius * 0.16, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawDrone(drone) {
    ctx.save();
    ctx.translate(drone.x, drone.y);
    ctx.rotate(Math.sin(drone.phase * 1.6) * 0.35);
    ctx.fillStyle = drone.flash > 0 ? '#ffffff' : 'rgba(90, 10, 60, 0.9)';
    ctx.strokeStyle = PALETTE.drone;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = PALETTE.drone;
    ctx.shadowBlur = 14;
    // A diamond hull with side pods and a single glaring eye.
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(16, 0);
    ctx.lineTo(0, 20);
    ctx.lineTo(-16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(-26, -8);
    ctx.lineTo(-26, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(26, -8);
    ctx.lineTo(26, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffbfd9';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawShipIcon(x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.75, size * 0.8);
    ctx.lineTo(0, size * 0.35);
    ctx.lineTo(-size * 0.75, size * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawShip(ship, time) {
    if (!ship.alive) return;
    // Mercy blink: the ship flickers while invulnerable, so the player can see the grace.
    if (ship.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) return;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle + Math.PI / 2);
    if (ship.thrust) {
      const flick = 16 + Math.sin(time * 31) * 5;
      ctx.fillStyle = '#ffb347';
      ctx.shadowColor = '#ff8c1a';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(-6, 14);
      ctx.lineTo(0, 14 + flick);
      ctx.lineTo(6, 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowColor = PALETTE.ship;
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#0b2b3a';
    ctx.strokeStyle = PALETTE.ship;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(14, 14);
    ctx.lineTo(0, 7);
    ctx.lineTo(-14, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#b8fbff';
    ctx.beginPath();
    ctx.arc(0, -6, 4, 0, TAU);
    ctx.fill();
    ctx.restore();
    if (ship.shield > 0) {
      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.strokeStyle = 'rgba(93, 255, 160, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#5dffa0';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, SHIP.radius + 12 + Math.sin(time * 6) * 2, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawBullets(world) {
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = PALETTE.bullet;
    ctx.fillStyle = PALETTE.bullet;
    for (const b of world.bullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, TAU);
      ctx.fill();
    }
    ctx.shadowColor = PALETTE.enemyBullet;
    ctx.fillStyle = PALETTE.enemyBullet;
    for (const b of world.enemyBullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPowerups(world) {
    for (const p of world.powerups) {
      const bob = Math.sin(p.phase) * 3;
      const color = p.kind === 'shield' ? PALETTE.green : p.kind === 'rapid' ? PALETTE.gold : PALETTE.magenta;
      const label = p.kind === 'shield' ? 'S' : p.kind === 'rapid' ? 'R' : '+1';
      ctx.save();
      ctx.translate(p.x, p.y + bob);
      ctx.globalAlpha = Math.min(1, p.life / 2);
      ctx.fillStyle = 'rgba(8, 10, 26, 0.9)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, POWERUP.radius, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      text(label, 0, 1, p.kind === 'life' ? 12 : 16, color, 'center', 800);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawParticles(world) {
    ctx.save();
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /** Score across the top, lives in the top-left corner, wave in the top-right. */
  function drawHud(world, best) {
    ctx.save();
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(0, 0, FIELD.width, 52, [0, 0, 10, 10]);
    ctx.fill();
    ctx.stroke();
    // Lives: one little ship per life, top-left, after a small label.
    text('LIVES', 24, 27, 13, PALETTE.muted, 'left', 700);
    for (let i = 0; i < Math.max(0, world.lives); i += 1) drawShipIcon(88 + i * 30, 27, 11, PALETTE.ship);
    ctx.restore();
    // The score, big and centred at the top.
    glowText(`SCORE ${String(world.score).padStart(6, '0')}`, FIELD.width / 2, 27, 26, PALETTE.text);
    // Wave number, top-right.
    text(`WAVE ${Math.max(1, world.wave)}`, FIELD.width - 24, 27, 22, PALETTE.cyan, 'right');
    // Best score, small, under the wave.
    if (best > 0) text(`BEST ${best}`, FIELD.width - 24, 66, 13, PALETTE.muted, 'right', 600);
    // Active power-up timers, under the lives.
    let ty = 66;
    if (world.ship.shield > 0) {
      text(`SHIELD ${Math.ceil(world.ship.shield)}s`, 24, ty, 13, PALETTE.green, 'left', 600);
      ty += 18;
    }
    if (world.ship.rapid > 0) {
      text(`RAPID ${Math.ceil(world.ship.rapid)}s`, 24, ty, 13, PALETTE.gold, 'left', 600);
    }
    // Wave banner and transient messages, centred.
    if (world.waveBanner > 0) {
      ctx.globalAlpha = Math.min(1, world.waveBanner);
      glowText(world.waveBannerText, FIELD.width / 2, 150, 44, PALETTE.cyan);
      ctx.globalAlpha = 1;
    }
    if (world.messageTime > 0) {
      ctx.globalAlpha = Math.min(1, world.messageTime);
      glowText(world.message, FIELD.width / 2, 196, 24, PALETTE.gold);
      ctx.globalAlpha = 1;
    }
  }

  function dim() {
    ctx.fillStyle = 'rgba(3, 4, 12, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawTitle(world, best) {
    drawBackground(world);
    dim();
    glowText('NEON VOID', FIELD.width / 2, 200, 84, PALETTE.cyan);
    text('BLAST THE ROCKS. DODGE THE DRONES. SURVIVE THE VOID.', FIELD.width / 2, 268, 20, PALETTE.muted, 'center', 600);
    // A decorative ship and a rock, so the title already looks like the game.
    drawShipIcon(FIELD.width / 2, 350, 26, PALETTE.ship);
    text('ARROWS / WASD — STEER      SPACE / CLICK — FIRE      P — PAUSE', FIELD.width / 2, 440, 18, PALETTE.text, 'center', 600);
    text('ROCKS SPLIT WHEN SHOT  ·  DRONES SHOOT BACK  ·  GRAB S, R AND +1 ORBS  ·  EXTRA SHIP EVERY 10,000', FIELD.width / 2, 476, 15, PALETTE.muted, 'center', 600);
    if (best > 0) text(`BEST SCORE  ${best}`, FIELD.width / 2, 530, 18, PALETTE.gold, 'center', 700);
    const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    glowText('PRESS ENTER OR CLICK TO LAUNCH', FIELD.width / 2, 600, 22, PALETTE.green);
    ctx.globalAlpha = 1;
  }

  function drawOver(world, best) {
    drawBackground(world);
    for (const rock of world.rocks) drawRock(rock);
    drawParticles(world);
    dim();
    glowText('GAME OVER', FIELD.width / 2, 210, 72, PALETTE.red);
    text(world.overReason, FIELD.width / 2, 272, 19, PALETTE.muted, 'center', 600);
    text('FINAL SCORE', FIELD.width / 2, 350, 20, PALETTE.muted, 'center', 700);
    glowText(String(world.score), FIELD.width / 2, 420, 64, PALETTE.gold);
    if (world.score >= best && world.score > 0) {
      text('NEW BEST SCORE!', FIELD.width / 2, 480, 20, PALETTE.green, 'center', 800);
    } else if (best > 0) {
      text(`BEST  ${best}`, FIELD.width / 2, 480, 18, PALETTE.muted, 'center', 700);
    }
    text(`WAVES SURVIVED  ${Math.max(0, world.wave - 1)}`, FIELD.width / 2, 522, 16, PALETTE.text, 'center', 600);
    const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    glowText('PRESS ENTER TO FLY AGAIN', FIELD.width / 2, 600, 22, PALETTE.green);
    ctx.globalAlpha = 1;
  }

  return {
    draw(world, screen, best) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(view.scale, view.scale);
      ctx.translate(view.ox / view.scale, view.oy / view.scale);
      // Screen shake on a lost ship: a small offset that rings out with the shake.
      if (world.shake > 0) {
        const mag = world.shake * 12;
        ctx.translate(Math.sin(world.time * 91) * mag, Math.cos(world.time * 77) * mag);
      }
      if (screen === SCREEN_TITLE) {
        drawTitle(world, best);
        return;
      }
      if (screen === SCREEN_OVER) {
        drawOver(world, best);
        return;
      }
      drawBackground(world);
      for (const rock of world.rocks) drawRock(rock);
      for (const drone of world.drones) drawDrone(drone);
      drawPowerups(world);
      drawBullets(world);
      drawShip(world.ship, world.time);
      drawParticles(world);
      drawHud(world, best);
      if (screen === SCREEN_PAUSED) {
        dim();
        glowText('PAUSED', FIELD.width / 2, 330, 56, PALETTE.text);
        text('PRESS P TO RESUME', FIELD.width / 2, 400, 18, PALETTE.muted, 'center', 600);
      }
    },
  };
}
