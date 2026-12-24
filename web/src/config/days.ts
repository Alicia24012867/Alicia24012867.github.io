// On some days the line under the homepage's greeting has a word for the day, from midnight to
// midnight. A day is written as month-day, or with its year where it moves; add any other that
// matters. Keep them to 32 characters or fewer.
export const daysOfNote = {
  lines: {
    'Happy New Year! A clean page.': '1-1',
    'A little love in every line.': '2-14',
    'Pi Day: round and round we go.': '3-14',
    '1024: a good day for code.': '10-24',
    'Christmas Eve, quiet and bright.': '12-24',
    'Merry Christmas, near and far.': '12-25',
    'Last sunset of the year. Thanks!': '12-31',
    // By the Chinese calendar, reckoned from the new moons over Beijing. Browsers know that calendar
    // too, but begin the years 2027 and 2030 a day off.
    'Happy Lunar New Year to you!':
      '2027-2-6 2028-1-26 2029-2-13 2030-2-3 2031-1-23 2032-2-11 2033-1-31 2034-2-19 2035-2-8 2036-1-28',
    'Lantern Festival: make a wish.':
      '2027-2-20 2028-2-9 2029-2-27 2030-2-17 2031-2-6 2032-2-25 2033-2-14 2034-3-5 2035-2-22 2036-2-11',
    'Dragon boats out on the water.':
      '2027-6-9 2028-5-28 2029-6-16 2030-6-5 2031-6-24 2032-6-12 2033-6-1 2034-6-20 2035-6-10 2036-5-30',
    'Qixi: two stars cross the river.':
      '2027-8-8 2028-8-26 2029-8-16 2030-8-5 2031-8-24 2032-8-12 2033-8-1 2034-8-20 2035-8-10 2036-8-28',
    'Mid-Autumn: one moon, shared.':
      '2027-9-15 2028-10-3 2029-9-22 2030-9-12 2031-10-1 2032-9-19 2033-9-8 2034-9-27 2035-9-16 2036-10-4',
  } as Record<string, string>,
  /** The days on which the sun turns, or stands over the equator. */
  sun: {
    longest: 'The longest day of the year.',
    shortest: 'The longest night of the year.',
    even: 'Day and night are even today.',
  },
};

/** Said on the nights on which most shooting stars fall (showers.ts), with their name for the dots. */
export const shootingStars = '… tonight. Look up!';

/** Said in the evenings and nights on which the moon is full. */
export const fullMoon = 'A full moon tonight. Look up!';
