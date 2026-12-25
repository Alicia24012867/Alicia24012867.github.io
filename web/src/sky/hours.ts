/**
 * The sky over a visitor's day. Hours are numbers on their own clock: 14.5 is half past two in the
 * afternoon. Nobody is asked where they are, so the sun rises and sets at the hours it keeps in
 * stories.
 */

/** The hour a local time has come to, to the minute. */
export const hoursOf = (date: Date) => date.getHours() + date.getMinutes() / 60;
/** Tells the hour that the clocks of a time zone have come to, as `hoursOf` does for those here. */
export function clockIn(timeZone: string) {
  const clock = new Intl.DateTimeFormat('en', {
    timeZone,
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  });
  return (date: Date) => {
    const [hour = 0, minute = 0] = clock.format(date).split(':').map(Number);
    return hour + minute / 60;
  };
}

/** The three parts of a day: day from 6:00, evening from 17:00 and night from 20:00. */
export type SkyPeriod = 'day' | 'evening' | 'night';
export function skyPeriod(date: Date): SkyPeriod {
  const hour = date.getHours();
  if (hour < 6 || hour >= 20) return 'night';
  return hour < 17 ? 'day' : 'evening';
}

/** Goes gently from 0 to 1 while the hours go from `start` to `end`. */
function gently(hours: number, start: number, end: number) {
  const part = Math.min(1, Math.max(0, (hours - start) / (end - start)));
  return part * part * (3 - 2 * part);
}

/** How strong each light is at an hour, from 0 to 1. By day there is none but the sky's own. */
export function lightAt(hours: number) {
  const between = (begins: number, full: number, wanes: number, ends: number) =>
    gently(hours, begins, full) * (1 - gently(hours, wanes, ends));
  return {
    dawn: between(4.5, 5.8, 6.4, 8),
    gold: between(15.8, 17.3, 17.9, 19),
    dusk: between(17.7, 18.9, 19.3, 20.6),
    night: Math.max(gently(hours, 18.9, 20.6), 1 - gently(hours, 4.3, 5.9)),
  };
}

/** When the sun and the moon rise, and how many hours each is up. */
const sun = { rises: 5.6, stays: 13 };
const moon = { rises: 18.2, stays: 11.8 };

/** How far one of them has come across: 0 as it rises, 1 as it sets, and beyond 1 out of sight. */
const across = (hours: number, { rises, stays }: typeof sun) => ((hours - rises + 24) % 24) / stays;
/** How high it stands then, from 0 at the horizon to 1 half way. */
const height = (way: number) => (way < 1 ? Math.sin(way * Math.PI) : 0);

/** The sky at an hour, in the numbers that it is painted by. */
export function skyAt(hours: number) {
  const sunWay = across(hours, sun);
  const moonWay = across(hours, moon);
  return {
    ...lightAt(hours),
    sunWay,
    sunHeight: height(sunWay),
    moonWay,
    moonHeight: height(moonWay),
  };
}

/** How far round its year the sun is, in degrees from the equinox of March: right to within a
 * quarter of an hour. From the Astronomical Almanac's formula of low precision. */
export function sunAngle(date: Date) {
  const days = date.getTime() / 86_400_000 - 10_957.5;
  const anomaly = ((357.528 + 0.9856003 * days) * Math.PI) / 180;
  const angle =
    280.46 + 0.9856474 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly);
  return ((angle % 360) + 360) % 360;
}

/**
 * The phase of the moon: 0 when it is new, a quarter at the first quarter, a half when it is full.
 * From the angle between the sun and the moon with its largest corrections, as in Meeus,
 * "Astronomical Algorithms", chapter 48: right to within an hour or two.
 */
export function moonPhase(date: Date) {
  const centuries = (date.getTime() / 86_400_000 - 10_957.5) / 36_525;
  const turn = (start: number, speed: number) => ((start + speed * centuries) * Math.PI) / 180;
  const elongation = turn(297.8501921, 445_267.1114034);
  const sunAnomaly = turn(357.5291092, 35_999.0502909);
  const moonAnomaly = turn(134.9633964, 477_198.8675055);
  const angle =
    (elongation * 180) / Math.PI +
    6.289 * Math.sin(moonAnomaly) -
    2.1 * Math.sin(sunAnomaly) +
    1.274 * Math.sin(2 * elongation - moonAnomaly) +
    0.658 * Math.sin(2 * elongation) +
    0.214 * Math.sin(2 * moonAnomaly) +
    0.11 * Math.sin(elongation);
  return (((angle / 360) % 1) + 1) % 1;
}

const moonNames = [
  ['New moon', 'Waxing crescent'],
  ['First quarter', 'Waxing gibbous'],
  ['Full moon', 'Waning gibbous'],
  ['Last quarter', 'Waning crescent'],
];
/** What the moon is called at a phase. */
export function moonName(phase: number) {
  // Its four turns are seen for the better part of a day either way.
  const turn = Math.round(phase * 4);
  if (Math.abs(phase * 4 - turn) < 0.112) return moonNames[turn % 4]![0]!;
  return moonNames[Math.floor(phase * 4)]![1]!;
}

/** The lit part of a moon of radius `r` round 0, 0, as an SVG path, seen from the north. */
export function litMoon(phase: number, r: number) {
  const growing = phase < 0.5;
  // The edge of the light is half an ellipse, bent towards the lit side until the quarter.
  const edge = Math.cos(phase * 2 * Math.PI);
  const limb = growing ? 1 : 0;
  const back = edge > 0 === growing ? 0 : 1;
  const bend = +(Math.abs(edge) * r).toFixed(2);
  return `M0 ${-r}A${r} ${r} 0 0 ${limb} 0 ${r}A${bend} ${r} 0 0 ${back} 0 ${-r}Z`;
}

/** The time as a clock shows it: `14:32`, or `2:32` with its half of the day. */
export function clockText(hours: number, twelve: boolean) {
  const minutes = Math.round(hours * 60) % 1440;
  const hour = Math.floor(minutes / 60);
  const minute = String(minutes % 60).padStart(2, '0');
  if (!twelve) return { time: `${String(hour).padStart(2, '0')}:${minute}` };
  return { time: `${hour % 12 || 12}:${minute}`, half: hour < 12 ? 'AM' : 'PM' };
}
