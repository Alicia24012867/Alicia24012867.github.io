export function copyCode(root: HTMLElement) {
  let disposed = false;
  const timers = new Map<HTMLButtonElement, number>();
  const onClick = async (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('.copy-code');
    if (!button || !root.contains(button) || button.disabled) return;
    window.clearTimeout(timers.get(button));
    button.disabled = true;
    button.setAttribute('aria-live', 'polite');
    let status = 'Copied';
    try {
      const code =
        button.closest('.article-mermaid')?.querySelector('.mermaid-source')?.textContent ??
        button.closest('pre')?.querySelector('code')?.textContent ??
        '';
      await navigator.clipboard.writeText(code);
    } catch {
      status = 'Copy failed';
    }
    if (disposed) return;
    button.disabled = false;
    button.textContent = status;
    button.setAttribute('aria-label', status);
    timers.set(
      button,
      window.setTimeout(() => {
        button.textContent = 'Copy';
        button.setAttribute('aria-label', 'Copy code');
        timers.delete(button);
      }, 2000),
    );
  };
  root.addEventListener('click', onClick);
  return () => {
    disposed = true;
    timers.forEach((timer) => window.clearTimeout(timer));
    root.removeEventListener('click', onClick);
  };
}
