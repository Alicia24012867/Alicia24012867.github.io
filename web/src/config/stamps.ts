/**
 * The stamps on posts. A picture is cut from one of the site's paintings
 * (scripts/stamps.py), the value of a stamp is the minutes its text takes, and the postmark over
 * it says that the visitor has read the text to its end.
 */
export const pictures = [
  'her',
  'gulls',
  'lighthouse',
  'cosmos',
  'observatory',
  'harbour',
  'sail',
  'letters',
  'vase',
  'book',
  'headphones',
  'laptop',
  'crescent',
  'lamp',
] as const;
export type StampPicture = (typeof pictures)[number];

/** Pictures chosen by hand, by the text's name (sharing.mjs). Any other text gets one by itself,
 * always the same. */
export const chosen: Record<string, StampPicture> = {
  '/blog/go_live/': 'letters',
  '/blog/before_20th_birthday/': 'sail',
  '/blog/moments/': 'lighthouse',
  '/blog/thoughts_on_ai/': 'laptop',
};
