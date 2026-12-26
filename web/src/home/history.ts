/**
 * Curated and live “Today in history” milestones for the homepage.
 *
 * Uses Wikipedia’s anonymous CORS-enabled `onthisday/selected` feed for full 366-day coverage
 * (cached per calendar day in localStorage), paired with a small built-in almanac of verified
 * science, computing, astronomy, and cultural milestones so key days work immediately offline or
 * wherever Wikipedia is unreachable.
 */

export type HistoryEvent = {
  /** Historical year (negative for BCE, e.g. -44 for 44 BC). */
  year: number;
  /** Concise single-sentence description. */
  text: string;
  /** Optional Wikipedia article URL. */
  url?: string;
};

const monthDayFormat = new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric' });
const wikiHost = /(?:^|\.)wikipedia\.org$/i;
const pictureCue = /\s*\([^)]*\b(?:pictured|shown|depicted)\b[^)]*\)/gi;
const affinity =
  /\b(astronom|telescop|comet|planet|moon|mars|orbit|space|apollo|voyager|satellite|physics|quantum|relativ|math|theorem|calculus|comput|algorithm|internet|web|transistor|software|program|circuit|microchip|science|scientist|nobel|patent|invent|print|symphony|paint|novel|poem|architect|library|observatory)\b/i;

const wiki = (article: string) => `https://en.wikipedia.org/wiki/${encodeURIComponent(article)}`;

/** Local calendar key `MM-DD` (zero-padded, e.g. `12-25`). */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}-${day}`;
}

/** Human-readable calendar label, e.g. `December 25`. */
export function dayLabel(date: Date): string {
  return monthDayFormat.format(date);
}

/** Wikipedia page for a calendar day, e.g. `https://en.wikipedia.org/wiki/December_25`. */
export function dayWikiUrl(date: Date): string {
  return wiki(dayLabel(date).replaceAll(' ', '_'));
}

/** Wikimedia REST API endpoint for selected historical anniversaries on `date`. */
export function onThisDayUrl(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `https://en.wikipedia.org/api/rest_v1/feed/onthisday/selected/${month}/${day}`;
}

/** Formats a historical year cleanly (`1990`, `44 BC`). */
export function formatYear(year: number): string {
  return year < 0 ? `${Math.abs(year)} BC` : String(year);
}

