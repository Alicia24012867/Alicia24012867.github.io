import type { Feast, FestiveSky } from './festive';

const chance = (from: number, to: number) => from + Math.random() * (to - from);

/** A paper lantern with its flame, painted once for each theme. */
function lanternOf(night: boolean) {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 208;
  const paint = sheet.getContext('2d')!;
  paint.scale(1.3, 1.3);
  const glow = paint.createRadialGradient(80, 84, 10, 80, 84, 80);
  glow.addColorStop(0, night ? '#ffb45ccc' : '#ffb45c80');
  glow.addColorStop(0.45, night ? '#ff9a4a3d' : '#ff9a4a26');
  glow.addColorStop(1, '#ff9a4a00');
  paint.fillStyle = glow;
  paint.fillRect(0, 0, 160, 160);
  const outline = new Path2D('M64 110C58 88 54 74 58 58C61 44 99 44 102 58C106 74 102 88 96 110Z');
  const paper = paint.createLinearGradient(0, 44, 0, 112);
  paper.addColorStop(0, '#f39a5a');
  paper.addColorStop(0.55, '#ffc777');
  paper.addColorStop(1, '#fff1c6');
  paint.fillStyle = paper;
  paint.fill(outline);
  paint.save();
  paint.clip(outline);
  // The flame shines through the paper from inside, and folds run down it.
  const flame = paint.createRadialGradient(80, 102, 2, 80, 98, 34);
  flame.addColorStop(0, '#fffbe6');
  flame.addColorStop(1, '#fffbe600');
  paint.fillStyle = flame;
  paint.fillRect(40, 40, 80, 80);
  paint.strokeStyle = '#d9763a4d';
  paint.lineWidth = 1.2;
  paint.stroke(new Path2D('M72 46C67 62 68 88 73 110M88 46C93 62 92 88 87 110'));
  paint.restore();
  paint.strokeStyle = '#c96a34b3';
  paint.lineWidth = 1.5;
  paint.stroke(new Path2D('M64 110C68 114 92 114 96 110C92 107 68 107 64 110'));
  return sheet;
}

interface Lantern {
  /** Where it goes up, from 0 to 1, and how far up it is. */
  x: number;
  way: number;
  lasts: number;
  turn: number;
  size: number;
  /** Sent up by the reader, and gone for good at the end of its way. */
  sent?: boolean;
}

/** Paper lanterns that go up from the shore, one after the other, until they are small. */
export function lanterns(sky: FestiveSky): Feast {
  const lanternAt = (x: number, way: number): Lantern => ({
    x,
    way,
    lasts: chance(46, 74),
    turn: chance(0, 7),
    size: chance(0.8, 1.15),
  });
  let all = Array.from({ length: 18 }, (_, i) => lanternAt(Math.random(), (i + chance(0, 1)) / 18));
  const sheets: { night?: HTMLCanvasElement; day?: HTMLCanvasElement } = {};
  /** Where one is: all the way across the sea, but on the homepage beside the words, until it is
   * over them and has the whole sky. */
  const across = ({ x, way }: Lantern) => {
    if (sky.overSea) return 0.04 + x * 0.92;
    const [from, to] = sky.small
      ? [0.85 + x * 0.12, 0.06 + x * 0.88]
      : [0.43 + x * 0.16, 0.3 + x * 0.32];
    const part = Math.min(1, Math.max(0, (way - 0.42) / 0.5));
    return from + (to - from) * part * part * (3 - 2 * part);
  };
  return {
    send(x, y) {
      const way = Math.max(0, (1.06 - y / sky.height) / 1.12) ** (1 / 0.86);
      all.push({ ...lanternAt(0, way), x: x / sky.width, lasts: 40, sent: true });
    },
    draw(dt, time) {
      const { paint, width, height, night, small } = sky;
      const sheet = (sheets[night ? 'night' : 'day'] ??= lanternOf(night));
      const wide = small ? 78 : 108;
      all = all.filter((lantern) => {
        lantern.way += dt / lantern.lasts;
        if (lantern.way <= 1) return true;
        if (lantern.sent) return false;
        Object.assign(lantern, lanternAt(Math.random(), 0));
        return true;
      });
      // The farther they have gone, the smaller: those are painted first.
      all.sort((a, b) => b.way - a.way);
      all.forEach((lantern, place) => {
        const { way, turn, size, sent } = lantern;
        if (small && !sent && place % 2) return;
        const scale = size * wide * (1 - 0.74 * way ** 0.7);
        const sways = Math.sin(time * 0.32 + turn) * scale * 0.24;
        const left = (sent ? lantern.x : across(lantern)) * width + sways;
        const top = height * (1.06 - 1.12 * way ** 0.86);
        paint.globalAlpha = Math.min(1, way * 14, (1 - way) * 5) * (night ? 1 : 0.86);
        paint.save();
        paint.translate(left, top);
        paint.rotate(Math.sin(time * 0.45 + turn) * 0.07);
        // The flame flickers a little.
        const flicker = 1 + Math.sin(time * 7 + turn * 9) * 0.012;
        const broad = scale * flicker;
        paint.drawImage(sheet, -broad / 2, -broad / 2, broad, broad);
        paint.restore();
      });
    },
  };
}
