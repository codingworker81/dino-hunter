import { VERSION } from './core/version.js?v=1.0.0';
import { CONFIG } from './config.js?v=1.0.0';
import { setupPwa } from './core/pwa.js?v=1.0.0';
import { createLoop } from './core/loop.js?v=1.0.0';
import { createInput, isTouchDevice } from './core/input.js?v=1.0.0';
import { layoutCanvas } from './core/screen.js?v=1.0.0';
import { createCamera, updateCamera } from './core/camera.js?v=1.0.0';
import { createStorage } from './core/storage.js?v=1.0.0';
import { createAudio } from './core/audio.js?v=1.0.0';
import { createGame, updateGame } from './logic/game.js?v=1.0.0';
import { createScreens, screenInput, screenTap, autoPause, toTitle } from './logic/screens.js?v=1.0.0';
import { STAGES } from './levels/index.js?v=1.0.0';
import { drawBackground } from './render/background.js?v=1.0.0';
import { drawTiles, drawMarkers } from './render/world.js?v=1.0.0';
import { drawPlayer, drawHud } from './render/draw.js?v=1.0.0';
import { drawEnemies, drawParticles, drawItems, drawRocks } from './render/entities.js?v=1.0.0';
import { drawBoss, drawBossBar } from './render/boss.js?v=1.0.0';
import { drawScreen } from './render/screens.js?v=1.0.0';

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
  tapTarget: canvas,
});
const storage = createStorage({ stageCount: STAGES.length });
const audio = createAudio({ muted: storage.get().muted });
const screens = createScreens();
const diagEl = document.getElementById('diag');

// 설정(패드 크기·진하기, 진단 표시)을 화면에 반영한다
function applySettings() {
  const d = storage.get();
  const root = document.documentElement.style;
  root.setProperty('--pad-btn', CONFIG.ui.padSizes[d.padSize].px + 'px');
  root.setProperty('--pad-opacity', String(CONFIG.ui.padOpacities[d.padOpacity].value));
  diagEl.hidden = !d.diagnostics;
}
applySettings();
const camera = createCamera();

let game = createGame(STAGES, 0);
let lastEpoch = -1;
let lastStage = 0;
let newRecord = false;
const ENDED = new Set(['gameover', 'ending', 'allclear']);

// 개발·확인용: 주소에 ?stage=2 처럼 붙이면 메뉴를 건너뛰고 그 스테이지부터 시작한다.
// 이때만 콘솔에서 게임 상태를 볼 수 있다(window.dinoGame).
const stageParam = Number(new URLSearchParams(location.search).get('stage'));
if (Number.isInteger(stageParam) && stageParam >= 1 && stageParam <= STAGES.length) {
  startGame(stageParam - 1);
  screens.screen = 'game';
}

function menuContext() {
  const d = storage.get();
  return {
    hasProgress: d.progress > 0,
    progressStage: d.progress,
    muted: audio.muted,
    padSize: d.padSize,
    padOpacity: d.padOpacity,
    diagnostics: d.diagnostics,
  };
}

function startGame(stageIndex) {
  game = createGame(STAGES, stageIndex);
  // 메뉴에서 누른 점프·공격 키가 게임 첫 프레임에 바로 쓰이지 않게 한다
  const p = game.player;
  p.jumpHeld = game.jumpHeld = !!input.state.jump;
  p.attackHeld = !!input.state.attack;
  lastEpoch = -1;
  lastStage = stageIndex;
  newRecord = false;
  if (startGame.debug) window.dinoGame = game;
}
startGame.debug = Number.isInteger(stageParam) && stageParam >= 1;
if (startGame.debug) window.dinoGame = game;

// 게임이 끝났거나 타이틀로 나갈 때 최고 점수를 기록한다
function record() {
  if (storage.recordScore(game.score.value)) newRecord = true;
}

