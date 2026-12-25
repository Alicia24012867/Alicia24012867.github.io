import type { ReactNode } from 'react';
import SiteHeader, { type SiteSection } from './SiteHeader';
import Shore from '../../sky/Shore';
import { openMusicPanel } from '../music/MusicButton';
import { playable } from '../music/music';
import { useBlossoms } from '../petals/useBlossoms';
import { feedFormats } from '../../config/feeds.mjs';
import { homepageLinks, visibleLinks } from '../../config/links';
import { profile } from '../../config/profile';
import { blogUrl } from '../../config/sites.mjs';

/** Three pages are painted from edge to edge. All others are paper, for words. */
const painted: Partial<Record<SiteSection, string>> = {
  home: 'home-site',
  sky: 'star-site',
  'not-found': 'not-found-site',
};
const elsewhere = visibleLinks(homepageLinks);
// Both feeds are named in the head of every page; one of them is enough for the eye.
const [feed] = feedFormats;

export default function SiteLayout({
  section,
  children,
}: {
  section: SiteSection;
  children: ReactNode;
}) {
  useBlossoms();
  return (
    <div className={painted[section] ?? 'paper'}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader section={section} />
      <main id="main">{children}</main>
      {(section === 'home' || section === 'sky') && <Shore words={section === 'home'} />}
      <footer className="site-footer page-width">
        <span>
          © {new Date().getFullYear()} {profile.fullName}
        </span>
        <nav className="footer-links" aria-label="More of the site, and elsewhere">
          <a href="/sky/">Sky</a>
          <a href="/guestbook/">Guestbook</a>
          {playable.length > 0 && (
            <button type="button" onClick={(event) => openMusicPanel(event.currentTarget)}>
              Music
            </button>
          )}
          {elsewhere.map(({ name, url }) => (
            <a key={url} href={url.trim()} target="_blank" rel="noopener noreferrer">
              {name}
            </a>
          ))}
          <a
            href={new URL(feed.path, blogUrl).href}
            type={feed.type}
            aria-label={`Subscribe to the blog via ${feed.label}`}
          >
            {feed.label}
          </a>
        </nav>
      </footer>
    </div>
  );
}
