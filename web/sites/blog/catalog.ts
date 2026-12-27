import articles from 'virtual:articles';
import { createContentIndex } from '../../src/content/search';
import { blogSections } from '../../src/config/sections.mjs';

export const articleSections = blogSections.collect(articles);

export const blogIndex = createContentIndex(
  articles,
  (article) => article.section,
  new Map(articleSections.map((section) => [section.id, `${section.label} ${section.english}`])),
);
