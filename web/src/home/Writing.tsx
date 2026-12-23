import posts from 'virtual:articles/recent';
import notes from 'virtual:notes/recent';
import Icon from '../components/Icon';
import { textLanguage } from '../content/language.mjs';
import { tied } from '../content/title';
import Stamp from '../stamps/Stamp';
import { postDay } from './activity';

/** How many of the newest posts and notes to list; each collection offers up to three. */
const shown = 3;

const recent = [
  ...posts.map((post) => ({ ...post, kind: 'Blog' })),
  ...notes.map((note) => ({ ...note, kind: 'Notes' })),
]
  .sort((a, b) => b.date.slice(0, 10).localeCompare(a.date.slice(0, 10)))
  .slice(0, shown);

/** The newest posts and notes, each a flower on one branch, with its stamp. */
export default function Writing() {
  if (!recent.length) return null;
  const now = new Date();
  return (
    <section
      className="writing-section section-space page-width"
      id="writing"
      aria-labelledby="writing-title"
    >
      <div className="writing-intro" data-arrive="">
        <p className="eyebrow">
          <span /> FROM THE JOURNAL
        </p>
        <h2 id="writing-title">
          Written along the <span className="brushed">way</span>
          <span className="heading-dot">.</span>
        </h2>
        <p>Small lessons, long questions, and days worth keeping.</p>
        <div className="writing-more">
          <a className="button button-ghost" href="/blog/">
            <Icon name="pen" />
            All posts
            <Icon name="arrow" />
          </a>
          <a className="button button-ghost" href="/notes/">
            <Icon name="book" />
            Notes
            <Icon name="arrow" />
          </a>
        </div>
      </div>
      <ol className="writing-list">
        {recent.map(({ title, date, path, kind, section, locked, description, readingMinutes }) => (
          <li key={path} data-arrive="">
            <p className="writing-when">
              <time dateTime={date}>{postDay(date, now)}</time>
              <span>
                {kind} / {section}
              </span>
              {locked ? (
                <span className="writing-lock">
                  <Icon name="lock" />
                  Locked
                </span>
              ) : (
                <span>{readingMinutes} min read</span>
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
            <Stamp path={path} of={{ locked, readingMinutes }} />
          </li>
        ))}
      </ol>
    </section>
  );
}
