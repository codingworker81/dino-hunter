import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const test = globalThis.__dinoTest;
const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const read = (p) => readFileSync(join(pub, p), 'utf8');

const version = /VERSION\s*=\s*'([^']+)'/.exec(read('js/core/version.js'))[1];

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const jsFiles = walk(join(pub, 'js')).filter((p) => p.endsWith('.js'));

test('버전: version.js, index.html, sw.js 캐시명, package.json, ?v= 쿼리가 모두 같다', () => {
  const html = read('index.html');
  const sw = read('sw.js');
  assert.match(html, new RegExp(`id="version-label"[^>]*>v${version}<`));
  assert.ok(sw.includes(`'dino-hunter-v${version}'`), 'sw.js 캐시명');
  const pkg = JSON.parse(readFileSync(join(pub, '..', 'package.json'), 'utf8'));
  assert.equal(pkg.version, version, 'package.json');
  const sources = [html, read('css/style.css'), ...jsFiles.map((f) => readFileSync(f, 'utf8'))];
  let count = 0;
  for (const s of sources) {
    for (const m of s.matchAll(/\?v=([\d.]+)/g)) {
      assert.equal(m[1], version, '?v= 쿼리');
      count++;
    }
  }
  assert.ok(count > 0);
});

test('모듈: 상대 경로 import는 모두 ?v= 쿼리를 가진다(모듈이 중복 로드되지 않게)', () => {
  for (const f of jsFiles) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/from\s+'(\.[^']+)'/g)) {
      assert.match(m[1], /\?v=/, `${f}: ${m[1]}`);
    }
  }
});

test('logic/: DOM·Canvas를 쓰지 않고 config.js만 import한다', () => {
  const dir = join(pub, 'js', 'logic');
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
    const src = readFileSync(join(dir, f), 'utf8').replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(src, /\b(document|window|navigator|canvas|localStorage)\b/i, f);
    for (const m of src.matchAll(/from\s+'([^']+)'/g)) {
      assert.match(m[1], /^(\.\.\/config\.js|\.\/[a-z]+\.js)(\?v=[\d.]+)?$/, `${f}: ${m[1]}`);
    }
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
  // 반대 방향: public 아래 모든 파일(sw.js 자신과 .gitkeep 제외)이 목록에 있어야 오프라인에서 빠짐없이 뜬다
  const all = walk(pub).filter((p) => !/[\\/](sw\.js|\.gitkeep)$/.test(p));
  for (const abs of all) {
    const rel = './' + abs.slice(pub.length + 1).replaceAll('\\', '/');
    assert.ok(files.includes(rel), `precache 누락: ${rel}`);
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
