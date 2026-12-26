import type { ReactNode } from 'react';
import './part.css';

/**
 * A part of a page: its name in small letters, with a word more where there is one, and beside or
 * under it what it holds.
 */
export default function Part({
  id,
  title,
  aside,
  children,
}: {
  id: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="part has-name page-width" id={id} aria-labelledby={`${id}-title`}>
      <header>
        <h2 id={`${id}-title`} className="part-name">
          {title}
        </h2>
        {aside}
      </header>
      {children}
    </section>
  );
}
