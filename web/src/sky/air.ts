/**
 * The air over the page: the frames in which all that floats in it moves on, and what the pointer
 * stirs up. It comes with the first thing that moves in it.
 */

/** Something to draw each frame, for as long as it returns true. */
export type Layer = (dt: number, time: number) => boolean;
const layers = new Set<Layer>();
/** What the reader has set off, and may be watching. */
const lively = new Set<Layer>();
let frame = 0;
let last = 0;
let time = 0;

// When the reader last moved anything.
let moved = 0;
const onMove = (event: Event) => {
  moved = event.timeStamp;
};
for (const type of ['pointermove', 'pointerdown', 'scroll', 'keydown'])
  window.addEventListener(type, onMove, { passive: true });

function tick(now: number) {
  frame = 0;
  if (document.hidden) return;
  const elapsed = now - last;
  // About 60 frames a second are plenty, however many the screen shows. A page that has been left
  // alone for a while makes do with half of them in its skies.
  const alone = now - moved > 12_000 && !lively.size;
  if (elapsed > (alone ? 26 : 9.5)) {
    last = now;
    const dt = Math.min(elapsed, 50) / 1000;
    time += dt;
    for (const layer of layers) if (!layer(dt, time)) rest(layer);
    if (pointer.vx || pointer.vy) {
      const decay = Math.exp(-dt / 0.12);
      pointer.vx = Math.abs(pointer.vx * decay) < 0.1 ? 0 : pointer.vx * decay;
      pointer.vy = Math.abs(pointer.vy * decay) < 0.1 ? 0 : pointer.vy * decay;
    }
  }
  if (layers.size && !document.hidden) frame = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  } else if (layers.size && !frame) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
});
/** Has a layer drawn from the next frame on, and every frame of it if it is `watched`. */
export function wake(layer: Layer, watched = false) {
  layers.add(layer);
  if (watched) lively.add(layer);
  if (frame || document.hidden) return;
  last = performance.now();
  frame = requestAnimationFrame(tick);
}
export function rest(layer: Layer) {
  layers.delete(layer);
  lively.delete(layer);
  if (!layers.size && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
  }
}

/** Where the pointer is on the screen and how fast it moves: the air it drags along. */
export const pointer = { x: -1000, y: -1000, vx: 0, vy: 0, at: 0 };
window.addEventListener(
  'pointermove',
  (event) => {
    if (event.pointerType === 'touch') return;
    const dt = (event.timeStamp - pointer.at) / 1000;
    if (dt > 0 && dt < 0.1) {
      pointer.vx += ((event.clientX - pointer.x) / dt - pointer.vx) * 0.35;
      pointer.vy += ((event.clientY - pointer.y) / dt - pointer.vy) * 0.35;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.at = event.timeStamp;
  },
  { passive: true },
);
