import { site } from '../config/sites.mjs';
import { addressOf } from '../config/sharing.mjs';
import { fullDay } from '../content/day';
import { textLanguage } from '../content/language.mjs';
import { excerptOf } from '../content/search';
import slices from '../styles/slices.css?url';
import { find, hrefOf, type Result } from './find';
import { connectTexts, loadText, texts } from './pdf';
import type { SearchIndex } from './types';
import { marksIn, queryOf, type Query } from './words';

const shown = 6;
function element<T extends keyof HTMLElementTagNameMap>(tag: T, name = '', text = '') {
  const node = document.createElement(tag);
  if (name) node.className = 'site-search-' + name;
  if (text) node.textContent = text;
  return node;
}

function marked(name: string, text: string, query?: Query) {
  const node = element('span', name);
  node.lang = textLanguage(text);
  let start = 0;
  for (const [from, to] of marksIn(text, query)) {
    const mark = element('mark', '', text.slice(from, to));
    mark.className = 'search-mark';
    node.append(text.slice(start, from), mark);
    start = to;
  }
  node.append(text.slice(start));
  return node;
}

function lineOf(result: Result, term: string, query?: Query) {
  const { page, number, heading, excerpt } = result;
  const link = element('a');
  link.href = hrefOf(result, term, site);
  const line = element('span', 'line');
  line.append(marked('title', page.title, query));
  const date = page.date && fullDay(page.date);
  const where = !term
    ? (page.pdf ? 'PDF · ' : '') + (date ?? '')
    : number
      ? 'Page ' + number
      : [page.section, result.site !== 'wiki' && date].filter(Boolean).join(' · ');
  if (where) line.append(element('span', 'where', where));
  link.append(line);
  if (term) {
    let about = heading ?? page.about;
    if (page.locked) about = result.site === 'blog' ? 'Locked post' : 'Locked note';
    if (excerpt) {
      const part = excerptOf(excerpt, term, { before: 16, after: 100 });
      if (part) about = (part.before ? '…' : '') + part.text + (part.after ? '…' : '');
    }
    if (about) link.append(marked('context', about, page.locked ? undefined : query));
  }
  return link;
}

function nothing(term: string) {
  const hint = element(
    'p',
    'none',
    'Nothing found for “' + term + '”. Try a shorter word, or look through ',
  );
  const link = (name: string, path: string) => {
    const a = element('a', '', name);
    a.href = addressOf(path);
    return a;
  };
  hint.append(
    link('the blog', '/blog/'),
    ', ',
    link('the wiki', '/notes/'),
    ' or ',
    link('the docs', '/docs/'),
    '.',
  );
  return hint;
}

