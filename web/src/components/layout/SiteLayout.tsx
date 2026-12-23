import type { ReactNode } from 'react';
import Icon from '../Icon';
import FooterGarden from './FooterGarden';
import SiteHeader, { type SiteSection } from './SiteHeader';
import Shore from '../../sky/Shore';
import Shell from '../../sound/Shell';
import { useBlossoms } from '../petals/useBlossoms';
import { useArrivals } from '../../hooks/useArrivals';
import { feedFormats } from '../../config/feeds.mjs';
import { profile } from '../../config/profile';
import { features } from '../../config/features';
import Subscribe from '../../subscribe/Subscribe';

const siteClasses: Record<SiteSection, string | undefined> = {
  home: undefined,
  blog: 'blog-site',
  notes: 'blog-site notes-site',
  sky: 'star-site',
  'not-found': 'not-found-site',
};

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
  const home = section === 'home';
  const homeUrl = home ? '#home' : '/#home';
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
        {section !== 'not-found' && (
          <>
            <Shell />
            <FooterGarden />
          </>
        )}
        <div>
          <a className="footer-brand" href={homeUrl}>
            <Icon name="cloud" />
            Alicia.
          </a>
          <span>
            © {new Date().getFullYear()} {profile.fullName}
          </span>
        </div>
        {section === 'not-found' && (
          <p>
            Logic in code. Poetry in life.<span>✧</span>
          </p>
        )}
        <nav className="footer-links" aria-label="Subscribe and navigate">
          <a href="/#journal">
            <Icon name="heart" /> My journal
          </a>
          {feedFormats.map(({ path, label, type }) => (
            <a key={path} href={path} type={type} aria-label={`Subscribe to Blog via ${label}`}>
              {label}
            </a>
          ))}
          <a href={homeUrl}>
            {home ? 'Back to top' : 'Back to home'}
            <Icon name="arrow" className={home ? 'up-arrow' : undefined} />
          </a>
        </nav>
      </footer>
    </div>
  );
}
