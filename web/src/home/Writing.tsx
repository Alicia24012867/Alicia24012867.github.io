import posts from 'virtual:articles/recent';
import Icon from '../components/Icon';
import Part from '../components/layout/Part';
import { postDay } from '../content/day';
import Entry from '../content/Entry';

/** The newest posts, a line for each. */
export default function Writing() {
  if (!posts.length) return null;
  const now = new Date();
  return (
    <Part
      id="writing"
      title="Written along the way"
      about={
        <a className="more-link" href="/blog/">
          All posts <Icon name="arrow" />
        </a>
      }
    >
      <ol className="entries">
        {posts.map(({ title, date, path }) => (
          <Entry key={path} href={path} title={title}>
            <time dateTime={date}>{postDay(date, now)}</time>
          </Entry>
        ))}
      </ol>
    </Part>
  );
}
