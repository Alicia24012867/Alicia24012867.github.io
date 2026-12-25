import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fixtureBundle } from '../content/private.mjs';

/**
 * Starts the sign-in service for the contract's checks (check.mjs), with the made-up locked
 * documents of docs/api/fixtures/private:
 *
 *   npm run api:issuer
 *   npm run api:check -- http://localhost:8080
 *
 * It is examples/contract_issuer.rs in the service's own repository,
 * github.com/Alicia24012867/auth, which also explains the options. This looks for a clone of it
 * beside this repository, or where AUTH_DIR says, and has Cargo compile and run it.
 */
const auth = path.resolve(
  process.env.AUTH_DIR || path.join(import.meta.dirname, '../../../../auth'),
);
const stop = (message) => {
  console.error(message);
  process.exit(1);
};
if (!fs.existsSync(path.join(auth, 'examples/contract_issuer.rs')))
  stop(
    `找不到登录服务的代码：${auth}\n` +
      '  它有自己的仓库。先克隆到那里，再运行一次：\n' +
      `    git clone https://github.com/Alicia24012867/auth.git '${auth}'\n` +
      '  如果已经克隆在别处，用 AUTH_DIR 指明位置。',
  );
const options = process.argv.slice(2);
if (!options.includes('--documents')) options.push('--documents', fixtureBundle);
const issuer = spawn(
  'cargo',
  ['run', '--quiet', '--locked', '--example', 'contract_issuer', '--', ...options],
  { cwd: auth, stdio: 'inherit' },
);
issuer.on('error', () => stop('运行登录服务需要 Rust：https://rustup.rs'));
issuer.on('exit', (code) => process.exit(code ?? 0));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => issuer.kill(signal));
