import { useEffect, useRef } from 'react';
import { waitIn } from './wait';

/** Holds a place on the page and shows the shared waiting view while it remains mounted. */
export default function Waiting({
  label = 'Loading',
  className,
}: {
  label?: string;
  className?: string;
}) {
  const place = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = place.current;
    if (!host) return;
    const wait = waitIn(host, label);
    return () => wait.end();
  }, [label]);

  return <div ref={place} className={className ? `waiting-place ${className}` : 'waiting-place'} />;
}
