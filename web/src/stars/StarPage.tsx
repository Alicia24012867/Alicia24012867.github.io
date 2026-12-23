import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import Icon from '../components/Icon';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { passDay, runTo, showHour, skyTime, useNow, useSkyMinute } from '../sky/clock';
import ClockTime, { twelve } from '../sky/ClockTime';
import { clockText, hoursOf, lightAt } from '../sky/hours';
import Moon from '../sky/Moon';
import { showerOf } from '../sky/showers';
import { planets } from './heavens';
import { whereabouts } from './place';
import { stars } from './starlight';
import {
  bestSeen,
  birthdayLine,
  birthdayStar,
  eveningsOf,
  heightAt,
  placeOf,
  tellOf,
  whereToLook,
  type Thing,
} from './told';
import { StarView } from './view';
import { writings } from './writings';
import './stars.css';

const hueOf = writings.map(({ hue }) => hue);
const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const ways = [
  'north',
  'north-east',
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
];
const day = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric' });

const hourText = (hours: number) => {
  const { time, half } = clockText(hours, twelve);
  return half ? `${time} ${half}` : time;
};
/** The time that is shown, now or within the next day, to the minute. */
function useShownDate() {
  const now = useNow();
  const minute = useSkyMinute();
  return useMemo(() => {
    const ahead = (minute / 60 - hoursOf(now) + 24) % 24;
    return new Date(now.getTime() + (ahead > 23.9 ? 0 : ahead) * 3_600_000);
  }, [now, minute]);
}
/** When to go out and look, to the nearest ten minutes. */
function whenToLook(wait: number, date: Date) {
  if (wait < 20) return 'Right now';
  const hours = (Math.round(hoursOf(date) * 6) / 6) % 24;
  const about = `at about ${hourText(hours)}`;
  if (hours < 3) return `Late tonight, ${about},`;
  return hours < 12 ? `Before dawn, ${about},` : `Tonight, ${about},`;
}

