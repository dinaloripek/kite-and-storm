// Boot and input: keyboard (arrows/WASD), mouse and touch steering, pause
// and mute keys, a fixed-step loop so handling answers in the same frame,
// and the ?shot= modes the screenshot driver uses.

import { Game } from './game.js';
import { VIEW_W, VIEW_H } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed') || '1');
const game = new Game(shot ? seedParam : (Date.now() % 1000000000));

const input = {
  steer: { x: 0, y: 0 },
  pointer: { x: VIEW_W / 2, y: VIEW_H / 2, active: false },
};
const keys = new Set();

function readSteer() {
  let x = 0;
  let y = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
  input.steer.x = x;
  input.steer.y = y;
  if (x !== 0 || y !== 0) input.pointer.active = false;
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / rect.width;
  const scaleY = VIEW_H / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function pressStart() {
  if (game.state === 'title' || game.state === 'over') game.start();
}

window.addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
  keys.add(event.code);
  readSteer();
  if (event.code === 'Enter' || event.code === 'Space') pressStart();
  if (event.code === 'KeyP' || event.code === 'Escape') {
    if (game.state === 'playing') game.paused = !game.paused;
  }
  if (event.code === 'KeyM') {
    game.sound.ensure();
    game.sound.toggleMute();
  }
});

window.addEventListener('keyup', (event) => {
  keys.delete(event.code);
  readSteer();
});

canvas.addEventListener('pointermove', (event) => {
  const p = toGameCoords(event);
  input.pointer.x = p.x;
  input.pointer.y = p.y;
  input.pointer.active = true;
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toGameCoords(event);
  input.pointer.x = p.x;
  input.pointer.y = p.y;
  input.pointer.active = true;
  pressStart();
});

canvas.addEventListener('pointerleave', () => {
  input.pointer.active = false;
});

if (shot) {
  game.stageScene(shot);
  // Settle the scene with a few fixed steps so trails and popups read well,
  // then hold it still for the camera. Few enough that a staged lightning
  // strike is still on screen when the shutter falls.
  for (let i = 0; i < 8; i++) game.update(1 / 60, input);
  game.draw(ctx);
  window.__shotReady = true;
} else {
  const STEP = 1 / 120;
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      game.update(STEP, input);
      acc -= STEP;
    }
    game.draw(ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
