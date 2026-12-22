import { rest, wake, type Layer } from '../sky/air';

/**
 * How the paper planes fly (Flight.tsx). Each has a way through the space it crosses, drawn from the
 * left edge to the right one, where 0 is the line between the two sections; the one that comes back is
 * turned round by its style. The reader's scrolling carries the plane along it, and it glides after.
 * The one that is lost has the sky of the missing page to itself, and flies there without them.
 */
export type Way = 'out' | 'back' | 'home' | 'lost';
type Spot = { x: number; y: number };

/** On phones and small tablets the spaces are lower, and the loops are smaller. */
const isSmall = (width: number) => width <= 800;

/** The way through a space this wide, down to `end` for the one that lands. */
function wayThrough(way: Way, width: number, end: Spot) {
  const at = (part: number) => (part * width).toFixed(1);
  const past = width + 70;
  const small = isSmall(width);
  if (way === 'back')
    return small
      ? `M-70-14C${at(0.2)}-32 ${at(0.4)} 26 ${at(0.62)} 14S${at(0.88)}-18 ${past}-6`
      : `M-70-26C${at(0.12)}-62 ${at(0.24)} 44 ${at(0.4)} 36S${at(0.61)}-46 ${at(0.74)}-26S${at(0.92)} 34 ${past} 14`;
  const loop = small
    ? 'c20-3 33-20 25-34c-7-12-26-9-28 4c-3 16 17 27 42 22'
    : 'c42-8 66-42 49-72c-12-22-51-18-57 8c-7 32 35 57 84 45';
  // Over the words, or above them on phones, round to where the girl in the picture looks.
  if (way === 'lost') {
    if (width <= 600)
      return `M-60 190C-10 160 20 230 70 227${loop}S${at(0.33)} 286 ${at(0.45)} 274`;
    return small
      ? `M-60 150C${at(0.06)} 84 ${at(0.24)} 142 ${at(0.34)} 140${loop}S${at(0.46)} 292 ${at(0.57)} 280`
      : `M-70 156C${at(0.07)} 96 ${at(0.22)} 92 ${at(0.3)} 146S${at(0.36)} 262 ${at(0.41)} 262${loop}c34-9 52 66 110 58`;
  }
  if (way === 'out')
    return small
      ? `M-70 30C${at(0.2)} 36 ${at(0.3)}-4 ${at(0.46)} 12${loop}S${at(0.86)}-26 ${past}-26`
      : `M-70 58C${at(0.1)} 86 ${at(0.2)} 6 ${at(0.34)} 12S${at(0.5)} 62 ${at(0.57)} 48${loop}S${at(0.9)}-40 ${past}-48`;
  // It comes out of the loop here, and has this far to go down on the letter.
  const far = end.x - (width * 0.2 + 76);
  return small
    ? `M-70-22C${at(0.08)}-40 ${at(0.18)} 7 ${at(0.34)} 4${loop}S${end.x - 60} ${end.y - 6} ${end.x} ${end.y}`
    : `M-70-20C${at(0.05)}-54 ${at(0.13)} 14 ${at(0.2)}-2${loop}S${end.x - Math.min(190, far * 0.62)} ${end.y - 18} ${end.x} ${end.y}`;
}

/** Where on the screen the space is, in parts of its height, as a plane sets out and as it arrives. */
const sets = 0.94;
const arrives = { out: 0.2, back: 0.2, home: 0.4 };
/** Seconds the lost one takes, and waits before it sets out. */
const wanders = 7;
const waits = 1.4;
/** How long a stroke of the way behind it is, how far on the next one begins, and how far behind it
 * the last one ends. */
const stroke = 4;
const apart = 12;
const behind = 28;
/** Seconds it bobs on the air once it is there, ever less. */
const bobs = 16;

const limit = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));
const pageTop = (element: HTMLElement | null): number =>
  element ? element.offsetTop + pageTop(element.offsetParent as HTMLElement | null) : 0;

