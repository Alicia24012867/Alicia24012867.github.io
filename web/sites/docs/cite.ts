let timer = 0;
const clear = () => {
  window.clearTimeout(timer);
  timer = 0;
};

document.addEventListener('astro:before-swap', clear);
document.addEventListener('click', async (event) => {
  const button =
    event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>('[data-copy-bibtex]')
      : null;
  if (!button) return;
  const cite = button.closest('[data-cite]');
  const text = cite?.querySelector<HTMLElement>('.doc-bibtex')?.textContent?.trim();
  if (!text) return;
  const status = cite?.querySelector<HTMLElement>('[role="status"]');
  clear();
  let done = true;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    done = false;
  }
  if (!button.isConnected) return;
  button.textContent = done ? 'Copied' : 'Couldn’t copy';
  if (status) status.textContent = done ? 'BibTeX copied' : 'The citation wasn’t copied';
  timer = window.setTimeout(() => {
    button.textContent = 'Copy';
    if (status) status.textContent = '';
  }, 3000);
});
