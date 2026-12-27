import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { navigate } from 'astro:transitions/client';
import Icon from '../../src/components/Icon';
import { textLanguage } from '../../src/content/language.mjs';
import { useLingering } from '../../src/hooks/useLingering';
import { pageLeave } from '../../src/navigation';
import './site-search.css';

/** One result the keyboard can choose, and where it leads. */
export type SearchOption = { id: string; href: string };

// The catalogs and their full text load only once a search opens, or is about to. A load that
// fails stays failed until the page reloads, so none is tried without a connection.
const loadResults = () =>
  navigator.onLine
    ? import('./SearchResults')
    : Promise.reject(new Error('Search needs a connection'));
export const preloadResults = () => void loadResults().catch(() => {});
let SearchResults = lazy(loadResults);

type Failure = { failed: false } | { failed: true; offline: boolean };

/** Keeps the box open, with a word, when the results cannot load. */
class ResultsBoundary extends Component<{ children: ReactNode }, Failure> {
  state: Failure = { failed: false };
  static getDerivedStateFromError(): Failure {
    return { failed: true, offline: !navigator.onLine };
  }
  componentDidCatch() {
    // Nothing was asked for offline, so the next search asks again.
    SearchResults = lazy(loadResults);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <p className="site-search-hint" role="alert">
        {this.state.offline
          ? 'Search needs a connection the first time. Try again once you’re back online.'
          : 'Search couldn’t load. Reload the page to try again.'}
      </p>
    );
  }
}

/**
 * The search box over the page: drawn at once, so phones show their keyboard with it, while
 * the results follow from their own chunk.
 */
function SearchDialog({ leaving, onClose }: { leaving: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const place = useRef(0);
  const options = useRef<SearchOption[]>([]);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [count, setCount] = useState(0);
  const id = useId();
  const current = count ? Math.min(active, count - 1) : -1;

  // Safari on phones moves the page behind as its keyboard comes, and leaves it there.
  const putBack = useCallback(
    () => window.scrollTo({ top: place.current, behavior: 'instant' }),
    [],
  );

  // Opened and focused while the press that asked for it is still going on.
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    place.current = window.scrollY;
    element.showModal();
    input.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Phones lay their keyboard over the page: the box keeps to the room left above it.
    const view = window.visualViewport;
    const fit = () => {
      if (view) element.style.setProperty('--room', `${view.height * view.scale}px`);
    };
    view?.addEventListener('resize', fit);
    window.addEventListener(pageLeave, putBack);
    return () => {
      view?.removeEventListener('resize', fit);
      window.removeEventListener(pageLeave, putBack);
      element.close();
      document.body.style.overflow = overflow;
    };
  }, [putBack]);

  // Asked for again while it leaves, it stays, ready to type in.
  useEffect(() => {
    if (leaving) putBack();
    else input.current?.focus();
  }, [leaving, putBack]);

  const onOptions = useCallback((list: SearchOption[]) => {
    options.current = list;
    setCount(list.length);
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Keys that pick a word in an input method are not for the results.
    if (event.nativeEvent.isComposing || event.altKey) return;
    const list = options.current;
    if (event.key === 'Escape') {
      // A search field would only empty itself first.
      event.preventDefault();
      onClose();
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && list.length) {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current + step + list.length) % list.length);
    } else if (event.key === 'Enter' && current >= 0) {
      event.preventDefault();
      const { href } = list[current];
      if (event.metaKey || event.ctrlKey) window.open(href, '_blank', 'noopener');
      else if (new URL(href, location.href).origin === location.origin) void navigate(href);
      else location.assign(href);
    }
  };

  return (
    <dialog
      ref={dialog}
      className={`site-search${leaving ? ' is-leaving' : ''}`}
      aria-label="Search posts and notes"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        // Mounting twice in development closes and reopens it; that close is not the reader's.
        if (!event.currentTarget.open) onClose();
      }}
      onClick={(event) => {
        // The panel fills the dialog: a press on the dialog itself is beside it.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="site-search-field">
        <Icon name="search" />
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-label="Search posts and notes"
          aria-expanded={count > 0}
          aria-controls={count ? `${id}-list` : undefined}
          aria-autocomplete="list"
          aria-activedescendant={current >= 0 ? `${id}-option-${current}` : undefined}
          placeholder="Search posts and notes"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          value={query}
          // Typed quotes take the width of the language typed (global.css).
          lang={textLanguage(query)}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
        />
        <button
          type="button"
          className="icon-button site-search-close"
          aria-label="Close search"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="site-search-body">
        <ResultsBoundary>
          <Suspense fallback={<p className="site-search-hint">Loading…</p>}>
            <SearchResults
              query={query}
              id={id}
              active={current}
              onActive={setActive}
              onOptions={onOptions}
            />
          </Suspense>
        </ResultsBoundary>
      </div>
    </dialog>
  );
}

/** Controlled by blog.ts so React loads only once a reader opens the search. */
export default function SiteSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const shown = useLingering(open);
  return shown ? <SearchDialog leaving={!open} onClose={onClose} /> : null;
}
