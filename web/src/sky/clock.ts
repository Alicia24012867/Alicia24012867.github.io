import { useSyncExternalStore } from 'react';
import { sky as settings } from '../config/sky';
import { loadPetals } from '../components/petals/useBlossoms';
import { hoursOf, skyAt, skyPeriod } from './hours';

/**
 * The visitor's clock, which every page follows from minute to minute. While a day goes by, the
 * hours of the sky run ahead of it for a few seconds, once round and back.
 */
const root = document.documentElement;
let now = new Date();
let hours = hoursOf(now);
/** The frame that moves a passing day on, while there is one. */
let running = 0;
let timer = 0;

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
  paint(skyAt(hours), element, by);
  return () => void painted.delete(element);
};
function paintAll() {
  const sky = skyAt(hours);
  for (const [element, by] of painted) paint(sky, element, by);
}

function look() {
  const before = now;
  now = new Date();
  if (!running) hours = hoursOf(now);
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

function follow(follower: () => void) {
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

/** The visitor's local time, new with each minute. */
export const useNow = () => useSyncExternalStore(follow, () => now);
/** The minute of the day in the sky, that of the clock. While a day goes by, every tenth is told. */
export const useSkyMinute = () =>
  useSyncExternalStore(follow, () =>
    running ? Math.floor(hours * 6) * 10 : Math.round(hours * 60),
  );

/** Lets a whole day go by in the sky, from this hour round to it again. */
export function passDay() {
  if (running || calm()) return;
  const from = hours;
  const began = performance.now();
  const step = (time: number) => {
    const part = Math.max(0, time - began) / (settings.dayLasts * 1000);
    if (part >= 1) {
      running = 0;
      delete root.dataset.dayPasses;
      return look();
    }
    running = requestAnimationFrame(step);
    // It starts and ends unhurried.
    const gone = part - (0.55 * Math.sin(part * 2 * Math.PI)) / (2 * Math.PI);
    hours = (from + gone * 24) % 24;
    paintAll();
    tell();
  };
  root.dataset.dayPasses = '';
  running = requestAnimationFrame(step);
  tell();
}
