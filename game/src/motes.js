// Golden wind motes: the things worth flying for. They drift down on the
// storm air, pulse so the eye finds them, and pay points times the current
// multiplier when the kite touches one.

import { PLAY_LEFT, PLAY_RIGHT, PLAY_TOP, COL } from './config.js';

export class Motes {
  constructor(rng) {
    this.rng = rng;
    this.list = [];
    this.timer = 0.4;
  }

  clear() {
    this.list.length = 0;
    this.timer = 0.4;
  }

  update(dt, gustX) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = this.rng.range(0.9, 1.7);
      this.list.push({
        x: this.rng.range(PLAY_LEFT + 20, PLAY_RIGHT - 20),
        y: PLAY_TOP - 16,
        vy: this.rng.range(46, 78),
        sway: this.rng.range(0, Math.PI * 2),
        r: 10,
      });
    }
    for (const m of this.list) {
      m.y += m.vy * dt;
      m.sway += dt * 2.2;
      m.x += Math.sin(m.sway) * 22 * dt + gustX * 0.22 * dt;
    }
    this.list = this.list.filter((m) => m.y < 640);
  }

  // Removes and returns every mote the kite touched this frame.
  collect(kite) {
    const taken = [];
    this.list = this.list.filter((m) => {
      const dx = m.x - kite.x;
      const dy = m.y - kite.y;
      const reach = m.r + kite.radius + 6;
      if (dx * dx + dy * dy < reach * reach) {
        taken.push(m);
        return false;
      }
      return true;
    });
    return taken;
  }

  draw(ctx, time) {
    for (const m of this.list) {
      const pulse = 1 + Math.sin(time * 5 + m.sway) * 0.16;
      const glow = ctx.createRadialGradient(m.x, m.y, 2, m.x, m.y, 26 * pulse);
      glow.addColorStop(0, COL.moteGlow);
      glow.addColorStop(1, 'rgba(255,217,77,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 26 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COL.mote;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.arc(m.x - 3, m.y - 3, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
