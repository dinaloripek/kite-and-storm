// Everything that can end a flight: rain shards that fall like thrown glass,
// lightning that telegraphs then strikes (graze the edge to get paid), and
// wind gusts that shove the kite sideways. Spawn pressure scales with wave.

import {
  VIEW_W, VIEW_H, PLAY_TOP, PLAY_BOTTOM, PLAY_LEFT, PLAY_RIGHT,
  BOLT_WARN_SECONDS, BOLT_STRIKE_SECONDS, BOLT_HALF_WIDTH, GRAZE_HALF_WIDTH, COL,
} from './config.js';

export class Hazards {
  constructor(rng) {
    this.rng = rng;
    this.shards = [];
    this.bolts = [];
    this.gust = { active: false, x: 0, t: 0, nextIn: 6 };
    this.shardTimer = 0;
    this.boltTimer = 2.4;
  }

  clear() {
    this.shards.length = 0;
    this.bolts.length = 0;
    this.gust.active = false;
    this.gust.x = 0;
    this.gust.nextIn = 6;
  }

  get gustX() {
    return this.gust.active ? this.gust.x : 0;
  }

  update(dt, wave, kiteX) {
    this.updateShards(dt, wave);
    this.updateBolts(dt, wave, kiteX);
    this.updateGust(dt, wave);
  }

  shardInterval(wave) {
    return Math.max(0.16, 0.62 - wave * 0.045);
  }

  updateShards(dt, wave) {
    this.shardTimer -= dt;
    if (this.shardTimer <= 0) {
      this.shardTimer = this.shardInterval(wave) * this.rng.range(0.6, 1.3);
      const burst = wave >= 4 && this.rng.chance(0.3) ? 2 : 1;
      for (let i = 0; i < burst; i++) {
        this.shards.push({
          x: this.rng.range(PLAY_LEFT, PLAY_RIGHT),
          y: PLAY_TOP - 30,
          vy: this.rng.range(300, 430) + wave * 22,
          vx: this.rng.range(-30, 30),
          spin: this.rng.range(0, Math.PI * 2),
          r: 9,
        });
      }
    }
    for (const s of this.shards) {
      s.y += s.vy * dt;
      s.x += (s.vx + this.gustX * 0.35) * dt;
      s.spin += dt * 6;
    }
    this.shards = this.shards.filter((s) => s.y < VIEW_H + 30);
  }

  boltInterval(wave) {
    return Math.max(1.5, 3.6 - wave * 0.28);
  }

  updateBolts(dt, wave, kiteX) {
    this.boltTimer -= dt;
    if (this.boltTimer <= 0) {
      this.boltTimer = this.boltInterval(wave) * this.rng.range(0.7, 1.25);
      // Half the bolts hunt near the kite's column: pressure you can read.
      const hunt = this.rng.chance(0.5);
      const x = hunt
        ? Math.min(PLAY_RIGHT, Math.max(PLAY_LEFT, kiteX + this.rng.range(-190, 190)))
        : this.rng.range(PLAY_LEFT + 30, PLAY_RIGHT - 30);
      this.bolts.push({ x, phase: 'warn', t: BOLT_WARN_SECONDS, grazed: false, seed: this.rng.int(1, 9999) });
      if (wave >= 5 && this.rng.chance(0.45)) {
        const x2 = this.rng.range(PLAY_LEFT + 30, PLAY_RIGHT - 30);
        if (Math.abs(x2 - x) > 130) {
          this.bolts.push({ x: x2, phase: 'warn', t: BOLT_WARN_SECONDS + 0.15, grazed: false, seed: this.rng.int(1, 9999) });
        }
      }
    }
    for (const b of this.bolts) {
      b.t -= dt;
      if (b.phase === 'warn' && b.t <= 0) {
        b.phase = 'strike';
        b.t = BOLT_STRIKE_SECONDS;
        b.justStruck = true;
      } else if (b.phase === 'strike' && b.t <= 0) {
        b.phase = 'done';
      }
    }
    this.bolts = this.bolts.filter((b) => b.phase !== 'done');
  }

