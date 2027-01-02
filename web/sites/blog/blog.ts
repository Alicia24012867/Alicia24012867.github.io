import { sortFromSearch } from '../../src/content/sort';
import { articlePath, listingUrl, queryFromSearch } from '../../src/content/urls';
import { eachPage } from '../../src/layouts/eachPage';

eachPage('body', () => {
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
