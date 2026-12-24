import type { ReactNode } from 'react';
import { textLanguage } from './language.mjs';
import Marked from './Marked';
import './entry.css';

/**
 * One of the things written, as every list shows it: its title, a sentence on it, and quietly
 * the day. A post has its stamp beside them.
 */
export default function Entry({
  href,
  title,
  about,
  query = '',
  more,
  stamp,
  children,
}: {
  href: string;
  title: string;
  about?: string;
  query?: string;
  /** What a search found in it. */
  more?: ReactNode;
  stamp?: ReactNode;
  /** The day, and what else there is to say in a word. */
  children: ReactNode;
}) {
  return (
    <li className="entry" data-arrive="">
      <div>
        <h3 className="article-title">
          <a href={href} lang={textLanguage(title)}>
            <Marked text={title} query={query} />
          </a>
        </h3>
        {about && (
          <p lang={textLanguage(about)}>
            <Marked text={about} query={query} />
          </p>
        )}
        {more}
        <div className="article-meta">{children}</div>
      </div>
      {stamp}
    </li>
  );
}
