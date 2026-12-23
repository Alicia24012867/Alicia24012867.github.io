import AlbumCover from './AlbumCover';
import { albumPath } from '../config/album';
import { markOf } from '../lines/draw';
import Save from '../study/Save';
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import Icon from '../components/Icon';
import PhotoViewer from '../content/reader/PhotoViewer';
import { isImageFile, swipeStep } from '../content/reader/photos';
import type { Article } from '../content/types';
import { takeFocus } from '../focus';
import Sky from '../sky/Sky';
import PressedFlowers from './PressedFlowers';
import './album.css';

type Print = {
  date: string;
  added: string;
  src: string;
  full: string;
  srcSet?: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
};

// Read the sanitized post in an inert template. Keep Vite's responsive copies and the
// original full-size link, without loading a second set of images or maintaining a manifest.
function printsIn(html: string) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const prints: Print[] = [];
  let date = '';
  let first = 0;
  for (const node of template.content.querySelectorAll('h2, figure, p')) {
    if (node.matches('h2')) {
      date = node.textContent.trim();
      first = prints.length;
    } else if (node.matches('p')) {
      const line = node.textContent.trim();
      if (/^Added on /i.test(line)) {
        for (const print of prints.slice(first)) print.added = line;
      }
    } else {
      const image = node.querySelector('img');
      const src = image?.getAttribute('src');
      if (!image || !src) continue;
      const link = image.closest('a')?.getAttribute('href');
      const full = link && isImageFile(link) ? link : image.dataset.fullSrc || src;
      prints.push({
        date,
        added: '',
        src,
        full,
        srcSet: image.getAttribute('srcset') || undefined,
        alt: image.alt,
        caption: node.querySelector('figcaption')?.textContent.trim() || image.alt,
        width: Number(image.getAttribute('width')),
        height: Number(image.getAttribute('height')),
      });
    }
  }
  return prints;
}

const number = (n: number) => String(n).padStart(2, '0');

function Spread({ print, index, active }: { print: Print; index: number; active: boolean }) {
  return (
    <figure className="album-spread" hidden={!active}>
      <div className="album-mount">
        <a
          className="album-print"
          href={print.full}
          aria-label={`Enlarge photo: ${print.alt || print.caption}`}
        >
          <img
            src={print.src}
            srcSet={print.srcSet}
            sizes="(max-width: 680px) 75vw, (max-width: 1080px) 38vw, 390px"
            alt={print.alt}
            width={print.width || undefined}
            height={print.height || undefined}
            loading={active ? 'eager' : 'lazy'}
            decoding="async"
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 108 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.6"
          >
            <path d="M2 15q24-5 45 1m9 4C37 5 53 0 55 10c4-13 19-6 1 10Zm6-5q18-4 44-2" />
          </svg>
        </a>
      </div>
      <div className="album-date">
        <span>Memory N° {number(index + 1)}</span>
        <h2>{print.date}</h2>
      </div>
      <div className="album-foot">{print.added}</div>
      <figcaption>{print.caption}</figcaption>
    </figure>
  );
}

