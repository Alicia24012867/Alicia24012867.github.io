import posts from 'virtual:articles/recent';
import notes from 'virtual:notes/recent';
import Icon from '../components/Icon';
import { textLanguage } from '../content/language.mjs';
import { tied } from '../content/title';
import Stamp from '../stamps/Stamp';
import { postDay } from '../content/day';

/** How many of the newest posts and notes to list; each collection offers up to three. */
const shown = 3;

const recent = [
  ...posts.map((post) => ({ ...post, kind: 'Blog' })),
  ...notes.map((note) => ({ ...note, kind: 'Notes' })),
]
  .sort((a, b) => b.date.slice(0, 10).localeCompare(a.date.slice(0, 10)))
  .slice(0, shown);

/** The newest posts and notes, each with its stamp. */
export default function Writing() {
  if (!recent.length) return null;
  const now = new Date();
  return (
    <section
      className="writing-section section-space journal-width"
      id="writing"
      aria-labelledby="writing-title"
    >
      <div className="writing-intro">
        <h2 className="part-title" id="writing-title">
          Written along the way
        </h2>
        <div className="writing-more">
          <a className="more-link" href="/blog/">
            All posts <Icon name="arrow" />
          </a>
          <a className="more-link" href="/notes/">
            Notes <Icon name="arrow" />
          </a>
        </div>
      </div>
      <ol className="writing-list">
        {recent.map(({ title, date, path, kind, locked, description, readingMinutes }) => (
          <li key={path} data-arrive="">
            <div>
              <p className="writing-when">
                <time dateTime={date}>{postDay(date, now)}</time>
                <span>{kind}</span>
                {locked && (
                  <span>
                    <Icon name="lock" /> Locked
                  </span>
                )}
              </p>
              <h3 lang={textLanguage(title)}>
                <a href={path}>{tied(title)}</a>
              </h3>
              {description && (
                <p className="writing-about" lang={textLanguage(description)}>
                  {description}
                </p>
              )}
            </div>
            <Stamp path={path} of={{ locked, readingMinutes }} />
          </li>
        ))}
      </ol>
    </section>
  );
}
