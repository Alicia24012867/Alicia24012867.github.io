import { eachPage } from '../../src/layouts/eachPage';
import { waitIn } from '../../src/wait';
import { amount, canRead, leavePdf, openPdf, pageNumber } from './pdf';

eachPage('.pdf-sheet', (sheet) => {
  const pdf = sheet.dataset.pdf!;
  const pages = sheet.querySelector('.pdf-pages')!;
  if (!canRead()) {
    location.replace(pdf + '#page=' + pageNumber(location.hash));
    return;
  }
  const wait = waitIn(sheet, 'Loading PDF');
  const file = openPdf(pdf);
  const total = Number(sheet.dataset.bytes);
  file.progress = () => wait.reach(Math.min(1, file.bytes / total), amount(file.bytes, total));
  file.progress();

  let url = '';
  let timer = 0;
  function show() {
    if (!url) return;
    clearTimeout(timer);
    pages.querySelector('iframe:not(.shown)')?.remove();
    const frame = document.createElement('iframe');
    frame.title = document.querySelector('h1')!.textContent!.trim();
    frame.src = url + '#page=' + pageNumber(location.hash) + '&toolbar=0&navpanes=0&view=FitH';
    pages.append(frame);
    // The viewer is dark while it paints, even when motion is reduced.
    timer = window.setTimeout(() => {
      frame.classList.add('shown');
      timer = window.setTimeout(() => {
        for (const other of pages.querySelectorAll('iframe')) if (other !== frame) other.remove();
      }, 150);
    }, 200);
  }
  // The link that skips to the content changes the address as well.
  const follow = () => {
    if (!location.hash || location.hash.startsWith('#page=')) show();
  };
  document.querySelector<HTMLElement>('.pdf-side nav')?.addEventListener('click', (event) => {
    const link = (event.target as Element).closest('a');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.replaceState(history.state, '', link.hash);
    show();
  });
  window.addEventListener('hashchange', follow);

  file.ready.then((blob) => {
    if (!sheet.isConnected) return;
    wait.end();
    if (!blob) {
      sheet.querySelector('p')!.hidden = false;
      return;
    }
    url = URL.createObjectURL(blob);
    show();
  });
  return () => {
    file.progress = undefined;
    if (url) URL.revokeObjectURL(url);
    else {
      leavePdf();
      wait.end();
    }
    clearTimeout(timer);
    window.removeEventListener('hashchange', follow);
  };
});
