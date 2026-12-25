/**
 * Dismisses the opening sky and handwritten signature (scripts/opening.mjs) once the page is drawn:
 * lets a first visit finish writing the name and linger a beat before dissolving, never cuts the
 * pen off mid-stroke on slower loads, and steps straight out of the way on fast return visits or
 * when reduced motion is preferred.
 */

const seenKey = 'alicia-opened';
const ownDomain = /(?:^|\.)nymphilia\.com$/i;

/** How long the finished signature rests before fading out, in milliseconds. */
export const openingHold = 350;
/** Safety limit for removing `.opening` if `transitionend` does not fire. */
const fadeLimit = 700;
/** Fallback fast-load threshold when Web Animations timing is unavailable. */
const fallbackFast = 350;

export type OpeningStroke = {
  /** Delay before the first stroke appears, in milliseconds. */
  start: number;
  /** Time when the last stroke finishes, in milliseconds. */
  end: number;
  /** Elapsed time since the opening animation began, in milliseconds. */
  elapsed: number;
};

export type OpeningState = {
  /** Skip animation when reduced motion is requested or the page loaded in a hidden tab. */
  immediate: boolean;
  /** True on a fresh arrival at the site in this tab (not same-site, back/forward, or seen). */
  firstVisit: boolean;
  /** Live timing from `.opening-name` CSS animations, when available. */
  stroke?: OpeningStroke;
  /** Elapsed milliseconds since navigation start, used only when `stroke` is unavailable. */
  sinceStart: number;
};

export type OpeningAction = { kind: 'remove' } | { kind: 'fade'; wait: number };

/** Whether `referrer` belongs to the same host or another `nymphilia.com` site. */
export function sameSite(referrer: string, host: string): boolean {
  if (!referrer) return false;
  try {
    const from = new URL(referrer).hostname;
    if (!from || !host) return false;
    return from === host || (ownDomain.test(from) && ownDomain.test(host));
  } catch {
    return false;
  }
}

/** Decides whether `.opening` should vanish at once or fade out after `wait` milliseconds. */
export function openingPlan({
  immediate,
  firstVisit,
  stroke,
  sinceStart,
}: OpeningState): OpeningAction {
  if (immediate) return { kind: 'remove' };
  if (stroke) {
    const penStarted = stroke.elapsed >= stroke.start;
    if (!firstVisit && !penStarted) return { kind: 'remove' };
    return {
      kind: 'fade',
      wait: Math.max(0, Math.round(stroke.end + openingHold - stroke.elapsed)),
    };
  }
  if (!firstVisit && sinceStart < fallbackFast) return { kind: 'remove' };
  return { kind: 'fade', wait: 0 };
}

function measureOpening(opening: Element): OpeningStroke | undefined {
  const name = opening.querySelector('.opening-name');
  const animations = name?.getAnimations?.({ subtree: true }) ?? [];
  if (!animations.length) return undefined;
  let start = Infinity;
  let end = 0;
  let elapsed = 0;
  let hasElapsed = false;
  const now =
    typeof document.timeline?.currentTime === 'number' ? document.timeline.currentTime : undefined;
  for (const animation of animations) {
    const timing = animation.effect?.getComputedTiming();
    const delay = typeof timing?.delay === 'number' ? timing.delay : 0;
    const endTime = typeof timing?.endTime === 'number' ? timing.endTime : 0;
    if (delay < start) start = delay;
    if (endTime > end) end = endTime;
    if (now !== undefined && typeof animation.startTime === 'number') {
      elapsed = Math.max(elapsed, now - animation.startTime);
      hasElapsed = true;
    } else if (typeof animation.currentTime === 'number') {
      elapsed = Math.max(elapsed, animation.currentTime);
      hasElapsed = true;
    }
  }
  if (!Number.isFinite(start) || end <= 0) return undefined;
  return { start, end, elapsed: hasElapsed ? Math.max(0, elapsed) : 0 };
}

// Computed once per document load so StrictMode's double effect sees the same first-visit state.
let arrival: boolean | undefined;
function isFirstVisit(): boolean {
  if (arrival !== undefined) return arrival;
  const [nav] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  let seen = false;
  try {
    seen = sessionStorage.getItem(seenKey) === '1';
    sessionStorage.setItem(seenKey, '1');
  } catch {
    // Without storage, treat an external arrival as a first visit.
  }
  arrival =
    !seen && nav?.type !== 'back_forward' && !sameSite(document.referrer, window.location.hostname);
  return arrival;
}

/** Clears `.opening` smoothly once the page has been drawn. Returns a cleanup for React effects. */
export function clearOpening(): () => void {
  const opening = document.querySelector('.opening');
  if (!opening) return () => {};
  const immediate =
    document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const plan = openingPlan({
    immediate,
    firstVisit: isFirstVisit(),
    stroke: measureOpening(opening),
    sinceStart: performance.now(),
  });
  if (plan.kind === 'remove') {
    opening.remove();
    return () => {};
  }

  let waitTimer = 0;
  let removeTimer = 0;
  let fading = false;
  const wakeEvents = ['pointerdown', 'keydown', 'wheel'] as const;

  const remove = () => {
    window.clearTimeout(removeTimer);
    opening.removeEventListener('transitionend', onFadeEnd);
    opening.remove();
  };

  const onFadeEnd = (event: Event) => {
    if (event.target === opening && (event as TransitionEvent).propertyName === 'opacity') {
      remove();
    }
  };

  const unwatch = () => {
    window.clearTimeout(waitTimer);
    for (const type of wakeEvents) window.removeEventListener(type, fade);
    document.removeEventListener('visibilitychange', onHidden);
  };

  const fade = () => {
    if (fading) return;
    fading = true;
    unwatch();
    opening.classList.add('is-over');
    opening.addEventListener('transitionend', onFadeEnd);
    removeTimer = window.setTimeout(remove, fadeLimit);
  };

  const onHidden = () => {
    if (!document.hidden) return;
    unwatch();
    remove();
  };

  if (plan.wait === 0) {
    fade();
  } else {
    waitTimer = window.setTimeout(fade, plan.wait);
    for (const type of wakeEvents) window.addEventListener(type, fade, { passive: true });
    document.addEventListener('visibilitychange', onHidden);
  }

  return () => {
    unwatch();
    window.clearTimeout(removeTimer);
    opening.removeEventListener('transitionend', onFadeEnd);
  };
}
