import { VERSION } from './core/version.js?v=0.1.8';
import { CONFIG } from './config.js?v=0.1.8';
import { setupPwa } from './core/pwa.js?v=0.1.8';
import { createLoop } from './core/loop.js?v=0.1.8';
import { createInput, isTouchDevice } from './core/input.js?v=0.1.8';
import { layoutCanvas } from './core/screen.js?v=0.1.8';
import { createCamera, updateCamera } from './core/camera.js?v=0.1.8';
import { createGame, updateGame } from './logic/game.js?v=0.1.8';
import { STAGES } from './levels/index.js?v=0.1.8';
import { drawBackground } from './render/background.js?v=0.1.8';
import { drawTiles, drawMarkers } from './render/world.js?v=0.1.8';
import { drawPlayer, drawHud } from './render/draw.js?v=0.1.8';
import { drawEnemies, drawParticles, drawItems, drawRocks } from './render/entities.js?v=0.1.8';
import { drawBoss, drawBossBar } from './render/boss.js?v=0.1.8';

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

// 개발·확인용: 주소에 ?stage=2 처럼 붙이면 그 스테이지부터 시작한다
const stageParam = Number(new URLSearchParams(location.search).get('stage'));
const startStage = Number.isInteger(stageParam) && stageParam >= 1 && stageParam <= STAGES.length ? stageParam - 1 : 0;
const game = createGame(STAGES, startStage);
// 개발·확인용: ?stage= 를 쓸 때만 콘솔에서 게임 상태를 볼 수 있게 한다(window.dinoGame)
if (startStage > 0 || stageParam === 1) window.dinoGame = game;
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
  // 보스전 중에는 아레나에 카메라를 고정한다
  updateCamera(camera, game.player, game.level, snap, game.arenaLocked ? game.arena.x : null);
}

function render() {
  ctx.setTransform(view.kx, 0, 0, view.ky, 0, 0);
  ctx.imageSmoothingEnabled = false;

  const horizonY = (game.level.height - 3) * CONFIG.tile - camera.y;
  const time = performance.now() / 1000;
  drawBackground(ctx, camera, horizonY, game.theme, time);

  // 화면 흔들림: 남은 시간에 비례하는 작은 무작위 오프셋
  const k = game.shake / CONFIG.feel.shakeTime;
  const sx = k > 0 ? Math.round((Math.random() * 2 - 1) * CONFIG.feel.shakeAmp * k) : 0;
  const sy = k > 0 ? Math.round((Math.random() * 2 - 1) * CONFIG.feel.shakeAmp * k) : 0;

  ctx.save();
  ctx.translate(-Math.round(camera.x) + sx, -Math.round(camera.y) + sy);
  drawTiles(ctx, game.level, camera, game.theme, time);
  drawMarkers(ctx, game.level, game.checkpoint);
  drawItems(ctx, game.items, time);
  drawEnemies(ctx, game.enemies);
  drawRocks(ctx, game.spawners);
  drawBoss(ctx, game.boss, time);
  // 무적 중에는 깜빡인다(0.1초 간격)
  const blink = game.invuln > 0 && Math.floor(game.invuln * 10) % 2 === 1;
  drawPlayer(ctx, game.player, { blink, hurt: game.knockback > 0, time });
  drawParticles(ctx, game.particles);
  ctx.restore();

  drawBossBar(ctx, game.boss);
  drawHud(ctx, { paused, touch, game });
}

createLoop({ update, render }).start();
