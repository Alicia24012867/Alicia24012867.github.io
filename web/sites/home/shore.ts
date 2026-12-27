/** Loads the sea picture once the shore approaches view and fades it in when decoded. */
export function mountShore(place: HTMLElement) {
  let cancelled = false;
  const watch = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      place.dataset.sea = 'near';
      const sea = place.querySelector('.sea');
      if (!sea) return;
      const picture = new Image();
      const { backgroundImage } = getComputedStyle(sea);
      picture.onload = () => {
        if (!cancelled) place.dataset.sea = 'here';
      };
      picture.src = backgroundImage.slice(5, -2);
    },
    { rootMargin: '1200px 0px' },
  );
  watch.observe(place);
  return () => {
    cancelled = true;
    watch.disconnect();
  };
}
