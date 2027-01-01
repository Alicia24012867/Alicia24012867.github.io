/** Exact column width for our gutters: 20px up to 600px, 24px up to 748px, then 700px. */
export const previewSizes =
  '(max-width: 600px) calc(100vw - 40px), (max-width: 748px) calc(100vw - 48px), 700px';

type NetworkInfo = { saveData?: boolean };

const fetched = new Set<string>();
const pending = new Set<HTMLPictureElement>();
let watching = false;

function prefetch(entry: HTMLElement) {
  if ((navigator as Navigator & { connection?: NetworkInfo }).connection?.saveData) return;
  const { avif, webp } = entry.dataset;
  const key = avif || webp;
  if (!key || fetched.has(key)) return;
  fetched.add(key);

  const picture = document.createElement('picture');
  for (const [type, srcset] of [
    ['image/avif', avif],
    ['image/webp', webp],
  ] as const) {
    if (!srcset) continue;
    const source = document.createElement('source');
    source.type = type;
    source.srcset = srcset;
    source.sizes = previewSizes;
    picture.append(source);
  }
  const img = document.createElement('img');
  img.decoding = 'async';
  const done = (failed: boolean) => {
    pending.delete(picture);
    if (failed) fetched.delete(key);
  };
  img.addEventListener('load', () => done(false), { once: true });
  img.addEventListener('error', () => done(true), { once: true });
  pending.add(picture);
  picture.append(img);
  const fallback = webp?.split(' ', 1)[0];
  if (fallback) img.src = fallback;
}

/** Fetches a document's first page once a pointer, finger or keyboard reaches its entry. */
export function watchPreviews() {
  if (watching) return;
  watching = true;
  const reach = (event: Event) => {
    if (!(event.target instanceof Element) || event.target.closest('.doc-pdf')) return;
    const entry = event.target.closest<HTMLElement>('[data-avif], [data-webp]');
    if (entry) prefetch(entry);
  };
  document.addEventListener('pointerover', reach, { passive: true });
  document.addEventListener('pointerdown', reach, { passive: true });
  document.addEventListener('touchstart', reach, { passive: true });
  document.addEventListener('focusin', reach);
}
