import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Starts the sign-in service that the contract tests sign in through (check.mjs):
 *
 *   npm run api:issuer -- --site http://localhost:8080
 *
 * It is scripts/contract-issuer.ts in the sign-in service's own repository,
 * github.com/Alicia24012867/auth, which also explains the options. This looks for a clone of it
 * beside this repository, or where AUTH_DIR says.
 */
const auth = path.resolve(
  process.env.AUTH_DIR || path.join(import.meta.dirname, '../../../../auth'),
);
const issuer = path.join(auth, 'scripts/contract-issuer.ts');

if (!fs.existsSync(issuer)) {
  console.error(
    `找不到登录服务的代码：${auth}\n` +
      '  它有自己的仓库。先克隆到那里，装好依赖，再运行一次：\n' +
      `    git clone https://github.com/Alicia24012867/auth.git '${auth}'\n` +
      `    npm ci --prefix '${auth}'\n` +
      '  如果已经克隆在别处，用 AUTH_DIR 指明位置。',
  );
  process.exit(1);
}
if (!fs.existsSync(path.join(auth, 'node_modules'))) {
  console.error(`登录服务还没有装依赖，先运行：npm ci --prefix '${auth}'`);
  process.exit(1);
}
await import(pathToFileURL(issuer));
