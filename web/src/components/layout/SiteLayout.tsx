import type { ReactNode } from 'react';
import Icon from '../Icon';
import SiteHeader, { type SiteSection } from './SiteHeader';
import Shore from '../../sky/Shore';
import { useBlossoms } from '../petals/useBlossoms';
import { useArrivals } from '../../hooks/useArrivals';
import { feedFormats } from '../../config/feeds.mjs';
import { homepageLinks, visibleLinks } from '../../config/links';
import { profile } from '../../config/profile';
import { features } from '../../config/features';
import Subscribe from '../../subscribe/Subscribe';

const siteClasses: Partial<Record<SiteSection, string>> = {
  blog: 'blog-site',
  notes: 'blog-site notes-site',
  sky: 'star-site',
  'not-found': 'not-found-site',
};
const elsewhere = visibleLinks(homepageLinks);

export default function SiteLayout({
  section,
  reading = false,
  children,
}: {
  section: SiteSection;
  /** Whether the page is a document to read, rather than a list of them. */
  reading?: boolean;
  children: ReactNode;
}) {
  useBlossoms();
  useArrivals();
  return (
    <div className={siteClasses[section]}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader section={section} />
      <main id="main">{children}</main>
      {features.subscriptions && section !== 'not-found' && section !== 'sky' && <Subscribe />}
      {/* On the missing page the picture reaches down to the footer. */}
      {section !== 'not-found' && <Shore reading={reading} />}
      <footer className="site-footer page-width">
        <div>
          <a className="footer-brand" href="/">
            <Icon name="cloud" />
            Alicia.
          </a>
          <span>
            © {new Date().getFullYear()} {profile.fullName}
          </span>
        </div>
        <nav className="footer-links" aria-label="More of the site, elsewhere, and feeds">
          <a href="/guestbook/">Guestbook</a>
          <a href="/observatory/">Observatory</a>
          {elsewhere.map(({ name, url }) => (
            <a key={url} href={url.trim()} target="_blank" rel="noopener noreferrer">
              {name}
            </a>
          ))}
          {feedFormats.map(({ path, label, type }) => (
            <a key={path} href={path} type={type} aria-label={`Subscribe to Blog via ${label}`}>
              {label}
            </a>
          ))}
        </nav>
      </footer>
    </div>
  );
}
