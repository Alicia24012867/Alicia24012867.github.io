import { useEffect, useRef, type RefObject } from 'react';
import Dew from '../sky/Dew';
import Rainfall from '../sky/Rainfall';
import { Fog } from '../sky/Sky';
import frame from './desk-window.webp';
import './desk-window.css';

/** The weather outside the window over the desk. None of it comes into the room (scripts/window.py). */
export default function DeskWindow({ heart }: { heart: RefObject<HTMLButtonElement | null> }) {
  const glass = useRef<HTMLCanvasElement>(null);
  const wipe = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const pane = glass.current!;
    const button = heart.current!;
    let near = false;
    let mounted: ReturnType<typeof import('./glass').mist> | undefined;
    const watch = new IntersectionObserver(
      async ([entry]) => {
        near = entry.isIntersecting;
        if (!near) {
          mounted?.pause();
          return;
        }
        const { mist } = await import('./glass');
        if (!near) return;
        mounted ??= mist(pane, wipe.current!, button);
        mounted?.resume();
      },
      { rootMargin: '120px' },
    );
    watch.observe(pane);
    return () => {
      near = false;
      watch.disconnect();
      mounted?.end();
    };
  }, [heart]);

  return (
    <>
      <span className="desk-overcast" aria-hidden="true" />
      <span className="desk-window" aria-hidden="true">
        <span className="sky-light">
          <i className="is-rainbow" />
          <Fog />
        </span>
        <Rainfall frame={frame} horizon={237 / 446} />
      </span>
      <svg className="desk-traces" viewBox="0 0 1000 563" aria-hidden="true">
        <g className="desk-snow">
          {/* Rooflines in the two desk paintings, from the village to the lighthouse. */}
          <path
            className="snow-roofs"
            d="M299 176l8-5h18l7 6M333 179l8-2 5 3M359 194l13-4 23 5M402 203l17-6 18 5M456 209l9-4 12 2M390 223l16-1 17 9M463 241l25-7 15 6M498 219l17-6 13 7M720 257l14-5 19 5M736 248l11-4 9 4M777 252l11-5 12 4M789 259l12-6 25 4M823 123l12-5 14 5"
          />
          <g className="sill-snow">
            <path fill="#87a7c9" d="M395 266Q580 253 875 266L870 273Q612 277 396 274Z" />
            <path
              fill="#e2f0ff"
              d="M395 265Q427 256 483 261Q602 247 724 259Q814 253 875 265L871 271Q648 275 396 271Z"
            />
            <path
              fill="#fcfdff"
              d="M394 264Q408 256 436 258T497 256Q520 251 573 255Q601 249 644 254T708 256Q745 252 770 257Q793 256 801 259Q853 254 875 265Q818 262 753 265T602 265Q478 269 394 264Z"
            />
          </g>
        </g>
        <Dew x={274} y={71} />
        <Dew x={319} y={35} size={0.78} />
        <Dew x={333} y={115} size={0.72} />
        <Dew x={853} y={221} size={1.35} />
        <Dew x={889} y={166} />
        <Dew x={928} y={214} size={1.18} />
      </svg>
      <canvas ref={glass} className="mist-glass" width="1500" height="400" aria-hidden="true" />
      <span
        ref={wipe}
        className="wipe-glass"
        aria-hidden="true"
        data-no-blossoms=""
        title="Drag to draw on the glass"
      />
    </>
  );
}
