import { rest, wake } from '../sky/air';
import { follow, skyTime } from '../sky/clock';
import { hoursOf } from '../sky/hours';
import { growBranch, type Petal } from './branch';
import { StarChart } from './chart';
import { bearingOf, heightOf, overhead, stepTowards, turned, type Place } from './heavens';
import { Meteors } from './meteors';
import { stars } from './starlight';
import { placeOf, starDay, type Thing } from './told';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/**
 * The view over the sea into the sky: which way the visitor looks, at what hour, and what they
 * point at. React draws what stands in the sky as elements (the sun, the moon, the links, the
 * compass, the note beside a star), each with its `data-at`; they are put in their places from
 * here, past it, as often as the sky moves.
 */
export class StarView {
  private readonly chart: StarChart;
  private readonly glints: HTMLCanvasElement;
  private readonly meteors = new Meteors();
  private readonly undo: (() => void)[] = [];
  private frame = 0;
  private last = 0;
  /** Which way the middle of the view looks: at first to where most of the sky goes by. */
  private bearing = 180;
  /** How far up the sky is in sight, once the visitor has seen to that. */
  private top?: number | undefined;
  /** A turn to another bearing that is under way, and to more or less of the sky. */
  private turn?:
    | { from: number; by: number; top: number; down: number; began: number; lasts: number }
    | undefined;
  /** How fast the sky goes on turning after a pull, in degrees a second. */
  private drift = 0;
  private held?:
    | { id: number; x: number; y: number; from: number; top: number; at: number; pulled: boolean }
    | undefined;
  /** Whether the last press pulled the sky along. */
  private pulled = false;
  /** Whether the visitor has looked round yet: until then the blossoms keep to their place. */
  private moved = false;
  private blossoms: ReturnType<typeof growBranch> = [];
  private petals: Petal[] = [];
  private quiet: DOMRect[] = [];
  /** Where the note stands, if there is one. */
  private note?: DOMRect | undefined;
  private chosen?: Thing | undefined;
  private near?: Thing | undefined;
  private lit?: number | undefined;
  private passing = false;
  private paper = false;
  private seen = false;

  constructor(
    private readonly dome: HTMLElement,
    private readonly place: Place,
    /** The colour of each document's petal. */
    private readonly hueOf: readonly number[],
    private readonly onChoose: (thing?: Thing) => void,
  ) {
    const [sky, glints] = dome.querySelectorAll('canvas');
    this.glints = glints!;
    this.chart = new StarChart(sky!, glints!);

    const sizes = new ResizeObserver(() => this.measure());
    sizes.observe(dome);
    // At once, so that the new colours are there when the page changes its theme.
    const theme = new MutationObserver(() => this.draw());
    theme.observe(root, { attributeFilter: ['data-theme'] });
    const sight = new IntersectionObserver((entries) => {
      this.seen = entries[entries.length - 1]!.isIntersecting;
      this.sparkle();
    });
    sight.observe(dome);
    const here = new AbortController();
    const { signal } = here;
    void document.fonts.ready.then(() => signal.aborted || this.measure());
    dome.addEventListener('pointerdown', this.onDown, { signal });
    dome.addEventListener('pointermove', this.onMove, { signal });
    dome.addEventListener('pointerup', this.onUp, { signal });
    dome.addEventListener('pointercancel', () => this.letGo(), { signal });
    dome.addEventListener('pointerleave', () => this.point(), { signal });
    dome.addEventListener('keydown', this.onKey, { signal });
    for (const [type, paper] of [
      ['beforeprint', true],
      ['afterprint', false],
    ] as const)
      window.addEventListener(
        type,
        () => {
          this.paper = paper;
          this.draw();
        },
        { signal },
      );
    // A pull that began on a link does not open it.
    dome.addEventListener('click', this.onClick, { signal, capture: true });
    this.undo.push(
      () => here.abort(),
      follow(this.onHours),
      () => sizes.disconnect(),
      () => theme.disconnect(),
      () => sight.disconnect(),
      () => rest(this.twinkle),
      () => cancelAnimationFrame(this.frame),
    );
  }
  leave() {
    for (const undo of this.undo) undo();
  }

  /** The time that is shown, from now to as long after it as the heavens take to turn once. */
  get date() {
    const { now, hours } = skyTime();
    const ahead = (hours - hoursOf(now) + 24) % 24;
    return new Date(now.getTime() + (ahead > 23.995 ? 0 : ahead) * (starDay / 24) * 60_000);
  }

