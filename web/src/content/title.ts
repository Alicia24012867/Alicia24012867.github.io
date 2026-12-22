/** A title with each dash tied to the words before it, so that no line begins with one. It keeps
 * its length, and with that the places of the letters in it. */
export const tied = (title: string) => title.replace(/ (?=[-–—] )/g, '\u00a0');
