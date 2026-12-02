// The storm backdrop: dusk gradient, drifting cloud banks, hill silhouettes,
// slanting rain and the white flash when lightning lands. Pure scenery —
// nothing here can hurt the kite; hazards.js owns the dangerous weather.

import { VIEW_W, VIEW_H, COL } from './config.js';

export class Sky {
  constructor(rng) {
    this.clouds = [];
    for (let i = 0; i < 9; i++) {
      this.clouds.push({
        x: rng.range(-120, VIEW_W),
        y: rng.range(6, 190),
        w: rng.range(150, 330),
        speed: rng.range(6, 20),
        lit: rng.chance(0.4),
      });
    }
    this.rain = [];
    for (let i = 0; i < 110; i++) {
      this.rain.push({
        x: rng.range(0, VIEW_W),
        y: rng.range(0, VIEW_H),
        len: rng.range(10, 26),
        speed: rng.range(520, 860),
      });
    }
    this.flash = 0; // 0..1 white-out after a strike
    this.windLean = 0; // rain slant, follows the current gust
  }

  strikeFlash() {
    this.flash = 1;
  }

  update(dt, gustX) {
    for (const c of this.clouds) {
      c.x += (c.speed + gustX * 0.12) * dt;
      if (c.x - c.w > VIEW_W) c.x = -c.w;
      if (c.x + c.w < 0) c.x = VIEW_W + c.w;
    }
    this.windLean += (gustX * 0.0009 - this.windLean) * Math.min(1, dt * 3);
    for (const r of this.rain) {
      r.y += r.speed * dt;
      r.x += this.windLean * r.speed * dt;
      if (r.y > VIEW_H + 30) {
        r.y = -30;
        r.x = (r.x + VIEW_W) % VIEW_W;
      }
    }
    this.flash = Math.max(0, this.flash - dt * 5.5);
  }

  draw(ctx, time) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, COL.skyTop);
    g.addColorStop(0.45, COL.skyMid);
    g.addColorStop(0.78, COL.skyLow);
    g.addColorStop(1, COL.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // A low, hazy sun the storm is swallowing.
    const sun = ctx.createRadialGradient(VIEW_W * 0.72, VIEW_H * 0.8, 8, VIEW_W * 0.72, VIEW_H * 0.8, 210);
    sun.addColorStop(0, 'rgba(255,190,120,0.5)');
    sun.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    this.drawClouds(ctx);
    this.drawHills(ctx, COL.hillFar, VIEW_H - 92, 26, 0.9);
    this.drawHills(ctx, COL.hillNear, VIEW_H - 48, 18, 1.7);
    this.drawRain(ctx);

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,252,235,${(this.flash * 0.55).toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  drawClouds(ctx) {
    for (const c of this.clouds) {
      ctx.fillStyle = c.lit ? COL.cloudLit : COL.cloudDark;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w * 0.5, c.w * 0.16, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - c.w * 0.28, c.y + 8, c.w * 0.32, c.w * 0.12, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + c.w * 0.3, c.y + 6, c.w * 0.34, c.w * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawHills(ctx, colour, baseY, amp, phase) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, VIEW_H);
    for (let x = 0; x <= VIEW_W; x += 24) {
      const y = baseY - Math.abs(Math.sin(x * 0.004 * phase + phase)) * amp - Math.sin(x * 0.011 + phase * 2) * amp * 0.4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.closePath();
    ctx.fill();
  }

  drawRain(ctx) {
    ctx.strokeStyle = 'rgba(191,233,255,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const r of this.rain) {
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - this.windLean * r.len, r.y + r.len);
    }
    ctx.stroke();
  }
}
