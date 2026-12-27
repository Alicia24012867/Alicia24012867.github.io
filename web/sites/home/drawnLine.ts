import type { Line } from '../../src/lines/draw';

// Only where the library cannot be fetched.
const other: Line = {
  text: 'Writing, learning, becoming.',
  verses: ['Writing, learning, becoming.'],
  chinese: false,
};

const loadLibrary = () => import('../../src/lines/library');
const repeatIcon =
  '<svg class="icon " width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M4.5 11V9.5A3.5 3.5 0 0 1 8 6h11.5"></path>' +
  '<path d="m16.5 3 3 3-3 3"></path>' +
  '<path d="M19.5 13v1.5A3.5 3.5 0 0 1 16 18H4.5"></path>' +
  '<path d="m7.5 21-3-3 3-3"></path></svg>';

function appendWhole(parent: HTMLElement, verse: string) {
  verse.split(/(\S*[-—]\S*)/).forEach((part, place) => {
    if (!part) return;
    if (place % 2) {
      const span = document.createElement('span');
      span.className = 'is-whole';
      span.textContent = part;
      parent.append(span);
    } else {
      parent.append(part);
    }
  });
}

/**
 * Draws a line from the library (src/config/lines.ts) into `.drawn-line`, reveals it once it
 * enters view, and wires the button for another line.
 */
export function mountDrawnLine(figure: HTMLElement) {
  const words = figure.querySelector<HTMLElement>('blockquote')!;
  const caption = figure.querySelector<HTMLElement>('figcaption')!;
  const status = figure.querySelector<HTMLElement>('[role="status"]')!;
  let button: HTMLButtonElement | undefined;
  let current: Line | undefined;
  let busy = false;
  let gone = false;
  let watch: IntersectionObserver | undefined;

  const draw = () =>
    loadLibrary()
      .then(({ nextLine }) => nextLine())
      .catch(() => other);

  const paint = (line: Line) => {
    current = line;
    figure.toggleAttribute('data-long', line.text.length > 90);
    if (line.chinese) words.lang = 'zh-CN';
    else words.removeAttribute('lang');

    words.replaceChildren();
    line.verses.forEach((verse, index) => {
      if (index > 0 && !line.chinese) words.append(' ');
      const span = document.createElement('span');
      span.className = 'drawn-verse';
      appendWhole(span, verse);
      words.append(span);
    });

    caption.replaceChildren();
    if (line.english) {
      const en = document.createElement('span');
      en.className = 'drawn-english';
      en.textContent = line.english;
      caption.append(en);
    }
    if (line.by) {
      const from = document.createElement('span');
      from.className = 'drawn-from';
      if (line.chinese) from.lang = 'zh-CN';
      from.append(line.by);
      if (line.from) {
        const cite = document.createElement('cite');
        cite.textContent = line.from;
        from.append(cite);
      }
      caption.append(from);
    }

    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'drawn-another';
      button.setAttribute('aria-label', 'Another line');
      button.title = 'Another line';
      button.setAttribute('data-no-petals', '');
      button.innerHTML = repeatIcon;
      button.addEventListener('click', () => void another());
      status.before(button);
    }
  };

  const revealWhenSeen = () => {
    watch?.disconnect();
    figure.dataset.line = 'waiting';
    watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch?.disconnect();
        figure.dataset.line = 'here';
      },
      { threshold: 0.3 },
    );
    watch.observe(words);
  };

  const another = async () => {
    if (!current || busy) return;
    busy = true;
    figure.dataset.line = 'leaving';
    const [next] = await Promise.all([draw(), new Promise((done) => setTimeout(done, 280))]);
    if (gone) return;
    paint(next);
    figure.dataset.line = 'here';
    status.textContent = [next.verses.join(' '), next.english, next.by, next.from]
      .filter(Boolean)
      .join(' — ');
    busy = false;
  };

  const open = () =>
    void draw().then((next) => {
      if (gone) return;
      paint(next);
      revealWhenSeen();
    });

  open();
  const reopened = (event: PageTransitionEvent) => {
    if (event.persisted) open();
  };
  window.addEventListener('pageshow', reopened);

  return () => {
    gone = true;
    watch?.disconnect();
    window.removeEventListener('pageshow', reopened);
  };
}
