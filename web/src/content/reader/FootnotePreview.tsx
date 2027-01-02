import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import ReaderPopover from './ReaderPopover';

type Sidenote = {
  id: string;
  label: string;
  html: string;
  desired: number;
  top: number;
};

/** 36px gap + 212px sidenote column + 24px breathing room to the viewport edge. */
const sidenoteRoom = 272;
const sidenoteGap = 14;

/** The footnote a reference points to, without its back links or ids it would repeat. */
function footnoteFor(root: HTMLElement, reference: HTMLAnchorElement) {
  let id: string;
  try {
    id = decodeURIComponent(reference.hash.slice(1));
  } catch {
    return null;
  }
  const item = document.getElementById(id);
  const content = item && root.contains(item) && item.querySelector('.footnote-content');
  if (!content) return null;
  const copy = content.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('.footnote-back').forEach((link) => link.closest('p')?.remove());
  copy.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
  copy
    .querySelectorAll('[aria-describedby]')
    .forEach((element) => element.removeAttribute('aria-describedby'));
  // Screen readers already hear the note through the reference's aria-describedby.
  copy
    .querySelectorAll('a, button, input')
    .forEach((element) => element.setAttribute('tabindex', '-1'));
  return { id, html: copy.innerHTML };
}

/**
 * Shows footnotes in the right margin beside their references on wide screens, and as a popover
 * on hover, focus, or tap everywhere else.
 */
export default function FootnotePreview({
  bodyRef,
  slug,
}: {
  bodyRef: RefObject<HTMLElement | null>;
  slug: string;
}) {
  const [layout, setLayout] = useState<HTMLElement | null>(null);
  const [sidenotes, setSidenotes] = useState<Sidenote[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const asideRef = useRef<HTMLElement>(null);
  const marginActive = sidenotes.length > 0;

  useEffect(() => {
    const root = bodyRef.current;
    const host = root?.closest<HTMLElement>('.reading-layout') ?? null;
    setLayout(host);
    if (!root || !host) {
      setSidenotes([]);
      return;
    }

    let frame = 0;
    const collect = () => {
      frame = 0;
      const hostRect = host.getBoundingClientRect();
      if (document.documentElement.clientWidth - hostRect.right < sidenoteRoom) {
        setSidenotes([]);
        return;
      }
      const refs = [...root.querySelectorAll<HTMLAnchorElement>('.footnote-ref a')];
      if (!refs.length) {
        setSidenotes([]);
        return;
      }
      const seen = new Set<string>();
      const items: Sidenote[] = [];
      for (const ref of refs) {
        const note = footnoteFor(root, ref);
        if (!note || seen.has(note.id)) continue;
        seen.add(note.id);
        const desired = Math.max(0, Math.round(ref.getBoundingClientRect().top - hostRect.top - 2));
        items.push({
          id: note.id,
          label: ref.textContent?.trim() ?? '',
          html: note.html,
          desired,
          top: desired,
        });
      }
      setSidenotes(items);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(collect);
    };
    schedule();
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    observer.observe(host);
    window.addEventListener('resize', schedule);
    document.fonts?.ready.then(schedule).catch(() => {});

    const highlight = (event: Event) => {
      const ref = (event.target as Element | null)?.closest<HTMLAnchorElement>('.footnote-ref a');
      if (!ref || !root.contains(ref)) return;
      try {
        setActiveId(decodeURIComponent(ref.hash.slice(1)));
      } catch {
        setActiveId(null);
      }
    };
    const clear = (event: Event) => {
      const ref = (event.target as Element | null)?.closest<HTMLAnchorElement>('.footnote-ref a');
      if (ref) setActiveId(null);
    };
    root.addEventListener('pointerover', highlight);
    root.addEventListener('pointerout', clear);
    root.addEventListener('focusin', highlight);
    root.addEventListener('focusout', clear);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      root.removeEventListener('pointerover', highlight);
      root.removeEventListener('pointerout', clear);
      root.removeEventListener('focusin', highlight);
      root.removeEventListener('focusout', clear);
    };
  }, [bodyRef, slug]);

  // Measure actual rendered heights (CJK wrapping, multi-paragraph, formulas) to prevent overlaps.
  useLayoutEffect(() => {
    const aside = asideRef.current;
    if (!aside || !layout || !sidenotes.length) return;
    const nodes = [...aside.querySelectorAll<HTMLElement>('.article-sidenote')];
    if (nodes.length !== sidenotes.length) return;
    const heights = nodes.map((node) => Math.ceil(node.getBoundingClientRect().height));
    const tops: number[] = [];
    let minTop = 0;
    for (let i = 0; i < sidenotes.length; i++) {
      const top = Math.max(sidenotes[i].desired, minTop);
      tops.push(top);
      minTop = top + heights[i] + sidenoteGap;
    }
    // Keep the bottom-most sidenote from spilling below the reading column into the footer.
    const limit = layout.offsetHeight;
    const totalHeight =
      heights.reduce((sum, height) => sum + height, 0) +
      sidenoteGap * Math.max(0, heights.length - 1);
    if (tops.length && totalHeight <= limit && tops.at(-1)! + heights.at(-1)! > limit) {
      let maxBottom = limit;
      for (let i = tops.length - 1; i >= 0; i--) {
        tops[i] = Math.min(tops[i], maxBottom - heights[i]);
        maxBottom = tops[i] - sidenoteGap;
      }
    }
    if (tops.some((top, i) => top !== sidenotes[i].top)) {
      setSidenotes((prev) => prev.map((item, i) => ({ ...item, top: tops[i] ?? item.top })));
    }
  }, [layout, sidenotes]);

  const render = useCallback(
    (reference: HTMLAnchorElement, close: () => void) => {
      if (marginActive) return null;
      const note = bodyRef.current && footnoteFor(bodyRef.current, reference);
      if (!note) return null;
      return (
        <>
          <p className="footnote-preview-label">Footnote {reference.textContent?.trim()}</p>
          <div
            className="footnote-preview-body article-body"
            dangerouslySetInnerHTML={{ __html: note.html }}
          />
          <a
            className="footnote-preview-jump"
            href={reference.getAttribute('href') ?? undefined}
            tabIndex={-1}
            onClick={close}
          >
            Go to footnote ↓
          </a>
        </>
      );
    },
    [bodyRef, marginActive],
  );

  return (
    <>
      <ReaderPopover
        bodyRef={bodyRef}
        slug={slug}
        selector=".footnote-ref a"
        render={render}
        className="footnote-preview"
        tapToOpen
      />
      {layout &&
        marginActive &&
        createPortal(
          <aside ref={asideRef} className="article-sidenotes" aria-hidden="true">
            {sidenotes.map((note) => (
              <div
                key={note.id}
                className={`article-sidenote${activeId === note.id ? ' is-active' : ''}`}
                style={{ top: `${note.top}px` }}
                onPointerEnter={() => setActiveId(note.id)}
                onPointerLeave={() => setActiveId((prev) => (prev === note.id ? null : prev))}
              >
                <span className="article-sidenote-number">{note.label}</span>
                <div
                  className="article-sidenote-body"
                  dangerouslySetInnerHTML={{ __html: note.html }}
                />
              </div>
            ))}
          </aside>,
          layout,
        )}
    </>
  );
}
