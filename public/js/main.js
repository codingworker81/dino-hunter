import { VERSION } from './core/version.js?v=0.1.1';
import { CONFIG } from './config.js?v=0.1.1';
import { setupPwa } from './core/pwa.js?v=0.1.1';
import { createLoop } from './core/loop.js?v=0.1.1';
import { createInput, isTouchDevice } from './core/input.js?v=0.1.1';
import { layoutCanvas } from './core/screen.js?v=0.1.1';
import { createPlayer, updatePlayer } from './logic/player.js?v=0.1.1';
import { drawBackground, drawPlayer, drawHud } from './render/draw.js?v=0.1.1';

document.getElementById('version-label').textContent = 'v' + VERSION;
setupPwa();

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const touch = isTouchDevice();
document.body.classList.toggle('touch', touch);
document.documentElement.style.setProperty('--topbar-h', CONFIG.topbarH + 'px');

let view = layoutCanvas(canvas);
const relayout = () => {
  view = layoutCanvas(canvas);
};
window.addEventListener('resize', relayout);
window.addEventListener('orientationchange', () => setTimeout(relayout, 100));

const input = createInput({
  padRoot: document.getElementById('pad'),
  pauseButton: document.getElementById('pause-btn'),
});

const player = createPlayer();
let paused = false;

function update(dt) {
  if (input.takePause()) paused = !paused;
  if (paused) return;
  updatePlayer(player, input.state, dt);
}

function render() {
  ctx.setTransform(view.kx, 0, 0, view.ky, 0, 0);
  ctx.imageSmoothingEnabled = false;
  drawBackground(ctx);
  drawPlayer(ctx, player);
  drawHud(ctx, { paused, touch });
}

createLoop({ update, render }).start();
