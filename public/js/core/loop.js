import { CONFIG } from '../config.js?v=0.1.10';

// 경과 시간을 고정 스텝 횟수로 바꾼다. 큰 dt는 maxDt로 자른다. (DOM 무관, 테스트 가능)
export function createAccumulator(step = CONFIG.step, maxDt = CONFIG.maxFrameDt) {
  let acc = 0;
  return {
    advance(dt) {
      acc += Math.min(Math.max(dt, 0), maxDt);
      let n = 0;
      while (acc >= step - 1e-9) {
        acc -= step;
        n++;
      }
      return n;
    },
    reset() {
      acc = 0;
    },
  };
}

// requestAnimationFrame 기반 고정 타임스텝 루프
export function createLoop({ update, render }) {
  const acc = createAccumulator();
  let last = null;
  let id = 0;
  let running = false;

  function frame(t) {
    if (!running) return;
    const dt = last === null ? 0 : (t - last) / 1000;
    last = t;
    const n = acc.advance(dt);
    for (let i = 0; i < n; i++) update(CONFIG.step);
    render();
    id = requestAnimationFrame(frame);
  }

  // 탭이 다시 보일 때 시간 기준을 새로 잡는다
  document.addEventListener('visibilitychange', () => {
    last = null;
    acc.reset();
  });

  return {
    start() {
      if (running) return;
      running = true;
      last = null;
      acc.reset();
      id = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(id);
    },
  };
}
