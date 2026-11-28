import assert from 'node:assert/strict';

const test = globalThis.__dinoTest;

test('하네스가 동작한다', () => {
  assert.equal(1 + 1, 2);
});
