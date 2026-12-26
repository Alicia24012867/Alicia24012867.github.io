import type { ReactNode } from 'react';

/**
 * A document's page: its title and its text, in the one column.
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
    <div className={`reading-page${loading ? ' is-coming' : ''}`} aria-busy={loading}>
      {heading}
      {children}
    </div>
  );
}
