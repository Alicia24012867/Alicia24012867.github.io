import posts from 'virtual:articles';
import notes from 'virtual:notes';
import { textLanguage } from '../content/language.mjs';
import { articlePath } from '../content/urls';
import Stamp from '../stamps/Stamp';
import { useMarks } from '../stamps/useMark';

const texts = [
  ...posts.map((post) => ({ ...post, path: articlePath('blog', post.slug) })),
  ...notes.map((note) => ({ ...note, path: articlePath('notes', note.slug) })),
].sort((a, b) => b.date.localeCompare(a.date));
/** How many of those still to be read have a place beside the others. */
const waiting = 6;

/** A page of stamps: what was read to its end, the last first, and places kept for the rest. */
export default function StampPage() {
  const marks = useMarks();
  if (!texts.length) return null;
  const read = texts
    .filter(({ path }) => marks[path])
    .sort((a, b) => marks[b.path]!.localeCompare(marks[a.path]!));
  const unread = texts.filter(({ path }) => !marks[path]).slice(0, waiting);
  return (
    <section className="stamp-page" aria-labelledby="stamps-title">
      <h3 id="stamps-title">Stamps</h3>
      <p>
        {read.length
          ? `${read.length} of ${texts.length} postmarked`
          : 'Read something to its end, and its stamp is postmarked here.'}
      </p>
      <ul>
        {[...read, ...unread].map((text) => (
          <li key={text.path} className={marks[text.path] ? undefined : 'is-waiting'}>
            <a href={text.path}>
              <Stamp path={text.path} of={text} />
              <span lang={textLanguage(text.title)}>{text.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
