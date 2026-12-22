import { useEffect, useState } from 'react';

/** Stays true a moment after `open` turns false, so that what closes is seen to go. */
export function useLingering(open: boolean, moment = 170) {
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  useEffect(() => {
    if (open || !shown) return;
    const timer = window.setTimeout(() => setShown(false), moment);
    return () => window.clearTimeout(timer);
  }, [open, shown, moment]);
  return open || shown;
}

/** The same for a thing shown while there is one: the last one stays that moment. */
export function useLingeringValue<T>(value: T | null, moment?: number) {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return useLingering(value !== null, moment) ? (value ?? last) : null;
}
