import { Fragment, useEffect, useRef, useState, type RefObject } from 'react';
import { useActiveHeading } from './useActiveHeading';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import Icon from '../../components/Icon';
import { textLanguage } from '../language.mjs';
import type { Article } from '../types';

export default function ArticleToc({
  headings,
  bodyRef,
}: {
  headings: Article['headings'];
  bodyRef: RefObject<HTMLElement | null>;
}) {
  const activeHeading = useActiveHeading(bodyRef, headings);
  // Two parts are found without a list of them.
  const shown = headings.length > 2;
  const listRef = useRef<HTMLOListElement>(null);
  // Open in the margin, or folded above the text where the window has no room there (reader.css).
  const compact = useMediaQuery('(max-width: 1055.98px)');
  const [expanded, setExpanded] = useState(false);
  const open = !compact || expanded;

  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!list || !active || list.scrollHeight <= list.clientHeight) return;
    const bounds = list.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    // Scroll only the directory; scrollIntoView would also move the article viewport.
    if (item.top < bounds.top) list.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom;
  }, [activeHeading, headings]);

  if (!shown) return null;

  return (
    <aside className="article-toc">
      <nav aria-label="On this page">
        <details
          open={open}
          onToggle={(event) => {
            const details = event.currentTarget;
            if (compact) setExpanded(details.open);
            else if (!details.open) details.open = true;
          }}
        >
          <summary tabIndex={compact ? undefined : -1}>
            On this page
            <Icon name="arrow" />
          </summary>
          <ol ref={listRef}>
            {headings.map((heading) => (
              <li className={heading.level === 3 ? 'toc-subheading' : undefined} key={heading.id}>
                <a
                  href={`#${encodeURIComponent(heading.id)}`}
                  lang={textLanguage(heading.text)}
                  className={activeHeading === heading.id ? 'is-active' : undefined}
                  aria-current={activeHeading === heading.id ? 'location' : undefined}
                >
                  {/* A path breaks after a slash, not within a name. */}
                  {heading.text.split('/').map((part, index) => (
                    <Fragment key={index}>
                      {index > 0 && (
                        <>
                          /<wbr />
                        </>
                      )}
                      {part}
                    </Fragment>
                  ))}
                </a>
              </li>
            ))}
          </ol>
        </details>
      </nav>
    </aside>
  );
}
