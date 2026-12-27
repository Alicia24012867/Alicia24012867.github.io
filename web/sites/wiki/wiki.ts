import { textLanguage } from '../../src/content/language.mjs';
import { articlePath, queryFromSearch } from '../../src/content/urls';

document.addEventListener('keydown', (event) => {
  if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.target instanceof Element && event.target.closest('input, textarea, select, dialog'))
    return;
  const field = document.querySelector<HTMLInputElement>('.article-search input');
  if (!field?.offsetParent) return;
  event.preventDefault();
  field.select();
});

document.addEventListener('astro:page-load', () => {
  const input = document.querySelector<HTMLInputElement>('.page-head input');
  const container = document.getElementById('results');
  if (!input || !container) return;
  const url = new URL(location.href);
  const post = url.searchParams.get('post');
  if (post && !post.split('/').some((part) => !part || part === '.' || part === '..')) {
    url.pathname = articlePath('notes', post);
    url.searchParams.delete('post');
    location.replace(url);
    return;
  }

  let render: ((value: string) => void) | undefined;
  const setQuery = async (value: string) => {
    input.value = value;
    input.lang = textLanguage(value);
    const url = new URL(location.href);
    if (value) url.searchParams.set('q', value);
    else url.searchParams.delete('q');
    history.replaceState(history.state, '', url);
    if (!render) {
      const { search } = await import('./search');
      if (!container.isConnected) return;
      render ??= search(container, setQuery);
    }
    render(input.value);
  };
  input.addEventListener('input', () => void setQuery(input.value));
  const query = queryFromSearch(location.search);
  if (query) void setQuery(query);
});