export function showResults(
  dialog: HTMLDialogElement,
  input: HTMLInputElement,
  body: HTMLElement,
  index: SearchIndex,
) {
  if (!document.head.querySelector('link[href="' + slices + '"]')) {
    const sheet = element('link');
    sheet.rel = 'stylesheet';
    sheet.href = slices;
    document.head.prepend(sheet);
  }

  const status = dialog.querySelector('[role="status"]')!;
  const paths = new Set(index.docs?.flatMap((page) => (page.pdf ? [page.pdf.text] : [])));
  if (site !== 'docs' && paths.size) connectTexts();
  const expanded = new Set<string>();
  let chosen: string | undefined;
  let options: HTMLLIElement[] = [];
  let active = -1;
  let term = '';
  let composing = false;
  let version = 0;
  let pending = 0;
  let failed = false;
  let slow = false;
  let timer = 0;

  function select(i: number, manual = true) {
    const next = options[i];
    if (!next) return;
    options[active]?.setAttribute('aria-selected', 'false');
    active = i;
    next.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', next.id);
    if (manual) chosen = next.dataset.key;
    next.scrollIntoView({ block: 'nearest' });
  }

  function option(key: string, link: HTMLAnchorElement) {
    const item = element('li', 'option');
    const position = options.length;
    item.id = 'site-search-option-' + position;
    item.role = 'option';
    item.dataset.key = key;
    item.setAttribute('aria-selected', 'false');
    item.onmousemove = () => {
      if (active !== position || !chosen) select(position);
    };
    link.tabIndex = -1;
    item.append(link);
    options.push(item);
    return item;
  }

  function reset() {
    options = [];
    active = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-controls');
    input.removeAttribute('aria-activedescendant');
  }

  function draw() {
    const groups = find(index, texts, term, site);
    if (!groups.length && composing) return;
    const query = queryOf(term);
    const list = element('div', 'results');
    list.id = 'site-search-list';
    list.role = 'listbox';
    list.ariaLabel = term ? 'Results' : 'Lately';
    reset();
    for (const { label, results } of groups) {
      const group = element('ul');
      group.role = 'group';
      const title = element('li', 'group', label);
      title.id = 'site-search-' + label;
      title.role = 'presentation';
      if (term) title.append(' ', element('span', '', String(results.length)));
      group.setAttribute('aria-labelledby', title.id);
      group.append(title);
      const key = (result: Result) => result.site + result.page.path;
      const all =
        expanded.has(label) ||
        results.length <= shown ||
        results.some((result, i) => i >= shown && key(result) === chosen);
      for (const result of all ? results : results.slice(0, shown))
        group.append(option(key(result), lineOf(result, term, query)));
      if (!all) {
        const link = element('a', '', 'Show all ' + results.length);
        link.href = '#site-search-list';
        link.append(dialog.querySelector('template')!.content.cloneNode(true));
        link.onclick = (event) => {
          event.preventDefault();
          expanded.add(label);
          chosen = key(results[shown]);
          draw();
          input.focus({ preventScroll: true });
        };
        const more = option(label, link);
        more.classList.add('site-search-all');
        group.append(more);
      }
      list.append(group);
    }
    body.replaceChildren();
    let said = '';
    if (groups.length) {
      if (term) said = groups.map(({ label, results }) => label + ' ' + results.length).join(', ');
      body.append(list);
      input.setAttribute('aria-controls', list.id);
      input.setAttribute('aria-expanded', 'true');
      select(
        Math.max(
          0,
          options.findIndex((option) => option.dataset.key === chosen),
        ),
        false,
      );
    } else if (term && !pending) {
      said = 'No results';
      body.append(nothing(term));
    }
    if (failed || (pending && slow)) {
      const hint = failed
        ? 'The PDFs were searched by title only: their text couldn’t be loaded.'
        : 'Looking inside the PDFs…';
      said += (said && '. ') + hint;
      body.append(element('p', 'hint', hint));
    }
    // Screen readers read out what changes in a line that stays.
    if (status.textContent !== said) status.textContent = said;
  }

  function update(ime: boolean) {
    composing = ime;
    const next = input.value.trim();
    if (version && next === term) return draw();
    term = next;
    const id = ++version;
    chosen = undefined;
    expanded.clear();
    body.scrollTop = 0;
    clearTimeout(timer);
    failed = slow = false;
    const missing = term ? [...paths].filter((path) => !texts.has(path)) : [];
    pending = missing.length;
    draw();
    if (!pending) return;
    timer = window.setTimeout(() => {
      slow = true;
      draw();
    }, 400);
    for (const path of missing) {
      loadText(path)
        .catch(() => {
          if (id === version) failed = true;
        })
        .then(() => {
          if (id !== version) return;
          pending--;
          if (!pending) clearTimeout(timer);
          draw();
        });
    }
  }

  function key(event: KeyboardEvent) {
    if (!options.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      select((active + delta + options.length) % options.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const link = options[active].querySelector('a')!;
      if ((event.metaKey || event.ctrlKey || event.shiftKey) && !link.onclick)
        window.open(link.href, '_blank', 'noopener');
      else link.click();
    }
  }

  return {
    update,
    key,
    stop() {
      version++;
      clearTimeout(timer);
      reset();
      status.textContent = '';
    },
  };
}
