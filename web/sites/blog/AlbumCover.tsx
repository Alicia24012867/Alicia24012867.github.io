import { flushSync } from 'react-dom';
import { spreadFrom } from '../../src/passage';
import { useEffect, useRef, useState } from 'react';
import Icon from '../../src/components/Icon';
import { useMediaQuery } from '../../src/hooks/useMediaQuery';
import Moon from '../../src/sky/Moon';
import { drawCover } from './coverScene';
import './cover.css';

const atNight = () => document.documentElement.dataset.theme === 'night';

function SummerScene({ still }: { still: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);
  useEffect(() => {
    const node = canvas.current!;
    const ctx = node.getContext('2d');
    if (!ctx) return;
    let frame = 0,
      last = 0;
    function draw(now: number) {
      if (now - last >= 32) {
        elapsed.current += last ? Math.min(now - last, 80) / 1000 : 0;
        drawCover(ctx!, elapsed.current, atNight());
        last = now;
      }
      frame = requestAnimationFrame(draw);
    }
    const paint = () => drawCover(ctx, elapsed.current, atNight());
    paint();
    if (still) {
      // Its light still changes with that of the page.
      const theme = new MutationObserver(paint);
      theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
      return () => theme.disconnect();
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(draw);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [still]);
  return (
    <canvas className="summer-scene" width="1672" height="941" ref={canvas} aria-hidden="true" />
  );
}

export default function AlbumCover({
  title,
  count,
  backUrl,
  open,
}: {
  title: string;
  count: number;
  backUrl: string;
  open: () => void;
}) {
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [paused, setPaused] = useState(false);
  return (
    <section data-no-petals="" className="album-cover" id="album" aria-label="Memory album cover">
      <SummerScene still={calm || paused} />
      <span className="cover-moon" aria-hidden="true">
        <Moon />
      </span>
      <div className="cover-title">
        <h1>{title}</h1>
        <button
          className="cover-open"
          onClick={(event) => void spreadFrom(event.currentTarget, () => flushSync(open))}
        >
          Open album <Icon name="arrow" />
        </button>
        <small>
          {count} {count === 1 ? 'photograph' : 'photographs'}
        </small>
      </div>
      <nav aria-label="Album shortcuts">
        <a href={backUrl}>
          <Icon name="arrow" className="back-arrow" />
          Blog
        </a>
        {!calm && (
          <button
            aria-label={paused ? 'Play scene' : 'Pause scene'}
            onClick={() => setPaused(!paused)}
          >
            <Icon name={paused ? 'play' : 'pause'} />
          </button>
        )}
        <a href="#" data-astro-reload="">
          Read the post <Icon name="book" />
        </a>
      </nav>
    </section>
  );
}
