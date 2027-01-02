import type { DocumentLink } from '../documents/types';

const places = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth'];

/** Which of a paper's authors `name` is, such as `First author`. Empty where nothing tells. */
export function authorship(
  { authors, position }: Pick<DocumentLink, 'authors' | 'position'>,
  name: string,
) {
  if (typeof position === 'string' && position) return position;
  const place = Number(position) || authors.indexOf(name) + 1;
  if (!place) return '';
  if (authors.length === 1) return 'Sole author';
  return places[place - 1] ? places[place - 1] + ' author' : `Author ${place} of ${authors.length}`;
}

/** Where a paper appeared, and in which year: `venue` may end in it, as in `Preprint, 2026`. */
export function appearance({ venue, date }: Pick<DocumentLink, 'venue' | 'date'>) {
  const [, place, year] = /^(.*?)[\s,]*\(?((?:19|20)\d\d)\)?$/.exec(venue) ?? [];
  return year ? { place, year } : { place: venue, year: date.slice(0, 4) };
}
