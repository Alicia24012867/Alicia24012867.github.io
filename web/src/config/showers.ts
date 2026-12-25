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
    tale: 'Named for Quadrans Muralis — a mural quadrant drawn by Jérôme Lalande in 1795 and later dropped from star maps.',
  },
  {
    name: 'Lyrids',
    chinese: '天琴座流星雨',
    night: '4-22',
    days: 4,
    from: [271, 34],
    hourly: 18,
    tale: 'Recorded in China’s Zuo Zhuan in 687 BC: “at midnight, stars fell like rain.”',
  },
  {
    name: 'Eta Aquariids',
    chinese: '宝瓶座流星雨',
    night: '5-5',
    days: 6,
    from: [338, -1],
    hourly: 50,
    tale: 'Dust shed by Halley’s Comet, first logged by Chinese astronomers in 401 AD; the comet itself returns in 2061.',
  },
  {
    name: 'Perseids',
    chinese: '英仙座流星雨',
    night: '8-12',
    days: 7,
    from: [48, 58],
    hourly: 100,
    tale: 'Known across Europe as the “Tears of Saint Lawrence” for his August feast day — each streak a grain of comet dust.',
  },
  {
    name: 'Orionids',
    chinese: '猎户座流星雨',
    night: '10-21',
    days: 5,
    from: [95, 16],
    hourly: 20,
    tale: 'Halley’s Comet again: Earth crosses its dusty wake twice a year, watched in autumn skies for two millennia.',
  },
  {
    name: 'Leonids',
    chinese: '狮子座流星雨',
    night: '11-17',
    days: 3,
    from: [152, 22],
    hourly: 10,
    tale: 'Quiet in most years, yet in November 1833 they fell like snow across North America and launched modern meteor astronomy.',
  },
  {
    name: 'Geminids',
    chinese: '双子座流星雨',
    night: '12-13',
    days: 4,
    from: [112, 33],
    hourly: 150,
    tale: 'First noticed in 1862, and the richest shower of the year — shed not by a comet, but by the rocky asteroid Phaethon.',
  },
  {
    name: 'Ursids',
    chinese: '小熊座流星雨',
    night: '12-22',
    days: 3,
    from: [217, 76],
    hourly: 10,
    tale: 'A quiet solstice shower radiating beside Kochab in the Little Bear, first charted in 1945 by Antonín Bečvář in Slovakia.',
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
