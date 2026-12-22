import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../../components/Icon';
import { readingProgress } from './progress';

/**
 * A thin line along the bottom of the site header that fills as the article is read, and, once
 * the reader is well into it, a round way back to the top whose rim fills with it.
 */
export default function ReadingProgress({ bodyRef }: { bodyRef: RefObject<HTMLElement | null> }) {
  const [header, setHeader] = useState<HTMLElement | null>(null);
  const [away, setAway] = useState(false);
  const line = useRef<HTMLSpanElement>(null);
  const top = useRef<HTMLButtonElement>(null);

  useEffect(() => setHeader(document.querySelector<HTMLElement>('.site-header')), []);

  useEffect(() => {
    const body = bodyRef.current;
    const bar = line.current;
    const button = top.current;
    if (!header || !body || !bar || !button) return;
    let frame = 0;
    let last = window.scrollY;
    const update = () => {
      frame = 0;
      const { top, height } = body.getBoundingClientRect();
      const progress = readingProgress(
        top,
        height,
        header.getBoundingClientRect().bottom,
        innerHeight,
      );
      // Moving the line, not resizing it, keeps scrolling off the layout path.
      bar.style.transform = `translateX(${(progress - 1) * 100}%)`;
      bar.style.opacity = progress > 0 ? '1' : '0';
      button.style.setProperty('--read', progress.toFixed(3));
      setAway(window.scrollY > innerHeight * 1.2);
      // At the end of the page it stays above the footer.
      const foot = document.querySelector('.site-footer')?.getBoundingClientRect().top ?? Infinity;
      const lift = Math.max(0, Math.round(innerHeight - foot));
      button.style.setProperty('--lift', `${lift}px`);
      button.toggleAttribute('data-low', lift > 0);
      // Small screens have room for the button only while the reader is on the way up.
      const by = window.scrollY - last;
      if (Math.abs(by) > 6) {
        button.dataset.way = by < 0 ? 'up' : 'down';
        last = window.scrollY;
      }
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    // Images, diagrams and folded sections change the article's height after it renders.
    const resize = new ResizeObserver(schedule);
    resize.observe(body);
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
    };
  }, [bodyRef, header]);

  const goUp = () => {
    window.scrollTo({ top: 0 });
    // The keyboard goes on from there too, as the button goes away.
    const main = document.getElementById('main');
    if (!main) return;
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
  };

  return (
    header && (
      <>
        {createPortal(
          <div className="reading-progress" aria-hidden="true">
            <span ref={line} />
          </div>,
          header,
        )}
        {createPortal(
          <button
            ref={top}
            type="button"
            className={`reading-top${away ? ' is-shown' : ''}`}
            aria-label="Back to top"
            onClick={goUp}
          >
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="24" cy="24" r="22.8" pathLength={1} />
            </svg>
            <Icon name="arrow" className="up-arrow" />
          </button>,
          document.body,
        )}
      </>
    )
  );
}
