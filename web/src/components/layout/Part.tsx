import type { ReactNode } from 'react';
import './part.css';

/**
 * A part of a page: its name in small letters, across from it a word more where there is one, and
 * under both what it holds.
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
    <section className="part page-width" id={id} aria-labelledby={`${id}-title`}>
      <header>
        <h2 id={`${id}-title`}>{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  );
}
