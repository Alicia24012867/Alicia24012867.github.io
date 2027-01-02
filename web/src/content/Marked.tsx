import type { ReactNode } from 'react';
import { marksIn, queryOf } from '../search/words';
import { tied } from './title';

/** Text with every match of the search query marked. */
export default function Marked({ text, query }: { text: string; query: string }) {
  const spans = marksIn(text, queryOf(query));
  const words = tied(text);
  if (!spans.length) return words;
  const parts: ReactNode[] = [];
  let at = 0;
  for (const [start, end] of spans) {
    parts.push(
      words.slice(at, start),
      <mark className="search-mark" key={start}>
        {words.slice(start, end)}
      </mark>,
    );
    at = end;
  }
  parts.push(words.slice(at));
  return parts;
}
