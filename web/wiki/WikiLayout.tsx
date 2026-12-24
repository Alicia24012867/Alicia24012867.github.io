import { useEffect, type FormEvent, type ReactNode } from 'react';
import Icon from '../src/components/Icon';
import ThemeToggle from '../src/components/ThemeToggle';
import { comments } from '../src/config/comments';
import { profile } from '../src/config/profile';
import { homeUrl } from '../src/config/sites.mjs';
import { listingUrl } from '../src/content/urls';
import { useAtTop } from '../src/hooks/useAtTop';
import { useResting } from '../src/hooks/useResting';
import { openPage } from '../src/pages';

/** Takes the reader to the search field with `/`, as on many sites. */
function useSearchKey() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (
        event.target instanceof Element &&
        event.target.closest('input, textarea, select, dialog')
      )
        return;
      const field = document.querySelector<HTMLInputElement>('.article-search input');
      if (!field?.offsetParent) return;
      event.preventDefault();
      field.select();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
}

/** From a note, a search opens the list with what it finds. */
function find(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  openPage(listingUrl('notes', String(new FormData(event.currentTarget).get('q')).trim()));
}

/** Around every page of the wiki: a way home, a search, and the light. */
export default function WikiLayout({
  reading,
  children,
}: {
  reading: boolean;
  children: ReactNode;
}) {
  const { top, atTop } = useAtTop();
  useResting(!atTop);
  useSearchKey();
  return (
    <div className="wiki">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <span ref={top} className="page-top" />
      <header className={`site-header${atTop ? ' is-in-the-sky' : ''}`}>
        <div className="header-inner">
          <div className="wiki-brand">
            <a className="brand" href={homeUrl} aria-label="Alicia’s homepage">
              <span className="brand-symbol">
                <Icon name="cloud" />
              </span>
              <span>
                Alicia<span className="brand-dot">.</span>
              </span>
            </a>
            <a className="wiki-name" href="/" aria-current={reading ? undefined : 'page'}>
              Wiki
            </a>
          </div>
          <div className="header-actions">
            {reading && (
              <a className="icon-button wiki-find" href={listingUrl('notes')}>
                <Icon name="search" />
                <span className="visually-hidden">Search the wiki</span>
              </a>
            )}
            {reading && (
              <form className="article-search" role="search" action="/" onSubmit={find}>
                <Icon name="search" />
                <input type="search" name="q" placeholder="Search" aria-label="Search the wiki" />
              </form>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer page-width">
        <div>
          <a className="footer-brand" href={homeUrl}>
            <Icon name="cloud" />
            Alicia.
          </a>
          <span>
            © {new Date().getFullYear()} {profile.fullName}
          </span>
        </div>
        <nav className="footer-links" aria-label="Elsewhere">
          <a href={homeUrl}>nymphilia.com</a>
          <a href={`https://github.com/${comments.repo}`} target="_blank" rel="noopener noreferrer">
            Source
          </a>
        </nav>
      </footer>
    </div>
  );
}
