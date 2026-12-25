import { useEffect, useMemo, useRef, useState } from 'react';
import Part from '../components/layout/Part';
import {
  curatedFor,
  dayKey,
  dayLabel,
  dayWikiUrl,
  formatYear,
  mergeEvents,
  onThisDayUrl,
  parseOnThisDay,
  readStoredEvents,
  type HistoryEvent,
} from './history';

const cacheKey = 'alicia-today-in-history';
const maxItems = 3;

function readCached(key: string): HistoryEvent[] | undefined {
  try {
    const entry = JSON.parse(localStorage.getItem(cacheKey) ?? 'null');
    if (entry?.day !== key) return undefined;
    return readStoredEvents(entry.items);
  } catch {
    return undefined;
  }
}

/**
 * Quiet “Today in history” band below recent writing on the homepage.
 * Shows curated milestones immediately when available and fetches Wikipedia’s curated
 * “On this day” feed lazily as the section approaches view so every day of the year has entries,
 * staying silent rather than showing an error if offline or unreachable.
 */
export default function TodayInHistory() {
  const today = useMemo(() => new Date(), []);
  const key = dayKey(today);
  const label = dayLabel(today);
  const local = useMemo(() => curatedFor(today), [today]);
  const [items, setItems] = useState<HistoryEvent[]>(() => {
    const kept = readCached(key);
    return kept ? mergeEvents(local, kept, maxItems) : local;
  });
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (local.length >= maxItems || readCached(key)) return;
    const target = sentinel.current;
    if (!target) return;
    const controller = new AbortController();
    const load = () =>
      fetch(onThisDayUrl(today), {
        signal: controller.signal,
        referrerPolicy: 'no-referrer',
      })
        .then((response) => (response.ok ? response.json() : undefined))
        .then((payload) => {
          const fetched = parseOnThisDay(payload, maxItems);
          if (!fetched.length) return;
          const next = mergeEvents(local, fetched, maxItems);
          setItems(next);
          try {
            localStorage.setItem(cacheKey, JSON.stringify({ day: key, items: fetched }));
          } catch {
            /* Works without storage. */
          }
        })
        .catch(() => {
          // Offline or blocked: keep built-in entries, or stay quiet without an error box.
        });
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        void load();
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [key, local, today]);

  if (!items.length) return <div ref={sentinel} aria-hidden="true" />;

  return (
    <div ref={sentinel}>
      <Part
        id="history"
        title="Today in history"
        about={
          <p className="history-date">
            <time dateTime={key}>{label}</time>
            <a
              href={dayWikiUrl(today)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Read more about ${label} on Wikipedia`}
            >
              More <span aria-hidden="true">↗</span>
            </a>
          </p>
        }
      >
        <ol className="history-list">
          {items.map((item) => (
            <li className="history-item" key={`${item.year}-${item.text.slice(0, 24)}`}>
              {item.url ? (
                <a href={item.url} target="_blank" rel="noopener noreferrer">
                  {item.text}
                </a>
              ) : (
                <span>{item.text}</span>
              )}
              <time className="history-year">{formatYear(item.year)}</time>
            </li>
          ))}
        </ol>
      </Part>
    </div>
  );
}