  /** Draws the sky anew with the next frame. */
  stir() {
    this.frame ||= requestAnimationFrame(this.draw);
  }
  choose(thing?: Thing) {
    this.chosen = thing;
    this.near = undefined;
    if (thing?.kind === 'shower') this.meteors.hurry();
    this.stir();
  }
  light(document?: number) {
    this.lit = document;
    this.stir();
  }
  /** Turns the view to a bearing, beside the words, and to as much of the sky as usual. */
  lookTo(bearing: number, top = this.usual) {
    this.turnTo(bearing - this.aside(top), top);
  }
  /** Turns the middle of the view to a bearing, the shorter way round. */
  private turnTo(bearing: number, top: number) {
    const by = ((((bearing - this.bearing) % 360) + 540) % 360) - 180;
    this.roam();
    this.drift = 0;
    this.turn = {
      from: this.bearing,
      by,
      top: this.top ?? this.usual,
      down: top - (this.top ?? this.usual),
      began: performance.now(),
      lasts: calm() ? 1 : 700 + Math.abs(by) * 8,
    };
    this.stir();
  }
  /** Turns the view to something, where it stands at a time. */
  lookAt(thing: Thing, date = this.date) {
    const ground = turned(overhead(date, this.place), placeOf(thing, date, stars));
    // What stands high comes down to two thirds of the way up.
    const high = Math.tan((heightOf(ground) * Math.PI) / 360) / 0.66;
    const top = Math.max(this.usual, (Math.atan(high) * 360) / Math.PI);
    this.lookTo(bearingOf(ground), top);
  }
  /** Three quarters of the way up to the top of the sky, and more where the view is narrow. */
  private get usual() {
    return this.dome.clientWidth < 800 ? 82 : 75;
  }
  /** How far the middle of the view is from the middle of the sky beside the words, in degrees. */
  private aside(top = this.usual) {
    const width = this.dome.clientWidth;
    return width > 800 ? width * 0.13 * this.chart.degreesPerPixel(top) : 0;
  }

  /** Which way the view looks at first: where most of the sky goes by, and beside the words, with
   * the brightest of it between them and the blossoms. */
  private opening() {
    const most = this.place.north < 0 ? 0 : 180;
    if (!this.aside()) return most;
    const over = overhead(this.date, this.place);
    const bright = stars
      .slice(0, 60)
      .map(({ at, magnitude }) => ({ ground: turned(over, at), light: 2.6 - magnitude }))
      .filter(({ ground }) => ground[2] > 0.2 && ground[2] < 0.88)
      .map(({ ground, light }) => ({ light, way: bearingOf(ground) }));
    const lightOf = (bearing: number) =>
      bright.reduce((sum, { light, way }) => {
        const off = ((((way - bearing) % 360) + 540) % 360) - 180;
        return sum + light * Math.exp(-((off / 20) ** 2));
      }, 0);
    return Array.from({ length: 29 }, (_, i) => most + (i - 14) * 5).reduce((a, b) =>
      lightOf(b) > lightOf(a) ? b : a,
    );
  }
  /** From when the visitor looks round, the words on a phone make room for the sky. */
  private roam() {
    if (this.moved) return;
    this.moved = true;
    this.dome.toggleAttribute('data-roamed', true);
    this.findWords();
  }
  /** Finds where words stand over the sky. */
  private findWords() {
    const box = this.dome.getBoundingClientRect();
    const gone = this.moved && box.width <= 800;
    this.quiet = [...this.dome.querySelectorAll('[data-quiet]')]
      .filter((words) => !gone || !words.matches('.star-words'))
      .map((words) => {
        const { x, y, width, height } = words.getBoundingClientRect();
        return new DOMRect(x - box.x, y - box.y, width, height);
      });
  }
  private measure() {
    if (!this.moved) this.top = undefined;
    const box = this.dome.getBoundingClientRect();
    if (!box.width) return;
    this.chart.resize(box.width, box.height);
    if (!this.moved) this.bearing = this.opening();
    this.findWords();
    if (!this.moved) {
      // The blossoms open where there is room for them, and go with the sky from there.
      this.chart.show(this.scene());
      const wide = box.width > 800;
      const at = this.chart.aim(
        box.width * (wide ? 0.74 : 0.56),
        box.height * (wide ? 0.44 : 0.62),
      );
      this.blossoms = growBranch(this.hueOf.length, {
        ...at,
        over: overhead(this.date, this.place),
        size: wide ? 1 : 1.2,
      });
      this.petals = this.blossoms
        .flatMap(({ petals }) => petals)
        .filter((petal) => petal.document !== undefined);
    }
    this.draw();
  }
  private scene() {
    return {
      date: this.date,
      place: this.place,
      bearing: this.bearing,
      top: this.top ?? this.usual,
      // On paper it is always in ink.
      night: root.dataset.theme === 'night' && !this.paper,
      paper: this.paper,
      blossoms: this.blossoms,
      hueOf: this.hueOf,
      lit: this.lit,
      chosen: this.chosen,
      near: this.near,
      quiet: this.paper ? [] : this.quiet,
    };
  }

