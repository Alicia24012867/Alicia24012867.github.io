import '../content/entry.css';
import type { ReactNode } from 'react';

/** Somewhere that Alicia has studied or worked, set like everything else in a list: the name, the
 * time, and a line. */
export default function Milestone({
  place,
  url,
  period,
  about,
  className = '',
  children,
}: {
  place: string;
  url?: string;
  period: string;
  about: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <li className={`entry ${className}`.trim()}>
      <h3>
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer">
            {place}
          </a>
        ) : (
          place
        )}
      </h3>
      <p className="entry-day">{period}</p>
      <p>{about}</p>
      {children}
    </li>
  );
}
