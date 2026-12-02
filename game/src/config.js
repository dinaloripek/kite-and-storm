// Kite & Storm — shared constants for the whole game.
// One place for sizes, colours and tuning so every module agrees.

export const VIEW_W = 960;
export const VIEW_H = 640;

// The kite is flown from a hand anchor near the bottom of the screen.
export const ANCHOR_X = VIEW_W / 2;
export const ANCHOR_Y = VIEW_H - 26;

// Play area the kite may roam (keeps it clear of the HUD band).
export const PLAY_LEFT = 36;
export const PLAY_RIGHT = VIEW_W - 36;
export const PLAY_TOP = 92;
export const PLAY_BOTTOM = VIEW_H - 64;

// Kite handling.
export const KITE_ACCEL = 2600; // px/s^2 while a direction is held
export const KITE_DRAG = 3.4; // velocity damping per second
export const KITE_MAX_SPEED = 560; // px/s
export const KITE_RADIUS = 13; // collision circle around the kite body
export const MOUSE_PULL = 14; // how eagerly the kite follows the pointer

// Scoring.
export const MOTE_POINTS = 10;
export const GRAZE_POINTS = 5;
export const MULTIPLIER_MAX = 8;
export const MULTIPLIER_DECAY = 0.22; // per second, eased back toward 1

// Waves: each wave lasts this long, then the storm steps up.
export const WAVE_SECONDS = 24;

// Lives.
export const START_LIVES = 3;
export const RESPAWN_GRACE = 1.6; // seconds of blinking safety after a hit

// Lightning: telegraph glow, then the strike itself.
export const BOLT_WARN_SECONDS = 0.65;
export const BOLT_STRIKE_SECONDS = 0.22;
export const BOLT_HALF_WIDTH = 15; // deadly core
export const GRAZE_HALF_WIDTH = 64; // close-but-safe band that pays out

// Colours: a bruised dusk sky, warm kite, electric hazards.
export const COL = {
  skyTop: '#1d2340',
  skyMid: '#3a3a63',
  skyLow: '#7a5a7e',
  horizon: '#e8a37c',
  cloudDark: '#2a2f4d',
  cloudLit: '#565a86',
  hillFar: '#2e2a4a',
  hillNear: '#1c1930',
  kiteBody: '#ffb347',
  kiteWing: '#ff7847',
  kiteTrim: '#fff3d6',
  string: 'rgba(255,243,214,0.75)',
  mote: '#ffd94d',
  moteGlow: 'rgba(255,217,77,0.35)',
  shard: '#bfe9ff',
  shardEdge: '#6fc3ff',
  bolt: '#fffbe8',
  boltCore: '#ffe45e',
  boltWarn: 'rgba(255,228,94,0.16)',
  hudText: '#fff6e3',
  hudDim: 'rgba(255,246,227,0.62)',
  danger: '#ff5d5d',
  good: '#9dffb0',
};
