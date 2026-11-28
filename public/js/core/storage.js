// 최고 점수, 음소거, 진행 스테이지를 localStorage에 저장한다.
// 저장된 값이 잘못되었거나 localStorage를 쓸 수 없으면(사생활 보호 모드 등) 기본값으로 동작한다.
// backend를 넘기면 그것을 쓴다(테스트용). getItem/setItem만 있으면 된다.

export const STORAGE_KEY = 'dino-hunter:v1';
export const DEFAULTS = Object.freeze({ highScore: 0, muted: false, progress: 0 });
const MAX_SCORE = 999999999;

// 값 하나씩 검사해서 잘못된 항목만 기본값으로 바꾼다
export function sanitize(raw, stageCount = 3) {
  const out = { ...DEFAULTS };
  if (!raw || typeof raw !== 'object') return out;
  if (Number.isInteger(raw.highScore) && raw.highScore >= 0 && raw.highScore <= MAX_SCORE) out.highScore = raw.highScore;
  if (typeof raw.muted === 'boolean') out.muted = raw.muted;
  if (Number.isInteger(raw.progress) && raw.progress >= 0 && raw.progress < stageCount) out.progress = raw.progress;
  return out;
}

function defaultBackend() {
  try {
    const ls = globalThis.localStorage;
    if (!ls) return null;
    const probe = STORAGE_KEY + ':probe';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    return null;
  }
}

export function createStorage({ backend = defaultBackend(), stageCount = 3 } = {}) {
  let data = { ...DEFAULTS };
  if (backend) {
    try {
      const text = backend.getItem(STORAGE_KEY);
      if (text) data = sanitize(JSON.parse(text), stageCount);
    } catch {
      data = { ...DEFAULTS }; // 깨진 JSON
    }
  }

  function save() {
    if (!backend) return false;
    try {
      backend.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false; // 저장 공간 부족 등. 게임은 계속한다
    }
  }

  return {
    get: () => ({ ...data }),
    // 점수가 기록보다 높으면 갱신하고 true
    recordScore(score) {
      if (!Number.isFinite(score) || score <= data.highScore) return false;
      data.highScore = Math.min(MAX_SCORE, Math.floor(score));
      save();
      return true;
    },
    setMuted(m) {
      data.muted = !!m;
      save();
    },
    // 도달한 스테이지(0부터). 더 앞선 스테이지만 기록한다
    recordProgress(stageIndex) {
      if (!Number.isInteger(stageIndex) || stageIndex <= data.progress || stageIndex >= stageCount) return false;
      data.progress = stageIndex;
      save();
      return true;
    },
    resetProgress() {
      data.progress = 0;
      save();
    },
    available: !!backend,
  };
}
