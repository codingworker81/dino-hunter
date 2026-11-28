import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const test = globalThis.__dinoTest;
const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const read = (p) => readFileSync(join(pub, p), 'utf8');

const version = /VERSION\s*=\s*'([^']+)'/.exec(read('js/core/version.js'))[1];

test('버전: version.js, index.html, sw.js 캐시명, ?v= 쿼리가 모두 같다', () => {
  const html = read('index.html');
  const sw = read('sw.js');
  const main = read('js/main.js');
  assert.match(html, new RegExp(`id="version-label"[^>]*>v${version}<`));
  assert.ok(sw.includes(`'dino-hunter-v${version}'`), 'sw.js 캐시명');
  for (const m of [...html.matchAll(/\?v=([\d.]+)/g), ...main.matchAll(/\?v=([\d.]+)/g)]) {
    assert.equal(m[1], version, '?v= 쿼리');
  }
});

test('manifest: 필수 항목과 상대경로', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  for (const k of ['name', 'short_name', 'start_url', 'scope', 'theme_color', 'background_color']) {
    assert.ok(m[k], k);
  }
  assert.equal(m.display, 'standalone');
  assert.equal(m.orientation, 'landscape');
  assert.ok(!m.start_url.startsWith('/') && !m.scope.startsWith('/'), '절대경로 금지');
  const sizes = m.icons.map((i) => `${i.sizes}:${i.purpose}`);
  assert.ok(sizes.includes('192x192:any'));
  assert.ok(sizes.includes('512x512:any'));
  assert.ok(sizes.includes('512x512:maskable'));
  for (const i of m.icons) assert.ok(existsSync(join(pub, i.src)), i.src);
});

test('sw.js: precache 목록의 파일이 모두 존재한다', () => {
  const sw = read('sw.js');
  const list = /const PRECACHE = \[([\s\S]*?)\];/.exec(sw)[1];
  const files = [...list.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.ok(files.length > 0);
  for (const f of files) {
    assert.ok(f.startsWith('./'), `상대경로: ${f}`);
    if (f === './') continue;
    assert.ok(existsSync(join(pub, f)), `없는 파일: ${f}`);
  }
});

test('아이콘: PNG 시그니처와 크기', () => {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const expect = { 'icon-192.png': 192, 'icon-512.png': 512, 'icon-maskable-512.png': 512 };
  for (const [name, size] of Object.entries(expect)) {
    const buf = readFileSync(join(pub, 'icons', name));
    assert.ok(buf.subarray(0, 8).equals(sig), name);
    assert.equal(buf.readUInt32BE(16), size);
    assert.equal(buf.readUInt32BE(20), size);
  }
});
