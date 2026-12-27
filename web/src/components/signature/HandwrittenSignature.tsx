import { memo, useEffect, useId, useRef } from 'react';
import { positions, strokes } from './signature-strokes';
import { strokeKeyframes } from './signature-motion';
import './signature.css';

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

/**
 * Each physical stroke owns its outline and mask. Shared crossing ink keeps the pen continuous
 * without revealing a later stroke's branches.
 */
function HandwrittenSignature() {
  const id = useId();
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (svgRef.current) return animateSignature(svgRef.current);
  }, []);

  return (
    <div className="handwritten-signature">
      <svg
        ref={svgRef}
        viewBox="-35 -650 2460 810"
        role="img"
        aria-label="Alicia"
        focusable="false"
      >
        <defs>
          {strokes.map((stroke, index) => (
            <mask
              key={index}
              id={`${id}-${index}`}
              maskUnits="userSpaceOnUse"
              x="-50"
              y="-120"
              width="1400"
              height="800"
            >
              <path
                data-pen=""
                d={stroke.d}
                pathLength="1"
                fill="none"
                stroke="white"
                strokeWidth={stroke.width}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </mask>
          ))}
        </defs>
        <g className="signature-ink" transform="scale(1 -1)" fill="currentColor">
          {strokes.map((stroke, index) => (
            <path
              key={index}
              d={stroke.outline}
              transform={`translate(${positions[stroke.letter]} 0)`}
              mask={`url(#${id}-${index})`}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}

export default memo(HandwrittenSignature);
