import { rest, wake, type Layer } from '../sky/air';
import { tracesNow } from '../sky/weather';

// Coordinates are in thousandths of the desk's width, independent of the size of the screen.
type Line = { path: Path2D; at: number };
const random = Math.random;

function bead() {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 40;
  const pen = sprite.getContext('2d')!;
  const lens = pen.createLinearGradient(0, 4, 0, 36);
  lens.addColorStop(0, '#264f7e99');
  lens.addColorStop(0.36, '#7caad73d');
  lens.addColorStop(0.8, '#f8ffffc9');
  lens.addColorStop(1, '#ffffff');
  pen.fillStyle = lens;
  pen.shadowColor = '#24466ca8';
  pen.shadowBlur = 3;
  pen.shadowOffsetY = 2;
  pen.beginPath();
  pen.arc(20, 19, 15, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = '#fff';
  pen.beginPath();
  pen.ellipse(14, 11, 5, 3, -0.65, 0, Math.PI * 2);
  pen.fill();
  return sprite;
}

function drop() {
  return {
    x: 260 + random() * 670,
    y: random() * 265,
    r: 0.65 + random() ** 3 * 3.7,
    speed: 0,
    trail: 0,
  };
}

/** Rain beads on the outside. On the inside, the mist closes slowly over a finger's path. */
export function mist(canvas: HTMLCanvasElement, surface: HTMLElement, heart: HTMLButtonElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const sprite = bead();
  const drops = Array.from({ length: 215 }, drop);
  const lines: Line[] = [];
  let drawing: Line | undefined;
  let pointer: number | undefined;
  let tracing: Line | undefined;
  let step = 0;
  let elapsed = 0;
  let dirty = true;
  let timer = 0;
  let visible = false;
  ctx.scale(1.5, 1.5);
  ctx.lineCap = ctx.lineJoin = 'round';

  function start() {
    const line = { path: new Path2D(), at: performance.now() };
    if (lines.length >= 48) lines.shift();
    lines.push(line);
    return line;
  }
  function move(event: PointerEvent) {
    if (!drawing || event.pointerId !== pointer) return;
    const bounds = canvas.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) * 1000) / bounds.width;
    const y = ((event.clientY - bounds.top) * 1000) / bounds.width;
    drawing.path.lineTo(x, y);
    // Give a tap a round end, even when the pointer never moves.
    if (event.type === 'pointerdown') drawing.path.lineTo(x + 0.01, y);
    drawing.at = performance.now();
    refresh();
  }
  function down(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = event.pointerId;
    surface.setPointerCapture(pointer);
    drawing = start();
    move(event);
  }
  function release() {
    drawing = undefined;
    pointer = undefined;
  }
  function trace() {
    tracing = start();
    step = 0;
    refresh();
  }
  function drawHeart(now: number) {
    if (!tracing) return;
    const end = calm.matches ? 120 : Math.min(120, (now - tracing.at) / 10);
    for (; step <= end; step++) {
      const t = (Math.PI * step) / 60;
      const x = 565 + 84 * Math.sin(t) ** 3;
      const y =
        119 - 5 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      tracing.path.lineTo(x, y + (x - 565) * 0.09);
    }
    if (step > 120) tracing = undefined;
  }

  const paint: Layer = (dt) => {
    elapsed += dt;
    if (elapsed < 0.04 && !dirty && !tracing) return true;
    dirty = false;
    const by = calm.matches ? 0 : Math.min(elapsed, 0.1);
    elapsed = 0;
    const now = performance.now();
    const { glass, water } = tracesNow();
    const night = document.documentElement.dataset.theme === 'night';
    ctx.clearRect(0, 0, 1000, 267);
    const haze = ctx.createLinearGradient(0, 0, 0, 267);
    haze.addColorStop(0, night ? '#8eacd9' : '#c8deee');
    haze.addColorStop(0.55, night ? '#7492bd' : '#f6fbff');
    haze.addColorStop(1, night ? '#afc3df' : '#d6ebff');
    ctx.fillStyle = haze;
    ctx.globalAlpha = Math.sqrt(glass) * (night ? 0.53 : 0.75);
    ctx.fillRect(0, 0, 1000, 267);
    drawHeart(now);
    ctx.globalCompositeOperation = 'destination-out';
    const width = canvas.clientWidth < 600 ? 30 : 20;
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i]!;
      const left = (15000 - now + line.at) / 11000;
      if (left <= 0) lines.splice(i, 1);
      else {
        // The edge of a wipe is a little hazy.
        const strength = Math.min(1, left);
        ctx.lineWidth = width + 4;
        ctx.globalAlpha = strength * 0.32;
        ctx.stroke(line.path);
        ctx.lineWidth = width;
        ctx.globalAlpha = strength;
        ctx.stroke(line.path);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    const count = Math.ceil(water * drops.length);
    for (let i = 0; i < count; i++) {
      const d = drops[i]!;
      if (d.speed) {
        d.speed += by * 98;
        d.y += by * d.speed;
        d.x += by * Math.sin(d.y / 11) * 5;
        d.trail = Math.min(42, d.trail + by * d.speed);
        if (d.y > 310) {
          drops[i] = drop();
          continue;
        }
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = d.r * 0.8;
        ctx.strokeStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(d.x, d.y - d.trail);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      } else {
        d.r += by * water * 0.19;
        if (d.r > 4.8) d.speed = 12;
      }
      const r = d.r * 1.25;
      ctx.globalAlpha = Math.min(0.94, water * 3);
      ctx.drawImage(sprite, d.x - r, d.y - r, r * 2, r * (d.speed ? 2.6 : 2.1));
    }
    // Stationary mist and reduced motion need only occasional updates.
    if (!calm.matches && (water || lines.length)) return true;
    timer = window.setTimeout(refresh, lines.length ? 200 : 1000);
    return false;
  };
  function refresh() {
    window.clearTimeout(timer);
    dirty = true;
    if (visible) wake(paint);
  }
  function pause() {
    visible = false;
    window.clearTimeout(timer);
    rest(paint);
  }
  const events = new AbortController();
  const { signal } = events;
  surface.addEventListener('pointerdown', down, { signal });
  surface.addEventListener('pointermove', move, { signal });
  surface.addEventListener('lostpointercapture', release, { signal });
  heart.addEventListener('click', trace, { signal });
  return {
    resume() {
      visible = true;
      refresh();
    },
    pause,
    end() {
      pause();
      events.abort();
    },
  };
}
