import { Fragment } from 'react';
import Icon from '../components/Icon';
import { textLanguage } from './language.mjs';
import ReadingPage from './ReadingPage';
import { suggestionsFor } from './suggest';
import type { ArticleSummary } from './types';
import { listingUrl, type Collection } from './urls';

/** At an address that no document has: what it may have meant, and the way to them all. */
export default function MissingDocument({
  collection,
  bySlug,
  title,
  all,
}: {
  collection: Collection;
  bySlug: ReadonlyMap<string, ArticleSummary>;
  title: string;
  all: string;
}) {
  const meant = suggestionsFor(window.location.pathname, {
    [collection]: [...bySlug.values()].map(({ slug, title }) => [slug, title] as const),
  });
  return (
    <ReadingPage
      heading={
        <div className="journal-empty missing-article">
          <h1>{title}</h1>
          <p>
            {meant.length ? 'Perhaps you meant ' : 'It may have moved, or may still be a draft.'}
            {meant.map(({ path, title }, index) => (
              <Fragment key={path}>
                {index > 0 && ' or '}
                <a href={path} lang={textLanguage(title)}>
                  {title}
                </a>
                {index === meant.length - 1 && '?'}
              </Fragment>
            ))}
          </p>
          <a className="more-link" href={listingUrl(collection)}>
            {all} <Icon name="arrow" />
          </a>
        </div>
      }
    />
  );
}
