import { breeze } from '../components/petals/flight';
import { rest, wake, type Layer } from './air';
import { falling, type Air } from './falling';
import { sights } from './sights';
import { weatherNow } from './weather';

/**
 * Lets the weather fall on what a canvas lies over, while that is in sight: on the sea, which begins
 * at a part of its height, or on all there is outside a window (Rainfall.tsx).
 */
export function pour(canvas: HTMLCanvasElement, horizon: number, frame?: string) {
  const paint = canvas.getContext('2d')!;
  const fall = falling();
  const sight = sights();
  const room = frame ? Object.assign(new Image(), { src: frame }) : undefined;
  // From a window it is seen further away.
  const near = room ? 0.6 : 1;
  const scale = Math.min(2, window.devicePixelRatio || 1) * near;
  let [width, height] = [0, 0];
  const layer: Layer = (dt, time) => {
    if (!width || room?.complete === false) return true;
    const spell = weatherNow();
    paint.setTransform(1, 0, 0, 1, 0, 0);
    paint.clearRect(0, 0, canvas.width, canvas.height);
    const wind = breeze(time) * (spell.wind ?? 1);
    const dark = document.documentElement.dataset.theme === 'night';
    // By day, too, the view from the window is dark enough for bright drops, if they are plain.
    const [night, bold] = [dark || !!room, room && !dark ? 2.1 : 1];
    const air: Air = { paint, scale, width, height, wind, night, bold };
    const sea = { ...air, horizon: horizon * height };
    if (room) sight.draw(sea, spell, dt, time);
    fall.draw(room ? air : sea, spell, dt, time);
    if (room?.naturalWidth) {
      paint.setTransform(1, 0, 0, 1, 0, 0);
      paint.globalAlpha = 1;
      paint.globalCompositeOperation = 'destination-in';
      paint.drawImage(room, 0, 0, canvas.width, canvas.height);
      paint.globalCompositeOperation = 'source-over';
    }
    return true;
  };
  const sizes = new ResizeObserver(() => {
    [width, height] = [canvas.clientWidth / near, canvas.clientHeight / near];
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
  });
  sizes.observe(canvas);
  const seen = new IntersectionObserver((entries) => {
    if (entries[entries.length - 1]!.isIntersecting) wake(layer);
    else rest(layer);
  });
  seen.observe(canvas);
  return () => {
    sizes.disconnect();
    seen.disconnect();
    rest(layer);
  };
}
