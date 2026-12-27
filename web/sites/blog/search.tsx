import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import SiteSearch, { preloadResults } from './SiteSearch';

export const preload = preloadResults;

export function mountSearch(onUnmount: () => void) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let open = false;
  const render = () =>
    root.render(
      <SiteSearch
        open={open}
        onClose={() => {
          open = false;
          render();
        }}
      />,
    );
  document.addEventListener(
    'astro:before-swap',
    () => {
      root.unmount();
      host.remove();
      onUnmount();
    },
    { once: true },
  );
  return {
    open() {
      open = true;
      flushSync(render);
    },
    toggle() {
      open = !open;
      flushSync(render);
    },
  };
}
