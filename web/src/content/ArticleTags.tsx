import { listingUrl, type Collection } from './urls';
import type { ArticleSummary } from './types';

export default function ArticleTags({
  article,
  onTag,
  collection = 'blog',
}: {
  article: ArticleSummary;
  onTag?: (tag: string) => void;
  collection?: Collection;
}) {
  if (!article.tags.length) return null;
  return (
    <div className="article-tags">
      {article.tags.map((tag) =>
        onTag ? (
          <button type="button" key={tag} onClick={() => onTag(tag)}>
            {tag}
          </button>
        ) : (
          <a key={tag} href={listingUrl(collection, tag)}>
            {tag}
          </a>
        ),
      )}
    </div>
  );
}
