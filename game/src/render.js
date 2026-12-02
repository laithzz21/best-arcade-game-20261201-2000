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
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, '#141038');
    sky.addColorStop(0.55, '#0a1030');
    sky.addColorStop(1, '#160b33');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Layered nebulae in violet, teal, magenta and amber, fixed in the sky so the
    // field has colour and depth behind the action instead of empty black.
    const nebulae = [
      [280, 170, 480, 'rgba(124, 58, 237, 0.50)'],
      [1040, 540, 460, 'rgba(8, 145, 178, 0.46)'],
      [980, 130, 340, 'rgba(219, 39, 170, 0.34)'],
      [180, 600, 360, 'rgba(217, 119, 6, 0.30)'],
      [640, 380, 520, 'rgba(37, 99, 235, 0.28)'],
    ];
    for (const [nx, ny, nr, color] of nebulae) {
      const neb = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
      neb.addColorStop(0, color);
      neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    // A ringed planet low in the corner, dimmed into the backdrop.
    ctx.save();
    ctx.globalAlpha = 0.5;
    const planet = ctx.createRadialGradient(1052, 592, 6, 1080, 620, 82);
    planet.addColorStop(0, '#7dd3fc');
    planet.addColorStop(0.6, '#2563eb');
    planet.addColorStop(1, '#172554');
    ctx.fillStyle = planet;
    ctx.beginPath();
    ctx.arc(1080, 620, 66, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.75)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(1080, 620, 108, 25, -0.32, 0, TAU);
    ctx.stroke();
    ctx.restore();
    for (const star of world.stars) {
      const a = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(star.twinkle));
      ctx.globalAlpha = Math.min(1, a * (0.35 + star.z));
      ctx.fillStyle = star.color || '#dfe6ff';
      const s = 1 + star.z * 2.6;
      ctx.beginPath();
      ctx.arc(star.x, star.y, s / 2, 0, TAU);
      ctx.fill();
      if (star.z > 0.96) {
        ctx.globalAlpha *= 0.65;
        ctx.fillRect(star.x - 5, star.y - 0.6, 10, 1.2);
        ctx.fillRect(star.x - 0.6, star.y - 5, 1.2, 10);
      }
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
    const tint = rock.tint || { edge: PALETTE.rock, fill: 'rgba(88, 58, 190, 0.88)', crater: 'rgba(225, 214, 255, 0.55)' };
    ctx.fillStyle = rock.flash > 0 ? '#ffffff' : tint.fill;
    ctx.fill();
    ctx.strokeStyle = tint.edge;
    ctx.lineWidth = 3.5;
    ctx.shadowColor = tint.edge;
    ctx.shadowBlur = 18;
    ctx.stroke();
    // A smaller echo of the outline inside, plus craters, so a rock reads as a
    // chunky asteroid with depth and not a flat blob.
    ctx.shadowBlur = 0;
    ctx.strokeStyle = tint.crater;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < rock.outline.length; i += 1) {
      const a = (i / rock.outline.length) * TAU;
      const r = rock.radius * rock.outline[i] * 0.6;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-rock.radius * 0.25, -rock.radius * 0.1, rock.radius * 0.2, 0, TAU);
    ctx.arc(rock.radius * 0.3, rock.radius * 0.28, rock.radius * 0.15, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawDrone(drone) {
    ctx.save();
    ctx.translate(drone.x, drone.y);
    ctx.rotate(Math.sin(drone.phase * 1.6) * 0.35);
    ctx.fillStyle = drone.flash > 0 ? '#ffffff' : 'rgba(165, 18, 110, 0.95)';
    ctx.strokeStyle = PALETTE.drone;
    ctx.lineWidth = 3.5;
    ctx.shadowColor = PALETTE.drone;
    ctx.shadowBlur = 20;
    // A diamond hull with side pods and a single glaring eye.
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(22, 0);
    ctx.lineTo(0, 28);
    ctx.lineTo(-22, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = drone.flash > 0 ? '#ffffff' : 'rgba(255, 140, 0, 0.92)';
    ctx.strokeStyle = '#ffb84d';
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(-38, -12);
    ctx.lineTo(-38, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(38, -12);
    ctx.lineTo(38, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ff1744';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, TAU);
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
    ctx.scale(1.22, 1.22);
    if (ship.thrust) {
      const flick = 26 + Math.sin(time * 31) * 8;
      ctx.fillStyle = '#ffb347';
      ctx.shadowColor = '#ff8c1a';
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.moveTo(-9, 20);
      ctx.lineTo(0, 20 + flick);
      ctx.lineTo(9, 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.moveTo(-4.5, 20);
      ctx.lineTo(0, 20 + flick * 0.55);
      ctx.lineTo(4.5, 20);
      ctx.closePath();
      ctx.fill();
    }
    // Swept magenta wings under a bright cyan hull, big enough to read at a glance.
    ctx.shadowColor = PALETTE.magenta;
    ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(190, 24, 140, 0.95)';
    ctx.strokeStyle = PALETTE.magenta;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 2);
    ctx.lineTo(-30, 24);
    ctx.lineTo(-12, 24);
    ctx.lineTo(-4, 12);
    ctx.closePath();
    ctx.moveTo(6, 2);
    ctx.lineTo(30, 24);
    ctx.lineTo(12, 24);
    ctx.lineTo(4, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = PALETTE.ship;
    ctx.shadowBlur = 22;
    const hull = ctx.createLinearGradient(0, -32, 0, 24);
    hull.addColorStop(0, '#a5f3fc');
    hull.addColorStop(0.45, '#0891b2');
    hull.addColorStop(1, '#164e8a');
    ctx.fillStyle = hull;
    ctx.strokeStyle = PALETTE.ship;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(15, 8);
    ctx.lineTo(19, 22);
    ctx.lineTo(0, 13);
    ctx.lineTo(-19, 22);
    ctx.lineTo(-15, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -10, 6, 10, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffe14a';
    ctx.beginPath();
    ctx.arc(-24, 21, 3.5, 0, TAU);
    ctx.arc(24, 21, 3.5, 0, TAU);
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
      ctx.arc(0, 0, SHIP.radius + 22 + Math.sin(time * 6) * 2, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawBullets(world) {
    ctx.save();
    ctx.lineCap = 'round';
    // Player shots are bright tracer bolts with a fading tail, not bare dots.
    for (const b of world.bullets) {
      ctx.shadowBlur = 16;
      ctx.shadowColor = PALETTE.cyan;
      ctx.strokeStyle = 'rgba(46, 233, 255, 0.55)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * 0.045, b.y - b.vy * 0.045);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (const b of world.enemyBullets) {
      ctx.shadowBlur = 16;
      ctx.shadowColor = PALETTE.enemyBullet;
      ctx.strokeStyle = 'rgba(255, 65, 96, 0.6)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * 0.06, b.y - b.vy * 0.06);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4, 0, TAU);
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
      // Pulsing halo ring so an orb is spotted the moment it drops.
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, POWERUP.radius + 7 + Math.sin(p.phase * 2) * 3, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, POWERUP.radius, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.shadowBlur = 0;
      text(label, 0, 1, p.kind === 'life' ? 15 : 20, '#10142e', 'center', 900);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawParticles(world) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    for (const ring of world.rings || []) {
      ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife) * 0.9;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    // Floating score popups where each kill landed.
    for (const popup of world.popups || []) {
      ctx.globalAlpha = Math.max(0, popup.life / popup.maxLife);
      glowText(popup.text, popup.x, popup.y - 26, 21, popup.color);
    }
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
    glowText(`SCORE ${String(world.score).padStart(6, '0')}`, FIELD.width / 2, 27, 28, PALETTE.text);
    // Combo multiplier pill under the score while a kill chain is alive.
    if (world.combo > 1 && world.comboTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(120, 53, 15, 0.9)';
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(FIELD.width / 2 - 78, 58, 156, 32, 16);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      glowText(`COMBO x${world.combo}`, FIELD.width / 2, 75, 19, PALETTE.gold);
    }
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
    text('ROCKS SPLIT WHEN SHOT  ·  DRONES SHOOT BACK  ·  GRAB S, R AND +1 ORBS  ·  CHAIN KILLS FOR COMBO x5', FIELD.width / 2, 476, 15, PALETTE.muted, 'center', 600);
    if (best > 0) text(`BEST SCORE  ${best}`, FIELD.width / 2, 530, 18, PALETTE.gold, 'center', 700);
    const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    glowText('PRESS ENTER OR CLICK TO LAUNCH', FIELD.width / 2, 600, 22, PALETTE.green);
    ctx.globalAlpha = 1;
  }

  function drawOver(world, best) {
    drawBackground(world);
    for (const rock of world.rocks) drawRock(rock);
    for (const drone of world.drones) drawDrone(drone);
    drawPowerups(world);
    drawParticles(world);
    ctx.fillStyle = 'rgba(3, 4, 18, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // A framed results panel, with the HUD still on top so score, lives and wave
    // stay readable on the final screen too.
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 42, 0.82)';
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(FIELD.width / 2 - 340, 128, 680, 500, 24);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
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
    glowText('PRESS ENTER TO FLY AGAIN', FIELD.width / 2, 586, 22, PALETTE.green);
    ctx.globalAlpha = 1;
    drawHud(world, best);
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
