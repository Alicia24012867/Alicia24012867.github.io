import { lockedDescription, lockedTitle } from '../../src/config/locked.mjs';
import { published } from '../../src/config/sites.mjs';
import { lastModified } from './metadata.mjs';
import { collectionById, sharePath } from '../share/spec.mjs';

export const SITE_TITLE = 'Alicia · Small steps under a wide blue sky';
export const SITE_DESCRIPTION =
  'Alicia is learning numerical and parallel computing properly, from circuit simulators to processors, and keeps a blog, a wiki and course notes along the way.';

export const jsonLd = (value) =>
  JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');

/** A locked page says only what its listing does. An unlisted one keeps its title back too. */
export function articleHead(article, card, { siteUrl, collection: id }) {
  const collection = collectionById.get(id);
  if (!collection) throw new Error('未知的文章集合：' + id);
  const site = new URL(siteUrl);
  const locked = article.locked === true;
  const title = article.unlisted ? lockedTitle(collection.id) : article.title;
  const description = locked
    ? lockedDescription(collection.id)
    : article.description || collection.tagline;
  const canonical = new URL(sharePath('/', article.slug), site).href;
  const image = new URL(card.url, site).href;
  const author = article.author || 'Alicia';
  const publishedTime = article.unlisted ? undefined : new Date(article.date).toISOString();
  const modifiedTime = article.unlisted ? undefined : lastModified(article);
  const sectionLabel = article.unlisted
    ? undefined
    : collection.sections.byId(article.section).label;
  const ld = locked
    ? undefined
    : {
        '@context': 'https://schema.org',
        '@type': collection.id === 'notes' ? 'TechArticle' : 'BlogPosting',
        headline: article.title,
        description,
        url: canonical,
        mainEntityOfPage: canonical,
        image,
        datePublished: publishedTime,
        dateModified: modifiedTime,
        author: {
          '@type': 'Person',
          name: author,
          ...(author === 'Alicia' && { url: published.home }),
        },
        articleSection: sectionLabel,
        ...(article.tags.length && { keywords: article.tags }),
        ...(article.lang && { inLanguage: article.lang }),
        ...(article.wordCount > 0 && { wordCount: article.wordCount }),
      };
  return {
    title: title + collection.titleSuffix,
    description,
    canonical,
    image,
    cardAlt: locked ? SITE_TITLE : 'Share card for ' + article.title,
    locked,
    publishedTime,
    modifiedTime,
    sectionLabel,
    ld,
  };
}
