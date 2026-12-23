import { music } from '../components/music/music';

/**
 * The sounds of the pages, made in the browser as they are heard: the wind chime, the sea in a
 * shell, a stone on the water. None begins by itself, and what makes them comes with the first.
 */
let context: AudioContext | undefined;
let making: Promise<typeof import('./tones')> | undefined;
let resting = 0;

/** Safari lets sound begin only inside the press that asks for it, so the way out is opened at
 * once, and what there is to hear follows. */
function sound<Result>(
  make: (tones: typeof import('./tones'), context: AudioContext) => Result,
): Promise<Result | undefined> {
  if (!('AudioContext' in window)) return Promise.resolve(undefined);
  const way = (context ??= new AudioContext());
  if (way.state !== 'running') way.resume().catch(() => {});
  making ??= import('./tones');
  return making.then(
    (tones) => make(tones, way),
    () => (making = undefined),
  );
}
/** Once all is quiet, the way out is closed until the next sound. */
function restSoon() {
  clearTimeout(resting);
  resting = window.setTimeout(() => {
    if (!sea.get()) context?.suspend().catch(() => {});
  }, 6000);
}

/** The glass bell of the wind chime, as often as it strikes while the chime swings. */
export function ringChime() {
  void sound((tones, way) => tones.ringChime(way));
  restSoon();
}
/** A stone touches the water: heard only by someone who listens to the sea. */
export function plip(hop: number, side: number) {
  if (sea.get()) void sound((tones, way) => tones.plip(way, hop, side));
}
/** A firework opens far out: heard, like the stones, only with the shell at the ear. */
export function boom(side: number) {
  if (sea.get()) void sound((tones, way) => tones.boom(way, side));
}

let on = false;
let playing: Promise<import('./tones').Sea | undefined> | undefined;
const listeners = new Set<() => void>();
/** It is far away while there is music, or the page reads aloud. */
const softly = () => music.held() || music.get() === 'playing';
music.subscribe(() => void playing?.then((sounding) => sounding?.soften(softly())));

/** The sea in the shell: on from one press of it to the next. */
export const sea = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get: () => on,
  press() {
    on = !on;
    listeners.forEach((listener) => listener());
    if (on) {
      const sounding = (playing = sound((tones, way) => tones.openSea(way, softly())));
      // Without a connection there may be no sea to hear.
      void sounding.then((heard) => !heard && playing === sounding && sea.press());
      return;
    }
    void playing?.then((sounding) => sounding?.close());
    playing = undefined;
    restSoon();
  },
};
