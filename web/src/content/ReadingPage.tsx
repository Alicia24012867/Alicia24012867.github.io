import type { ReactNode } from 'react';
import PetalSky from '../components/petals/PetalSky';
import { petals } from '../config/petals';
import Sky from '../sky/Sky';

/**
 * A document's page. Its title stands in the sky that is over the lists, and rests with it on
 * the clouds the text begins under. With nothing below it, such as while a document is locked,
 * the sky has the page to itself.
 */
export default function ReadingPage({
  heading,
  children,
  loading = false,
}: {
  /** What stands in the sky. */
  heading: ReactNode;
  children?: ReactNode;
  /** While the document is on its way, the footer stays below the screen. */
  loading?: boolean;
}) {
  return (
    <div className={`reading-page${loading ? ' reading-loading' : ''}`} aria-busy={loading}>
      <Sky className={`page-sky over-clouds reading-sky${children ? '' : ' is-alone'}`}>
        {!loading && <PetalSky count={petals.inReadingSky} />}
        <div className="journal-width">{heading}</div>
      </Sky>
      {children && <div className="journal-width">{children}</div>}
    </div>
  );
}
