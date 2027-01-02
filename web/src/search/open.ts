import { textLanguage } from '../content/language.mjs';
import { eachPage } from '../layouts/eachPage';
import { pageLeave } from '../navigation';
import { loadIndex } from './load';

/** Whether a key is the input method's. Safari tells of the one that ends a word only after it. */
export const ofInputMethod = (event: KeyboardEvent) => event.isComposing || event.keyCode === 229;

/** A script that failed to load fails until the next page: without a connection it is not asked for
 * before the index has come, from the copy for reading offline. */
function prepare() {
  const index = loadIndex();
  const results = navigator.onLine ? import('./results') : index.then(() => import('./results'));
  return Promise.all([results, index]);
}
let current: ReturnType<typeof connect> | undefined;

export function openSearch(words?: string) {
  current?.open(words);
}

function connect(dialog: HTMLDialogElement) {
  const input = dialog.querySelector('input')!;
  const body = dialog.querySelector<HTMLElement>('.site-search-body')!;
  const view = window.visualViewport;
  let results: ReturnType<typeof import('./results').showResults> | undefined;
  let place = 0;
  let overflow = '';
  let leaving = 0;
  let composing = false;
  let session = 0;

  // Safari moves the page behind the keyboard and leaves it there.
  const putBack = () => window.scrollTo({ top: place, behavior: 'instant' });
  const fit = () => {
    if (view) dialog.style.setProperty('--room', view.height * view.scale + 'px');
  };

  function close() {
    if (!session) return;
    session = 0;
    clearTimeout(leaving);
    leaving = 0;
    results?.stop();
    results = undefined;
    view?.removeEventListener('resize', fit);
    dialog.close();
    dialog.classList.remove('is-leaving');
    document.body.style.overflow = overflow;
    putBack();
  }

  function leave() {
    if (leaving) return;
    dialog.classList.add('is-leaving');
    putBack();
    leaving = window.setTimeout(close, 170);
  }

  function update() {
    input.lang = textLanguage(input.value);
    results?.update(composing);
  }

  let openings = 0;
  function open(words?: string) {
    clearTimeout(leaving);
    leaving = 0;
    dialog.classList.remove('is-leaving');
    if (!dialog.open) {
      const id = (session = ++openings);
      composing = false;
      input.value = '';
      place = window.scrollY;
      overflow = document.body.style.overflow;
      const hint = document.createElement('p');
      hint.className = 'site-search-hint';
      hint.textContent = 'Loading…';
      body.replaceChildren(hint);
      dialog.showModal();
      document.body.style.overflow = 'hidden';
      fit();
      view?.addEventListener('resize', fit);
      prepare()
        .then(([module, index]) => {
          if (session !== id) return;
          results = module.showResults(dialog, input, body, index);
          update();
        })
        .catch(() => {
          if (session !== id) return;
          hint.role = 'alert';
          hint.textContent = navigator.onLine
            ? 'Search couldn’t load. Reload the page to try again.'
            : 'Search needs a connection the first time. Try again once you’re back online.';
        });
    }
    // Keep focus in the press that opened the dialog so phones bring up the keyboard.
    input.focus();
    if (words !== undefined) {
      input.value = words;
      input.select();
    }
    update();
  }

  input.oninput = (event) => {
    if (event instanceof InputEvent && event.isComposing) composing = true;
    update();
  };
  input.addEventListener('compositionstart', () => {
    composing = true;
  });
  input.addEventListener('compositionend', () => {
    composing = false;
    update();
  });
  dialog.oncancel = (event) => {
    event.preventDefault();
    leave();
  };
  dialog.onclose = () => {
    if (!dialog.open) close();
  };
  dialog.onclick = (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target === dialog || target.closest('.site-search-close')) leave();
    if (
      target.closest('a[href]') &&
      !event.defaultPrevented &&
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    )
      close();
  };
  dialog.onkeydown = (event) => {
    if (ofInputMethod(event) || composing || event.altKey || leaving) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      leave();
    } else if (event.target === input) results?.key(event);
  };
  window.addEventListener(pageLeave, close);
  return {
    open,
    toggle: () => (dialog.open && !leaving ? leave() : open()),
    end() {
      close();
      window.removeEventListener(pageLeave, close);
    },
  };
}

export function listenForSearch() {
  const mac = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  eachPage('#site-search', (element) => {
    current = connect(element as HTMLDialogElement);
    const button = document.querySelector<HTMLButtonElement>('.search-button');
    if (button) {
      button.title = 'Search (' + (mac ? '⌘K' : 'Ctrl+K') + ')';
      button.setAttribute('aria-keyshortcuts', mac ? 'Meta+K' : 'Control+K');
      for (const type of ['pointerenter', 'pointerdown', 'focusin'])
        button.addEventListener(type, () => void prepare().catch(() => {}));
      button.onclick = () => openSearch();
    }
    return () => {
      current?.end();
      current = undefined;
    };
  });
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || ofInputMethod(event) || event.altKey) return;
    const command = event.ctrlKey || event.metaKey;
    if (command && !event.shiftKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      current?.toggle();
    } else if (!command && event.key === '/') {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input,textarea,select'))
      )
        return;
      event.preventDefault();
      const finder = document.querySelector<HTMLButtonElement>('.pdf-find-toggle');
      if (finder) finder.click();
      else openSearch();
    }
  });
}
