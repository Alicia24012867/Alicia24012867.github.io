import ThemeToggle from '../ThemeToggle';
import MusicButton from '../music/MusicButton';
import { blogUrl, wikiUrl } from '../../config/sites.mjs';
import { useAtTop } from '../../hooks/useAtTop';
import { useResting } from '../../hooks/useResting';
import './site-header.css';

/** What there is to go on to: two sites of their own, and the page about Alicia. The other pages
 * are named at the foot of every page. */
const pages = [
  { id: 'blog', label: 'Blog', href: blogUrl },
  { id: 'wiki', label: 'Wiki', href: wikiUrl },
  { id: 'about', label: 'About', href: '/about/' },
] as const;
export type SiteSection = 'home' | 'about' | 'sky' | 'guestbook' | 'not-found';

export default function SiteHeader({ section }: { section: SiteSection }) {
  const { top, atTop } = useAtTop();
  useResting(!atTop);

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
                href={page.href}
                aria-current={page.id === section ? 'page' : undefined}
              >
                {page.label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <MusicButton />
            <ThemeToggle />
          </div>
        </div>
      </header>
    </>
  );
}
