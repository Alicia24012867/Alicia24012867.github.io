import { sky as settings } from '../config/sky';
import { loadPetals } from '../components/petals/click';
import { hoursOf, skyAt, skyPeriod, type lightAt } from './hours';

/**
 * The visitor's clock, which every page follows from minute to minute. While a day goes by, the
 * hours of the sky run ahead of it for a few seconds, once round and back.
 */
const root = document.documentElement;
let now = new Date();
let hours = hoursOf(now);
/** The hour that is looked at in place of this one, as the page of the stars does. */
let looked: number | undefined;
/** A place whose sky is looked at in place of the one of stories over the visitor: what clocks
 * show there at a time, and the light that it has then. */
interface Elsewhere {
  clock(date: Date): number;
  light(date: Date): ReturnType<typeof lightAt>;
}
let elsewhere: Elsewhere | undefined;
/** The frame that moves the hours on, while they run. */
let running = 0;
let timer = 0;

/** The hour that clocks have come to where the sky is looked at. */
export const hourAt = (date: Date) => (elsewhere ? elsewhere.clock(date) : hoursOf(date));
/** The sky as it is painted at the hour that is shown. */
function skyNow() {
  const sky = skyAt(hours);
  if (!elsewhere) return sky;
  const ahead = (hours - hourAt(now) + 24) % 24;
  return { ...sky, ...elsewhere.light(new Date(now.getTime() + ahead * 3_600_000)) };
}

const followers = new Set<() => void>();
const tell = () => {
  for (const follower of followers) follower();
};

/** The custom properties that something is painted by, and the number of the sky in each. */
type Paint = Record<`--${string}`, keyof ReturnType<typeof skyAt>>;
/** All that is painted by the hour. */
const painted = new Map<HTMLElement, Paint>();
function paint(sky: ReturnType<typeof skyAt>, element: HTMLElement, by: Paint) {
  for (const [property, number] of Object.entries(by))
    element.style.setProperty(property, sky[number].toFixed(4));
  // What gives no light is left out (sky.css).
  if (by['--light']) element.toggleAttribute('data-unlit', !sky[by['--light']]);
}
/**
 * A ref for what is painted by the hour: its element has these properties from here on, written
 * past React, which a passing day would have render sixty times a second.
 */
export const byHour = (by: Paint) => (element: HTMLElement | null) => {
  if (!element) return;
  painted.set(element, by);
  paint(skyNow(), element, by);
  return () => void painted.delete(element);
};
function paintAll() {
  const sky = skyNow();
  for (const [element, by] of painted) paint(sky, element, by);
}

function look() {
  const before = now;
  now = new Date();
  if (!running) hours = looked ?? hourAt(now);
  // For styles and petals that keep to a part of the day.
  root.dataset.sky = skyPeriod(now);
  window.clearTimeout(timer);
  // Again as soon as the next minute has begun.
  timer = window.setTimeout(look, 60_010 - (now.getTime() % 60_000));
  paintAll();
  tell();
  // Only for those who were there as the hour came.
  if (now.getMinutes() === 0 && before.getMinutes() === 59 && !document.hidden)
    if (now.getTime() - before.getTime() < 70_000) strikeHour(now.getHours() % 12 || 12);
}
/** Whether the visitor would rather have the sky still. */
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Strikes an hour on the clock the visitor sees, with as many petals. */
function strikeHour(hour: number) {
  if (!settings.strikes || calm()) return;
  const clock = [...document.querySelectorAll('.sky-dial')].find((each) => {
    const { top, bottom, width } = each.getBoundingClientRect();
    const seen = width > 0 && bottom > 0 && top < window.innerHeight;
    return seen && getComputedStyle(each).visibility !== 'hidden';
  });
  // Without the petals' code, offline for one, the hour is silent.
  if (clock)
    loadPetals().then(
      ({ strike }) => strike(clock, hour),
      () => {},
    );
}
// A page that was hidden, asleep or opened ahead of time is late: it looks when it is seen.
const onSight = () => {
  if (!document.hidden) look();
};

/** Tells a follower of each new minute, and of each frame in which the hours run. */
export function follow(follower: () => void) {
  followers.add(follower);
  if (followers.size === 1) {
    look();
    document.addEventListener('visibilitychange', onSight);
    window.addEventListener('pageshow', onSight);
  }
  return () => {
    followers.delete(follower);
    if (followers.size) return;
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onSight);
    window.removeEventListener('pageshow', onSight);
  };
}

const hourBindings: Record<string, Paint> = {
  dawn: { '--light': 'dawn' },
  gold: { '--light': 'gold' },
  dusk: { '--light': 'dusk' },
  night: { '--light': 'night' },
  sun: { '--way': 'sunWay', '--height': 'sunHeight' },
  moon: { '--way': 'moonWay', '--height': 'moonHeight' },
  'dial-sun': { '--way': 'sunWay' },
  'dial-moon': { '--way': 'moonWay' },
};

/** Keeps every `[data-hour]` element in `scope` painted by the hour until the returned call. */
export function watchHours(scope: ParentNode = document) {
  const stops: (() => void)[] = [];
  for (const element of scope.querySelectorAll<HTMLElement>('[data-hour]')) {
    const by = hourBindings[element.dataset.hour!];
    if (by) {
      const stop = byHour(by)(element);
      if (stop) stops.push(stop);
    }
  }
  stops.push(follow(() => {}));
  return () => {
    for (const stop of stops) stop();
  };
}

/** The time that the sky was last looked at, and the hour that it shows. */
export const skyTime = () => ({ now, hours });
/** The minute of the day in the sky, that of the clock. While a day goes by, every tenth is told. */
export const skyMinute = () => (running ? Math.floor(hours * 6) * 10 : Math.round(hours * 60));

/** Runs the hours on by so many, or back. They start and end unhurried. */
function run(by: number, seconds: number) {
  const from = hours;
  const began = performance.now();
  const step = (time: number) => {
    const part = Math.max(0, time - began) / (seconds * 1000);
    if (part >= 1) {
      running = 0;
      delete root.dataset.dayPasses;
      return look();
    }
    running = requestAnimationFrame(step);
    const gone = part - (0.55 * Math.sin(part * 2 * Math.PI)) / (2 * Math.PI);
    hours = (from + gone * by + 24) % 24;
    paintAll();
    tell();
  };
  cancelAnimationFrame(running);
  root.dataset.dayPasses = '';
  running = requestAnimationFrame(step);
  tell();
}
/** Lets a whole day go by in the sky, from this hour round to it again. */
export function passDay(seconds = settings.dayLasts) {
  if (!running && !calm()) run(24, seconds);
}
/** Shows the sky as it is at another hour, and keeps it there; or at this one again. */
export function showHour(hour?: number) {
  cancelAnimationFrame(running);
  running = 0;
  delete root.dataset.dayPasses;
  looked = hour;
  look();
}
/** Goes by the clocks and the light of another place, or by those of the visitor again. */
export function lookFrom(place?: Elsewhere) {
  elsewhere = place;
  showHour();
}
/** Lets the hours run by so many to one that is kept, or back to this one. */
export function runTo(by: number, hour?: number) {
  if (calm() || Math.abs(by) < 0.02) return showHour(hour);
  looked = hour;
  run(by, 1.6 + Math.abs(by) * 0.11);
}
