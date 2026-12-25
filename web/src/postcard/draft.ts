import { postcards, type PostcardPicture } from '../config/postcards.ts';

/** What a visitor has written so far. It stays in the tab until it is closed. */
export interface Draft {
  picture: PostcardPicture;
  words: string;
  name: string;
}
type Store = Pick<Storage, 'getItem' | 'setItem'>;

export const draftKey = 'alicia-postcard';
/** What a card has room for. */
export const limits = { words: 320, name: 40 };

const clip = (value: unknown, limit: number) =>
  typeof value === 'string' ? value.slice(0, limit) : '';

export function readDraft(store: Store | undefined): Draft {
  let kept: Partial<Record<keyof Draft, unknown>> = {};
  try {
    kept = JSON.parse(store?.getItem(draftKey) ?? '{}') ?? {};
  } catch {
    // Without storage, or with something else in its place, the card begins empty.
  }
  return {
    picture: (postcards.find(({ stamp }) => stamp === kept.picture) ?? postcards[0]).stamp,
    words: clip(kept.words, limits.words),
    name: clip(kept.name, limits.name),
  };
}

export function keepDraft(store: Store | undefined, draft: Draft) {
  try {
    store?.setItem(draftKey, JSON.stringify(draft));
  } catch {
    // The words stay on the card for as long as it is open.
  }
}

const day = new Intl.DateTimeFormat('en', { dateStyle: 'full' });
const hour = new Intl.DateTimeFormat('en', { timeStyle: 'short' });
/** When a card was written, and in which weather: two short lines at its foot. */
export const writtenAt = (date: Date, weather: string) => [
  day.format(date),
  `${hour.format(date)} · ${weather}`,
];

/** A day of the visitor's calendar, as the name of a saved card has it. */
export const dayOf = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');

/** The address of an email with the words of the card, to be sent by the visitor. */
export function mailOf({ words, name }: Draft, written: string[], to: string) {
  const signed = name.trim();
  const subject = signed ? `A postcard from ${signed}` : 'A postcard for you';
  const lines = [...words.trim().split('\n'), ''];
  if (signed) lines.push(`— ${signed}`, '');
  lines.push(...written, 'On a postcard from nymphilia.com');
  // Lines of an email end as they do in the mail itself.
  const body = encodeURIComponent(lines.join('\r\n'));
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${body}`;
}
