import Save from '../study/Save';
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ringChime } from '../sound/sounds';
import Chime from './Chime';
import type { Line, Place } from './draw';
import './drawn-line.css';

// Only where the library cannot be fetched.
const other: Line = {
  text: 'Writing, learning, becoming.',
  verses: ['Writing, learning, becoming.'],
  chinese: false,
};

// How far the chime swings when it is touched, until it hangs quietly again.
const swing = ['0deg', '13deg', '-10deg', '7deg', '-4.5deg', '2.5deg', '-1deg', '0deg'];

const loadLibrary = () => import('./library');
const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = (time: number) => new Promise((done) => setTimeout(done, time));

/** What the wind takes one after another: words, or Chinese characters with the marks after them. */
const leavesOf = (verse: string, chinese: boolean) =>
  chinese ? (verse.match(/[㐀-鿿][^㐀-鿿]*/g) ?? [verse]) : verse.split(' ');
const countOf = (line: Line) =>
  line.verses.reduce((sum, verse) => sum + leavesOf(verse, line.chinese).length, 0);

/** A verse at rest. Its words stay whole at a dash, too, or lines would break anew as it settles. */
const atRest = (verse: string) =>
  verse.split(/(\S*[-—]\S*)/).map((part, place) =>
    place % 2 ? (
      <span className="is-whole" key={place}>
        {part}
      </span>
    ) : (
      part
    ),
  );

/** The line's words, each with its turn in the wind; at rest they are plain text again. */
function Words({ line, moving }: { line: Line; moving: boolean }) {
  let turn = 0;
  return line.verses.map((verse, index) => (
    <Fragment key={index}>
      {index > 0 && !line.chinese && ' '}
      <span className="drawn-verse">
        {moving
          ? leavesOf(verse, line.chinese).map((leaf, place) => (
              <Fragment key={place}>
                {place > 0 && !line.chinese && ' '}
                <span className="drawn-word" style={{ '--turn': turn++ } as CSSProperties}>
                  {leaf}
                </span>
              </Fragment>
            ))
          : atRest(verse)}
      </span>
    </Fragment>
  ));
}

/**
 * A line from the library (src/config/lines.ts), drawn at random each time the page is opened. The
 * wind brings it in word by word. A touch of the wind chime beside it, and the wind takes it away
 * again and brings another.
 */
export default function DrawnLine({ place }: { place: Place }) {
  const [line, setLine] = useState<Line>();
  // 'waiting' until the reader has come to it, and nothing once the words are at rest.
  const [wind, setWind] = useState<'waiting' | 'coming' | 'leaving' | undefined>('waiting');
  const [spoken, setSpoken] = useState('');
  const words = useRef<HTMLQuoteElement>(null);
  const chime = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);

  const draw = useCallback(
    () =>
      loadLibrary()
        .then(({ nextLine }) => nextLine(place))
        .catch(() => other),
    [place],
  );

  useEffect(() => {
    let gone = false;
    const open = () =>
      void draw().then((next) => {
        if (gone) return;
        setLine(next);
        setWind('waiting');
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
    if (!line || !words.current) return;
    if (wind === 'waiting') {
      const watch = new IntersectionObserver(
        ([entry]) => entry.isIntersecting && setWind(isCalm() ? undefined : 'coming'),
        { threshold: 0.3 },
      );
      watch.observe(words.current);
      return () => watch.disconnect();
    }
    if (wind === 'coming') {
      const timer = setTimeout(() => setWind(undefined), 1000 + countOf(line) * 46);
      return () => clearTimeout(timer);
    }
  }, [line, wind]);

  const another = async () => {
    if (!line || busy.current) return;
    busy.current = true;
    ringChime();
    const coming = draw();
    if (!isCalm()) {
      chime.current?.animate({ rotate: swing }, { duration: 2600, easing: 'ease-in-out' });
      setWind('leaving');
      await pause(560 + countOf(line) * 15);
    }
    const next = await coming;
    setLine(next);
    setWind(isCalm() ? undefined : 'coming');
    setSpoken(
      [next.verses.join(' '), next.english, next.by, next.from].filter(Boolean).join(' — '),
    );
    busy.current = false;
  };

  return (
    <figure
      className={`drawn-line is-${place}`}
      data-wind={wind}
      data-long={line && line.text.length > 90 ? '' : undefined}
    >
      <button
        className="drawn-chime"
        type="button"
        aria-label="Another line"
        title="Another line"
        ref={chime}
        onClick={() => void another()}
      >
        <Chime />
      </button>
      <blockquote lang={line?.chinese ? 'zh-CN' : undefined} ref={words}>
        {line && <Words key={line.text} line={line} moving={wind !== undefined} />}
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
        <Save
          item={{
            kind: 'Line',
            title: line.verses.join(' '),
            detail: [line.english, line.by, line.from].filter(Boolean).join(' · '),
          }}
        />
      )}
      <span className="visually-hidden" role="status">
        {spoken}
      </span>
    </figure>
  );
}
