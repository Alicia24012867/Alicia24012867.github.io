import type { ReactNode } from 'react';
import Sky from '../../sky/Sky';
import './page-head.css';

/**
 * The sky that every page but the first begins with: what the page is, its title, a few words, and
 * at most one drawing beside them.
 */
export default function PageHead({
  kind,
  title,
  children,
  drawing,
}: {
  kind: string;
  title: string;
  children: ReactNode;
  drawing?: ReactNode;
}) {
  return (
    <Sky className="page-sky over-clouds page-head">
      <div className="journal-width">
        <div>
          <p className="eyebrow">{kind}</p>
          <h1>
            {title}
            <span>.</span>
          </h1>
          <p className="page-head-words">{children}</p>
        </div>
        {drawing && <div className="page-drawing">{drawing}</div>}
      </div>
    </Sky>
  );
}
