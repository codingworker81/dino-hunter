import { VERSION } from './core/version.js?v=0.1.2';
import { CONFIG } from './config.js?v=0.1.2';
import { setupPwa } from './core/pwa.js?v=0.1.2';
import { createLoop } from './core/loop.js?v=0.1.2';
import { createInput, isTouchDevice } from './core/input.js?v=0.1.2';
import { layoutCanvas } from './core/screen.js?v=0.1.2';
import { createCamera, updateCamera } from './core/camera.js?v=0.1.2';
import { createGame, updateGame } from './logic/game.js?v=0.1.2';
import { STAGE1 } from './levels/stage1.js?v=0.1.2';
import { drawBackground } from './render/background.js?v=0.1.2';
import { drawTiles, drawMarkers } from './render/world.js?v=0.1.2';
import { drawPlayer, drawHud } from './render/draw.js?v=0.1.2';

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

const game = createGame(STAGE1);
const camera = createCamera();
let lastEpoch = 0;
let paused = false;
updateCamera(camera, game.player, game.level, true);

function update(dt) {
  if (input.takePause()) paused = !paused;
  if (paused) return;
  updateGame(game, input.state, dt);
  // 리스폰(또는 다시 시작)하면 카메라를 바로 옮긴다
  const snap = game.epoch !== lastEpoch;
  lastEpoch = game.epoch;
  updateCamera(camera, game.player, game.level, snap);
}

function render() {
  ctx.setTransform(view.kx, 0, 0, view.ky, 0, 0);
  ctx.imageSmoothingEnabled = false;

  const horizonY = (game.level.height - 3) * CONFIG.tile - camera.y;
  drawBackground(ctx, camera, horizonY);

  ctx.save();
  ctx.translate(-Math.round(camera.x), -Math.round(camera.y));
  drawTiles(ctx, game.level, camera);
  drawMarkers(ctx, game.level, game.checkpoint);
  drawPlayer(ctx, game.player);
  ctx.restore();

  drawHud(ctx, { paused, touch, status: game.status });
}

createLoop({ update, render }).start();
