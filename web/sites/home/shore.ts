/**
 * Fetches the sea picture once the shore comes within about 1.5 screens of view, waiting until
 * after first load when the shore starts below the fold so it never competes with the painting
 * and fonts or holds back the load event.
 */
export function mountShore(place: HTMLElement) {
  let cancelled = false;
  let started = false;
  let watch: IntersectionObserver | undefined;

  const load = () => {
    if (started || cancelled) return;
    started = true;
    watch?.disconnect();
    window.removeEventListener('load', widen);
    window.removeEventListener('scroll', widen);
    const raw = getComputedStyle(place).getPropertyValue('--sea');
    const url = raw.match(/url\(["']?([^"')]+)["']?\)/)?.[1];
    if (!url) return;
    const picture = new Image();
    picture.fetchPriority = 'low';
    const show = () => {
      if (!cancelled) place.dataset.sea = 'here';
    };
    picture.src = url;
    if (picture.decode) {
      picture.decode().then(show, () => {
        if (picture.naturalWidth) show();
      });
    } else {
      picture.onload = show;
    }
  };

  const observe = (rootMargin: string) => {
    watch?.disconnect();
    watch = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) load();
      },
      { rootMargin },
    );
    watch.observe(place);
  };

  const widen = () => {
    if (started || cancelled) return;
    window.removeEventListener('load', widen);
    window.removeEventListener('scroll', widen);
    observe('150% 0px');
  };

  if (document.readyState === 'complete') {
    observe('150% 0px');
  } else {
    // Before load finishes, fetch right away only if the reader is already at the shore.
    observe('0px');
    window.addEventListener('load', widen, { once: true });
    window.addEventListener('scroll', widen, { once: true, passive: true });
  }

  return () => {
    cancelled = true;
    watch?.disconnect();
    window.removeEventListener('load', widen);
    window.removeEventListener('scroll', widen);
  };
}
