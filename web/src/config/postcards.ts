/**
 * The postcards a visitor can write from the guestbook. Each is one of the site's paintings
 * (postcard/paintings.ts), with the stamp that was cut from it (scripts/stamps.py) and a line under
 * the picture.
 */
export const postcards = [
  { stamp: 'her', line: 'Under a summer sky' },
  { stamp: 'lighthouse', line: 'Where the lighthouse stands' },
  { stamp: 'vase', line: 'From the desk by the window' },
  { stamp: 'lamp', line: 'By lamplight, late' },
  { stamp: 'observatory', line: 'From the observatory, under the stars' },
] as const;
export type PostcardPicture = (typeof postcards)[number]['stamp'];

/** What stands on the lines of the address, under the name. */
export const address = ['Under the same sky', 'nymphilia.com'];