export default function MemoryAlbum({ article, backUrl }: { article: Article; backUrl: string }) {
  const prints = useMemo(() => printsIn(article.html), [article.html]);
  const hashes = useMemo(
    () => prints.map((print) => '#album/' + markOf(print.date + '|' + print.alt)),
    [prints],
  );
  const fromAddress = () => hashes.indexOf(location.hash);
  const [index, setIndex] = useState(fromAddress);
  useEffect(() => {
    const change = () => {
      if (location.hash.startsWith('#album')) setIndex(fromAddress());
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, [hashes]);
  function show(to: number) {
    history.replaceState(history.state, '', to < 0 ? '#album' : hashes[to]);
    setIndex(to);
  }
  const book = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const count = prints.length;
  const current = prints[index];

  useEffect(() => {
    const row = strip.current;
    const selected = row?.children[index];
    if (!row || !(selected instanceof HTMLElement)) return;
    row.scrollLeft = selected.offsetLeft - (row.clientWidth - selected.offsetWidth) / 2;
    if (row.contains(document.activeElement)) takeFocus(selected, { preventScroll: true });
  }, [index]);

  function turn(to: number) {
    if (to < 0 || to >= count || to === index) return;
    const root = book.current;
    if (root) {
      root.dataset.turn = to > index ? 'next' : 'back';
      // A keyboard turn hides the focused print. Enter should still enlarge the next one.
      if (root.contains(document.activeElement)) {
        requestAnimationFrame(() => takeFocus(root.querySelector('figure:not([hidden]) a')));
      }
    }
    show(to);
  }

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      if (event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return;
      const target = event.target;
      if (!(target instanceof Element) || target.closest('dialog')) return;
      if (target !== document.body && !target.closest('.album-pages')) return;
      if (event.key === 'Home' || event.key === 'End') {
        if (!target.closest('.album-controls')) return;
        event.preventDefault();
        turn(event.key === 'Home' ? 0 : count - 1);
      } else turn(index + (event.key === 'ArrowLeft' ? -1 : 1));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [index, count]);

  const finish = (event: PointerEvent) => {
    if (!start.current) return;
    const step = swipeStep(event.clientX - start.current.x, event.clientY - start.current.y);
    start.current = null;
    if (step) turn(index + step);
  };

  const save = current && (
    <Save
      item={{
        kind: 'Photo',
        title: current.caption || current.alt,
        detail: current.date,
        href: albumPath + hashes[index],
        image: new URL(current.src, location.href).pathname,
      }}
    />
  );
  if (count && index < 0)
    return (
      <AlbumCover
        title={article.title}
        count={count}
        backUrl={backUrl}
        open={() => {
          window.scrollTo({ top: 0, behavior: 'instant' });
          show(0);
          requestAnimationFrame(() =>
            takeFocus(book.current?.querySelector('figure:not([hidden]) a'), {
              preventScroll: true,
            }),
          );
        }}
      />
    );
  return (
    <div className="memory-album" id="album">
      <Sky id={hashes[index]?.slice(1)} className="page-sky over-clouds">
        <header className="journal-width album-header">
          <a className="journal-back" href={backUrl}>
            <Icon name="arrow" /> Back to blog
          </a>
          <div>
            <p className="eyebrow">
              <span /> MEMORY ALBUM <span />
            </p>
            <h1 className="article-title">{article.title}</h1>
          </div>
          <a className="album-link" href="#">
            <Icon name="book" /> Read the post
          </a>
        </header>
      </Sky>
      {current ? (
        <section className="album-pages" aria-label="Memory album">
          <div
            className="album-book"
            ref={book}
            onPointerDown={(event) => {
              start.current =
                event.isPrimary && event.pointerType !== 'mouse'
                  ? { x: event.clientX, y: event.clientY }
                  : null;
            }}
            onPointerCancel={() => (start.current = null)}
            onPointerUp={finish}
          >
            <div className="album-rings" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} />
              ))}
            </div>
            {prints.map((print, i) => (
              <Spread key={i} print={print} index={i} active={i === index} />
            ))}
            <PressedFlowers />
            <i key={index} className="album-leaf" aria-hidden="true" />
          </div>
          <nav className="album-controls" aria-label="Turn album pages">
            <button
              type="button"
              aria-label="Previous page"
              disabled={!index}
              onClick={() => turn(index - 1)}
            >
              <Icon name="arrow" className="back-arrow" /> <span>Previous</span>
            </button>
            <div className="album-strip" ref={strip}>
              {prints.map((print, i) => (
                <button
                  key={i}
                  type="button"
                  aria-current={i === index ? 'page' : undefined}
                  aria-label={`Page ${i + 1}, ${print.date}. ${print.caption}`}
                  tabIndex={i === index ? 0 : -1}
                  onClick={() => turn(i)}
                >
                  <img src={print.src} srcSet={print.srcSet} sizes="56px" loading="lazy" alt="" />
                </button>
              ))}
            </div>
            <span className="visually-hidden" role="status" aria-atomic="true">
              Page {index + 1} of {count}. {current.date}. {current.caption}
            </span>
            <button
              type="button"
              aria-label="Next page"
              disabled={index === count - 1}
              onClick={() => turn(index + 1)}
            >
              <span>Next</span> <Icon name="arrow" />
            </button>
          </nav>
          <div className="album-extras" data-no-blossoms="">
            <button
              onClick={() => {
                show(-1);
                window.scrollTo({ top: 0, behavior: 'instant' });
                requestAnimationFrame(() =>
                  takeFocus(document.querySelector('.cover-open'), { preventScroll: true }),
                );
              }}
            >
              Back to cover
            </button>
            {save}
          </div>
          <PhotoViewer bodyRef={book} slug={article.slug} onStep={show} action={save} />
        </section>
      ) : (
        <p className="journal-empty">
          No photographs yet. <a href="#">Read the post</a>
        </p>
      )}
    </div>
  );
}
