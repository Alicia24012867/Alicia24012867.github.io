import { createRoot } from 'react-dom/client';
import Results from './Results';

export function search(container: HTMLElement, setQuery: (value: string) => void) {
  const root = createRoot(container);
  document.addEventListener('astro:before-swap', () => root.unmount(), { once: true });
  return (query: string) => root.render(<Results query={query} setQuery={setQuery} />);
}
