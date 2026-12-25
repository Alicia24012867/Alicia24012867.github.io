import { useEffect, type FormEvent, type ReactNode } from 'react';
import Icon from '../src/components/Icon';
import SideLayout from '../src/components/layout/SideLayout';
import { comments } from '../src/config/comments';
import { blogUrl } from '../src/config/sites.mjs';
import { listingUrl } from '../src/content/urls';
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

/** Around every page of the wiki. */
export default function WikiLayout({
  reading,
  children,
}: {
  reading: boolean;
  children: ReactNode;
}) {
  useSearchKey();
  return (
    <SideLayout
      name="Wiki"
      reading={reading}
      tools={
        reading && (
          <>
            <a className="icon-button wiki-find" href={listingUrl('notes')}>
              <Icon name="search" />
              <span className="visually-hidden">Search the wiki</span>
            </a>
            <form className="article-search" role="search" action="/" onSubmit={find}>
              <Icon name="search" />
              <input type="search" name="q" placeholder="Search" aria-label="Search the wiki" />
            </form>
          </>
        )
      }
      links={
        <>
          <a href={blogUrl}>Blog</a>
          <a href={`https://github.com/${comments.repo}`} target="_blank" rel="noopener noreferrer">
            Source
          </a>
        </>
      }
    >
      {children}
    </SideLayout>
  );
}
