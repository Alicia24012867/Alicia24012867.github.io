type End = () => void;

/**
 * Starts something on the page that is open and, after each swap, on the one that came in, where
 * the page has an element for `selector`. What `start` returns ends it when that page goes.
 * Astro tells of the first page only once all its pictures are there; this does not wait for them.
 */
export function eachPage(selector: string, start: (element: HTMLElement) => End | End[] | void) {
  let page: HTMLElement | undefined;
  let ends: End[] = [];
  const begin = () => {
    if (page === document.body) return;
    page = document.body;
    const element = document.querySelector<HTMLElement>(selector);
    ends = element ? [start(element) ?? []].flat() : [];
  };
  document.addEventListener('astro:before-swap', () => {
    for (const end of ends) end();
    ends = [];
  });
  document.addEventListener('astro:page-load', begin);
  begin();
}
