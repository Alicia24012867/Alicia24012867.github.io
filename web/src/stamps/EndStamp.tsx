import { useEffect, useRef, useState, type ComponentProps } from 'react';
import Stamp, { readOn } from './Stamp';
import { mark, useMark } from './useMark';

/**
 * Under the last line of a text: its stamp once more. The mark falls on it when the reader first
 * comes to rest there, and is on it from then on, wherever it is met.
 */
export default function EndStamp({ path, of }: Pick<ComponentProps<typeof Stamp>, 'path' | 'of'>) {
  const place = useRef<HTMLDivElement>(null);
  const day = useMark(path);
  const [fresh, setFresh] = useState(false);
  const read = !!day;
  useEffect(() => {
    if (read) return;
    let timer = 0;
    const watch = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer);
        // Not on the way past.
        if (entry!.isIntersecting)
          timer = window.setTimeout(() => {
            setFresh(true);
            mark(path);
          }, 700);
      },
      { threshold: 0.8 },
    );
    watch.observe(place.current!);
    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
    };
  }, [path, read]);

  return (
    <div className="end-stamp" ref={place} data-mark={fresh ? 'falls' : undefined}>
      <Stamp path={path} of={of} />
      {day && (
        <p aria-hidden="true">
          <strong>Read to the end</strong>
          <span>{readOn(day)}</span>
        </p>
      )}
    </div>
  );
}
