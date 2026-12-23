// Beside the time, the homepage's clock says a mood for the visitor's part of the day:
// day from 6:00, evening from 17:00 and night from 20:00. Each shows one of its lines,
// and the choice changes every day. While clouds or fog hide the sky (weather.ts), it is one of
// those `covered`. Keep lines to 32 characters or fewer so the card keeps its size.
export const moods = {
  day: {
    label: "TODAY'S MOOD",
    lines: [
      'A little light, a wide-open sky.',
      'Clear skies and a curious mind.',
      'Soft clouds, steady steps.',
      'Sunlight on the keyboard.',
      'Blue above, new ideas below.',
      'One small question at a time.',
      'Sea breeze in the margins.',
      'A gull above the rooftops.',
      'Sun on the open notebook.',
      'The window is wide open.',
    ],
    covered: [
      'Grey outside, warm tea inside.',
      'Behind the clouds, still blue.',
      'Soft light and slow, good work.',
      'One small question at a time.',
    ],
  },
  evening: {
    label: "TODAY'S MOOD",
    lines: [
      'Golden hour, slower thoughts.',
      'The sky blushes; code compiles.',
      'Warm light on a quiet desk.',
      'Peach skies and a cup of tea.',
      'Pink clouds in the window.',
      'First lights across the bay.',
      'One last page before dinner.',
      'Long shadows on the stairs.',
      'A gold edge to everything.',
      'The day folds into blue.',
    ],
    covered: ['Lamps on early, and no hurry.', 'Dusk came in a soft grey coat.'],
  },
  night: {
    label: "TONIGHT'S MOOD",
    lines: [
      'Quiet stars, a glowing screen.',
      'The moon is up, and so am I.',
      'Soft night, one more idea.',
      'Stars out, thoughts unwinding.',
      'A telescope by the window.',
      'One lamp across the water.',
      'The tide is still awake.',
      'Orion over the rooftops.',
      'A bookmark for tomorrow.',
      'Starlight on the windowsill.',
    ],
    covered: [
      'The stars are resting tonight.',
      'No moon, so I keep a lamp on.',
      'Soft night, one more idea.',
    ],
  },
};

// Some days have a line of their own, which the mood gives way to from midnight to midnight. A day
// is written as month-day, or with its year where it moves; add any other that matters.
export const daysOfNote = {
  label: 'ON THIS DAY',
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

/** The nights on which most shooting stars fall (showers.ts). */
export const shootingStars = {
  label: "TONIGHT'S SKY",
  line: '… tonight. Look up!',
  covered: '…, if clouds allow.',
};

/** The evenings and nights on which the moon is full. */
export const fullMoon = {
  label: "TONIGHT'S MOON",
  line: 'A full moon tonight. Look up!',
  covered: 'A full moon, somewhere up there.',
};
