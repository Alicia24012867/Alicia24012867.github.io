import { useEffect, useRef, useState } from 'react';
import Icon from '../Icon';
import ThemeToggle from '../ThemeToggle';
import MusicButton from '../music/MusicButton';
import SiteSearch from './SiteSearch';
import { wikiUrl } from '../../config/sites.mjs';
import { listingUrl, queryFromSearch, slugFromLocation } from '../../content/urls';
import { sortFromSearch } from '../../content/sort';
import { takeFocus } from '../../focus';
import { useAtTop } from '../../hooks/useAtTop';
import { useLingering } from '../../hooks/useLingering';
import { useResting } from '../../hooks/useResting';
import './site-header.css';

const pages = [
  { id: 'blog', label: 'Blog', href: '/blog/' },
  { id: 'wiki', label: 'Wiki', href: wikiUrl },
  { id: 'desk', label: 'Desk', href: '/desk/' },
  { id: 'sky', label: 'Sky', href: '/sky/' },
  { id: 'about', label: 'About', href: '/about/' },
] as const;
export type SiteSection = (typeof pages)[number]['id'] | 'home' | 'guestbook' | 'not-found';

export default function SiteHeader({ section }: { section: SiteSection }) {
  const { top, atTop } = useAtTop();
  useResting(!atTop);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuShown = useLingering(menuOpen);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const query = queryFromSearch(window.location.search);
  // A post returns to the list, keeping the active filters.
  const list = listingUrl('blog', query, sortFromSearch(window.location.search));
  const reading = section === 'blog' && !!slugFromLocation('blog');

  useEffect(() => {
    if (!menuOpen) return;
    takeFocus(header.current?.querySelector('nav a'));
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    const viewport = window.matchMedia('(max-width: 800px)');
    const onResize = () => setMenuOpen(false);
    viewport.addEventListener('change', onResize);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      viewport.removeEventListener('change', onResize);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <span ref={top} className="page-top" />
      {/* On phones the menu opens over the page, which a tap beside it returns to. */}
      {menuShown && (
        <div
          className={`site-menu-veil${menuOpen ? '' : ' is-leaving'}`}
          onClick={() => setMenuOpen(false)}
        />
      )}
      <header
        ref={header}
        className={`site-header${atTop ? ' is-in-the-sky' : ''}`}
        // Focus taken elsewhere closes the menu; focus merely lost does not. Safari gives a tapped
        // button none: the tap on the cross would close the menu before it, and so open it again.
        onBlur={({ currentTarget, relatedTarget }) => {
          if (relatedTarget && !currentTarget.contains(relatedTarget)) setMenuOpen(false);
        }}
      >
        <div className="header-inner">
          <a className="brand" href="/" aria-label="Alicia home" onClick={() => setMenuOpen(false)}>
            <span className="brand-symbol">
              <Icon name="cloud" />
            </span>
            <span>
              Alicia<span className="brand-dot">.</span>
            </span>
          </a>
          <nav
            id="site-navigation"
            className={`site-navigation${menuShown ? ' is-open' : ''}${menuShown && !menuOpen ? ' is-leaving' : ''}`}
            aria-label="Site navigation"
          >
            {pages.map((page) => (
              <a
                key={page.id}
                href={page.id === 'blog' && reading ? list : page.href}
                aria-current={page.id === section ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {page.label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <SiteSearch />
            <MusicButton />
            <ThemeToggle />
            <button
              ref={menuButton}
              className="icon-button site-menu-toggle"
              type="button"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              aria-controls="site-navigation"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <Icon name={menuOpen ? 'close' : 'menu'} />
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
