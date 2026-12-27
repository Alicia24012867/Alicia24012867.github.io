import { Fragment, type ReactNode } from 'react';
import Icon from '../../src/components/Icon';
import { blogSections } from '../../src/config/sections.mjs';
import ArticleHeader from '../../src/content/ArticleHeader';
import ArticleTags from '../../src/content/ArticleTags';
import { fullDay } from '../../src/content/day';
import { textLanguage } from '../../src/content/language.mjs';
import { tied } from '../../src/content/title';
import type { Article, ArticleSummary } from '../../src/content/types';
import type { ArticleSort } from '../../src/content/sort';
import { articleUrl } from '../../src/content/urls';
import { blogIndex } from './catalog';

/** Static header with placeholder buttons so nothing jumps before React takes over. */
export function StaticPostHeader({ post, album }: { post: ArticleSummary; album: boolean }) {
  return (
    <ArticleHeader
      article={post}
      actions={
        <>
          {album && (
            <a href="#album" data-astro-reload="">
              Open album
            </a>
          )}
          <span className="article-listen" data-static="">
            <button type="button">Listen</button>
          </span>
          <span className="article-text" data-static="">
            <button
              type="button"
              aria-label="Text settings"
              aria-haspopup="dialog"
              aria-expanded={false}
            >
              Text
            </button>
          </span>
        </>
      }
    />
  );
}

/** Build-time table of contents; replaced in place once ArticleToc mounts. */
export function StaticPostToc({ headings }: { headings: Article['headings'] }) {
  if (headings.length <= 2) return null;
  return (
    <aside className="article-toc" data-static="">
      <nav aria-label="On this page">
        <details>
          <summary>
            On this page
            <Icon name="arrow" />
          </summary>
          <ol>
            {headings.map((heading) => (
              <li className={heading.level === 3 ? 'toc-subheading' : undefined} key={heading.id}>
                <a href={`#${encodeURIComponent(heading.id)}`} lang={textLanguage(heading.text)}>
                  {heading.text.split('/').map((part, index) => (
                    <Fragment key={index}>
                      {index > 0 && (
                        <>
                          /<wbr />
                        </>
                      )}
                      {part}
                    </Fragment>
                  ))}
                </a>
              </li>
            ))}
          </ol>
        </details>
      </nav>
    </aside>
  );
}

/** Footer below a post's signature: tags, last-edited day, and action buttons. */
export function PostFooter({ post, actions }: { post: ArticleSummary; actions?: ReactNode }) {
  return (
    <footer className="reading-foot">
      <ArticleTags article={post} collection="blog" />
      <div className="article-meta">
        {post.updated && (
          <span>
            Edited <time dateTime={post.updated}>{fullDay(post.updated)}</time>
          </span>
        )}
        {actions ?? (
          <span className="article-share" data-static="">
            <button type="button" aria-haspopup="dialog" aria-expanded={false}>
              Share
            </button>
          </span>
        )}
      </div>
    </footer>
  );
}

/** Previous and next posts within the same section. */
export function PostPager({
  post,
  query = '',
  sort = 'newest',
}: {
  post: ArticleSummary;
  query?: string;
  sort?: ArticleSort;
}) {
  const section = blogSections.byId(post.section);
  const inSection = blogIndex.groups.get(post.section) ?? [];
  const index = inSection.findIndex((item) => item.slug === post.slug);
  const newer = index > 0 ? inSection[index - 1] : undefined;
  const older = index >= 0 && index < inSection.length - 1 ? inSection[index + 1] : undefined;
  if (!older && !newer) return null;
  return (
    <nav className="article-pager" aria-label={`More posts in ${section.label}`}>
      {older && (
        <a href={articleUrl('blog', older.slug, query, sort)}>
          <span className="part-name">Previous</span>{' '}
          <span className="article-title" lang={textLanguage(older.title)}>
            {tied(older.title)}
          </span>
        </a>
      )}
      {newer && (
        <a className="pager-newer" href={articleUrl('blog', newer.slug, query, sort)}>
          <span className="part-name">Next</span>{' '}
          <span className="article-title" lang={textLanguage(newer.title)}>
            {tied(newer.title)}
          </span>
        </a>
      )}
    </nav>
  );
}

/** Static comments heading and waiting line before the island mounts Conversation. */
export function StaticCommentsShell() {
  return (
    <section id="comments" className="article-comments has-name" aria-labelledby="comments-title">
      <h2 id="comments-title" className="part-name">
        Leave a thought
      </h2>
      <div className="conversation" data-waits="" data-static="">
        <div className="conversation-waits" role="status">
          <p>Loading comments…</p>
        </div>
      </div>
    </section>
  );
}
