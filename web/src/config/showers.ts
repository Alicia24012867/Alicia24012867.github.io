/**
 * Nights on which the earth goes through the dust of a comet, and shooting stars come out of one
 * place in the sky: the evening after which most of them fall, for how many days before and after
 * it there are some, that place (its right ascension and declination, in degrees), and how many
 * there are an hour at best. `npm run fonts:lines` cuts the face of their Chinese names.
 */
export const showers = [
  {
    name: 'Quadrantids',
    chinese: '象限仪座流星雨',
    night: '1-3',
    days: 2,
    from: [230, 49],
    hourly: 110,
    tale: 'They are named after a constellation that is on no map any more: the Quadrant.',
  },
  {
    name: 'Lyrids',
    chinese: '天琴座流星雨',
    night: '4-22',
    days: 4,
    from: [271, 34],
    hourly: 18,
    tale: 'In 687 BC they were seen in China: “at midnight, stars fell like rain.”',
  },
  {
    name: 'Eta Aquariids',
    chinese: '宝瓶座流星雨',
    night: '5-5',
    days: 6,
    from: [338, -1],
    hourly: 50,
    tale: 'Dust of Halley’s Comet, which itself will not be back before 2061.',
  },
  {
    name: 'Perseids',
    chinese: '英仙座流星雨',
    night: '8-12',
    days: 7,
    from: [48, 58],
    hourly: 100,
    tale: 'The ones of warm summer nights. Each is a grain of a comet, hardly larger than sand.',
  },
  {
    name: 'Orionids',
    chinese: '猎户座流星雨',
    night: '10-21',
    days: 5,
    from: [95, 16],
    hourly: 20,
    tale: 'Halley’s Comet again: the earth goes through its path twice a year.',
  },
  {
    name: 'Leonids',
    chinese: '狮子座流星雨',
    night: '11-17',
    days: 3,
    from: [152, 22],
    hourly: 10,
    tale: 'Few in most years. In 1833 they fell as thick as snow, and nobody went back to bed.',
  },
  {
    name: 'Geminids',
    chinese: '双子座流星雨',
    night: '12-13',
    days: 4,
    from: [112, 33],
    hourly: 150,
    tale: 'The richest of the year, and odd ones: their dust is that of an asteroid.',
  },
  {
    name: 'Ursids',
    chinese: '小熊座流星雨',
    night: '12-22',
    days: 3,
    from: [217, 76],
    hourly: 10,
    tale: 'Few and quiet, just after the longest night. They come from beside Kochab, in the Little Bear.',
  },
] as const satisfies readonly {
  name: string;
  chinese: string;
  night: string;
  days: number;
  from: readonly [number, number];
  hourly: number;
  tale: string;
}[];
