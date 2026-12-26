import { profile } from './profile.ts';

export type HomepageLink = {
  name: string;
  url: string;
};

// Your own profiles and websites, at the foot of every page.
export const homepageLinks: HomepageLink[] = [{ name: 'GitHub', url: profile.github }];

// Friends' websites. Empty groups and entries with blank names or URLs stay hidden.
// Example: { name: "Alex's blog", url: 'https://example.com' },
export const friendLinks: HomepageLink[] = [{ name: 'Hanalin', url: 'https://hanalin.top' }];

/** Those that have a name and an address. */
export const visibleLinks = (links: HomepageLink[]) =>
  links.filter((link) => link.name.trim() && link.url.trim());

/** Where a link leads, as people write it: `example.com/about`. */
export function linkAddress({ url }: HomepageLink) {
  const address = url
    .trim()
    .replace(/^(?:https?:\/\/(?:www\.)?|mailto:)/i, '')
    .replace(/\/$/, '');
  try {
    return decodeURI(address);
  } catch {
    return address;
  }
}
