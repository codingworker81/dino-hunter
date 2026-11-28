// 헤드리스 테스트 하네스: tests/ 아래의 *.test.js 파일을 모두 불러와 실행한다.
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const cases = [];

export function test(name, fn) {
  cases.push({ name, fn });
}

globalThis.__dinoTest = test;

const files = readdirSync(here).filter((f) => f.endsWith('.test.js')).sort();
for (const f of files) {
  await import(pathToFileURL(join(here, f)).href);
}

let failed = 0;
for (const { name, fn } of cases) {
  try {
    await fn();
    console.log(`  ok   ${name}`);
  } catch (e) {
    failed++;
    console.log(`  FAIL ${name}\n       ${e && e.message ? e.message : e}`);
  }
}

console.log(`\n${cases.length - failed}/${cases.length} passed`);
process.exit(failed ? 1 : 0);
