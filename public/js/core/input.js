// 키보드와 화면 하단 가상 패드를 같은 액션 상태로 통합한다. 멀티터치 지원.
const KEY_MAP = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Space: 'jump',
  KeyZ: 'attack',
  Enter: 'confirm',
  NumpadEnter: 'confirm',
};
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'confirm'];
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function isTouchDevice() {
  return (
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

// padRoot: [data-action] 버튼을 가진 요소, pauseButton: 일시정지 버튼, tapTarget: 메뉴를 누를 수 있는 요소(캔버스)
export function createInput({ padRoot, pauseButton, tapTarget }) {
  const state = Object.fromEntries(ACTIONS.map((a) => [a, false]));
  const taps = []; // 누른 화면 좌표 { clientX, clientY }
  const keys = Object.fromEntries(ACTIONS.map((a) => [a, false]));
  const touches = Object.fromEntries(ACTIONS.map((a) => [a, new Set()])); // 액션별로 누르고 있는 pointerId
  let pausePressed = false;

  function sync() {
    for (const a of ACTIONS) state[a] = keys[a] || touches[a].size > 0;
  }

  function releaseAll() {
    for (const a of ACTIONS) {
      keys[a] = false;
      touches[a].clear();
    }
    sync();
  }

  window.addEventListener('keydown', (e) => {
    if (PAUSE_KEYS.has(e.code)) {
      if (!e.repeat) pausePressed = true;
      return;
    }
    const a = KEY_MAP[e.code];
    if (!a) return;
    e.preventDefault();
    keys[a] = true;
    sync();
  });
  window.addEventListener('keyup', (e) => {
    const a = KEY_MAP[e.code];
    if (!a) return;
    e.preventDefault();
    keys[a] = false;
    sync();
  });
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAll();
  });

  if (padRoot) {
    for (const btn of padRoot.querySelectorAll('[data-action]')) {
      const a = btn.dataset.action;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        touches[a].add(e.pointerId);
        btn.classList.add('pressed');
        sync();
      });
      const up = (e) => {
        touches[a].delete(e.pointerId);
        if (touches[a].size === 0) btn.classList.remove('pressed');
        sync();
      };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  if (pauseButton) {
    pauseButton.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pausePressed = true;
      pauseButton.classList.add('pressed');
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) {
      pauseButton.addEventListener(ev, () => pauseButton.classList.remove('pressed'));
    }
  }

  if (tapTarget) {
    tapTarget.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      taps.push({ clientX: e.clientX, clientY: e.clientY });
    });
  }

  return {
    state,
    // 지난번 이후 캔버스를 누른 좌표 목록을 돌려주고 비운다
    takeTaps() {
      return taps.splice(0, taps.length);
    },
    // 일시정지가 눌렸으면 true를 한 번만 돌려준다
    takePause() {
      const p = pausePressed;
      pausePressed = false;
      return p;
    },
  };
}
