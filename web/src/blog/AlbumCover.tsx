import { flushSync } from 'react-dom';
import { spreadFrom } from '../passage';
import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import { useMediaQuery } from '../hooks/useMediaQuery';
import './cover.css';

// Paint the movement in the same coordinate system as the coastline.
function summer(ctx: CanvasRenderingContext2D, t: number) {
  ctx.clearRect(0, 0, 1672, 941);
  ctx.save();
  for (let i = 0; i < 170; i++) {
    const x = 125 + ((i * 179) % 957),
      y = 558 + ((i * 131) % 186);
    const strength = Math.max(0, Math.sin(t * 2.8 + i * 61)) ** 6;
    ctx.globalAlpha = strength * (1 - (y - 550) / 300);
    ctx.fillStyle = '#fffdec';
    ctx.fillRect(x + Math.sin(i + t) * 10, y + Math.cos(i + t * 2) * 3, 6 + (i % 22), 2);
    if (i % 7 === 0) ctx.fillRect(x + 7, y - 6, 1.7, 15);
  }
  ctx.restore();
  // Small swells tip the hull and the water breaks up its reflection.
  const start = ctx.canvas.clientWidth > innerWidth * 1.3 ? 645 : 190;
  const x = start + ((t * 9 + 873 - start) % (1040 - start)),
    y = 648 + Math.sin(t * 2) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.min(1, (x - start) / 60, (1040 - x) / 60);
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i < 3 ? '#274d7666' : '#fffac765';
    ctx.fillRect(-25 + i * 1.6 + Math.sin(i + t * 3) * 7, 5 + i * 3, 50 - i * 3, 1.8);
  }
  ctx.rotate(Math.sin(t * 2.2) * 0.055);
  ctx.fillStyle = '#986951';
  ctx.fillRect(-2, -80, 2, 78);
  const shape = (path: string, color: string) => {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  };
  shape('M-4 -77 Q-12 -43 -39 -12 L-4 -13Z', '#fffbeb');
  shape('M-4 -77 Q-29 -36 -39 -12 Q-8 -37 -4 -77', '#ffefd4');
  shape('M2 -69 Q13 -31 35 -10 L2 -15Z', '#fff');
  shape('M-42 -8 Q-5 -4 44 -11 L31 0 L-34 1Z', '#35567c');
  shape('M-41 -8 L42 -11 L38 -7 L-38 -4Z', '#ffcb90');
  shape('M-2 -80 L-19 -75 L-2 -72Z', '#c36357');
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(
      1780 - ((t * 37 + 425 + i * 43) % 2050),
      405 + Math.sin(i * 2) * 31 + 25 * Math.sin(t * 0.4 + i * 0.5),
    );
    ctx.scale(1 - i * 0.09, 1 - i * 0.09);
    const wing = -10 + Math.sin(t * 4 + i) * 6;
    ctx.beginPath();
    ctx.moveTo(-20, wing);
    ctx.quadraticCurveTo(-8, wing - 4, 0, 0);
    ctx.quadraticCurveTo(9, wing - 4, 20, wing);
    ctx.strokeStyle = '#416184cc';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < 26; i++) {
    ctx.save();
    ctx.translate(
      ((t * (44 + (i % 5) * 10) + i * 443) % 1840) - 75,
      950 - ((t * 23 + i * 123) % 990) + Math.sin(i + t) * 38,
    );
    ctx.rotate(t * 0.8 + i);
    ctx.scale(1, Math.cos(t * 2 + i) * 0.65);
    ctx.fillStyle = i % 2 ? '#fff7f1de' : '#ffc7d6d9';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6 + (i % 8), 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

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
        summer(ctx!, elapsed.current);
        last = now;
      }
      frame = requestAnimationFrame(draw);
    }
    summer(ctx, elapsed.current);
    if (still) return;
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
    <section data-no-blossoms="" className="album-cover" id="album" aria-label="Memory album cover">
      <SummerScene still={calm || paused} />
      <div className="cover-title">
        <p>Alicia’s memory album</p>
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
        <a href="#">
          Read the post <Icon name="book" />
        </a>
      </nav>
    </section>
  );
}
