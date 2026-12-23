import { daysOfNote } from './moods.ts';

const { lines } = daysOfNote;
/**
 * Evenings on which something stands in the skies of the site, from the dark until one in the
 * morning. Days are written as in moods.ts. To see one before its time, add `?festival=fireworks`,
 * `?festival=lanterns` or `?festival=tree` to the address of a page.
 */
export const festivals = {
  /** Fireworks that open like blossoms. */
  fireworks: `12-31 1-1 ${lines['Happy Lunar New Year to you!']}`,
  /** The same, on the evening before these days. */
  fireworksBefore: lines['Happy Lunar New Year to you!']!,
  /** Paper lanterns that rise from the shore. */
  lanterns: `${lines['Lantern Festival: make a wish.']} ${lines['Mid-Autumn: one moon, shared.']}`,
  /** A little fir with lights among the flowers by the sea, all day long. */
  tree: '12-20 12-21 12-22 12-23 12-24 12-25 12-26',
};
