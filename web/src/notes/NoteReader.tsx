import Save from '../study/Save';
import Icon from '../components/Icon';
import ArticleHeader from '../content/ArticleHeader';
import ReadingPage from '../content/ReadingPage';
import ArticleBody from '../content/reader/ArticleBody';
import type { LinkPreviewSource } from '../content/reader/LinkPreview';
import ListenButton from '../content/reader/ListenButton';
import ShareButton from '../content/reader/ShareButton';
import TextButton from '../content/reader/TextButton';
import ArticleComments from '../content/reader/ArticleComments';
import { features } from '../config/features';
import PageStats from '../stats/PageStats';
import { noteSections } from '../config/sections.mjs';
import { articlePath, articleUrl, listingUrl, queryFromSearch } from '../content/urls';
import { textLanguage } from '../content/language.mjs';
import type { Article, ArticleSummary } from '../content/types';
import { noteIndex } from './catalog';

const previews: LinkPreviewSource = {
  collection: 'notes',
  find: (slug) => noteIndex.bySlug.get(slug),
  section: (summary) => noteSections.byId(summary.section).label,
};

export default function NoteReader({ article: note }: { article: Article }) {
  const query = queryFromSearch(window.location.search);
  const backUrl = listingUrl('notes', query);
  const eyebrow = `KNOWLEDGE BASE / ${noteSections.byId(note.section).label.toUpperCase()}`;
  const backlinks = note.backlinks
    .map((slug) => noteIndex.bySlug.get(slug))
    .filter((item): item is ArticleSummary => !!item);
  return (
    <ReadingPage
      heading={
        <>
          <a className="journal-back" href={backUrl}>
            <Icon name="arrow" />
            {query ? 'Back to results' : 'All notes'}
          </a>
          <ArticleHeader
            article={note}
            eyebrow={eyebrow}
            collection="notes"
            actions={
              <>
                {!note.locked && (
                  <Save
                    item={{ kind: 'Note', title: note.title, href: articleUrl('notes', note.slug) }}
                  />
                )}
                <ListenButton />
                <ShareButton article={note} />
                <TextButton />
                {features.stats && <PageStats collection="notes" slug={note.slug} />}
              </>
            }
          />
        </>
      }
    >
      <ArticleBody
        article={note}
        path={articlePath('notes', note.slug)}
        eyebrow={eyebrow}
        label="Note content"
        previews={previews}
      />
      <section className="note-backlinks" aria-labelledby="backlinks-title">
        <p className="eyebrow">LINKED REFERENCES</p>
        <h2 id="backlinks-title">Notes linking here</h2>
        {backlinks.length ? (
          <ul>
            {backlinks.map((item) => (
              <li key={item.slug}>
                <a
                  className="article-title"
                  href={articleUrl('notes', item.slug, query)}
                  lang={textLanguage(item.title)}
                >
                  {item.title}
                  <Icon name="arrow" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p>No other notes link here yet.</p>
        )}
      </section>
      {/* giscus comments are public on GitHub, so a locked note has them only from the blog API,
          which shows them to its readers alone. */}
      {(features.comments || !note.locked) && (
        <ArticleComments collection="notes" slug={note.slug} />
      )}
    </ReadingPage>
  );
}
