type End = () => void;

/**
 * Begins something that is only for show once the page has everything it needs, so that it never
 * competes with it: its code is fetched then, and `begin` says how to end it. Without the code,
 * offline for one, there is nothing to see. Returns what ends it, begun or not.
 */
export function afterLoad<Code>(
  fetchCode: () => Promise<Code>,
  begin: (code: Code) => End | undefined | Promise<End | undefined>,
) {
  let gone = false;
  let end: End | undefined;
  const open = async () => {
    const code = await fetchCode().catch(() => undefined);
    if (!code || gone) return;
    const ends = await begin(code);
    if (gone) ends?.();
    else end = ends;
  };
  if (document.readyState === 'complete') void open();
  else window.addEventListener('load', open, { once: true });
  return () => {
    gone = true;
    window.removeEventListener('load', open);
    end?.();
  };
}