  private readonly draw = (time = performance.now()) => {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    const dt = Math.min(50, time - this.last) / 1000;
    this.last = time;
    let moving = false;
    if (this.turn) {
      const { from, by, top, down, began, lasts } = this.turn;
      const part = Math.min(1, Math.max(0, time - began) / lasts);
      const gone = 1 - (1 - part) ** 3;
      this.bearing = from + by * gone;
      this.top = top + down * gone;
      if (part < 1) moving = true;
      else this.turn = undefined;
    } else if (this.drift && !this.held) {
      this.bearing += this.drift * dt;
      this.drift *= Math.exp(-dt / 0.34);
      if (Math.abs(this.drift) > 0.6) moving = true;
      else this.drift = 0;
    }
    this.chart.show(this.scene());
    if (this.passing) this.chart.trail();
    else if (!this.twinkling) this.chart.wipe();
    this.arrange();
    if (moving) this.stir();
  };

  /** Puts all that stands in the sky as an element in its place. */
  private arrange() {
    const width = this.dome.clientWidth;
    const height = this.dome.clientHeight;
    this.note = undefined;
    for (const element of this.dome.querySelectorAll<HTMLElement>('[data-at]')) {
      const [kind, which] = element.dataset.at!.split(':');
      const petal = kind === 'petal' ? this.petals[Number(which)] : undefined;
      const spot =
        kind === 'to'
          ? this.chart.foot(Number(which))
          : petal
            ? this.chart.spot(petal.middle)
            : kind === 'sun' || kind === 'moon'
              ? this.chart.spotOf({ kind })
              : this.noted();
      const shown =
        !!spot && spot.x > -20 && spot.x < width + 20 && (kind === 'to' || spot.up > -0.02);
      element.toggleAttribute('data-away', !shown);
      if (!shown) continue;
      if (kind === 'note') this.putBeside(element, spot, width, height);
      else element.style.translate = `${spot.x.toFixed(1)}px ${spot.y.toFixed(1)}px`;
      if (kind === 'moon') element.style.rotate = `${this.moonTilt()}deg`;
      if (kind === 'moon' || kind === 'sun')
        element.style.opacity = `${0.08 + 0.92 * this.chart.open(spot.x, spot.y)}`;
    }
  }
  /** What the note is about. */
  private noted() {
    if (this.lit !== undefined) {
      const petal = this.petals[this.lit];
      return petal && this.chart.spot(petal.tip);
    }
    return this.chosen && this.chart.spotOf(this.chosen);
  }
  /** The note stands beside what it tells of, where there is room, or else under or over it. */
  private putBeside(
    note: HTMLElement,
    { x, y }: { x: number; y: number },
    width: number,
    height: number,
  ) {
    const [wide, tall] = [note.offsetWidth, note.offsetHeight];
    const gap = 30;
    const right = x + gap + wide < width - 12;
    const left = !right && x - gap - wide > 12;
    const top = 74;
    let place = [right ? x + gap : x - gap - wide, y - tall / 2];
    if (!right && !left) {
      const under = y + gap + tall < height - 26 || y - gap - tall < top;
      place = [x - wide / 2, under ? y + gap : y - gap - tall];
    }
    const across = Math.min(width - wide - 12, Math.max(12, place[0]!));
    const down = Math.min(height - tall - 26, Math.max(top, place[1]!));
    note.style.translate = `${across.toFixed(1)}px ${down.toFixed(1)}px`;
    this.note = new DOMRect(across, down, wide, tall);
  }
  /** How the moon leans: its lit side is turned to the sun. */
  private moonTilt() {
    const { date } = this;
    const [moon, sun] = [
      placeOf({ kind: 'moon' }, date, stars),
      placeOf({ kind: 'sun' }, date, stars),
    ];
    const here = this.chart.spot(moon);
    const there = this.chart.spot(stepTowards(moon, sun));
    if (!here || !there) return 0;
    // It is drawn lit from the right as it grows, and from the left as it wanes.
    const growing = moon[0] * sun[1] - moon[1] * sun[0] < 0;
    const angle = (Math.atan2(there.y - here.y, there.x - here.x) * 180) / Math.PI;
    return Math.round(growing ? angle : angle + 180);
  }

