// The skies of the site go by the visitor's own clock, which their browser knows: nothing is asked
// and nothing is sent. Dawn, the low sun, dusk and night colour the picture on the homepage and the
// sea at its end, and the sun or the moon stands where the hour has brought it, the moon in the
// phase it is in tonight.
export const sky = {
  /** Whether the skies take the light of the hour. Without it, they stay as they are painted. */
  light: true,
  /** Whether a breeze goes through the picture, her hair and the clouds. */
  wind: true,
  /** Seconds a whole day takes to go by after a press on the time on the homepage. */
  dayLasts: 10,
  /** Whether the clock strikes the hours, with as many petals as there are hours on it. */
  strikes: true,
};
