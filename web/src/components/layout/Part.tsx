import type { ReactNode } from 'react';
import './part.css';

/**
 * A part of a page. Its title is at the left with a few words on it, and beside them is what it
 * holds, so that all the pages are read along the same two lines.
 */
export default function Part({
  id,
  title,
  about,
  className = '',
  children,
}: {
  id: string;
  title: string;
  about?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`part page-width ${className}`.trimEnd()}
      id={id}
      aria-labelledby={`${id}-title`}
    >
      <header>
        <h2 id={`${id}-title`}>{title}</h2>
        {about}
      </header>
      {children}
    </section>
  );
}
