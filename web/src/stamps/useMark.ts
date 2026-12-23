import { useSyncExternalStore } from 'react';
import { dayOf, keepMark, keptMarks, marksKey, type Marks } from './marks';

const store = () => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
};

let marks: Marks | undefined;
const watching = new Set<() => void>();
const tell = () => watching.forEach((each) => each());

window.addEventListener('storage', ({ key }) => {
  if (key !== marksKey && key !== null) return;
  marks = undefined;
  tell();
});

function subscribe(changed: () => void) {
  watching.add(changed);
  return () => watching.delete(changed);
}

const all = () => (marks ??= keptMarks(store()));

/** The days of all that was read to its end in this browser. */
export const useMarks = () => useSyncExternalStore(subscribe, all);

/** The day the text at `path` was read to its end, if it was. */
export const useMark = (path: string): string | undefined =>
  useSyncExternalStore(subscribe, () => all()[path]);

/** Puts today's mark on the text at `path`. */
export function mark(path: string) {
  // Where nothing can be kept, those of this visit stay together here.
  marks = { ...marks, ...keepMark(store(), path, dayOf(new Date())) };
  tell();
}
