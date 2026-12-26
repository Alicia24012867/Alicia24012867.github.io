import posts from 'virtual:articles/recent';
import Part from '../components/layout/Part';
import { postDay } from '../content/day';
import Entry from '../content/Entry';
import { articlePath, listingUrl } from '../content/urls';

/** The newest posts, a line for each. */
export default function Writing() {
  if (!posts.length) return null;
  const now = new Date();
  return (
    <Part
      id="writing"
      title="Written along the way"
      aside={<a href={listingUrl('blog')}>All posts</a>}
    >
      <ol className="entries">
        {posts.map(({ slug, title, date }) => (
          <Entry key={slug} href={articlePath('blog', slug)} title={title}>
            <time dateTime={date}>{postDay(date, now)}</time>
          </Entry>
        ))}
      </ol>
    </Part>
  );
}
