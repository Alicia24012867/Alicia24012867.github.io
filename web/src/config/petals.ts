// The petals that drift through the site: a click or a tap opens a small blossom that lets
// its petals go one by one, and a few more cross the skies at the top of the pages on the
// breeze. Visitors whose system asks for reduced motion see none.
export const petals = {
  /** Whether a click or a tap opens a blossom. */
  onClick: true,
  /** Whether a blossom opens over the thanks at the end of a post, once a visit. */
  atTheEnd: true,
  /** Petals in the air at once over the home page on a wide screen, and over the other pages'
   * smaller skies; narrow screens hold fewer. 0 leaves a sky clear. */
  inHomeSky: 24,
  inPageSky: 12,
  /** Over the title of a post or a note, where there is something to read. */
  inReadingSky: 6,
  /** What each season where the visitor lives carries on the wind, by parts of the numbers above:
   * petals, and between them the seeds of dandelions, leaves of maples and ginkgos, or snow, some
   * of it in crystals large enough to see. The first are drawn furthest back. */
  seasons: {
    spring: { petal: 1 },
    summer: { petal: 0.75, seed: 0.35 },
    autumn: { petal: 0.45, ginkgo: 0.2, maple: 0.35 },
    winter: { flake: 1.6, petal: 0.5, crystal: 0.3 },
  },
  /** Faint stars that come out in each of those skies at night. */
  stars: 26,
  /** The colours of the petals, each the deepest one near the base; the tips pale to white.
   * A colour listed twice comes up twice as often. The light theme has some of its own for the
   * evening on the visitor's clock. */
  day: ['#f08fb1', '#f08fb1', '#f4a9c1', '#b7a2ee', '#86bcee'],
  evening: ['#f0997c', '#f08fb1', '#f08fb1', '#f3b07a', '#b897e8'],
  night: ['#b3a2f0', '#b3a2f0', '#ee9fc4', '#86b8f2'],
};
