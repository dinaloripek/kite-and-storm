// The game itself: states (title, playing, over), wave escalation, scoring
// with a risk-fed multiplier, collisions, and the staged scenes the
// screenshot modes use. One rule to learn: fly, catch light, flirt with
// lightning, don't get hit.

import { makeRng } from './rng.js';
import { Sky } from './sky.js';
import { Kite } from './kite.js';
import { Hazards } from './hazards.js';
import { Motes } from './motes.js';
import { Hud } from './hud.js';
import { Sound } from './audio.js';
import {
  VIEW_W, START_LIVES, WAVE_SECONDS, MOTE_POINTS, GRAZE_POINTS,
  MULTIPLIER_MAX, MULTIPLIER_DECAY, RESPAWN_GRACE,
} from './config.js';

export class Game {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.sky = new Sky(this.rng);
    this.kite = new Kite();
    this.hazards = new Hazards(this.rng);
    this.motes = new Motes(this.rng);
    this.hud = new Hud();
    this.sound = new Sound();
    this.state = 'title'; // title | playing | over
    this.paused = false;
    this.time = 0;
    this.resetRun();
  }

  resetRun() {
    this.score = 0;
    this.multiplier = 1;
    this.lives = START_LIVES;
    this.wave = 1;
    this.waveTime = 0;
    this.motesCaught = 0;
    this.grazes = 0;
    this.lastDeathReason = '';
    this.kite.reset();
    this.hazards.clear();
    this.motes.clear();
  }

  start() {
    this.resetRun();
    this.state = 'playing';
    this.sound.ensure();
  }

  get waveProgress() {
    return Math.min(1, this.waveTime / WAVE_SECONDS);
  }

  update(dt, input) {
    this.time += dt;
    this.sky.update(dt, this.hazards.gustX);
    if (this.state !== 'playing' || this.paused) {
      this.hud.update(dt);
      return;
    }

    this.waveTime += dt;
    if (this.waveTime >= WAVE_SECONDS) {
      this.waveTime = 0;
      this.wave += 1;
      this.hud.showBanner(`WAVE ${this.wave}`, 1.4);
      this.sound.waveUp();
    }

    this.hazards.update(dt, this.wave, this.kite.x);
    this.motes.update(dt, this.hazards.gustX);
    this.kite.update(dt, input.steer, input.pointer, this.hazards.gustX);
    this.sound.setWind(Math.abs(this.hazards.gustX) / 300 + this.wave * 0.04);

    // Lightning that just landed: flash and thunder, once per bolt.
    for (const b of this.hazards.bolts) {
      if (b.justStruck) {
        b.justStruck = false;
        this.sky.strikeFlash();
        this.sound.thunder();
      }
    }

    // Multiplier eases back toward 1 unless risk keeps feeding it.
    this.multiplier = Math.max(1, this.multiplier - MULTIPLIER_DECAY * dt * this.multiplier);

    const caught = this.motes.collect(this.kite);
    for (const m of caught) {
      const points = Math.round(MOTE_POINTS * this.multiplier);
      this.score += points;
      this.motesCaught += 1;
      this.multiplier = Math.min(MULTIPLIER_MAX, this.multiplier + 0.15);
      this.hud.popup(m.x, m.y - 14, `+${points}`);
      this.sound.mote(this.multiplier);
    }

    if (!this.kite.invulnerable && !this.kite.dead) {
      const verdict = this.hazards.testKite(this.kite);
      if (verdict === 'graze') {
        const points = Math.round(GRAZE_POINTS * this.multiplier);
        this.score += points;
        this.grazes += 1;
        this.multiplier = Math.min(MULTIPLIER_MAX, this.multiplier + 0.6);
        this.hud.popup(this.kite.x, this.kite.y - 30, `GRAZE +${points}`, '#ffe45e');
        this.sound.graze();
      } else if (verdict === 'shard' || verdict === 'bolt') {
        this.loseKite(verdict === 'bolt' ? 'STRUCK BY LIGHTNING' : 'SHREDDED BY RAIN');
      }
    } else {
      // Grazes still pay during grace; hits do not land.
      const verdict = this.hazards.testKite(this.kite);
      if (verdict === 'graze') {
        const points = Math.round(GRAZE_POINTS * this.multiplier);
        this.score += points;
        this.grazes += 1;
        this.multiplier = Math.min(MULTIPLIER_MAX, this.multiplier + 0.6);
        this.hud.popup(this.kite.x, this.kite.y - 30, `GRAZE +${points}`, '#ffe45e');
        this.sound.graze();
      }
    }

    this.hud.update(dt);
  }

  loseKite(reason) {
    this.lives -= 1;
    this.lastDeathReason = reason;
    this.multiplier = 1;
    this.sound.hit();
    if (this.lives <= 0) {
      this.kite.dead = true;
      this.state = 'over';
      this.sound.gameOver();
    } else {
      this.hud.showBanner(reason, 1.5);
      this.kite.grace = RESPAWN_GRACE;
      this.kite.vx *= 0.3;
      this.kite.vy *= 0.3;
    }
  }

  draw(ctx) {
    this.sky.draw(ctx, this.time);
    this.motes.draw(ctx, this.time);
    this.hazards.draw(ctx, this.time);
    this.kite.draw(ctx, this.time);
    if (this.state === 'playing') {
      this.hud.draw(ctx, this);
      if (this.paused) {
        ctx.textAlign = 'center';
        ctx.font = '800 30px system-ui, sans-serif';
        ctx.fillStyle = '#fff6e3';
        ctx.fillText('PAUSED', VIEW_W / 2, 320);
      }
    } else if (this.state === 'title') {
      this.hud.drawTitle(ctx, this.time);
    } else if (this.state === 'over') {
      this.hud.drawGameOver(ctx, this, this.time);
    }
  }

  // --- Staged scenes for screenshots (deterministic, seeded) ---

  stageScene(name) {
    this.start();
    this.sound.muted = true;
    if (name === 'cover') {
      this.wave = 2;
      this.score = 1240;
      this.multiplier = 2.6;
      this.lives = 3;
      this.kite.x = 430;
      this.kite.y = 300;
      this.kite.tilt = 0.18;
      this.kite.grace = 1.6;
      this.seedField(7, 5);
      this.hazards.bolts.push({ x: 720, phase: 'warn', t: 0.5, grazed: false, seed: 41 });
    } else if (name === 'graze') {
      this.wave = 3;
      this.score = 3860;
      this.multiplier = 5.2;
      this.lives = 2;
      this.kite.x = 512;
      this.kite.y = 318;
      this.kite.tilt = -0.22;
      this.kite.grace = 1.6;
      this.seedField(9, 6);
      this.hazards.bolts.push({ x: 560, phase: 'strike', t: 0.2, grazed: true, seed: 7 });
      this.sky.flash = 0.18;
      this.hud.popup(512, 282, 'GRAZE +26', '#ffe45e');
    } else if (name === 'storm') {
      this.wave = 5;
      this.score = 7420;
      this.multiplier = 3.4;
      this.lives = 2;
      this.kite.x = 380;
      this.kite.y = 360;
      this.kite.tilt = 0.3;
      this.kite.grace = 1.6;
      this.seedField(14, 8);
      this.hazards.bolts.push({ x: 300, phase: 'strike', t: 0.2, grazed: false, seed: 99 });
      this.hazards.bolts.push({ x: 690, phase: 'warn', t: 0.45, grazed: false, seed: 23 });
      this.hazards.gust.active = true;
      this.hazards.gust.x = 230;
      this.hazards.gust.t = 2;
      this.sky.flash = 0.2;
    } else if (name === 'over') {
      this.wave = 6;
      this.score = 9870;
      this.motesCaught = 41;
      this.grazes = 17;
      this.lives = 0;
      this.lastDeathReason = 'STRUCK BY LIGHTNING';
      this.kite.dead = true;
      this.state = 'over';
      this.seedField(5, 4);
    }
  }

  seedField(shards, motes) {
    for (let i = 0; i < shards; i++) {
      this.hazards.shards.push({
        x: this.rng.range(70, VIEW_W - 70),
        y: this.rng.range(130, 520),
        vy: 360, vx: 0, spin: this.rng.range(0, 6), r: 9,
      });
    }
    for (let i = 0; i < motes; i++) {
      this.motes.list.push({
        x: this.rng.range(80, VIEW_W - 80),
        y: this.rng.range(150, 500),
        vy: 60, sway: this.rng.range(0, 6), r: 10,
      });
    }
  }
}
