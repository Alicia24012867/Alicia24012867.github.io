import {
  useEffect,
  useRef,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import Icon from '../../components/Icon';
import { takeFocus } from '../../focus';
import { fetchAhead, useShownSrc } from '../locked/files';
import { swipeStep, wrapIndex } from './photos';
import { usePhotoViewer } from './usePhotoViewer';

/**
 * The room a photo will take, from the picture of it in the text, which stands in for it until
 * the photo itself has come.
 */
function standIn(image: HTMLImageElement) {
  const width = Number(image.getAttribute('width')) || image.naturalWidth;
  const height = Number(image.getAttribute('height')) || image.naturalHeight;
  if (!width || !height) return undefined;
  return {
    '--wide': `${width}px`,
    '--ratio': `${width} / ${height}`,
    backgroundImage: image.currentSrc ? `url("${CSS.escape(image.currentSrc)}")` : undefined,
  } as CSSProperties;
}

/** An article photo shown large over the page, with its caption and the article's other photos. */
export default function PhotoViewer({
  bodyRef,
  slug,
  onStep,
  action,
}: {
  bodyRef: RefObject<HTMLElement | null>;
  slug: string;
  /** Keep the album behind the viewer open to the print being viewed. */
  action?: ReactNode;
  onStep?: (index: number) => void;
}) {
  const { view, show, close } = usePhotoViewer(bodyRef, slug);
  const ref = useRef<HTMLDialogElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swipedAt = useRef(-Infinity);
  const opener = useRef<HTMLElement | null>(null);
  // Which way the photo shown came in from: none for the one the viewer opened with.
  const way = useRef<'next' | 'previous' | undefined>(undefined);
  const open = view !== null;
  const count = view?.photos.length ?? 0;
  const photo = view?.photos[view.index];
  // A locked document's photo shows once its sealed file is open.
  const shown = useShownSrc(photo?.src);

  useEffect(() => {
    if (photo) opener.current = photo.opener;
  }, [photo]);

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    way.current = undefined;
    dialog.showModal();
    takeFocus(document.activeElement);
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = oldOverflow;
      // Focus returns to the photo shown last; the page scrolls only if it is off screen.
      const photo = opener.current;
      if (!photo) return;
      const { top, bottom } = photo.getBoundingClientRect();
      takeFocus(photo, { preventScroll: top < innerHeight && bottom > 0 });
    };
  }, [open]);

  // The neighbours are fetched ahead, so stepping through feels instant.
  useEffect(() => {
    if (!view || count < 2) return;
    for (const by of [1, -1]) fetchAhead(view.photos[wrapIndex(view.index + by, count)].src);
  }, [view, count]);

  const step = (by: number) => {
    if (!view || count < 2 || !by) return;
    way.current = by > 0 ? 'next' : 'previous';
    const index = wrapIndex(view.index + by, count);
    show(index);
    onStep?.(index);
  };
  // Closed once: the dialog says so again as it goes.
  const shut = () => {
    if (view) close(photo?.image);
  };
  const startSwipe = (event: PointerEvent) => {
    swipe.current = event.pointerType === 'mouse' ? null : { x: event.clientX, y: event.clientY };
  };
  const endSwipe = (event: PointerEvent) => {
    const start = swipe.current;
    swipe.current = null;
    const by = start ? swipeStep(event.clientX - start.x, event.clientY - start.y) : 0;
    if (!by) return;
    swipedAt.current = event.timeStamp;
    step(by);
  };

  return (
    <dialog
      ref={ref}
      className="photo-viewer"
      aria-label={count > 1 && view ? `Photo ${view.index + 1} of ${count}` : 'Photo'}
      onClose={shut}
      onCancel={(event) => {
        event.preventDefault();
        shut();
      }}
      onClick={(event) => {
        // The dark round the photo and its caption closes the viewer, unless this was a swipe.
        const surround = !(event.target as Element).closest('img, figcaption, button');
        if (surround && event.timeStamp - swipedAt.current > 500) shut();
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') step(-1);
        else if (event.key === 'ArrowRight') step(1);
      }}
    >
      {view && photo && (
        <div
          className="photo-stage"
          onPointerDown={startSwipe}
          onPointerUp={endSwipe}
          onPointerCancel={() => (swipe.current = null)}
        >
          {action}
          <button className="icon-button photo-close" aria-label="Close photo" onClick={shut}>
            <Icon name="close" />
          </button>
          <figure>
            <img
              key={photo.src}
              src={shown}
              alt={photo.alt}
              decoding="async"
              data-way={way.current}
              style={standIn(photo.image)}
            />
            {(photo.caption || count > 1) && (
              <figcaption>
                {photo.caption && <span>{photo.caption}</span>}
                {count > 1 && (
                  <span className="photo-count">
                    {view.index + 1} / {count}
                  </span>
                )}
              </figcaption>
            )}
          </figure>
          {count > 1 && (
            <>
              <button
                className="icon-button photo-step photo-previous"
                aria-label="Previous photo"
                onClick={() => step(-1)}
              >
                <Icon name="arrow" />
              </button>
              <button
                className="icon-button photo-step photo-next"
                aria-label="Next photo"
                onClick={() => step(1)}
              >
                <Icon name="arrow" />
              </button>
            </>
          )}
        </div>
      )}
    </dialog>
  );
}
