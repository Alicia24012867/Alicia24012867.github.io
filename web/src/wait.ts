export interface Wait {
  /** How much has come, from 0 to 1, and a few words on it. */
  reach(part: number, words?: string): void;
  /** What was awaited is there, or will not come. */
  end(): void;
}

export interface WaitView {
  reach(part: number, words?: string): void;
  take(label: string, onDismiss: () => void): void;
  end(): void;
}

export type ShowWait = (place: Element, label: string, onDismiss: () => void) => WaitView;

/** Half a second passes before the view appears, so quick arrivals go undisturbed. */
export const waitDelay = 500;

interface Active {
  timer: ReturnType<typeof setTimeout> | undefined;
  view: WaitView | undefined;
  ended: boolean;
  known?: { part: number; words?: string };
}

const hostOf = (place: Element) =>
  typeof document !== 'undefined' && (place === document.body || place === document.documentElement)
    ? (document.querySelector('.site-header')?.parentElement ?? place)
    : place;

/** Coordinates the half-second delay and flicker-free handoff on the same host element. */
export function createWaiter(load: () => Promise<ShowWait | undefined>, delay = waitDelay) {
  const active = new WeakMap<Element, Active>();

  return function waitIn(place: Element, label: string): Wait {
    const host = hostOf(place);
    const previous = active.get(host);
    let view: WaitView | undefined;
    if (previous) {
      clearTimeout(previous.timer);
      previous.ended = true;
      view = previous.view;
      previous.view = undefined;
    }

    const state: Active = { timer: undefined, view, ended: false };
    active.set(host, state);

    const end = () => {
      if (state.ended) return;
      state.ended = true;
      clearTimeout(state.timer);
      state.timer = undefined;
      state.view?.end();
      state.view = undefined;
      if (active.get(host) === state) active.delete(host);
    };

    if (view) {
      // A second wait on the same place while the view is up takes it over without a flicker.
      view.take(label, end);
    } else {
      state.timer = setTimeout(() => {
        state.timer = undefined;
        void load().then((show) => {
          if (state.ended || !show) return;
          if ('isConnected' in host && !host.isConnected) {
            end();
            return;
          }
          const shown = show(host, label, end);
          state.view = shown;
          if (state.known) shown.reach(state.known.part, state.known.words);
        });
      }, delay);
    }

    return {
      reach(part, words) {
        if (state.ended) return;
        const clamped = Math.min(1, Math.max(0, Number.isFinite(part) ? part : 0));
        state.known = { part: clamped, words };
        state.view?.reach(clamped, words);
      },
      end,
    };
  };
}

let showWait: ShowWait | undefined;
let loading: Promise<ShowWait | undefined> | undefined;

function loadWaiting(): Promise<ShowWait | undefined> {
  if (showWait) return Promise.resolve(showWait);
  return (loading ??= import('./waiting.ts').then(
    ({ showWaiting }) => (showWait = showWaiting),
    () => {
      loading = undefined;
      return undefined;
    },
  ));
}

/** Loads the waiting view once the first page finishes and the browser is idle. */
export function warmWaiting() {
  if (typeof window === 'undefined' || showWait || loading) return;
  const idle = () => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => void loadWaiting());
    else setTimeout(() => void loadWaiting(), 1);
  };
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, { once: true });
}

/** Shows the shared waiting view on `place`, should this take longer than half a second. */
export const waitIn = createWaiter(loadWaiting);
