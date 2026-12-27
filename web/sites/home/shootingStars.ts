import { starFlight, starKeyframes } from '../../src/home/shootingStar';
import { showerOf } from '../../src/sky/showers';
import { weatherNow } from '../../src/sky/weather';

/**
 * Shooting stars cross the hero's sky now and then at night, that of the theme or that of the
 * visitor's clock (sky/clock.ts), while the hero is on screen. Visitors who prefer reduced motion
 * see none.
 */
export function mountShootingStars(hero: HTMLElement, layer: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let stop: (() => void) | undefined;

  const sync = () => {
    stop?.();
    stop = undefined;
    if (calm.matches) return;
    let timer = 0;
    let onScreen = false;

    const launch = () => {
      const flight = starFlight(layer.clientWidth, layer.clientHeight);
      const star = document.createElement('span');
      star.className = 'shooting-star';
      star.style.width = `${flight.length}px`;
      layer.append(star);
      const animation = star.animate(starKeyframes(flight), {
        duration: flight.duration,
        easing: 'ease-out',
      });
      animation.onfinish = animation.oncancel = () => star.remove();
    };

    const schedule = (delay = 1500 + Math.random() * 1500) => {
      window.clearTimeout(timer);
      const { theme, sky } = document.documentElement.dataset;
      if (!onScreen || document.hidden || (theme !== 'night' && sky !== 'night')) return;
      timer = window.setTimeout(() => {
        const { clouds = 0, fog = 0 } = weatherNow();
        if (Math.max(clouds, fog) < 0.4 && !hero.querySelector('.festive')) launch();
        schedule((5000 + Math.random() * 7000) / (1 + (showerOf(new Date())?.strength ?? 0)));
      }, delay);
    };
    const reschedule = () => schedule();
    const observer = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1]!.isIntersecting;
      schedule();
    });
    observer.observe(hero);
    const nightfall = new MutationObserver(reschedule);
    nightfall.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-sky'],
    });
    document.addEventListener('visibilitychange', reschedule);
    stop = () => {
      window.clearTimeout(timer);
      observer.disconnect();
      nightfall.disconnect();
      document.removeEventListener('visibilitychange', reschedule);
    };
  };

  sync();
  calm.addEventListener('change', sync);
  return () => {
    calm.removeEventListener('change', sync);
    stop?.();
  };
}
