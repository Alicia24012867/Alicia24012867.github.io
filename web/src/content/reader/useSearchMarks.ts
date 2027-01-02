import { useEffect, type RefObject } from 'react';
import { marksIn, queryOf } from '../../search/words';
import { articleText, rangeOf } from './textMap';

/**
 * A term found about once in this many characters, or more often, is everywhere: marking
 * every "the" of an essay would only be noise.
 */
const rarerThan = 200;

/**
 * Opened from a search, a document lightly marks where the query comes up in its text
 * until the next click or tap. Formulas and diagrams are not searched for marks.
 */
export function useSearchMarks(bodyRef: RefObject<HTMLElement | null>, slug: string) {
  useEffect(() => {
    const root = bodyRef.current;
    const params = new URLSearchParams(location.search);
    const query = queryOf(params.get('find') || params.get('q') || '');
    if (!root || !query) return;
    if (typeof CSS === 'undefined' || !('highlights' in CSS)) return;
    const flat = articleText(root);
    const spans = marksIn(flat.text, query);
    if (spans.length > Math.max(3, flat.text.length / rarerThan)) return;
    const ranges = spans.flatMap(([from, to]) => rangeOf(flat, { from, to }) ?? []);
    if (!ranges.length) return;
    CSS.highlights.set('search', new Highlight(...ranges));
    const clear = () => {
      CSS.highlights.delete('search');
      document.removeEventListener('pointerdown', clear);
    };
    document.addEventListener('pointerdown', clear);
    return clear;
  }, [bodyRef, slug]);
}
