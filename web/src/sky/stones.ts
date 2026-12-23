import { plip } from '../sound/sounds';
import { wake } from './air';
import { skipsFrom, type Touch } from './skips';

/**
 * A flat stone skipped over the sea. It touches the water first where it was pressed, and then
 * again and again on its way out, each time a little sooner, until it sinks. The water lies flat
 * towards the horizon: whatever is twice as far out is half as large.
 */

interface Stone {
  touches: Touch[];
  began: number;
  /** How many of the touches have been heard. */
  heard: number;
  best: boolean;
  /** Little drops that each touch throws up: their speeds sideways and up. */
  spray: [number, number][];
}

const chance = (from: number, to: number) => from + Math.random() * (to - from);
/** The canvas reaches up into the sky and down onto the sand by so much. */
const over = 90;
const under = 40;
const ringsFor = 2.3;
let best = 0;

const sheets = new WeakMap<HTMLElement, { stones: Stone[] }>();

export function skipStone(water: HTMLElement, x: number, y: number) {
  const { width, height } = water.getBoundingClientRect();
  const touches = skipsFrom(x / width, y / height);
  const stone: Stone = {
    touches,
    began: 0,
    heard: 0,
    best: best > 0 && touches.length > best,
    spray: Array.from({ length: 6 }, () => [chance(-1, 1), chance(0.5, 1)]),
  };
  best = Math.max(best, touches.length);
  const open = sheets.get(water);
  if (open) {
    open.stones.push(stone);
    return;
  }

  const sheet = document.createElement('canvas');
  sheet.className = 'stones';
  const dots = Math.min(2, window.devicePixelRatio || 1);
  sheet.width = Math.round(width * dots);
  sheet.height = Math.round((height + over + under) * dots);
  water.append(sheet);
  const paint = sheet.getContext('2d')!;
  const stones = [stone];
  sheets.set(water, { stones });
  // Everything is as large as the water is, which is twice as high on a wide screen.
  const large = Math.min(1.9, Math.max(1, height / 130));
  const night = document.documentElement.dataset.theme === 'night';
  const [light, shade] = night ? ['214, 228, 255', '12, 24, 66'] : ['255, 255, 255', '34, 92, 164'];

  /** Rings go out from a touch, wider and fainter, and flatter the farther out it is. */
  const rings = ({ far, across, at }: Touch, now: number, more: number) => {
    const age = now - at;
    if (age < 0 || age > ringsFor) return;
    const [left, top] = [across * width, height / far];
    for (let i = 0; i < 3; i++) {
      const since = age - i * 0.2;
      if (since < 0) continue;
      const part = since / ringsFor;
      const wide = ((14 + 96 * part ** 0.62) * large * more) / far;
      const flat = 0.34 / far ** 0.7;
      const alpha = (1 - part) ** 1.7 * (0.85 - i * 0.2);
      paint.lineWidth = Math.max(0.8, (2.1 * large * (1 - part * 0.6)) / far ** 0.8);
      paint.strokeStyle = `rgba(${shade}, ${alpha * 0.62})`;
      paint.beginPath();
      paint.ellipse(left, top + paint.lineWidth, wide, wide * flat, 0, 0, 7);
      paint.stroke();
      paint.strokeStyle = `rgba(${light}, ${alpha})`;
      paint.beginPath();
      paint.ellipse(left, top, wide, wide * flat, 0, 0, 7);
      paint.stroke();
    }
  };
  const sprays = ({ far, across, at }: Touch, now: number, { spray }: Stone) => {
    const age = now - at;
    if (age < 0 || age > 0.5) return;
    paint.fillStyle = `rgba(${light}, ${1 - age * 2})`;
    for (const [aside, up] of spray) {
      const [left, high] = [aside * 70 * age * large, (up * 190 * age - 460 * age * age) * large];
      if (high < 0) continue;
      paint.beginPath();
      const [dropX, dropY] = [across * width + left / far, height / far - high / far];
      paint.arc(dropX, dropY, Math.max(0.6, (1.7 * large) / far ** 0.7), 0, 7);
      paint.fill();
    }
  };
  const flies = ({ touches }: Stone, now: number) => {
    const next = touches.findIndex(({ at }) => at > now);
    if (next < 0) return;
    const to = touches[next]!;
    // It comes in from the hand of whoever stands on the shore.
    const from = touches[next - 1] ?? { far: 0.62, across: to.across - 0.06, at: 0 };
    const part = (now - from.at) / (to.at - from.at);
    const far = from.far + (to.far - from.far) * part;
    const wide = from.across * from.far + (to.across * to.far - from.across * from.far) * part;
    const [left, top] = [(wide / far) * width, height / far];
    const high = ((next ? 58 * 0.8 ** next : 44) * large * 4 * part * (1 - part)) / far;
    const size = Math.max(1.6, (6.6 * large) / far);
    paint.fillStyle = `rgba(${shade}, 0.28)`;
    paint.beginPath();
    paint.ellipse(left, top, size * 1.1, size * 0.34, 0, 0, 7);
    paint.fill();
    paint.save();
    paint.translate(left, top - high - size * 0.3);
    paint.rotate(-0.16);
    const stoneHue = paint.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
    stoneHue.addColorStop(0, night ? '#a9b7dc' : '#e6ebf2');
    stoneHue.addColorStop(1, night ? '#4a5a8c' : '#7f93ad');
    paint.fillStyle = stoneHue;
    paint.beginPath();
    paint.ellipse(0, 0, size, size * 0.46, 0, 0, 7);
    paint.fill();
    paint.restore();
  };
  /** Where it sank stands how often it touched the water. */
  const counts = ({ touches, best }: Stone, now: number) => {
    const last = touches[touches.length - 1]!;
    const age = now - last.at - 0.25;
    if (age < 0 || age > 2.2) return;
    const words = `${touches.length} skips${best ? ', your best yet' : ''}`;
    paint.font = `italic 500 ${large > 1.3 ? 20 : 17}px 'Playfair Display', serif`;
    paint.textAlign = 'center';
    paint.globalAlpha = Math.min(1, age * 4, (2.2 - age) * 1.6);
    paint.shadowColor = `rgba(${shade}, 0.9)`;
    paint.shadowBlur = 8;
    paint.fillStyle = `rgb(${light})`;
    const left = Math.min(width - 80, Math.max(80, last.across * width));
    paint.fillText(words, left, height / last.far - 14 - age * 5);
    paint.shadowBlur = 0;
    paint.globalAlpha = 1;
  };

  wake((_dt, time) => {
    paint.setTransform(dots, 0, 0, dots, 0, 0);
    paint.clearRect(0, 0, width, height + over + under);
    paint.translate(0, over);
    for (const stone of [...stones]) {
      stone.began ||= time;
      const now = time - stone.began;
      const { touches } = stone;
      touches.forEach((touch, hop) => {
        const sinks = hop === touches.length - 1;
        rings(touch, now, sinks ? 1.35 : 1);
        sprays(touch, now, stone);
        if (hop === stone.heard && now >= touch.at) {
          stone.heard++;
          plip(hop, touch.across * 1.4 - 0.7);
        }
      });
      flies(stone, now);
      counts(stone, now);
      if (now > touches[touches.length - 1]!.at + 2.6) stones.splice(stones.indexOf(stone), 1);
    }
    if (stones.length) return true;
    sheet.remove();
    sheets.delete(water);
    return false;
  }, true);
}