  private readonly onHours = () => {
    const passing = 'dayPasses' in root.dataset;
    if (passing !== this.passing) {
      this.passing = passing;
      this.glints.getAnimations().forEach((fading) => fading.cancel());
      if (passing) this.chart.wipe();
      else {
        // The trails pale, and then the stars twinkle again.
        const pale = this.glints.animate([{ opacity: 1 }, { opacity: 0 }], 1100);
        pale.onfinish = () => {
          this.chart.wipe();
          this.sparkle();
        };
      }
      this.sparkle();
    }
    this.stir();
  };
  private get twinkling() {
    return this.seen && !this.passing && !calm();
  }
  private sparkle() {
    if (this.twinkling && !this.glints.getAnimations().length) wake(this.twinkle);
    else rest(this.twinkle);
  }
  private readonly twinkle = (dt: number, time: number) => {
    this.chart.twinkle(time);
    this.meteors.fall(dt, this.date, this.chart, this.note, this.chosen?.kind === 'shower');
    return true;
  };

  /** Whether an event belongs to something that stands in the sky with a press of its own. */
  private taken(event: Event, own = 'a, button, [data-own]') {
    return event.target instanceof Element && !!event.target.closest(own);
  }
  private readonly onDown = (event: PointerEvent) => {
    this.pulled = false;
    if (event.button || this.taken(event, 'button, [data-own]')) return;
    this.turn = undefined;
    this.drift = 0;
    this.held = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      from: this.bearing,
      top: this.top ?? this.usual,
      at: event.timeStamp,
      pulled: false,
    };
  };
  private readonly onMove = (event: PointerEvent) => {
    const { held } = this;
    if (!held) {
      if (event.pointerType === 'mouse' && !this.taken(event)) this.point(event);
      return;
    }
    if (event.pointerId !== held.id) return;
    const by = held.x - event.clientX;
    // A finger that goes up or down moves the page.
    const down = event.pointerType === 'touch' ? 0 : event.clientY - held.y;
    if (!held.pulled) {
      if (Math.max(Math.abs(by), Math.abs(down)) < 6) return;
      held.pulled = this.pulled = true;
      this.roam();
      this.dome.setPointerCapture(held.id);
      this.dome.toggleAttribute('data-held', true);
    }
    const bearing = held.from + by * this.chart.degreesPerPixel(held.top);
    const dt = Math.max(8, event.timeStamp - held.at) / 1000;
    this.drift += ((bearing - this.bearing) / dt - this.drift) * 0.4;
    held.at = event.timeStamp;
    this.bearing = bearing;
    // Pulled down, the sky shows more of what is overhead.
    const over = this.dome.getBoundingClientRect().bottom - held.y;
    if (over > 90) {
      const high = Math.tan((held.top * Math.PI) / 360) / Math.max(0.2, 1 - down / over);
      this.top = Math.min(122, Math.max(48, (Math.atan(high) * 360) / Math.PI));
    }
    this.stir();
  };
  private readonly onUp = (event: PointerEvent) => {
    const { held } = this;
    this.letGo();
    if (!held) return;
    if (held.pulled) {
      // It goes on for a while, unless it was held still before it was let go.
      if (event.timeStamp - held.at > 80 || calm()) this.drift = 0;
      return this.stir();
    }
    if (this.taken(event)) return;
    const { x, y } = this.dome.getBoundingClientRect();
    const within = event.pointerType === 'mouse' ? 20 : 30;
    this.onChoose(this.chart.nearest(event.clientX - x, event.clientY - y, within));
  };
  private letGo() {
    this.held = undefined;
    this.dome.toggleAttribute('data-held', false);
  }
  private readonly onClick = (event: Event) => {
    if (!this.pulled) return;
    this.pulled = false;
    event.preventDefault();
    event.stopPropagation();
  };
  /** What the pointer is at gives its name, and the constellation there is brought out. */
  private point(event?: PointerEvent) {
    const box = this.dome.getBoundingClientRect();
    const [x, y] = event ? [event.clientX - box.x, event.clientY - box.y] : [-999, -999];
    const near = event && this.chart.nearest(x, y, 16);
    const another = this.chart.bringOut(x, y);
    const same = JSON.stringify(near) === JSON.stringify(this.near);
    this.near = near;
    this.dome.toggleAttribute('data-near', !!near);
    if (another || !same) this.stir();
  }
  private readonly onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') this.onChoose();
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!way) return;
    event.preventDefault();
    this.turnTo((this.turn ? this.turn.from + this.turn.by : this.bearing) + way * 30, this.usual);
  };
}
