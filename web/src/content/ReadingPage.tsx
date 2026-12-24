import type { ReactNode } from 'react';

/**
 * A document's page: its title and its text, in one column in the middle. With nothing below it,
 * such as while a document is locked, what it says is in the middle of the screen.
 */
export default function ReadingPage({
  heading,
  children,
  loading = false,
}: {
  heading: ReactNode;
  children?: ReactNode;
  /** While the document is on its way, the footer stays below the screen. */
  loading?: boolean;
}) {
  return (
    <div
      className={`reading-page${children ? '' : ' is-alone'}${loading ? ' is-coming' : ''}`}
      aria-busy={loading}
    >
      {heading}
      {children}
    </div>
  );
}
