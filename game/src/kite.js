// The player's kite: flight physics, the string back to the hand anchor,
// and the diamond-and-ribbon drawing. Input arrives as a steer vector or a
// pointer target; this module turns it into motion in the same frame.

import {
  ANCHOR_X, ANCHOR_Y, PLAY_LEFT, PLAY_RIGHT, PLAY_TOP, PLAY_BOTTOM,
  KITE_ACCEL, KITE_DRAG, KITE_MAX_SPEED, KITE_RADIUS, MOUSE_PULL, COL,
} from './config.js';
import { clamp } from './rng.js';

export class Kite {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = ANCHOR_X;
    this.y = PLAY_TOP + 190;
    this.vx = 0;
    this.vy = 0;
    this.tilt = 0;
    this.radius = KITE_RADIUS;
    this.grace = 0; // seconds of post-hit invulnerability left
    this.dead = false;
    this.tailPhase = 0;
  }

  // steer: {x, y} in -1..1 from keys; pointer: {x, y, active} from mouse/touch.
  update(dt, steer, pointer, gustX) {
    if (this.dead) return;
    if (pointer.active) {
      const dx = pointer.x - this.x;
      const dy = pointer.y - this.y;
      this.vx += dx * MOUSE_PULL * dt * 8;
      this.vy += dy * MOUSE_PULL * dt * 8;
    } else {
      this.vx += steer.x * KITE_ACCEL * dt;
      this.vy += steer.y * KITE_ACCEL * dt;
    }
    this.vx += gustX * dt;
    // A kite always wants to climb a little; the string keeps it honest.
    this.vy -= 130 * dt;

    const damp = Math.exp(-KITE_DRAG * dt);
    this.vx *= damp;
    this.vy *= damp;
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > KITE_MAX_SPEED) {
      this.vx = (this.vx / speed) * KITE_MAX_SPEED;
      this.vy = (this.vy / speed) * KITE_MAX_SPEED;
    }

    this.x = clamp(this.x + this.vx * dt, PLAY_LEFT, PLAY_RIGHT);
    this.y = clamp(this.y + this.vy * dt, PLAY_TOP, PLAY_BOTTOM);
    this.tilt += (clamp(this.vx * 0.0011, -0.55, 0.55) - this.tilt) * Math.min(1, dt * 10);
    this.tailPhase += dt * (4 + speed * 0.012);
    this.grace = Math.max(0, this.grace - dt);
  }

  get invulnerable() {
    return this.grace > 0;
  }

  draw(ctx, time) {
    if (this.dead) return;
    // Blink while grace lasts so the player reads the safety window.
    if (this.invulnerable && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;

    this.drawString(ctx);
    this.drawTail(ctx);
    this.drawBody(ctx);
    ctx.globalAlpha = 1;
  }

  drawString(ctx) {
    const sagX = (this.x + ANCHOR_X) / 2 + Math.sin(this.tailPhase * 0.7) * 8;
    const sagY = (this.y + ANCHOR_Y) / 2 + 34;
    ctx.strokeStyle = COL.string;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ANCHOR_X, ANCHOR_Y);
    ctx.quadraticCurveTo(sagX, sagY, this.x, this.y + 10);
    ctx.stroke();
    // The hand that holds it: a small anchor spool.
    ctx.fillStyle = '#5a3d2b';
    ctx.beginPath();
    ctx.arc(ANCHOR_X, ANCHOR_Y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COL.kiteTrim;
    ctx.beginPath();
    ctx.arc(ANCHOR_X, ANCHOR_Y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTail(ctx) {
    // A ribbon of bows trailing below the kite, waving with its speed.
    const segments = 6;
    let px = this.x;
    let py = this.y + 16;
    for (let i = 1; i <= segments; i++) {
      const wave = Math.sin(this.tailPhase - i * 0.9) * (4 + i * 2.2);
      const nx = this.x + wave - this.vx * 0.02 * i;
      const ny = this.y + 16 + i * 13;
      ctx.strokeStyle = COL.string;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      ctx.fillStyle = i % 2 ? COL.kiteWing : COL.kiteBody;
      ctx.beginPath();
      ctx.moveTo(nx - 7, ny - 3);
      ctx.lineTo(nx + 7, ny - 3);
      ctx.lineTo(nx, ny + 5);
      ctx.closePath();
      ctx.fill();
      px = nx;
      py = ny;
    }
  }

  drawBody(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);
    // Diamond sail: warm body, hotter wings, pale trim.
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(15, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-15, 0);
    ctx.closePath();
    ctx.fillStyle = COL.kiteBody;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(15, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = COL.kiteWing;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(-15, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = '#ff9a3d';
    ctx.fill();
    // Cross spars and a bright nose so the eye locks on instantly.
    ctx.strokeStyle = COL.kiteTrim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, 18);
    ctx.moveTo(-15, 0);
    ctx.lineTo(15, 0);
    ctx.stroke();
    ctx.fillStyle = COL.kiteTrim;
    ctx.beginPath();
    ctx.arc(0, -4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
