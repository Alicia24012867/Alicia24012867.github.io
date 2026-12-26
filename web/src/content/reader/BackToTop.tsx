import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../../components/Icon';

/** A round way back to the top, once the reader is well into a text. */
export default function BackToTop() {
  // The page is made without it: only the browser knows how far down the reader is.
  const [ready, setReady] = useState(false);
  const [away, setAway] = useState(false);
  const top = useRef<HTMLButtonElement>(null);

  useEffect(() => setReady(true), []);

  useEffect(() => {
    const button = top.current;
    if (!ready || !button) return;
    let frame = 0;
    let last = window.scrollY;
    const update = () => {
      frame = 0;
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
    // Images, diagrams and comments change the page's height after it renders.
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
    };
  }, [ready]);

  const goUp = () => {
    window.scrollTo({ top: 0 });
    // The keyboard goes on from there too, as the button goes away.
    const main = document.getElementById('main');
    if (!main) return;
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
  };

  return (
    ready &&
    createPortal(
      <button
        ref={top}
        type="button"
        className={`reading-top${away ? ' is-shown' : ''}`}
        aria-label="Back to top"
        onClick={goUp}
      >
        <Icon name="arrow" />
      </button>,
      document.body,
    )
  );
}
