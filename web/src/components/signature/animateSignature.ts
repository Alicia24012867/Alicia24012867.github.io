import { strokeKeyframes } from './signature-motion';
import { strokes } from './signature-strokes';

const writtenAt = strokes[strokes.length - 1].end;
const hold = 2;
const duration = writtenAt * 2 + hold + 0.5;
let keyframes: Keyframe[][] | undefined;

/** Plays the signature strokes while `svg` is in sight and motion is allowed. */
export function animateSignature(svg: SVGSVGElement) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let animations: Animation[] = [];
  const syncPlayback = () => {
    if (reducedMotion.matches) {
      animations.forEach((animation) => animation.cancel());
      animations = [];
      return;
    }
    const playing = visible && !document.hidden;
    if (playing && !animations.length) {
      const frames = (keyframes ??= strokes.map((stroke) =>
        strokeKeyframes(stroke, writtenAt, hold, duration),
      ));
      animations = [...svg.querySelectorAll<SVGPathElement>('[data-pen]')].map((path, index) => {
        const animation = path.animate(frames[index], {
          duration: duration * 1000,
          iterations: Infinity,
        });
        animation.pause();
        animation.currentTime = 0;
        return animation;
      });
    }
    for (const animation of animations) {
      if (playing) animation.play();
      else animation.pause();
    }
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  });
  observer.observe(svg);
  reducedMotion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  return () => {
    observer.disconnect();
    reducedMotion.removeEventListener('change', syncPlayback);
    document.removeEventListener('visibilitychange', syncPlayback);
    animations.forEach((animation) => animation.cancel());
  };
}
