/** A place on the water: how far out it is, 1 at the lower edge, and sideways on the screen there. */
export interface Touch {
  far: number;
  across: number;
  /** Seconds after the throw. */
  at: number;
}

/** Seconds from the hand to the first touch. */
const flightFor = 0.34;

/** The touches of a stone that is thrown at a place of the water, both measured from 0 to 1. */
export function skipsFrom(across: number, down: number, luck = Math.random) {
  // From the shore there is more water before it.
  const throws = 2 + Math.floor(down * 4.4 + luck() * 2.4) + (luck() < 0.09 ? 4 : 0);
  const touches: Touch[] = [];
  let far = 1 / Math.max(0.09, down);
  // Sideways, as though all the water were as near as its lower edge.
  let wide = (across - 0.5) * far;
  // Mostly towards the middle, where the light is.
  const aside = (luck() - 0.5) * 0.7 - (across - 0.5) * 0.5;
  let step = 0.3 + 0.34 * far;
  let at = flightFor;
  let lasts = 0.4;
  for (let i = 0; i < throws; i++) {
    touches.push({ far, across: 0.5 + wide / far, at });
    far += step;
    wide += step * aside;
    at += lasts;
    step *= 0.86;
    lasts *= 0.87;
  }
  return touches;
}
