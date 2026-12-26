import test from 'node:test';
import assert from 'node:assert/strict';
import { fullDay, postDay } from '../src/content/day.ts';

test('post days show the year only when it is not the current one', () => {
  const now = new Date(2026, 9, 14);
  assert.equal(postDay('2026-10-03', now), 'Oct 3');
  assert.equal(postDay('2026-10-03T23:30:00+08:00', now), 'Oct 3');
  assert.equal(postDay('2025-12-31', now), 'Dec 31, 2025');
  assert.equal(fullDay('2026-10-03T23:30:00+08:00'), 'Oct 3, 2026');
});
