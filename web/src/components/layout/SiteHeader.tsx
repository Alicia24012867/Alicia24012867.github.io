import ThemeToggle from '../ThemeToggle';
import MusicButton from '../music/MusicButton';
import SiteSearch from './SiteSearch';
import { wikiUrl } from '../../config/sites.mjs';
import { listingUrl, queryFromSearch, slugFromLocation } from '../../content/urls';
import { sortFromSearch } from '../../content/sort';
import { useAtTop } from '../../hooks/useAtTop';
import { useResting } from '../../hooks/useResting';
import './site-header.css';

/** What the site is made of. The other pages are named at the foot of every page. */
const pages = [
  { id: 'blog', label: 'Blog', href: '/blog/' },
  { id: 'wiki', label: 'Wiki', href: wikiUrl },
  { id: 'about', label: 'About', href: '/about/' },
] as const;
export type SiteSection =
  | (typeof pages)[number]['id']
  | 'home'
  | 'desk'
  | 'sky'
  | 'guestbook'
  | 'not-found';

export default function SiteHeader({ section }: { section: SiteSection }) {
  const { top, atTop } = useAtTop();
  useResting(!atTop);
  // A post returns to the list, keeping the active filters.
  const query = queryFromSearch(window.location.search);
  const list = listingUrl('blog', query, sortFromSearch(window.location.search));
  const reading = section === 'blog' && !!slugFromLocation('blog');

  return (
    <>
      <span ref={top} className="page-top" />
      <header className={`site-header${atTop ? ' is-in-the-sky' : ''}`}>
        <div className="header-inner">
          <a className="brand" href="/" aria-label="Alicia home">
            Alicia<span className="brand-dot">.</span>
          </a>
          <nav className="site-navigation" aria-label="Site navigation">
            {pages.map((page) => (
              <a
                key={page.id}
                href={page.id === 'blog' && reading ? list : page.href}
                aria-current={page.id === section ? 'page' : undefined}
              >
                {page.label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <MusicButton />
            <SiteSearch />
            <ThemeToggle />
          </div>
        </div>
      </header>
    </>
  );
}
