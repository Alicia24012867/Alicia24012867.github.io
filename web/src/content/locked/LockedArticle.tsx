import './locked.css';
import { useEffect, useState, type ComponentType } from 'react';
import { api, ApiError, signInUrl } from '../../api/client';
import { signOut, useMe } from '../../api/me';
import { lockedDescription } from '../../config/locked.mjs';
import { pageName } from '../../config/sharing.mjs';
import { textLanguage } from '../language.mjs';
import type { Article, ArticleBody, ArticleSummary, Waiting } from '../types';
import { listingUrl, type Collection } from '../urls';

type Reader = ComponentType<{ article: Article }>;
type Status = 'loading' | 'signed-out' | 'not-for-you' | 'failed';

/**
 * A locked document. The sign-in service answers for it on this site's own address, with its
 * photos and attachments, once a reader has signed in whose groups reach its level.
 */
export default function LockedArticle({
  summary,
  section,
  loadReader,
  math,
  titleSuffix,
  Loading,
  Alone,
}: Waiting & {
  summary: ArticleSummary;
  section: Collection;
  loadReader: () => Promise<{ default: Reader }>;
  titleSuffix: string;
  math: string | (() => Promise<unknown>);
}) {
  const [status, setStatus] = useState<Status>('loading');
  const [page, setPage] = useState<{ article: Article; Reader: Reader }>();
  const { user } = useMe();

  useEffect(() => {
    let cancelled = false;
    const path = pageName(section, summary.slug);
    Promise.all([
      api<ArticleBody & Partial<ArticleSummary>>(
        `/api/private/document?path=${encodeURIComponent(path)}`,
      ),
      loadReader(),
    ])
      .then(async ([opened, { default: Reader }]) => {
        if (opened.hasMath && typeof math === 'function') await math();
        if (!cancelled) setPage({ article: { ...summary, ...opened, locked: true }, Reader });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) setStatus('signed-out');
        else if (error instanceof ApiError && error.status === 403) setStatus('not-for-you');
        else setStatus('failed');
      });
    return () => {
      cancelled = true;
    };
  }, [summary, section, loadReader, math]);

  // An unlisted document tells its title only while it is open.
  useEffect(() => {
    if (!page) return;
    const title = page.article.title + titleSuffix;
    document.title = title;
    return () => {
      if (document.title === title) document.title = summary.title + titleSuffix;
    };
  }, [page, summary, titleSuffix]);

  // Attachments download under their own names; pictures and the like open in a new tab.
  useEffect(() => {
    if (!page?.article.files) return;
    for (const [address, name] of Object.entries(page.article.files)) {
      const shown = /\.(avif|gif|jpe?g|png|svg|webp|pdf|txt|mp3|m4a|mp4|webm)$/i.test(name);
      for (const link of document.querySelectorAll<HTMLAnchorElement>('.article-body a[href]')) {
        if (new URL(link.href).pathname !== new URL(address, location.href).pathname) continue;
        if (shown) link.target = '_blank';
        else link.download = name;
      }
    }
  }, [page]);

  // Going back shows the page as it was left, so it is left without the document.
  const leave = async () => {
    await signOut();
    setStatus('signed-out');
    setPage(undefined);
  };

  if (page)
    return (
      <>
        {page.article.hasMath && typeof math === 'string' && (
          <link rel="stylesheet" href={math} precedence="math" />
        )}
        <page.Reader article={page.article} />
        {user && (
          <div className="locked-reader">
            <div className="article-meta">
              <span>Signed in as {user.name}</span>
              <span>
                <button type="button" onClick={() => void leave()}>
                  Sign out
                </button>
              </span>
            </div>
          </div>
        )}
      </>
    );
  if (status === 'loading' || status === 'failed')
    return <Loading summary={summary} failed={status === 'failed'} />;
  const kind = section === 'blog' ? 'post' : 'note';
  return (
    <Alone>
      <div className="journal-empty">
        <h1 className="article-title" lang={textLanguage(summary.title)}>
          {summary.title}
        </h1>
        {status === 'signed-out' ? (
          <>
            <p>{lockedDescription(section)}</p>
            <div className="locked-ways">
              <a className="button button-primary" data-astro-reload href={signInUrl()}>
                Sign in
              </a>
            </div>
          </>
        ) : (
          <>
            <p>
              You’re signed in{user && ` as ${user.name}`}, but this {kind} is for other readers. If
              it should be yours too, let me know.
            </p>
            <div className="locked-ways">
              <a className="button button-primary" href={listingUrl(section)}>
                All {kind}s
              </a>
              <button className="button button-ghost" type="button" onClick={() => void leave()}>
                Sign out
              </button>
            </div>
          </>
        )}
      </div>
    </Alone>
  );
}
