import { useEffect, useRef, useState } from 'react';
import { letters, localDay } from '../config/letters';
import HandwrittenSignature from '../components/signature/HandwrittenSignature';
import { takeFocus } from '../focus';
import './letters.css';

const format = new Intl.DateTimeFormat('en', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});
const date = (iso: string) => format.format(new Date(iso));
export default function Letters() {
  const [today, setToday] = useState(() => localDay(new Date()));
  const [selected, setSelected] = useState<(typeof letters)[number]>();
  const back = useRef<HTMLButtonElement>(null);
  const previous = useRef<number>(-1);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer: number;
    const refresh = () => {
      window.clearTimeout(timer);
      const now = new Date();
      setToday(localDay(now));
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = window.setTimeout(refresh, midnight.getTime() - now.getTime() + 50);
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  const letter = selected && today >= selected.opens ? selected : undefined;
  useEffect(() => {
    if (previous.current < 0) return;
    (back.current ?? list.current)?.closest('dialog')?.scrollTo({ top: 0, behavior: 'instant' });
    takeFocus(letter ? back.current : list.current?.children[previous.current]);
  }, [letter]);
  if (letter)
    return (
      <>
        <button className="letter-return" ref={back} onClick={() => setSelected(undefined)}>
          ← All envelopes
        </button>
        <article className="letter-paper">
          <time dateTime={letter.written}>{date(letter.written)}</time>
          <h3>{letter.title},</h3>
          {letter.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <HandwrittenSignature />
        </article>
      </>
    );
  return (
    <>
      <p>
        A few letters for different versions of myself. Each seal lifts at midnight on the date
        below, wherever you are.
      </p>
      <div className="mailbox" ref={list}>
        {letters.map((entry, index) => {
          const sealed = today < entry.opens;
          return (
            <button
              key={entry.title}
              disabled={sealed}
              onClick={() => {
                previous.current = index;
                setSelected(entry);
              }}
            >
              <span className="envelope" aria-hidden="true">
                <i>✧</i>
              </span>
              <span>{entry.title}</span>
              <small>
                {sealed ? 'Opens ' : 'Read · '}
                <time dateTime={entry.opens}>{date(entry.opens)}</time>
              </small>
            </button>
          );
        })}
      </div>
    </>
  );
}