  updateGust(dt, wave) {
    const g = this.gust;
    if (g.active) {
      g.t -= dt;
      if (g.t <= 0) {
        g.active = false;
        g.x = 0;
        g.nextIn = this.rng.range(5, 9);
      }
    } else {
      g.nextIn -= dt;
      if (g.nextIn <= 0 && wave >= 2) {
        g.active = true;
        g.t = this.rng.range(1.6, 2.6);
        g.x = (this.rng.chance(0.5) ? -1 : 1) * (150 + wave * 16);
      }
    }
  }

  // Returns 'hit' | 'graze' | null for the kite this frame, and marks bolts
  // so one strike pays its graze only once.
  testKite(kite) {
    for (const s of this.shards) {
      const dx = s.x - kite.x;
      const dy = s.y - kite.y;
      if (dx * dx + dy * dy < (s.r + kite.radius) * (s.r + kite.radius)) return 'shard';
    }
    let grazed = false;
    for (const b of this.bolts) {
      if (b.phase !== 'strike') continue;
      const dx = Math.abs(kite.x - b.x);
      if (dx < BOLT_HALF_WIDTH + kite.radius * 0.6) return 'bolt';
      if (dx < GRAZE_HALF_WIDTH && !b.grazed) {
        b.grazed = true;
        grazed = true;
      }
    }
    return grazed ? 'graze' : null;
  }

  draw(ctx, time) {
    this.drawShards(ctx);
    this.drawBolts(ctx, time);
    if (this.gust.active) this.drawGustStreaks(ctx, time);
  }

  drawShards(ctx) {
    for (const s of this.shards) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.spin);
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(6, 4);
      ctx.lineTo(0, 10);
      ctx.lineTo(-6, 4);
      ctx.closePath();
      ctx.fillStyle = COL.shard;
      ctx.fill();
      ctx.strokeStyle = COL.shardEdge;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawBolts(ctx, time) {
    for (const b of this.bolts) {
      if (b.phase === 'warn') {
        const pulse = 0.5 + 0.5 * Math.sin(time * 26);
        ctx.fillStyle = COL.boltWarn;
        ctx.fillRect(b.x - GRAZE_HALF_WIDTH, PLAY_TOP - 40, GRAZE_HALF_WIDTH * 2, PLAY_BOTTOM - PLAY_TOP + 90);
        ctx.strokeStyle = `rgba(255,228,94,${0.35 + pulse * 0.4})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(b.x, PLAY_TOP - 40);
        ctx.lineTo(b.x, PLAY_BOTTOM + 40);
        ctx.stroke();
        ctx.setLineDash([]);
        // A warning chevron at the cloud line.
        ctx.fillStyle = COL.boltCore;
        ctx.beginPath();
        ctx.moveTo(b.x - 9, PLAY_TOP - 52);
        ctx.lineTo(b.x + 9, PLAY_TOP - 52);
        ctx.lineTo(b.x, PLAY_TOP - 38);
        ctx.closePath();
        ctx.fill();
      } else if (b.phase === 'strike') {
        this.drawBoltPath(ctx, b, 7, COL.boltCore, 0.95);
        this.drawBoltPath(ctx, b, 3, COL.bolt, 1);
      }
    }
  }

  drawBoltPath(ctx, bolt, width, colour, alpha) {
    // A jagged polyline, rebuilt from the bolt's seed so it holds still.
    let s = bolt.seed;
    const rand = () => {
      s = (s * 1103515245 + 12345) % 2147483648;
      return s / 2147483648;
    };
    ctx.strokeStyle = colour;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let x = bolt.x;
    ctx.moveTo(x, PLAY_TOP - 46);
    for (let y = PLAY_TOP - 10; y < PLAY_BOTTOM + 46; y += 34) {
      x = bolt.x + (rand() - 0.5) * 22;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  drawGustStreaks(ctx, time) {
    const dir = Math.sign(this.gust.x);
    ctx.strokeStyle = 'rgba(255,246,227,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const y = 130 + i * 62 + Math.sin(time * 3 + i) * 6;
      const x = ((time * 420 * dir + i * 170) % (VIEW_W + 240) + VIEW_W + 240) % (VIEW_W + 240) - 120;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dir * 54, y);
      ctx.stroke();
    }
  }
}
