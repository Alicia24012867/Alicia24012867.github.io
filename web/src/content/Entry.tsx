import type { ReactNode } from 'react';
import { textLanguage } from './language.mjs';
import Marked from './Marked';
import './entry.css';

/**
 * One of the things written, as every list shows it: its title, across from it quietly the day,
 * and where there is room for it a sentence.
 */
export default function Entry({
  href,
  title,
  about,
  query = '',
  more,
  children,
}: {
  href: string;
  title: string;
  about?: string;
  query?: string;
  /** What a search found in it. */
  more?: ReactNode;
  /** The day, and what else there is to say in a word. */
  children: ReactNode;
}) {
  return (
    <li className="entry">
      <h3 className="article-title">
        <a href={href} lang={textLanguage(title)}>
          <Marked text={title} query={query} />
        </a>
      </h3>
      <p className="entry-day">{children}</p>
      {about && (
        <p lang={textLanguage(about)}>
          <Marked text={about} query={query} />
        </p>
      )}
      {more}
    </li>
  );
}
