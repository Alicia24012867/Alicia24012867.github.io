import { useEffect, type RefObject } from 'react';
import type { Article } from '../types';
import { isQuoteHash } from './quote';
import { useFormulaCopy } from './useFormulaCopy';
import { useHeadingLinks } from './useHeadingLinks';
import { useSearchMarks } from './useSearchMarks';

type BodyRef = RefObject<HTMLElement | null>;

function useCodeCopy(bodyRef: BodyRef, slug: string) {
  useEffect(() => {
    const root = bodyRef.current;
    if (!root) return;
    let disposed = false;
    const timers = new Map<HTMLButtonElement, number>();
    const onClick = async (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('.copy-code');
      if (!button || !root.contains(button) || button.disabled) return;
      window.clearTimeout(timers.get(button));
      button.disabled = true;
      button.setAttribute('aria-live', 'polite');
      let status = 'Copied';
      try {
        const code =
          button.closest('.article-mermaid')?.querySelector('.mermaid-source')?.textContent ??
          button.closest('pre')?.querySelector('code')?.textContent ??
          '';
        await navigator.clipboard.writeText(code);
      } catch {
        status = 'Copy failed';
      }
      if (disposed) return;
      button.disabled = false;
      button.textContent = status;
      button.setAttribute('aria-label', status);
      timers.set(
        button,
        window.setTimeout(() => {
          button.textContent = 'Copy';
          button.setAttribute('aria-label', 'Copy code');
          timers.delete(button);
        }, 2000),
      );
    };
    root.addEventListener('click', onClick);
    return () => {
      disposed = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      root.removeEventListener('click', onClick);
    };
  }, [bodyRef, slug]);
}

export function useArticleReader(bodyRef: BodyRef, article: Article) {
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
  useCodeCopy(bodyRef, article.slug);
  useFormulaCopy(bodyRef, article.html);
  useHeadingLinks(bodyRef, article);
  useSearchMarks(bodyRef, article.html);
}
