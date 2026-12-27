import { createRoot } from 'react-dom/client';
import ArticleIndex from './ArticleIndex';

export function mountList(container: HTMLElement) {
  const root = createRoot(container);
  document.addEventListener('astro:before-swap', () => root.unmount(), { once: true });
  root.render(<ArticleIndex />);
}
