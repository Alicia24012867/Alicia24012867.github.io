import { useEffect, useRef, useState } from 'react';

/** Whether the page stands at its top, where the header is only words in its sky. */
export function useAtTop() {
  const top = useRef<HTMLSpanElement>(null);
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    if (!top.current) return;
    const watch = new IntersectionObserver((entries) => {
      setAtTop(entries[entries.length - 1].isIntersecting);
    });
    watch.observe(top.current);
    return () => watch.disconnect();
  }, []);
  return { top, atTop };
}
