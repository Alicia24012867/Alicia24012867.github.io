import type { ReactNode } from 'react';
import { profile } from '../../config/profile';
import { homeUrl } from '../../config/sites.mjs';
import { useAtTop } from '../../hooks/useAtTop';
import ThemeToggle from '../ThemeToggle';
import './site-header.css';
import './side-layout.css';

/**
 * Around every page of the blog and of the wiki: a way home, the name of the site, which opens its
 * list, what it has to search with, and the light.
 */
export default function SideLayout({
  name,
  reading,
  list = '/',
  tools,
  links,
  after,
  children,
}: {
  name: 'Blog' | 'Wiki';
  /** Whether the page is a document rather than the list of them. */
  reading: boolean;
  /** The list as the reader left it. */
  list?: string;
  tools: ReactNode;
  /** At the foot of the page, after the way home. */
  links: ReactNode;
  /** What closes the page, under its content. */
  after?: ReactNode;
  children: ReactNode;
}) {
  const { top, atTop } = useAtTop();
  return (
    <div className={`${name.toLowerCase()} paper`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <span ref={top} className="page-top" />
      <header className={`site-header${atTop ? ' is-in-the-sky' : ''}`}>
        <div className="header-inner">
          <div className="side-brand">
            <a className="brand" href={homeUrl} aria-label="Alicia’s homepage">
              Alicia<span className="brand-dot">.</span>
            </a>
            <a className="side-name" href={list} aria-current={reading ? undefined : 'page'}>
              {name}
            </a>
          </div>
          <div className="header-actions">
            {tools}
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="main">{children}</main>
      {after}
      <footer className="site-footer page-width">
        <span>
          © {new Date().getFullYear()} {profile.fullName}
        </span>
        <nav className="footer-links" aria-label="Elsewhere">
          <a href={homeUrl}>nymphilia.com</a>
          {links}
        </nav>
      </footer>
    </div>
  );
}
