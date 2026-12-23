import { chosen, pictures, type StampPicture } from '../config/stamps.ts';

/** The picture on the stamp of the text at `path`. */
export function pictureOf(path: string): StampPicture {
  if (Object.hasOwn(chosen, path)) return chosen[path]!;
  let sum = 0;
  for (const letter of path) sum = (sum * 31 + letter.codePointAt(0)!) >>> 0;
  return pictures[sum % pictures.length]!;
}

/** What has been read to its end, and the day, by address. It stays in this browser. */
export type Marks = Record<string, string>;
type Store = Pick<Storage, 'getItem' | 'setItem'>;

export const marksKey = 'alicia-read';
export const marksLimit = 500;

/** The marks kept; anything unreadable counts as none. */
export function keptMarks(store: Store | undefined): Marks {
  try {
    const kept: unknown = JSON.parse(store?.getItem(marksKey) ?? 'null');
    if (!kept || typeof kept !== 'object' || Array.isArray(kept)) return {};
    return Object.fromEntries(
      Object.entries(kept).filter(
        ([, day]) => /^\d{4}-\d\d-\d\d$/.test(String(day)) && Date.parse(day) > 0,
      ),
    );
  } catch {
    return {};
  }
}

/** A day of the visitor's calendar, as it is kept. */
export const dayOf = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');

/** Marks a text as read on a day. The first mark stays; past the limit the oldest go. */
export function keepMark(store: Store | undefined, path: string, day: string): Marks {
  const marks = keptMarks(store);
  if (marks[path]) return marks;
  const all = [...Object.entries(marks), [path, day] as const].slice(-marksLimit);
  const next = Object.fromEntries(all);
  try {
    store?.setItem(marksKey, JSON.stringify(next));
  } catch {
    // Without storage the mark lasts as long as the page.
  }
  return next;
}
