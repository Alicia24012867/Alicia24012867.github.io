import { figures, packed } from './catalogue.ts';
import { direction } from './heavens.ts';

// The colours of stars, from the hot blue ones to the cool red ones, by their B − V.
export const hues = [
  { to: 0, night: '#b9ccff', day: '#3f63c8' },
  { to: 0.32, night: '#e2eaff', day: '#4c7fce' },
  { to: 0.6, night: '#fff8ea', day: '#7a78c4' },
  { to: 0.95, night: '#ffeec8', day: '#c98a3f' },
  { to: 1.35, night: '#ffd9a6', day: '#dd7f4c' },
  { to: 9, night: '#ffbd8c', day: '#d8615f' },
];

/** Every star: where it is, how bright, and which of the colours it has. */
export const stars = (() => {
  const bytes = Uint8Array.from(atob(packed), (character) => character.charCodeAt(0));
  return Array.from({ length: bytes.length / 6 }, (_, i) => {
    const at = i * 6;
    const right = ((bytes[at]! * 256 + bytes[at + 1]!) / 65536) * 360;
    const declination = ((bytes[at + 2]! * 256 + bytes[at + 3]!) / 65535) * 180 - 90;
    const colour = bytes[at + 5]! / 100 - 0.4;
    return {
      at: direction(right, declination),
      magnitude: bytes[at + 4]! / 20 - 1.5,
      hue: hues.findIndex(({ to }) => colour < to),
    };
  });
})();

export const constellations = figures.map(([name, chains]) => ({
  name,
  chains: chains.split(' ').map((chain) => chain.split('-').map((star) => parseInt(star, 16))),
}));
