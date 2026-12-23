import { festivals } from '../config/festivals.ts';
import { hoursOf } from './hours.ts';

export type Festival = 'fireworks' | 'lanterns';

const hour = 3_600_000;
const isOn = (days: string, date: Date) => {
  const day = `${date.getMonth() + 1}-${date.getDate()}`;
  return days.split(' ').some((each) => each === day || each === `${date.getFullYear()}-${day}`);
};

/** What there is in the sky at a local time, if it is a festive night. */
export function festivalOf(date: Date): Festival | undefined {
  const hours = hoursOf(date);
  if (hours >= 1 && hours < 18.8) return;
  // A night belongs to the evening that it began with.
  const evening = new Date(date.getTime() - 6 * hour);
  const next = new Date(evening.getFullYear(), evening.getMonth(), evening.getDate() + 1);
  if (isOn(festivals.fireworks, evening) || isOn(festivals.fireworksBefore, next))
    return 'fireworks';
  return isOn(festivals.lanterns, evening) ? 'lanterns' : undefined;
}
export const hasTree = (date: Date) => isOn(festivals.tree, date);

/** A festival that the address asks for, to see it before its time. */
export const wished = () => new URLSearchParams(location.search).get('festival');
