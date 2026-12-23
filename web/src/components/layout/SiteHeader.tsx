import { useEffect, useRef, useState } from 'react';
import Icon, { type IconName } from '../Icon';
import ThemeToggle from '../ThemeToggle';
import MusicButton from '../music/MusicButton';
import SiteSearch from './SiteSearch';
import { profile } from '../../config/profile';
import { friendLinks, homepageLinks, visibleLinks } from '../../config/links';
import { listingUrl, queryFromSearch, slugFromLocation } from '../../content/urls';
import { sortFromSearch } from '../../content/sort';
import { takeFocus } from '../../focus';
import { useLingering } from '../../hooks/useLingering';
import { useResting } from '../../hooks/useResting';
import HeaderClock from '../../sky/HeaderClock';
import './site-header.css';

const pages = [
  { id: 'home', label: 'Home', href: '/#home', icon: 'cloud' },
  { id: 'blog', label: 'Blog', href: '/blog/', icon: 'pen' },
  { id: 'notes', label: 'Notes', href: '/notes/', icon: 'book' },
  { id: 'sky', label: 'Sky', href: '/sky/', icon: 'sparkles' },
] as const satisfies { id: string; label: string; href: string; icon: IconName }[];
export type SiteSection = (typeof pages)[number]['id'] | 'not-found';
const sections = [
  { id: 'about', label: 'About' },
  { id: 'explore', label: 'Explore' },
  { id: 'desk', label: 'Desk' },
  { id: 'contact', label: 'Contact' },
  ...(visibleLinks([...homepageLinks, ...friendLinks]).length
    ? [{ id: 'links', label: 'Links' }]
    : []),
];
// Homepage anchors observed for the active navigation item, in page order.
const anchorIds = ['home', ...sections.map((item) => item.id)];
// Links from elsewhere may also point inside a section.
const scrollTargets = [...anchorIds, 'guestbook'];

/** Whether the page stands at its top, where the header is only words in its sky. */
function useAtTop() {
  const top = useRef<HTMLSpanElement>(null);
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    if (!top.current) return;
    const watch = new IntersectionObserver((entries) => {
      setAtTop(entries[entries.length - 1].isIntersecting);
    });
    watch.observe(top.current);
    return () => watch.disconnect();
  }, []);
  return { top, atTop };
}

export default function SiteHeader({ section }: { section: SiteSection }) {
  const { top, atTop } = useAtTop();
  useResting(!atTop);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuShown = useLingering(menuOpen);
  const [active, setActive] = useState('home');
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const query = queryFromSearch(window.location.search);
  // A document page returns to its own list, keeping the active filters.
  const collection = section === 'blog' || section === 'notes' ? section : undefined;
  const sectionList = collection
    ? listingUrl(
        collection,
        query,
        collection === 'blog' ? sortFromSearch(window.location.search) : 'newest',
      )
    : undefined;
  const reading = collection ? !!slugFromLocation(collection) : false;

  useEffect(() => {
    if (section !== 'home') return;
    // Cross-page anchors can arrive before React has mounted the target sections.
    const anchor = scrollTargets.find((id) => window.location.hash === `#${id}`);
    const frame = anchor
      ? requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView())
      : 0;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: '-18% 0px -55% 0px', threshold: 0 },
    );
    for (const id of anchorIds) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [section]);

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
          <a
            className="brand"
            href="/#home"
            aria-label="Alicia home"
            onClick={() => setMenuOpen(false)}
          >
            <span className="brand-symbol">
              <Icon name="cloud" />
            </span>
            <span>
              Alicia<span className="brand-dot">.</span>
            </span>
            <span className="brand-note">A little personal universe</span>
          </a>
          {/* The homepage and the page of the stars have clocks of their own in their skies. */}
          <HeaderClock hidden={(section === 'home' && active === 'home') || section === 'sky'} />
          <nav
            id="site-navigation"
            className={`site-navigation${menuShown ? ' is-open' : ''}${menuShown && !menuOpen ? ' is-leaving' : ''}`}
            aria-label="Site navigation"
          >
            <div className="site-pages">
              {pages.map((page) => (
                <a
                  key={page.id}
                  href={page.id === section && reading && sectionList ? sectionList : page.href}
                  aria-current={page.id === section ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon name={page.icon} />
                  {page.label}
                </a>
              ))}
            </div>
            <div className="site-sections">
              {sections.map((item) => (
                <a
                  key={item.id}
                  href={`/#${item.id}`}
                  aria-current={section === 'home' && active === item.id ? 'location' : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </a>
              ))}
            </div>
            {menuShown && <HeaderClock dated />}
          </nav>
          <div className="header-actions">
            <SiteSearch />
            <MusicButton />
            <ThemeToggle />
            <a
              className="icon-button github-button"
              href={profile.github}
              target="_blank"
              rel="noreferrer"
              aria-label="Visit Alicia on GitHub (opens in a new tab)"
            >
              <Icon name="github" />
            </a>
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
