import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import Save from '../study/Save';
import type { Line } from './draw';
import './drawn-line.css';

// Only where the library cannot be fetched.
const other: Line = {
  text: 'Writing, learning, becoming.',
  verses: ['Writing, learning, becoming.'],
  chinese: false,
};

const loadLibrary = () => import('./library');

/** A verse whose words stay whole at a dash. */
const whole = (verse: string) =>
  verse.split(/(\S*[-—]\S*)/).map((part, place) =>
    place % 2 ? (
      <span className="is-whole" key={place}>
        {part}
      </span>
    ) : (
      part
    ),
  );

/**
 * A line from the library (src/config/lines.ts), drawn at random each time the page is opened:
 * under the homepage's clouds, or over the sea that an article ends at. It comes up softly once
 * the reader has come to it. Two small buttons, for another line and for keeping this one, show
 * when the pointer is near.
 */
export default function DrawnLine({ place }: { place: 'epigraph' | 'afterword' }) {
  const [line, setLine] = useState<Line>();
  // 'waiting' until the reader has come to it.
  const [state, setState] = useState<'waiting' | 'here' | 'leaving'>('waiting');
  const [spoken, setSpoken] = useState('');
  const words = useRef<HTMLQuoteElement>(null);
  const busy = useRef(false);

  const draw = useCallback(
    () =>
      loadLibrary()
        .then(({ nextLine }) => nextLine())
        .catch(() => other),
    [],
  );

  useEffect(() => {
    let gone = false;
    const open = () =>
      void draw().then((next) => {
        if (gone) return;
        setLine(next);
        setState('waiting');
      });
    open();
    // A page that the back button brings back as it was left has been opened again, too.
    const reopened = (event: PageTransitionEvent) => {
      if (event.persisted) open();
    };
    window.addEventListener('pageshow', reopened);
    return () => {
      gone = true;
      window.removeEventListener('pageshow', reopened);
    };
  }, [draw]);

  useEffect(() => {
    if (!line || !words.current || state !== 'waiting') return;
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && setState('here'), {
      threshold: 0.3,
    });
    watch.observe(words.current);
    return () => watch.disconnect();
  }, [line, state]);

  const another = async () => {
    if (!line || busy.current) return;
    busy.current = true;
    setState('leaving');
    const [next] = await Promise.all([draw(), new Promise((done) => setTimeout(done, 280))]);
    setLine(next);
    setState('here');
    setSpoken(
      [next.verses.join(' '), next.english, next.by, next.from].filter(Boolean).join(' — '),
    );
    busy.current = false;
  };

  return (
    <figure
      className={`drawn-line is-${place}`}
      data-line={state}
      data-long={line && line.text.length > 90 ? '' : undefined}
    >
      <blockquote lang={line?.chinese ? 'zh-CN' : undefined} ref={words}>
        {line?.verses.map((verse, index) => (
          <Fragment key={index}>
            {index > 0 && !line.chinese && ' '}
            <span className="drawn-verse">{whole(verse)}</span>
          </Fragment>
        ))}
      </blockquote>
      <figcaption>
        {line?.english && <span className="drawn-english">{line.english}</span>}
        {line?.by && (
          <span className="drawn-from" lang={line.chinese ? 'zh-CN' : undefined}>
            {line.by}
            {line.from && <cite>{line.from}</cite>}
          </span>
        )}
      </figcaption>
      {line && (
        <span className="drawn-tools" data-no-blossoms="">
          <button
            type="button"
            aria-label="Another line"
            title="Another line"
            onClick={() => void another()}
          >
            <Icon name="repeat" />
          </button>
          <Save
            item={{
              kind: 'Line',
              title: line.verses.join(' '),
              detail: [line.english, line.by, line.from].filter(Boolean).join(' · '),
            }}
          />
        </span>
      )}
      <span className="visually-hidden" role="status">
        {spoken}
      </span>
    </figure>
  );
}
