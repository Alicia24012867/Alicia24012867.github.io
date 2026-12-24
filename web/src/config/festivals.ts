import { daysOfNote } from './days.ts';

const { lines } = daysOfNote;
/**
 * Evenings on which something stands in the homepage's sky, from the dark until one in the
 * morning. Days are written as in days.ts. To see one before its time, add `?festival=fireworks`
 * or `?festival=lanterns` to its address.
 */
export const festivals = {
  /** Fireworks that open like blossoms. */
  fireworks: `12-31 1-1 ${lines['Happy Lunar New Year to you!']}`,
  /** The same, on the evening before these days. */
  fireworksBefore: lines['Happy Lunar New Year to you!']!,
  /** Paper lanterns that rise from the shore. */
  lanterns: `${lines['Lantern Festival: make a wish.']} ${lines['Mid-Autumn: one moon, shared.']}`,
};
