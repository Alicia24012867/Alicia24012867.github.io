import fs from 'node:fs';
import { parseDocument } from 'yaml';

// A reader reaches a level through the sign-in service's group of the same name.
const levelName = /^[a-z][a-z0-9-]{0,31}$/;

/**
 * The names of the levels in `file`, lowest first, as `levels: [friends, family]`. Without the
 * file there is one level, and no document names it.
 */
export function readLevels(file, label = file) {
  let source;
  try {
    source = fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  // Build logs are public, so a problem names its line and never quotes the file. A warning
  // means a name was lost, such as one that starts with !, so it fails too.
  const document = parseDocument(source, { uniqueKeys: true, logLevel: 'error' });
  const problem = document.errors[0] ?? document.warnings[0];
  if (problem) {
    const line = problem.linePos?.[0]?.line;
    throw new Error(`${label}: 格式有误${line ? `，请检查第 ${line} 行` : ''}`);
  }
  const levels = document.toJS()?.levels;
  const names = Array.isArray(levels)
    ? levels.map((name) => (typeof name === 'string' ? name.trim() : ''))
    : [];
  if (!names.length || names.some((name) => !name))
    throw new Error(`${label}: 请从低到高列出等级名，例如 levels: [friends, family]`);
  if (!names.every((name) => levelName.test(name)))
    throw new Error(
      `${label}: 等级名要和登录服务里的分组名相同，以小写字母开头，只用小写字母、数字和 -`,
    );
  if (new Set(names).size < names.length) throw new Error(`${label}: 等级名不能重复`);
  return names;
}
