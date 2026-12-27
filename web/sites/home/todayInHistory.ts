import {
  dayKey,
  dayLabel,
  dayWikiUrl,
  formatYear,
  mergeEvents,
  milestoneFor,
  onThisDayUrl,
  parseOnThisDay,
  readStoredEvents,
  type HistoryEvent,
} from '../../src/home/history';

const cacheKey = 'alicia-today-in-history';
const maxItems = 1;

function readCached(key: string): HistoryEvent[] | undefined {
  try {
    const entry = JSON.parse(localStorage.getItem(cacheKey) ?? 'null');
    if (entry?.day !== key) return undefined;
    return readStoredEvents(entry.items);
  } catch {
    return undefined;
  }
}

function render(host: HTMLElement, today: Date, items: HistoryEvent[]) {
  if (!items.length) return;
  host.removeAttribute('aria-hidden');
  const key = dayKey(today);
  const label = dayLabel(today);

  const section = document.createElement('section');
  section.className = 'part has-name page-width';
  section.id = 'history';
  section.setAttribute('aria-labelledby', 'history-title');

  const header = document.createElement('header');
  const h2 = document.createElement('h2');
  h2.id = 'history-title';
  h2.className = 'part-name';
  h2.textContent = 'Today in history';

  const more = document.createElement('a');
  more.href = dayWikiUrl(today);
  more.target = '_blank';
  more.rel = 'noopener noreferrer';
  more.setAttribute('aria-label', `${label}: read more on Wikipedia`);
  const day = document.createElement('time');
  day.dateTime = key;
  day.textContent = label;
  more.append(day);
  header.append(h2, more);

  const list = document.createElement('ol');
  list.className = 'history-list';
  for (const item of items) {
    const li = document.createElement('li');
    li.className = 'history-item';
    if (item.url) {
      const link = document.createElement('a');
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = item.text;
      li.append(link);
    } else {
      const span = document.createElement('span');
      span.textContent = item.text;
      li.append(span);
    }
    const year = document.createElement('time');
    year.className = 'history-year';
    year.textContent = formatYear(item.year);
    li.append(year);
    list.append(li);
  }

  section.append(header, list);
  host.replaceChildren(section);
}

/**
 * Quiet “Today in history” band below recent writing on the homepage. Shows a curated milestone
 * immediately when there is one and otherwise fetches Wikipedia’s curated “On this day” feed lazily
 * as the section approaches view, staying silent if offline or unreachable.
 */
export function mountTodayInHistory(host: HTMLElement) {
  const today = new Date();
  const key = dayKey(today);
  const local = milestoneFor(today);
  const kept = readCached(key);
  const initial = kept ? mergeEvents(local, kept, maxItems) : local;
  if (initial.length) render(host, today, initial);

  if (local.length >= maxItems || kept) return () => {};
  const controller = new AbortController();
  const load = () =>
    fetch(onThisDayUrl(today), {
      signal: controller.signal,
      referrerPolicy: 'no-referrer',
    })
      .then((response) => (response.ok ? response.json() : undefined))
      .then((payload) => {
        const fetched = parseOnThisDay(payload, maxItems);
        if (!fetched.length || controller.signal.aborted) return;
        render(host, today, mergeEvents(local, fetched, maxItems));
        try {
          localStorage.setItem(cacheKey, JSON.stringify({ day: key, items: fetched }));
        } catch {
          /* Works without storage. */
        }
      })
      .catch(() => {
        // Offline or blocked: stay quiet without an error box.
      });

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      void load();
    },
    { rootMargin: '600px 0px' },
  );
  observer.observe(host);
  return () => {
    observer.disconnect();
    controller.abort();
  };
}
