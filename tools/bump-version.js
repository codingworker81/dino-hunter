// 버전을 올리고 관련된 모든 곳을 함께 갱신한다.
// 사용: node tools/bump-version.js          (패치 +1)
//       node tools/bump-version.js 0.2.0    (직접 지정)
// 갱신 대상: version.js, index.html 라벨, sw.js 캐시명, package.json, public 안의 모든 ?v= 쿼리
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');

const versionFile = join(pub, 'js/core/version.js');
const current = /VERSION\s*=\s*'([^']+)'/.exec(readFileSync(versionFile, 'utf8'))[1];

let next = process.argv[2];
if (!next) {
  const [a, b, c] = current.split('.').map(Number);
  next = `${a}.${b}.${c + 1}`;
}
if (!/^\d+\.\d+\.\d+$/.test(next)) {
  console.error('버전 형식이 올바르지 않습니다:', next);
  process.exit(1);
}

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

function edit(file, fn) {
  const src = readFileSync(file, 'utf8');
  const out = fn(src);
  if (out !== src) writeFileSync(file, out);
}

for (const f of walk(pub).filter((p) => /\.(js|html|css)$/.test(p))) {
  edit(f, (s) => s.replace(/\?v=\d+\.\d+\.\d+/g, `?v=${next}`));
}
edit(versionFile, (s) => s.replace(/VERSION\s*=\s*'[^']+'/, `VERSION = '${next}'`));
edit(join(pub, 'index.html'), (s) =>
  s.replace(/(id="version-label"[^>]*>)v[\d.]+(<)/, `$1v${next}$2`)
);
edit(join(pub, 'sw.js'), (s) => s.replace(/dino-hunter-v[\d.]+/, `dino-hunter-v${next}`));
edit(join(root, 'package.json'), (s) => s.replace(/"version":\s*"[^"]+"/, `"version": "${next}"`));

console.log(`${current} -> ${next}`);
