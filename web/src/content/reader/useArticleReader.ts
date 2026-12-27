import { copyCode } from './copyCode';
import { useEffect, type RefObject } from 'react';
import type { Article } from '../types';
import { isQuoteHash } from './quote';
import { useFormulaCopy } from './useFormulaCopy';
import { useHeadingLinks } from './useHeadingLinks';
import { useSearchMarks } from './useSearchMarks';

type BodyRef = RefObject<HTMLElement | null>;

export function useArticleReader(bodyRef: BodyRef, article: Pick<Article, 'slug' | 'share'>) {
  useEffect(() => {
    // A quoted passage is found by its words instead (see QuoteLinks).
    if (!window.location.hash || isQuoteHash(window.location.hash)) return;
    let anchor: string;
    try {
      anchor = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    const frame = requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [article.slug]);
  useEffect(() => {
    if (bodyRef.current) return copyCode(bodyRef.current);
  }, [bodyRef, article.slug]);
  useFormulaCopy(bodyRef, article.slug);
  useHeadingLinks(bodyRef, article);
  useSearchMarks(bodyRef, article.slug);
}
