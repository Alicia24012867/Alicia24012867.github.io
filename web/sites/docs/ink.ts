/** Turns the colours of a page into the site's own while it is drawn. Pictures stay as they are. */
export interface Ink {
  change(colour: string): string;
  /** PDF.js copies colours from one canvas to another, and there they are changed once more. */
  origin(colour: string): string;
}

type Channels = [number, number, number];

const channels = (colour: string) =>
  [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16)) as Channels;
const hex = (colour: number[]) =>
  '#' + colour.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('');

/** What was lighter becomes darker and keeps its hue: the CSS filter `invert() hue-rotate(180deg)`. */
function turned(colour: Channels) {
  const [r, g, b] = colour.map((value) => 255 - value);
  return [
    -0.574 * r + 1.43 * g + 0.144 * b,
    0.426 * r + 0.43 * g + 0.144 * b,
    0.426 * r + 1.43 * g - 0.856 * b,
  ].map((value) => Math.min(255, Math.max(0, value)));
}

/** A little of the cool of the site's paper. Take enough red out to keep grey type as dark. */
function daylight([r, g, b]: Channels, ink: Channels) {
  const spread = Math.max(r, g, b) - Math.min(r, g, b);
  const shade = Math.min(1, (255 - g) / 6, Math.max(0, 1 - spread / 6));
  return [
    Math.max(ink[0], r - Math.round(3 * shade)),
    Math.max(ink[1], g),
    Math.max(ink[2], Math.min(255, b + Math.round(5 * shade))),
  ];
}

/**
 * By day black is the site's ink, and nothing is darker. At night white paper is the night, black
 * the ink on it, and all between keeps its place between the two.
 */
export function siteInk(night: boolean, ink: string, page: string): Ink {
  const dark = channels(ink);
  const paper = channels(page);
  const known = new Map<string, string>();
  const origins = new Map<string, string>();
  return {
    change(colour) {
      if (!/^#[\da-f]{6}$/i.test(colour)) return colour;
      let changed = known.get(colour);
      if (!changed) {
        const own = channels(colour);
        changed = hex(
          night
            ? turned(own).map((value, k) => paper[k] + ((dark[k] - paper[k]) * value) / 255)
            : daylight(own, dark),
        );
        known.set(colour, changed);
        origins.set(changed, colour);
      }
      return changed;
    },
    origin: (colour) => origins.get(colour) ?? colour,
  };
}

let ink: Ink | undefined;

/** One page is drawn at a time; nothing is changed where there is no ink, as inside a mask. */
export function useInk(next: Ink | undefined) {
  ink = next;
}

function paintWithInk(context: CanvasRenderingContext2D) {
  const change = (colour: string) => ink?.change(colour) ?? colour;
  for (const style of ['fillStyle', 'strokeStyle'] as const) {
    const { get, set } = Object.getOwnPropertyDescriptor(
      CanvasRenderingContext2D.prototype,
      style,
    )!;
    Object.defineProperty(context, style, {
      configurable: true,
      get() {
        const colour = get!.call(context);
        return typeof colour === 'string' ? (ink?.origin(colour) ?? colour) : colour;
      },
      set(colour) {
        set!.call(context, typeof colour === 'string' ? change(colour) : colour);
      },
    });
    context[style] = '#000000';
  }
  for (const shape of ['createLinearGradient', 'createRadialGradient'] as const) {
    const create = context[shape] as (...places: number[]) => CanvasGradient;
    Object.defineProperty(context, shape, {
      configurable: true,
      value: (...places: number[]) => {
        const gradient = create.apply(context, places);
        const add = gradient.addColorStop;
        gradient.addColorStop = (offset, colour) => add.call(gradient, offset, change(colour));
        return gradient;
      },
    });
  }
  return context;
}

/** The canvases on which PDF.js prepares patterns, groups and masks. */
export class InkCanvasFactory {
  create(width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return {
      canvas,
      context: paintWithInk(canvas.getContext('2d', { willReadFrequently: true })!),
    };
  }
  reset({ canvas }: { canvas: HTMLCanvasElement }, width: number, height: number) {
    canvas.width = width;
    canvas.height = height;
  }
  destroy(entry: { canvas: HTMLCanvasElement | null; context: unknown }) {
    if (entry.canvas) entry.canvas.width = entry.canvas.height = 0;
    entry.canvas = entry.context = null;
  }
  /** For the page itself, which lies on the site's own paper and so stays clear where it is empty. */
  getNoAlphaContext(canvas: HTMLCanvasElement) {
    return paintWithInk(canvas.getContext('2d', { willReadFrequently: true })!);
  }
}
