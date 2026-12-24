import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { usePageMeta } from '../hooks/usePageMeta';
import { features } from '../config/features';
import { inWiki } from '../config/sites.mjs';
import { contentPageMeta } from './meta';
import { unlistedSummary } from './locked/unlisted';
import { slugFromLocation, type Collection } from './urls';
import type { Article, ArticleBody, ArticleSummary, Waiting } from './types';

type Reader = ComponentType<{ article: Article }>;
type Loaders = {
  loadBody: (slug: string) => Promise<ArticleBody>;
  loadReader: () => Promise<{ default: Reader }>;
};
type Locked = typeof import('./locked/LockedArticle').default;

// The page that opens locked documents loads only for them: with the blog API, signing in
// opens them; before it, and on the wiki, which has no such API, a password does.
const loadLocked = (): Promise<{ default: Locked }> =>
  features.private && !inWiki
    ? import('./locked/PrivateArticle')
    : import('./locked/LockedArticle');

/**
 * A collection's pages: its list, each of its documents, and the word that an address has none. The
 * posts and the wiki share how they are found and fetched, and give them a look of their own.
 */
export default function ContentPage({
  section,
  bySlug,
  titles,
  description,
  origin,
  Layout,
  Listing,
  Loading,
  Alone,
  Missing,
  loadBody,
  loadReader,
}: Loaders &
  Waiting & {
    section: Collection;
    bySlug: ReadonlyMap<string, ArticleSummary>;
    titles: { listing: string; missing: string; suffix: string };
    description: string;
    /** Where the site is published, if not at the homepage's address. */
    origin?: string;
    Layout: ComponentType<{ reading: boolean; children: ReactNode }>;
    Listing: ComponentType;
    Missing: ComponentType;
  }) {
  const slug = slugFromLocation(section);
  const summary = useMemo(
    () => (slug ? (bySlug.get(slug) ?? unlistedSummary(section, slug)) : undefined),
    [slug, bySlug, section],
  );
  // Both addresses of one document share the same title, canonical and share card.
  usePageMeta(contentPageMeta({ section, slug, summary, titles, description, origin }));
  return (
    <Layout reading={Boolean(slug)}>
      {!slug ? (
        <Listing />
      ) : summary?.locked ? (
        <LockedPage
          key={summary.slug}
          Loading={Loading}
          Alone={Alone}
          summary={summary}
          url={summary.locked}
          section={section}
          loadReader={loadReader}
          titleSuffix={titles.suffix}
        />
      ) : summary ? (
        <ArticlePage
          key={summary.slug}
          Loading={Loading}
          summary={summary}
          loadBody={loadBody}
          loadReader={loadReader}
        />
      ) : (
        <Missing />
      )}
    </Layout>
  );
}

/** Fetch the selected body, reader and optional formula styles concurrently. */
function ArticlePage({
  Loading,
  summary,
  loadBody,
  loadReader,
}: Loaders & { Loading: Waiting['Loading']; summary: ArticleSummary }) {
  const [page, setPage] = useState<{ article: Article; Reader: Reader }>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    setPage(undefined);
    Promise.all([
      loadBody(summary.slug),
      loadReader(),
      summary.hasMath ? import('katex/dist/katex.min.css') : Promise.resolve(),
    ])
      .then(([body, { default: Reader }]) => {
        if (!cancelled) setPage({ article: { ...summary, ...body }, Reader });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [summary, loadBody, loadReader]);

  if (page) return <page.Reader article={page.article} />;
  return <Loading summary={summary} failed={failed} />;
}

/** A locked document, behind the form that opens it. */
function LockedPage(props: Parameters<Locked>[0]) {
  const [Locked, setLocked] = useState<Locked>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadLocked().then(
      (module) => {
        if (!cancelled) setLocked(() => module.default);
      },
      () => {
        if (!cancelled) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  if (Locked) return <Locked {...props} />;
  return <props.Loading summary={props.summary} failed={failed} />;
}
