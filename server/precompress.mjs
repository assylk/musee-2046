// Writes .br and .gz siblings for compressible files in a directory (run on
// dist/ at image build time) so server/serve.mjs can send them as-is.
// A compressed copy is kept only if it saves at least 10%.
//
//   node server/precompress.mjs dist

import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

const dir = path.resolve(process.argv[2] ?? 'dist');
const TEXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.ico']);
const BINARY = new Set(['.glb']); // models compress well too, but take longer: lighter settings

async function* walk(d) {
  for (const e of await readdir(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

let saved = 0, files = 0;
const t0 = Date.now();
for await (const file of walk(dir)) {
  const ext = path.extname(file).toLowerCase();
  if (!TEXT.has(ext) && !BINARY.has(ext)) continue;
  const { size } = await stat(file);
  if (size < 1024) continue;
  const data = await readFile(file);
  const big = BINARY.has(ext);
  const br = zlib.brotliCompressSync(data, {
    params: {
      [zlib.constants.BROTLI_PARAM_QUALITY]: big ? 6 : 11,
      [zlib.constants.BROTLI_PARAM_SIZE_HINT]: size,
    },
  });
  const gz = zlib.gzipSync(data, { level: 9 });
  for (const [buf, suffix] of [[br, '.br'], [gz, '.gz']]) {
    if (buf.length < size * 0.9) {
      await writeFile(file + suffix, buf);
      if (suffix === '.br') { saved += size - buf.length; files++; }
    }
  }
}
console.log(`[precompress] ${files} files, ${(saved / 1048576).toFixed(1)} MB saved with brotli (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
