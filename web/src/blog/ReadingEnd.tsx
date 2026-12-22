import { useEffect, useRef } from 'react';
import Icon from '../components/Icon';
import { loadPetals } from '../components/petals/useBlossoms';
import { petals } from '../config/petals';
import { useMediaQuery } from '../hooks/useMediaQuery';

/** The end of a post, where a blossom opens over the thanks as the reader first gets there. */
export default function ReadingEnd({ backUrl, back }: { backUrl: string; back: string }) {
  const star = useRef<HTMLSpanElement>(null);
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  useEffect(() => {
    const place = star.current;
    if (calm || !petals.atTheEnd || !place) return;
    let timer = 0;
    const watch = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        window.clearTimeout(timer);
        if (!isIntersecting) return;
        // Once the reader has come to rest there, not on the way past.
        timer = window.setTimeout(() => {
          watch.disconnect();
          const { left, top, width, height } = place.getBoundingClientRect();
          loadPetals().then(
            ({ openAt }) => openAt(left + width / 2, top + height / 2, { size: 27, tossed: 9 }),
            () => {
              // Without the code the star shines alone.
            },
          );
        }, 450);
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    watch.observe(place);
    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
    };
  }, [calm]);

  return (
    <div className="reading-end">
      <span ref={star}>✧</span>
      <p>Thanks for reading.</p>
      <div>
        <a className="button button-ghost" href={backUrl}>
          <Icon name="book" />
          {back}
        </a>
        <a className="reading-home" href="/#home">
          Visit my homepage
          <Icon name="arrow" />
        </a>
      </div>
    </div>
  );
}
