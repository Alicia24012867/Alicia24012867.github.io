import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import Icon from '../components/Icon';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { hourAt, lookFrom, passDay, runTo, showHour } from '../sky/clock';
import { useNow, useSkyMinute } from '../sky/useSky';
import ClockTime, { twelve } from '../sky/ClockTime';
import { clockIn, clockText, hoursOf } from '../sky/hours';
import Moon from '../sky/Moon';
import { showerOf } from '../sky/showers';
import { lightOver, sunHeight, untilDark } from './daylight';
import { planets } from './heavens';
import {
  findPlace,
  keepPlace,
  keptPlace,
  london,
  newestPlace,
  placeName,
  type Lookout,
} from './place';
import { stars } from './starlight';
import { heightAt, placeOf, tellOf, type Thing } from './told';
import { StarView } from './view';
import './stars.css';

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

const hourText = (hours: number) => {
  const { time, half } = clockText(hours, twelve);
  return half ? `${time} ${half}` : time;
};
/** The time that is shown, by the clocks of the place: now, or within the next day. */
function useShown() {
  const now = useNow();
  const minute = useSkyMinute();
  return useMemo(() => {
    const ahead = Math.round((minute - hourAt(now) * 60 + 1440) % 1440);
    const away = ahead > 6 && ahead < 1434;
    return { now, ahead, away, date: away ? new Date(now.getTime() + ahead * 60_000) : now };
  }, [now, minute]);
}

export default function StarPage() {
  const dome = useRef<HTMLDivElement>(null);
  const view = useRef<StarView>(undefined);
  const [place, setPlace] = useState<Lookout>(() => keptPlace() ?? london);
  const [chosen, setChosen] = useState<Thing>();
  const goTo = (to: Lookout) => {
    setChosen(undefined);
    setPlace(to);
  };

  useLayoutEffect(() => {
    lookFrom({
      clock: place.zone ? clockIn(place.zone) : hoursOf,
      light: (date) => lightOver(date, place),
    });
    const made = new StarView(dome.current!, place, setChosen);
    view.current = made;
    return () => {
      made.leave();
      lookFrom();
    };
  }, [place]);
  useLayoutEffect(() => view.current?.choose(chosen), [chosen]);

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
          <h1 id="star-title">
            Look up<span>.</span>
          </h1>
          <Whose place={place}>
            Drag to look round, tap a star for its story, or visit{' '}
            <a href="/observatory/">the observatory</a>.
          </Whose>
          <UpNow
            place={place}
            onChoose={(thing) => {
              setChosen(thing);
              view.current?.lookAt(thing);
            }}
          />
        </div>
        {chosen && <Note thing={chosen} onClose={() => setChosen(undefined)} />}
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
        <Caption place={place} />
      </div>
      <div className="star-tools">
        <Hours place={place} />
        <Whereabouts place={place} onGo={goTo} />
      </div>
    </section>
  );
}

/** Whose sky it is, and what time it is there. */
function Whose({ place, children }: { place: Lookout; children: ReactNode }) {
  const now = useNow();
  return (
    <p>
      The sky over {place.city ? `${place.city}, ${hourText(hourAt(now))}` : placeName(place)}.{' '}
      {children}
    </p>
  );
}

/** What stands under the chart on paper. */
function Caption({ place }: { place: Lookout }) {
  const { date } = useShown();
  const day = date.toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: place.zone });
  return (
    <p className="star-caption">
      The sky over {placeName(place)}, {day}, {hourText(hourAt(date))}
    </p>
  );
}

/** What the visitor would see first if they went out: by day the sun and the moon only. */
function UpNow({ place, onChoose }: { place: Lookout; onChoose: (thing: Thing) => void }) {
  const { away, date } = useShown();
  const up = useMemo(() => {
    const seen: Thing[] = [{ kind: 'sun' }, { kind: 'moon' }];
    if (sunHeight(date, place) < -1) {
      const falling = showerOf(date);
      if (falling) seen.unshift({ kind: 'shower', shower: falling.shower });
      seen.push(...planets.map((planet) => ({ kind: 'planet', planet }) as const));
      for (let star = 0; star < 24; star++) seen.push({ kind: 'star', star });
    }
    return seen
      .filter((thing) => {
        const height = heightAt(placeOf(thing, date, stars), date, place);
        return height > (thing.kind === 'sun' ? -1 : 9);
      })
      .map((thing) => ({ thing, name: tellOf(thing, date).name }))
      .slice(0, 5);
  }, [date, place]);
  return (
    <p className="star-up" data-quiet="">
      <span>{away ? 'Up then' : 'Up now'}</span>
      {up.map(({ thing, name }) => (
        <button key={name} type="button" onClick={() => onChoose(thing)}>
          {name}
        </button>
      ))}
    </p>
  );
}

