import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Starts the sign-in service that the contract tests sign in through (check.mjs):
 *
 *   npm run api:issuer -- --site http://localhost:8080
 *
 * It is examples/contract_issuer.rs in the sign-in service's own repository,
 * github.com/Alicia24012867/auth, which also explains the options. This looks for a clone of it
 * beside this repository, or where AUTH_DIR says, and has Cargo compile and run it.
 */
const auth = path.resolve(
  process.env.AUTH_DIR || path.join(import.meta.dirname, '../../../../auth'),
);
const has = (file) => fs.existsSync(path.join(auth, file));
const stop = (message) => {
  console.error(message);
  process.exit(1);
};

if (has('examples/contract_issuer.rs')) {
  const run = ['run', '--quiet', '--locked', '--example', 'contract_issuer', '--'];
  const issuer = spawn('cargo', [...run, ...process.argv.slice(2)], {
    cwd: auth,
    stdio: 'inherit',
  });
  issuer.on('error', () => stop('运行登录服务需要 Rust：https://rustup.rs'));
  issuer.on('exit', (code) => process.exit(code ?? 0));
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => issuer.kill(signal));
} else if (has('scripts/contract-issuer.ts')) {
  // The first version, a Node program, for as long as a clone may still hold it.
  if (!has('node_modules')) stop(`登录服务还没有装依赖，先运行：npm ci --prefix '${auth}'`);
  await import(pathToFileURL(path.join(auth, 'scripts/contract-issuer.ts')));
} else {
  stop(
    `找不到登录服务的代码：${auth}\n` +
      '  它有自己的仓库。先克隆到那里，再运行一次：\n' +
      `    git clone https://github.com/Alicia24012867/auth.git '${auth}'\n` +
      '  如果已经克隆在别处，用 AUTH_DIR 指明位置。',
  );
}