/** Lets a plane fly until the returned call; a `calm` one hangs in the air where it is. */
export function fly(flight: HTMLElement, way: Way, calm: boolean) {
  const trail = flight.querySelector('path')!;
  const fades = flight.querySelector('linearGradient')!;
  const plane = flight.querySelector<HTMLElement>('.paper-plane')!;
  const letter = way === 'home' ? document.querySelector<HTMLElement>('.contact-card') : null;
  // How far down in its air the line between the two sections is (flight.css).
  const over = parseFloat(getComputedStyle(flight).getPropertyValue('--over'));
  let long = 0;
  // How far along its way it is, from 0 to 1, how fast it goes, and which way it looks.
  let part = 0;
  let speed = 0;
  let looks = 1;
  let strokes = -1;
  // How long it has hung still, how much it bobs, and where that has it.
  let still = 0;
  let sways = 0;
  let bob = 0;
  let gone = -waits;
  let inSight = false;
  const wanted = () => {
    if (way === 'lost') return limit(gone / wanders, 0, 1);
    const { innerHeight, scrollY } = window;
    const place = (flight.getBoundingClientRect().top + over) / innerHeight;
    // A very tall screen shows the end of the page before that: then it arrives there.
    const left = document.documentElement.scrollHeight - innerHeight - scrollY;
    const last = limit(place - left / innerHeight, arrives[way], sets - 0.1);
    return limit((sets - place) / (sets - last), 0, 1);
  };
  const place = () => {
    const along = part * long;
    const here = trail.getPointAtLength(along);
    const before = trail.getPointAtLength(Math.max(0, along - 5));
    const after = trail.getPointAtLength(Math.min(long, along + 5));
    const heads = Math.atan2(after.y - before.y, after.x - before.x);
    plane.style.transform = `translate(${here.x.toFixed(1)}px, ${(here.y + bob).toFixed(1)}px) rotate(${heads.toFixed(3)}rad) scaleX(${looks.toFixed(3)})`;
    const drawn = Math.max(1, Math.floor((along - behind) / apart));
    if (drawn === strokes) return;
    strokes = drawn;
    // The last stroke has nothing after it.
    const dashes = `${stroke} ${apart - stroke} `.repeat(drawn - 1);
    trail.style.strokeDasharray = `${dashes}${stroke} ${Math.ceil(long)}`;
  };
  const layer: Layer = (dt, time) => {
    if (!long) return false;
    gone += dt;
    const gap = wanted() - part;
    // It glides after the page, and comes to rest without swinging past.
    speed = limit(speed + (gap * 26 - speed * 10.2) * dt, -0.8, 0.8);
    part = limit(part + speed * dt, 0, 1);
    // It turns round when the reader does.
    const ahead = speed < -0.012 ? -1 : speed > 0.012 ? 1 : Math.sign(looks);
    looks += (ahead - looks) * (1 - Math.exp(-dt / 0.09));
    const flies =
      Math.abs(gap) > 4e-4 || Math.abs(speed) > 3e-3 || (way === 'lost' && gone < wanders);
    still = flies ? 0 : still + dt;
    sways += ((flies ? 0 : Math.exp(-still / 5)) - sways) * (1 - Math.exp(-dt / 0.5));
    bob = Math.sin(time * 2) * 3 * sways;
    place();
    // It is there: the letter is postmarked (home.css).
    if (part > 0.985 && letter?.dataset.mark) letter.dataset.mark = 'falls';
    return flies || (inSight && still < bobs);
  };

  const measure = new ResizeObserver(() => {
    const width = flight.clientWidth;
    if (!width) return;
    const end = { x: width, y: 0 };
    if (letter) {
      const small = isSmall(width);
      end.x = letter.offsetLeft + letter.offsetWidth * (small ? 1 : 0.535) - (small ? 46 : 0);
      end.y = pageTop(letter) - pageTop(flight) - over + (small ? 42 : 88);
    }
    trail.setAttribute('d', wayThrough(way, width, end));
    long = trail.getTotalLength();
    fades.setAttribute('x2', String(Math.round(end.x)));
    strokes = -1;
    part = calm ? (letter || way === 'lost' ? 1 : 0.7) : wanted();
    place();
    flight.dataset.flies = '';
    if (inSight) wake(layer);
  });
  measure.observe(flight);
  if (calm) return () => measure.disconnect();
  // The mark waits for the plane where the reader has yet to see the letter.
  if (letter?.dataset.arrive === 'waiting') letter.dataset.mark = 'waits';

  const onScroll = () => {
    if (inSight) wake(layer);
  };
  const watch = new IntersectionObserver(
    ([entry]) => {
      inSight = entry.isIntersecting;
      if (!inSight) return;
      // However the page got here, the reader meets it where it would be, or on its way there: it
      // never has to go back first.
      const there = wanted();
      const isPassed = entry.boundingClientRect.top + over < window.innerHeight / 2;
      part = isPassed ? there : Math.min(part, there);
      [speed, looks] = [0, 1];
      wake(layer);
    },
    { rootMargin: '60px 0px' },
  );
  watch.observe(flight);
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    rest(layer);
    measure.disconnect();
    watch.disconnect();
    window.removeEventListener('scroll', onScroll);
    delete letter?.dataset.mark;
  };
}
