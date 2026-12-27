import { sortFromSearch } from '../../src/content/sort';
import { articlePath, listingUrl, queryFromSearch } from '../../src/content/urls';
import { eachPage } from '../../src/layouts/eachPage';

const shortcut = /Mac|iPhone|iPad|iPod/.test(navigator.platform) ? '⌘K' : 'Ctrl+K';

/** Whether a key press types into something, where `/` is a character. */
const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

type SearchModule = typeof import('./search');
let searchMod: SearchModule | undefined;
let searchLoading: Promise<SearchModule> | undefined;
let searchMounted: ReturnType<SearchModule['mountSearch']> | undefined;

const loadSearch = () =>
  searchMod
    ? Promise.resolve(searchMod)
    : (searchLoading ??= import('./search').then(
        (mod) => {
          searchMod = mod;
          searchLoading = undefined;
          return mod;
        },
        (error) => {
          searchLoading = undefined;
          throw error;
        },
      ));

const preloadSearch = () => {
  if (navigator.onLine)
    void loadSearch()
      .then((mod) => mod.preload())
      .catch(() => {});
};

function openSearch(toggle: boolean) {
  const act = (mod: SearchModule) => {
    mod.preload();
    searchMounted ??= mod.mountSearch(() => {
      searchMounted = undefined;
    });
    if (toggle) searchMounted.toggle();
    else searchMounted.open();
  };
  if (searchMod) act(searchMod);
  else
    void loadSearch()
      .then(act)
      .catch(() => {});
}

document.addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('.search-button')) openSearch(false);
});
for (const type of ['pointerenter', 'pointerdown', 'focusin'] as const) {
  document.addEventListener(
    type,
    (event) => {
      if (event.target instanceof Element && event.target.closest('.search-button'))
        preloadSearch();
    },
    true,
  );
}
document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.isComposing || event.altKey) return;
  const command =
    (event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === 'k';
  const slash = event.key === '/' && !event.metaKey && !event.ctrlKey && !typing(event.target);
  if (!command && !slash) return;
  event.preventDefault();
  openSearch(command);
});

eachPage('body', () => {
  const button = document.querySelector<HTMLButtonElement>('.search-button');
  if (button) {
    button.title = `Search posts and notes (${shortcut})`;
    button.setAttribute('aria-keyshortcuts', shortcut === '⌘K' ? 'Meta+K' : 'Control+K');
  }

  const list = document.getElementById('blog-list');
  if (list) {
    const url = new URL(location.href);
    const post = url.searchParams.get('post');
    if (post && !post.split('/').some((part) => !part || part === '.' || part === '..')) {
      url.pathname = articlePath('blog', post);
      url.searchParams.delete('post');
      location.replace(url);
      return;
    }
    const query = queryFromSearch(location.search);
    const sort = sortFromSearch(location.search);
    if (list.hasAttribute('data-tools') || query || sort !== 'newest') {
      void import('./list').then(({ mountList }) => {
        if (list.isConnected) mountList(list);
      });
    }
    return;
  }

  // Links from a post back to the list or to adjacent posts keep the list's query and sort.
  const query = queryFromSearch(location.search);
  const sort = sortFromSearch(location.search);
  if (!query && sort === 'newest') return;
  const target = listingUrl('blog', query, sort);
  const back = document.querySelector<HTMLAnchorElement>('.side-name:not([aria-current])');
  if (back) back.href = target;
  const filter = target.slice(1);
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.article-pager a')) {
    const url = new URL(link.href);
    url.search = filter;
    link.href = url.pathname + url.search;
  }
});
