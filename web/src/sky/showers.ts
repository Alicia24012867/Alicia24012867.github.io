import { showers } from '../config/showers.ts';

const day = 86_400_000;

/** The shower of shooting stars that a night has, and how near it is to its best, which is 1. */
export function showerOf(date: Date) {
  // A night belongs to the evening that it began with.
  const evening = new Date(date.getTime() - day / 2);
  const year = evening.getFullYear();
  const today = Date.UTC(year, evening.getMonth(), evening.getDate());
  for (let i = 0; i < showers.length; i++) {
    const { night, days } = showers[i]!;
    const [month, on] = night.split('-').map(Number) as [number, number];
    // The nearest of these evenings can be in the year before or after.
    const off = Math.min(
      ...[year - 1, year, year + 1].map((each) => Math.abs(Date.UTC(each, month - 1, on) - today)),
    );
    if (off <= days * day) return { shower: i, strength: 1 - off / day / (days + 1) };
  }
  return undefined;
}
