import { readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';

const folder = process.argv[2];
if (!folder) throw new Error('请指定要压缩的目录：node scripts/compress.mjs <目录>');

for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
  if (
    !entry.isFile() ||
    !/\.(?:html|css|m?js|svg|xml|json|txt|webmanifest|wasm|bcmap)$/i.test(entry.name)
  )
    continue;
  const file = path.join(entry.parentPath, entry.name);
  const original = readFileSync(file);
  const compressed = brotliCompressSync(original, {
    params: {
      [constants.BROTLI_PARAM_QUALITY]: 11,
      [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT,
    },
  });
  const copy = file + '.br';
  if (compressed.length >= original.length) {
    rmSync(copy, { force: true });
    continue;
  }
  writeFileSync(copy, compressed);
  const { mtimeMs } = statSync(file);
  utimesSync(copy, mtimeMs / 1000, mtimeMs / 1000);
}
