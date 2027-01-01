import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Waiting from '../../src/Waiting.tsx';
import { isAlbumHash } from '../../src/config/album';
import ReadingPage from '../../src/content/ReadingPage';
import { sortFromSearch } from '../../src/content/sort';
import { listingUrl, queryFromSearch } from '../../src/content/urls';
import { ReadingTools, type PostData } from './PostReader';

const MemoryAlbum = lazy(() => import('./MemoryAlbum'));

function useAlbumView() {
  const [open, setOpen] = useState(() => isAlbumHash(location.hash));
  useEffect(() => {
    const update = () => {
      // The site-wide skip link moves focus within the current view.
      if (location.hash !== '#main') setOpen(isAlbumHash(location.hash));
    };
    window.addEventListener('hashchange', update);
    window.addEventListener('popstate', update);
    return () => {
      window.removeEventListener('hashchange', update);
      window.removeEventListener('popstate', update);
    };
  }, []);
  return open;
}

/** Reader island for the memory album post so other posts never pull in album styles. */
export default function AlbumPostReader({ post }: { post: PostData }) {
  const bodyRef = useRef(document.querySelector<HTMLElement>('.article-body'));
  // Capture pristine build-time HTML before heading links or figures mutate the body.
  const [rawHtml] = useState(() => bodyRef.current?.innerHTML ?? '');
  const open = useAlbumView();

  useLayoutEffect(() => {
    const page = bodyRef.current?.closest<HTMLElement>('.reading-page');
    if (!page) return;
    page.hidden = open;
    return () => {
      page.hidden = false;
    };
  }, [open]);

  if (open) {
    const main = document.getElementById('main');
    if (!main) return null;
    const backUrl = listingUrl(
      'blog',
      queryFromSearch(window.location.search),
      sortFromSearch(window.location.search),
    );
    return createPortal(
      <Suspense
        fallback={
          <ReadingPage
            loading
            heading={
              <header className="reading-header has-facts">
                <h1 className="article-title">{post.title}</h1>
              </header>
            }
          >
            <Waiting label="Loading album" className="reading-layout" />
          </ReadingPage>
        }
      >
        <MemoryAlbum
          article={{ slug: post.slug, title: post.title, html: rawHtml }}
          backUrl={backUrl}
        />
      </Suspense>,
      main,
    );
  }

  return <ReadingTools post={post} bodyRef={bodyRef} portal />;
}
