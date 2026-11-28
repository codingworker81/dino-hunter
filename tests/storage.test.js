import assert from 'node:assert/strict';
import { createStorage, sanitize, DEFAULTS, STORAGE_KEY } from '../public/js/core/storage.js';

const test = globalThis.__dinoTest;

// localStorage 흉내
function fakeBackend(initial) {
  const map = new Map(initial === undefined ? [] : [[STORAGE_KEY, initial]]);
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    raw: () => map.get(STORAGE_KEY),
  };
}

test('저장: 처음에는 기본값(최고 점수 0, 소리 켜짐, 진행 0)', () => {
  const s = createStorage({ backend: fakeBackend() });
  assert.deepEqual(s.get(), { ...DEFAULTS });
  assert.deepEqual(DEFAULTS, { highScore: 0, muted: false, progress: 0, padSize: 1, padOpacity: 1, diagnostics: false });
});

test('저장: 최고 점수·음소거·진행을 저장하고 다시 불러온다', () => {
  const b = fakeBackend();
  const s = createStorage({ backend: b });
  assert.equal(s.recordScore(1200), true);
  assert.equal(s.recordScore(800), false, '낮은 점수는 기록하지 않는다');
  s.setMuted(true);
  assert.equal(s.recordProgress(2), true);
  assert.equal(s.recordProgress(1), false, '뒤 스테이지로는 돌아가지 않는다');
  const again = createStorage({ backend: b });
  assert.deepEqual(again.get(), { ...DEFAULTS, highScore: 1200, muted: true, progress: 2 });
});

test('저장: 깨진 JSON이면 기본값으로 시작한다', () => {
  const s = createStorage({ backend: fakeBackend('{이건 JSON이 아님') });
  assert.deepEqual(s.get(), { ...DEFAULTS });
});

test('저장: 잘못된 값은 그 항목만 기본값으로 바꾼다', () => {
  const s = createStorage({ backend: fakeBackend(JSON.stringify({ highScore: 'abc', muted: true, progress: 99 })) });
  assert.deepEqual(s.get(), { ...DEFAULTS, muted: true });
  assert.deepEqual(sanitize({ highScore: -5, muted: 'yes', progress: 1.5 }), { ...DEFAULTS });
  assert.deepEqual(sanitize(null), { ...DEFAULTS });
  assert.deepEqual(sanitize([1, 2]), { ...DEFAULTS });
  assert.deepEqual(sanitize({ highScore: 500, muted: false, progress: 1 }), { ...DEFAULTS, highScore: 500, progress: 1 });
});

test('저장: localStorage를 쓸 수 없어도(사생활 보호 모드) 메모리로 동작한다', () => {
  const s = createStorage({ backend: null });
  assert.equal(s.available, false);
  assert.equal(s.recordScore(300), true);
  assert.equal(s.get().highScore, 300);
});

test('저장: 쓰기가 실패해도(저장 공간 부족) 오류 없이 계속한다', () => {
  const b = fakeBackend();
  b.setItem = () => {
    throw new Error('QuotaExceededError');
  };
  const s = createStorage({ backend: b });
  assert.doesNotThrow(() => s.recordScore(100));
  assert.equal(s.get().highScore, 100);
});

test('저장: 패드 크기·진하기는 세 단계를 돌고, 진단 표시는 켜고 끈다', () => {
  const b = fakeBackend();
  const s = createStorage({ backend: b });
  assert.equal(s.cycle('padSize'), 2);
  assert.equal(s.cycle('padSize'), 0);
  assert.equal(s.cycle('padOpacity'), 2);
  assert.equal(s.cycle('highScore'), null, '다른 항목은 돌리지 않는다');
  s.setDiagnostics(true);
  assert.deepEqual(createStorage({ backend: b }).get(), { ...DEFAULTS, padSize: 0, padOpacity: 2, diagnostics: true });
  assert.deepEqual(sanitize({ padSize: 5, padOpacity: -1, diagnostics: 'yes' }), { ...DEFAULTS });
});