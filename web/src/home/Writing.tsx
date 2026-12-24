import posts from 'virtual:articles/recent';
import Icon from '../components/Icon';
import Part from '../components/layout/Part';
import { wikiUrl } from '../config/sites.mjs';
import { postDay } from '../content/day';
import Entry from '../content/Entry';
import Stamp from '../stamps/Stamp';

/** The newest posts, each with its stamp. */
export default function Writing() {
  if (!posts.length) return null;
  const now = new Date();
  return (
    <Part
      id="writing"
      title="Written along the way"
      about={
        <div className="writing-more">
          <a className="more-link" href="/blog/">
            All posts <Icon name="arrow" />
          </a>
          <a className="more-link" href={wikiUrl}>
            Wiki <Icon name="arrow" />
          </a>
        </div>
      }
    >
      <ol className="entries">
        {posts.map(({ title, date, path, locked, description, readingMinutes }) => (
          <Entry
            key={path}
            href={path}
            title={title}
            about={description}
            stamp={<Stamp path={path} of={{ locked, readingMinutes }} />}
          >
            <time dateTime={date}>{postDay(date, now)}</time>
            {locked && (
              <span>
                <Icon name="lock" /> Locked
              </span>
            )}
          </Entry>
        ))}
      </ol>
    </Part>
  );
}
