// What the page of a locked document says until its reader has signed in: the same in the built
// page (scripts/content/share.mjs) and in the browser (src/content).

const kinds = { blog: 'post', notes: 'note' };

/**
 * An unlisted document keeps its title back too, so its page names only what it is.
 * @param {keyof typeof kinds} collection
 */
export const lockedTitle = (collection) => `A locked ${kinds[collection]}`;

/** @param {keyof typeof kinds} collection */
export const lockedDescription = (collection) =>
  `This ${kinds[collection]} is for friends and family. Sign in to read it.`;