/** What is told of something, beside it in the sky. */
function Note({ thing, onClose }: { thing: Thing; onClose: () => void }) {
  const { name, chinese, facts, light, tale, more } = tellOf(thing, useNow());
  return (
    <div className="star-note" data-at="note" data-own="" role="status">
      <strong>
        {name} {chinese && <span lang="zh-CN">{chinese}</span>}
      </strong>
      <p className="star-facts">{facts}</p>
      {light && <p>{light}</p>}
      {tale && <p className="star-tale">{tale}</p>}
      {more && (
        <a
          className="star-more"
          href={more}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Read more about ${name} on Wikipedia`}
        >
          More <span aria-hidden="true">↗</span>
        </a>
      )}
      <button type="button" aria-label="Close" onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}

const dayHues = { dawn: '#f6b9c8', gold: '#ffcf87', dusk: '#b98fd8', night: '#24356f' };
/** The next day and night over a place, as a ribbon in the colours of its light. */
function ribbon(from: Date, place: Lookout) {
  const hues = Array.from({ length: 73 }, (_, i) => {
    const light = lightOver(new Date(from.getTime() + i * 1_200_000), place);
    const [name, much] = Object.entries(light).sort((a, b) => b[1] - a[1])[0]!;
    const hue = dayHues[name as keyof typeof light];
    return `color-mix(in srgb, ${hue} ${Math.round(much * 100)}%, #8ec5f7)`;
  });
  return `linear-gradient(90deg, ${hues.join(', ')})`;
}

/** The hour that is shown, which can be any of the next day. */
function Hours({ place }: { place: Lookout }) {
  const { now, ahead, away, date } = useShown();
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const running = 'dayPasses' in document.documentElement.dataset;
  const { dark, colours } = useMemo(
    () => ({
      dark: untilDark(now, place),
      colours: { '--day': ribbon(now, place) } as CSSProperties,
    }),
    [now, place],
  );
  return (
    <>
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
          aria-valuetext={hourText(hourAt(date))}
          style={colours}
          onChange={(event) => {
            const wait = Number(event.target.value);
            showHour(wait ? (hourAt(now) + wait / 60) % 24 : undefined);
          }}
        />
      </label>
      <button
        type="button"
        disabled={running || (!away && !dark)}
        onClick={() => {
          if (!away) return runTo(dark! / 60, (hourAt(now) + dark! / 60) % 24);
          runTo((ahead > 720 ? 1440 - ahead : -ahead) / 60);
        }}
      >
        {away ? 'Back to now' : dark ? 'Show tonight' : 'Now'}
      </button>
    </>
  );
}

/** Shows the visitor the sky over them, once their browser may say where that is. */
function Whereabouts({ place, onGo }: { place: Lookout; onGo: (to: Lookout) => void }) {
  const [state, setState] = useState<'finding' | 'refused' | 'lost'>();
  const own = place !== london;
  const go = useRef(onGo);
  useEffect(() => {
    go.current = onGo;
  });
  // Those who travel take their sky along.
  useEffect(() => {
    const kept = keptPlace();
    if (!kept) return;
    let left = false;
    newestPlace().then(
      (found) => {
        if (left || !found || placeName(found) === placeName(kept)) return;
        keepPlace(found);
        go.current(found);
      },
      () => {},
    );
    return () => void (left = true);
  }, []);

  const find = () => {
    setState('finding');
    findPlace().then(
      (found) => {
        setState(undefined);
        keepPlace(found);
        go.current(found);
      },
      ({ code }: GeolocationPositionError) => setState(code === 1 ? 'refused' : 'lost'),
    );
  };
  if (!('geolocation' in navigator)) return null;
  return (
    <button
      type="button"
      className="star-place"
      title={own ? undefined : 'It stays in this browser'}
      aria-live="polite"
      disabled={state === 'finding'}
      onClick={() => {
        if (!own) return find();
        keepPlace();
        onGo(london);
      }}
    >
      {own
        ? 'Show London'
        : state === 'finding'
          ? 'Finding you…'
          : state === 'refused'
            ? 'Location is blocked'
            : state === 'lost'
              ? 'Not found, try again'
              : 'Use my location'}
    </button>
  );
}
