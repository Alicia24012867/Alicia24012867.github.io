/** Exact column width for our gutters: 20px up to 600px, 24px up to 748px, then 700px. */
export const previewSizes =
  '(max-width: 600px) calc(100vw - 40px), (max-width: 748px) calc(100vw - 48px), 700px';

const fetched = new Set<string>();
let watching = false;

/** Fetches a document's first page once a pointer, finger or keyboard reaches its entry. */
export function watchPreviews() {
  if (watching) return;
  watching = true;
  const reach = (event: Event) => {
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData)
      return;
    if (!(event.target instanceof Element) || event.target.closest('.entry-day a')) return;
    const srcset = event.target.closest('.entry')?.querySelector<HTMLElement>('[data-preview]')
      ?.dataset.preview;
    if (!srcset || fetched.has(srcset)) return;
    fetched.add(srcset);
    const image = new Image();
    image.sizes = previewSizes;
    image.srcset = srcset;
  };
  document.addEventListener('pointerover', reach, { passive: true });
  document.addEventListener('pointerdown', reach, { passive: true });
  document.addEventListener('touchstart', reach, { passive: true });
  document.addEventListener('focusin', reach);
}