/** Strips Wikipedia Main Page `(pictured)` cues and normalizes spacing. */
export function cleanEventText(text: string): string {
  return text
    .replace(pictureCue, '')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function safeWikiUrl(candidate: unknown): string | undefined {
  if (typeof candidate !== 'string' || !candidate) return undefined;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'https:' && wikiHost.test(parsed.hostname) ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

/** Validates an array of stored `HistoryEvent` entries from localStorage. */
export function readStoredEvents(raw: unknown): HistoryEvent[] | undefined {
  if (!Array.isArray(raw) || !raw.length) return undefined;
  const items: HistoryEvent[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const { year, text, url } = entry as Record<string, unknown>;
    if (typeof year !== 'number' || !Number.isInteger(year) || year === 0) continue;
    if (typeof text !== 'string') continue;
    const cleaned = cleanEventText(text);
    if (!cleaned) continue;
    items.push({ year, text: cleaned, ...(safeWikiUrl(url) ? { url: safeWikiUrl(url) } : {}) });
  }
  return items.length ? items : undefined;
}

/**
 * Picks up to `limit` concise, varied entries from a candidate pool, favouring science, computing,
 * astronomy, and cultural milestones and spreading across eras when possible.
 */
export function pickEvents(candidates: readonly HistoryEvent[], limit = 3): HistoryEvent[] {
  const seenYears = new Set<number>();
  const unique = candidates.filter((item) => {
    if (seenYears.has(item.year)) return false;
    seenYears.add(item.year);
    return true;
  });
  if (unique.length <= limit) return [...unique].sort((a, b) => b.year - a.year);

  const score = (item: HistoryEvent) => {
    let points = 0;
    if (affinity.test(item.text)) points += 3;
    if (item.text.length >= 40 && item.text.length <= 155) points += 2;
    else if (item.text.length <= 210) points += 1;
    if (item.url) points += 1;
    return points;
  };

  const ranked = [...unique].sort(
    (a, b) => score(b) - score(a) || a.text.length - b.text.length || b.year - a.year,
  );
  const chosen: HistoryEvent[] = [];
  const centuries = new Set<number>();
  for (const item of ranked) {
    if (chosen.length >= limit) break;
    const century = Math.floor(item.year / 100);
    if (!centuries.has(century)) {
      chosen.push(item);
      centuries.add(century);
    }
  }
  for (const item of ranked) {
    if (chosen.length >= limit) break;
    if (!chosen.includes(item)) chosen.push(item);
  }
  return chosen.sort((a, b) => b.year - a.year);
}

/** Parses Wikipedia’s `/feed/onthisday/selected` JSON response into up to `limit` clean events. */
export function parseOnThisDay(payload: unknown, limit = 3): HistoryEvent[] {
  if (!payload || typeof payload !== 'object') return [];
  const data = payload as Record<string, unknown>;
  const list =
    Array.isArray(data.selected) && data.selected.length
      ? data.selected
      : Array.isArray(data.events)
        ? data.events
        : [];
  const parsed: HistoryEvent[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const { year, text, pages } = raw as Record<string, unknown>;
    if (typeof year !== 'number' || !Number.isInteger(year) || year === 0) continue;
    if (typeof text !== 'string') continue;
    const cleaned = cleanEventText(text);
    if (!cleaned) continue;
    let url: string | undefined;
    if (Array.isArray(pages)) {
      for (const page of pages) {
        const urls = (page as Record<string, unknown> | null)?.content_urls as
          | Record<string, Record<string, unknown>>
          | undefined;
        url = safeWikiUrl(urls?.desktop?.page);
        if (url) break;
      }
    }
    parsed.push({ year, text: cleaned, ...(url ? { url } : {}) });
  }
  return pickEvents(parsed, limit);
}

/** Merges curated local milestones with live events up to `limit`, keeping curated items first. */
export function mergeEvents(
  primary: readonly HistoryEvent[],
  extra: readonly HistoryEvent[],
  limit = 3,
): HistoryEvent[] {
  const years = new Set(primary.map((item) => item.year));
  const combined = [...primary];
  for (const item of extra) {
    if (combined.length >= limit) break;
    if (years.has(item.year)) continue;
    years.add(item.year);
    combined.push(item);
  }
  return combined.slice(0, limit).sort((a, b) => b.year - a.year);
}

/**
 * Verified local milestones for notable dates — rendered immediately with zero layout shift and
 * available offline or where Wikipedia cannot be reached.
 */
export const curatedHistory: Readonly<Record<string, readonly HistoryEvent[]>> = {
  '01-01': [
    {
      year: 1983,
      text: 'ARPANET formally adopts TCP/IP, marking the birth of the modern Internet.',
      url: wiki('ARPANET'),
    },
    {
      year: 1801,
      text: 'Giuseppe Piazzi discovers Ceres, the first known dwarf planet in the asteroid belt.',
      url: wiki('Ceres_(dwarf_planet)'),
    },
  ],
  '02-14': [
    {
      year: 1990,
      text: 'Voyager 1 turns its camera back across six billion kilometres to capture the Pale Blue Dot.',
      url: wiki('Pale_Blue_Dot'),
    },
    {
      year: 1946,
      text: 'ENIAC, the first programmable electronic general-purpose digital computer, is dedicated in Philadelphia.',
      url: wiki('ENIAC'),
    },
  ],
  '03-14': [
    {
      year: 1988,
      text: 'Physicist Larry Shaw organizes the first Pi Day celebration at San Francisco’s Exploratorium.',
      url: wiki('Pi_Day'),
    },
    {
      year: 1879,
      text: 'Albert Einstein is born in Ulm, Germany.',
      url: wiki('Albert_Einstein'),
    },
  ],
  '04-12': [
    {
      year: 1981,
      text: 'Space Shuttle Columbia launches on STS-1, the first orbital flight of a reusable spacecraft.',
      url: wiki('STS-1'),
    },
    {
      year: 1961,
      text: 'Yuri Gagarin completes the first human orbit of Earth aboard Vostok 1.',
      url: wiki('Vostok_1'),
    },
  ],
  '06-23': [
    {
      year: 1912,
      text: 'Alan Turing, pioneer of theoretical computer science and artificial intelligence, is born in London.',
      url: wiki('Alan_Turing'),
    },
  ],
  '07-20': [
    {
      year: 1976,
      text: 'Viking 1 touches down on Chryse Planitia, sending back the first clear photographs from the surface of Mars.',
      url: wiki('Viking_1'),
    },
    {
      year: 1969,
      text: 'Apollo 11 lands on the Sea of Tranquility as Neil Armstrong and Buzz Aldrin walk on the Moon.',
      url: wiki('Apollo_11'),
    },
  ],
  '08-06': [
    {
      year: 2012,
      text: 'NASA’s Curiosity rover touches down in Gale Crater on Mars.',
      url: wiki('Curiosity_(rover)'),
    },
    {
      year: 1991,
      text: 'Tim Berners-Lee posts the first public summary of the World Wide Web project on Usenet.',
      url: wiki('World_Wide_Web'),
    },
  ],
  '09-05': [
    {
      year: 1977,
      text: 'Voyager 1 launches from Cape Canaveral on a journey that carries it into interstellar space.',
      url: wiki('Voyager_1'),
    },
  ],
  '10-04': [
    {
      year: 1957,
      text: 'Sputnik 1 enters Earth orbit, becoming the first artificial satellite and opening the Space Age.',
      url: wiki('Sputnik_1'),
    },
  ],
  '10-29': [
    {
      year: 1969,
      text: 'The first host-to-host ARPANET message is sent between UCLA and Stanford, crashing after the letters “LO”.',
      url: wiki('ARPANET'),
    },
  ],
  '12-09': [
    {
      year: 1968,
      text: 'Douglas Engelbart gives “The Mother of All Demos”, unveiling the mouse, hypertext, and video conferencing.',
      url: wiki('The_Mother_of_All_Demos'),
    },
  ],
  '12-10': [
    {
      year: 1901,
      text: 'The first Nobel Prizes are awarded in Stockholm and Christiania.',
      url: wiki('Nobel_Prize'),
    },
    {
      year: 1815,
      text: 'Ada Lovelace, author of the first published algorithm intended for a machine, is born in London.',
      url: wiki('Ada_Lovelace'),
    },
  ],
  '12-23': [
    {
      year: 1947,
      text: 'John Bardeen, Walter Brattain, and William Shockley demonstrate the first working transistor at Bell Labs.',
      url: wiki('Transistor'),
    },
  ],
  '12-24': [
    {
      year: 1968,
      text: 'Apollo 8 enters lunar orbit and William Anders photographs Earthrise above the Moon’s horizon.',
      url: wiki('Earthrise'),
    },
  ],
  '12-25': [
    {
      year: 2021,
      text: 'The James Webb Space Telescope launches from French Guiana to observe the earliest galaxies.',
      url: wiki('James_Webb_Space_Telescope'),
    },
    {
      year: 1990,
      text: 'Tim Berners-Lee completes the first successful test of the World Wide Web between client and server at CERN.',
      url: wiki('World_Wide_Web'),
    },
    {
      year: 1642,
      text: 'Isaac Newton is born in Woolsthorpe, England, on Christmas Day by the Julian calendar.',
      url: wiki('Isaac_Newton'),
    },
  ],
  '12-26': [
    {
      year: 1791,
      text: 'Charles Babbage, designer of the Difference Engine and Analytical Engine, is born in London.',
      url: wiki('Charles_Babbage'),
    },
  ],
  '12-27': [
    {
      year: 1831,
      text: 'Charles Darwin sets sail from Plymouth aboard HMS Beagle on the voyage that shapes evolutionary theory.',
      url: wiki('Second_voyage_of_HMS_Beagle'),
    },
    {
      year: 1571,
      text: 'Johannes Kepler, who uncovered the laws of planetary motion, is born in Weil der Stadt.',
      url: wiki('Johannes_Kepler'),
    },
  ],
  '12-28': [
    {
      year: 1903,
      text: 'John von Neumann, mathematician and architect of the stored-program computer, is born in Budapest.',
      url: wiki('John_von_Neumann'),
    },
    {
      year: 1895,
      text: 'The Lumière brothers hold the first commercial public cinema screening in Paris.',
      url: wiki('Auguste_and_Louis_Lumi%C3%A8re'),
    },
  ],
  '12-29': [
    {
      year: 1959,
      text: 'Richard Feynman delivers “There’s Plenty of Room at the Bottom”, envisioning atomic-scale engineering.',
      url: wiki('There%27s_Plenty_of_Room_at_the_Bottom'),
    },
  ],
  '12-30': [
    {
      year: 1924,
      text: 'Edwin Hubble announces the discovery of galaxies beyond the Milky Way.',
      url: wiki('Edwin_Hubble'),
    },
  ],
};

/** Built-in milestones for `date`, if curated. */
export function curatedFor(date: Date): HistoryEvent[] {
  return [...(curatedHistory[dayKey(date)] ?? [])].sort((a, b) => b.year - a.year);
}

/** The one of the day's milestones that this year is shown: another year has the next one. */
export function milestoneFor(date: Date): HistoryEvent[] {
  const milestones = curatedFor(date);
  return milestones.length ? [milestones[date.getFullYear() % milestones.length]] : [];
}