export default function StarPage() {
  const dome = useRef<HTMLDivElement>(null);
  const view = useRef<StarView>(undefined);
  const [place] = useState(() => whereabouts());
  const [chosen, setChosen] = useState<{ thing: Thing; lines?: string[] }>();
  const [lit, setLit] = useState<number>();
  const before = useRef<number>(undefined);
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');

  useLayoutEffect(() => {
    const made = new StarView(dome.current!, place, hueOf, (thing) => {
      setChosen(thing && { thing });
      setLit(undefined);
    });
    view.current = made;
    return () => {
      made.leave();
      showHour();
    };
  }, [place]);
  useLayoutEffect(() => view.current?.choose(chosen?.thing), [chosen]);
  useLayoutEffect(() => view.current?.light(lit), [lit]);

  return (
    <section className="star-sky" aria-labelledby="star-title">
      <div className="star-dome" ref={dome}>
        <canvas aria-hidden="true" />
        <canvas aria-hidden="true" />
        <i className="star-sun" data-at="sun" aria-hidden="true" />
        <span className="star-moon" data-at="moon" aria-hidden="true">
          <Moon />
        </span>
        <div className="star-words" data-quiet="">
          <p className="eyebrow">
            <span /> A LITTLE PERSONAL UNIVERSE
          </p>
          <h1 id="star-title">
            Look up<span>.</span>
          </h1>
          <p>
            The real stars over {place.city ?? 'your part of the world'} at this hour; by day the
            light only hides them. Pull the sky to look round, and press a star to hear its story.
          </p>
          <p className="star-aside">
            The blossom is on no other map: every petal is something written here.{' '}
            <a href="/observatory/">The observatory</a> charts them by subject.
          </p>
          <UpNow
            place={place}
            onChoose={(thing) => {
              setChosen({ thing });
              setLit(undefined);
              view.current?.lookAt(thing);
            }}
          />
        </div>
        <ul className="star-writings" aria-label="Flos Aliciae: everything written here">
          {writings.map(({ path, title, lang, locked, shelf }, i) => (
            <li key={path}>
              <a
                href={path}
                draggable={false}
                data-at={`petal:${i}`}
                onPointerEnter={({ pointerType }) => pointerType === 'mouse' && setLit(i)}
                onPointerLeave={({ pointerType }) => pointerType === 'mouse' && setLit(undefined)}
                onFocus={() => setLit(i)}
                onBlur={() => setLit(undefined)}
                // A finger's first tap tells what it is, and the next one opens it.
                onPointerDown={() => (before.current = lit)}
                onClick={(event) => {
                  if (before.current === i || matchMedia('(hover: hover)').matches) return;
                  event.preventDefault();
                  setLit(i);
                }}
              >
                <span className="visually-hidden">
                  {shelf}: <span lang={lang}>{title}</span>
                  {locked && ' (locked)'}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <Note chosen={chosen} lit={lit} onClose={() => setChosen(undefined)} />
        <div className="star-compass" role="group" aria-label="Look round">
          {compass.map((letters, i) => (
            <button
              key={letters}
              type="button"
              data-at={`to:${i * 45}`}
              className={letters.length > 1 ? 'is-between' : undefined}
              aria-label={`Look ${ways[i]}`}
              onClick={() => view.current?.lookTo(i * 45)}
            >
              {letters}
            </button>
          ))}
        </div>
        <Caption city={place.city} />
      </div>
      <div className="star-tools">
        <Hours calm={calm} />
        <Birthday
          onFind={(born) => {
            const { now } = skyTime();
            const found = birthdayStar(born, now, place, stars);
            if (!found) return;
            const thing: Thing = { kind: 'star', star: found.star };
            const { at, magnitude } = stars[found.star]!;
            const best = bestSeen(at, now, place)!;
            const then = new Date(now.getTime() + best.wait * 60_000);
            const up = heightAt(at, view.current!.date, place) > 18;
            const out =
              magnitude > 4
                ? 'It is a faint one, so find a dark place, and say hello.'
                : 'Go out and say hello.';
            const lines = [
              birthdayLine(found, born),
              best.dark
                ? `${whenToLook(best.wait, then)} it stands ${whereToLook(at, then, place)}. ${out}`
                : `At this time of the year it is up with the sun, and hidden in its light. Look for it on the evenings of ${eveningsOf(at, now, place)}.`,
            ];
            setChosen({ thing, lines });
            setLit(undefined);
            if (up) return view.current?.lookAt(thing);
            const { hours } = skyTime();
            const to = hoursOf(then);
            runTo((to - hours + 24) % 24, to);
            view.current?.lookAt(thing, then);
          }}
        />
      </div>
    </section>
  );
}

/** What stands under the chart on paper. */
function Caption({ city = 'your part of the world' }: { city?: string | undefined }) {
  const date = useShownDate();
  return (
    <p className="star-caption">
      The sky over {city}, {day.format(date)}, {hourText(hoursOf(date))}
    </p>
  );
}

/** What the visitor would see first if they went out, or if the sun let them. */
function UpNow({
  place,
  onChoose,
}: {
  place: ReturnType<typeof whereabouts>;
  onChoose: (thing: Thing) => void;
}) {
  const date = useShownDate();
  const up = useMemo(() => {
    const wanderers: Thing[] = [
      { kind: 'sun' },
      { kind: 'moon' },
      ...planets.map((planet) => ({ kind: 'planet', planet }) as const),
    ];
    const fixed = Array.from({ length: 24 }, (_, star): Thing => ({ kind: 'star', star }));
    const falling = showerOf(date);
    const shower: Thing[] = falling ? [{ kind: 'shower', shower: falling.shower }] : [];
    return [...shower, ...wanderers, ...fixed]
      .filter((thing) => heightAt(placeOf(thing, date, stars), date, place) > 9)
      .map((thing) => ({ thing, name: tellOf(thing, date).name }))
      .slice(0, 6);
  }, [date, place]);
  return (
    <p className="star-up" data-quiet="">
      <span>Up now</span>
      {up.map(({ thing, name }) => (
        <button key={name} type="button" onClick={() => onChoose(thing)}>
          {name}
        </button>
      ))}
    </p>
  );
}

/** What is told of a star, or of something written here, beside it in the sky. */
function Note({
  chosen,
  lit,
  onClose,
}: {
  chosen?: { thing: Thing; lines?: string[] } | undefined;
  lit?: number | undefined;
  onClose: () => void;
}) {
  const now = useNow();
  if (lit !== undefined) {
    const { title, lang, shelf, day: written, path, locked } = writings[lit]!;
    return (
      <div
        className="star-note is-written"
        data-at="note"
        role="status"
        // So that the petal keeps the focus, and the note stays.
        onMouseDown={(event) => event.preventDefault()}
      >
        <a href={path} lang={lang} tabIndex={-1}>
          {title}
        </a>
        <p className="star-facts">
          {shelf} · {day.format(written)}
          {locked && ' · locked'}
        </p>
      </div>
    );
  }
  if (!chosen) return null;
  const { name, chinese, facts, light, tale } = tellOf(chosen.thing, now);
  return (
    <div className="star-note" data-at="note" data-own="" role="status">
      <strong>
        {name} {chinese && <span lang="zh-CN">{chinese}</span>}
      </strong>
      <p className="star-facts">{facts}</p>
      {(chosen.lines ?? (light ? [light] : [])).map((line) => (
        <p key={line}>{line}</p>
      ))}
      {tale && <p className="star-tale">{tale}</p>}
      <button type="button" aria-label="Close" onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}

const dayHues = { dawn: '#f6b9c8', gold: '#ffcf87', dusk: '#b98fd8', night: '#24356f' };
/** The next day and night as a ribbon in the colours of the light. */
function ribbon(from: number) {
  const hues = Array.from({ length: 49 }, (_, i) => {
    const light = lightAt((from + i / 2) % 24);
    const [name, much] = Object.entries(light).sort((a, b) => b[1] - a[1])[0]!;
    const hue = dayHues[name as keyof typeof light];
    return `color-mix(in srgb, ${hue} ${Math.round(much * 100)}%, #8ec5f7)`;
  });
  return `linear-gradient(90deg, ${hues.join(', ')})`;
}

/** The hour that is shown, which can be any of the next day. */
function Hours({ calm }: { calm: boolean }) {
  const now = useNow();
  const minute = useSkyMinute();
  const ahead = Math.round((minute - hoursOf(now) * 60 + 1440) % 1440);
  const away = ahead > 6 && ahead < 1434;
  const running = 'dayPasses' in document.documentElement.dataset;
  const colours = useMemo(() => ({ '--day': ribbon(hoursOf(now)) }) as CSSProperties, [now]);
  return (
    <div className="star-hours">
      {!calm && (
        <button
          className="star-play"
          type="button"
          aria-label="Let the night go by"
          title="Let the night go by"
          disabled={running}
          onClick={() => passDay(18)}
        >
          <Icon name="play" />
        </button>
      )}
      <label>
        <ClockTime />
        <input
          type="range"
          min="0"
          max="1435"
          step="5"
          value={away ? ahead : 0}
          aria-label="Hour of the sky"
          aria-valuetext={hourText(minute / 60)}
          style={colours}
          onChange={(event) => {
            const wait = Number(event.target.value);
            showHour(wait ? (hoursOf(now) + wait / 60) % 24 : undefined);
          }}
        />
      </label>
      <button
        className="star-now"
        type="button"
        disabled={!away || running}
        onClick={() => {
          const { hours } = skyTime();
          const back = (hours - hoursOf(now) + 24) % 24;
          runTo(back > 12 ? 24 - back : -back);
        }}
      >
        {away ? 'Back to now' : 'Now'}
      </button>
    </div>
  );
}

/** Asks for a year of birth, which goes nowhere. */
function Birthday({ onFind }: { onFind: (born: number) => void }) {
  const [year, setYear] = useState('');
  const [wrong, setWrong] = useState('');
  const find = (event: FormEvent) => {
    event.preventDefault();
    const born = Number(year);
    const age = new Date().getFullYear() - born;
    if (!/^\d{4}$/.test(year) || age < 0 || age > 115)
      return setWrong('Four figures, such as 2004.');
    if (age < 4) return setWrong('No starlight in sight is that young yet.');
    setWrong('');
    onFind(born);
  };
  return (
    <form className="star-birthday" onSubmit={find} noValidate>
      <label htmlFor="star-year">Your birthday star</label>
      <input
        id="star-year"
        inputMode="numeric"
        autoComplete="off"
        maxLength={4}
        placeholder="Year of birth"
        value={year}
        aria-describedby="star-year-note"
        onChange={(event) => setYear(event.target.value.replace(/\D/g, ''))}
      />
      <button type="submit" aria-label="Find it">
        <Icon name="sparkles" />
      </button>
      <small id="star-year-note" role="status">
        {wrong || 'A star whose light set out when you did.'}
      </small>
    </form>
  );
}
