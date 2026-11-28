// 키보드와 화면 하단 가상 패드를 같은 액션 상태로 통합한다. 멀티터치 지원.
const KEY_MAP = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Space: 'jump',
  KeyZ: 'attack',
};
const ACTIONS = ['left', 'right', 'jump', 'attack'];

export function isTouchDevice() {
  return (
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

// padRoot: [data-action] 버튼을 가진 요소, pauseButton: 일시정지 버튼
export function createInput({ padRoot, pauseButton }) {
  const state = { left: false, right: false, jump: false, attack: false };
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
    if (e.code === 'KeyP') {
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
        sync();
      });
      const up = (e) => {
        touches[a].delete(e.pointerId);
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
    });
  }

  return {
    state,
    // 일시정지가 눌렸으면 true를 한 번만 돌려준다
    takePause() {
      const p = pausePressed;
      pausePressed = false;
      return p;
    },
  };
}
