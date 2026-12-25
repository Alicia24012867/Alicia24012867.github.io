import { published } from './sites.mjs';

// Canonical production URLs stay stable in local previews and feed readers.
export const blogFeed = {
  siteUrl: published.blog,
  // The posts keep the names they had in the first feed, through every move: a reader that has
  // read one does not find it new again. Public links use siteUrl.
  idBaseUrl: 'https://alicia24012867.github.io/blog/',
  title: 'Alicia · Blog',
  description: 'Essays on learning, code, and moments worth remembering.',
  author: 'Alicia',
  language: 'en',
};

export const feedFormats = [
  { path: '/rss.xml', label: 'RSS', type: 'application/rss+xml' },
  { path: '/atom.xml', label: 'Atom', type: 'application/atom+xml' },
];