function runCommand(cmd) {
  switch (cmd) {
    case 'start':
      startGame(0); // 이어하기 기록(가장 멀리 간 스테이지)은 그대로 둔다
      audio.play('select');
      break;
    case 'continue':
      startGame(storage.get().progress);
      audio.play('select');
      break;
    case 'quit':
      record();
      break;
    case 'toggleSound':
      audio.setMuted(!audio.muted);
      storage.setMuted(audio.muted);
      audio.play('select');
      break;
    case 'cycleSize':
      storage.cycle('padSize');
      applySettings();
      audio.play('select');
      break;
    case 'cycleOpacity':
      storage.cycle('padOpacity');
      applySettings();
      audio.play('select');
      break;
    case 'toggleDiag':
      storage.setDiagnostics(!storage.get().diagnostics);
      applySettings();
      audio.play('select');
      break;
    case 'pause':
    case 'resume':
      audio.play('menu');
      break;
    default:
      break;
  }
}

// 눌린 순간만 true인 메뉴 입력
let prevKeys = {};
function edges() {
  const s = input.state;
  const now = {
    prev: s.up || s.left,
    next: s.down || s.right,
    confirm: s.jump || s.attack || s.confirm,
  };
  const out = {};
  for (const k of Object.keys(now)) out[k] = now[k] && !prevKeys[k];
  prevKeys = now;
  out.back = input.takePause();
  return out;
}

// 앱이 백그라운드로 가면 자동 일시정지
document.addEventListener('visibilitychange', () => {
  if (document.hidden && autoPause(screens)) audio.play('menu');
});

// 캔버스를 누른 화면 좌표 → 논리 좌표
function toLogical(t) {
  const r = canvas.getBoundingClientRect();
  return { x: ((t.clientX - r.left) / r.width) * CONFIG.view.w, y: ((t.clientY - r.top) / r.height) * CONFIG.view.h };
}

function update(dt) {
  const act = edges();
  const taps = input.takeTaps();

  if (screens.screen !== 'game') {
    const before = screens.screen + screens.index;
    let cmd = screenInput(screens, act, menuContext());
    for (const t of taps) {
      const p = toLogical(t);
      cmd = screenTap(screens, p.x, p.y, menuContext()) || cmd;
    }
    if (cmd) runCommand(cmd);
    else if (screens.screen + screens.index !== before) audio.play('menu');
    return;
  }

  // 게임 중
  if (ENDED.has(game.status)) {
    // 게임오버·엔딩: 확인(또는 화면 터치)으로 타이틀로
    if (act.confirm || taps.length) {
      record();
      toTitle(screens);
      audio.play('select');
    }
    return;
  }
  const cmd = screenInput(screens, act, menuContext());
  if (cmd) {
    runCommand(cmd);
    return;
  }

  updateGame(game, input.state, dt);
  for (const ev of game.events) audio.play(ev);
  game.events.length = 0;
  if (ENDED.has(game.status)) record();
  if (game.stageIndex !== lastStage) {
    lastStage = game.stageIndex;
    storage.recordProgress(game.stageIndex);
  }

  // 리스폰(또는 다시 시작)하면 카메라를 바로 옮긴다
  const snap = game.epoch !== lastEpoch;
  lastEpoch = game.epoch;
  // 보스전 중에는 아레나에 카메라를 고정한다
  updateCamera(camera, game.player, game.level, snap, game.arenaLocked ? game.arena.x : null);
}

function renderGame(time) {
  const horizonY = (game.level.height - 3) * CONFIG.tile - camera.y;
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
  drawHud(ctx, { touch, game, newRecord });
}

// 진단 표시: 버전, 창 크기(innerWidth x innerHeight), 배율, devicePixelRatio, fps
let frames = 0;
let diagT = performance.now();
function updateDiag(now) {
  frames++;
  const elapsed = (now - diagT) / 1000;
  if (elapsed < CONFIG.ui.diagInterval) return;
  const fps = Math.round(frames / elapsed);
  frames = 0;
  diagT = now;
  if (diagEl.hidden) return;
  const dpr = window.devicePixelRatio || 1;
  diagEl.textContent =
    `v${VERSION}  ${window.innerWidth}x${window.innerHeight}  x${view.scale}  dpr${dpr}  ${fps}fps`;
}

function render() {
  updateDiag(performance.now());
  ctx.setTransform(view.kx, 0, 0, view.ky, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const time = performance.now() / 1000;
  const s = screens.screen;
  if (s === 'game' || s === 'paused') renderGame(time);
  if (s !== 'game') {
    drawScreen(ctx, screens, {
      time,
      touch,
      version: VERSION,
      highScore: storage.get().highScore,
      mctx: menuContext(),
    });
  }
}

createLoop({ update, render }).start();
