import { cjk, ellipsize, fitLine, wrapLines } from '../lettering.ts';

/**
 * Draws the two sides of a postcard, on the page and in the picture of it that a visitor keeps.
 * A card is measured in its own units, `width` across, whatever its size on the screen.
 */
export const width = 1500;
export const height = 1000;

type Context = CanvasRenderingContext2D;
type Spot = { x: number; y: number };
/** The font stacks of the page. */
export interface Fonts {
  body: string;
  display: string;
}

const paper = '#fffefb';
const inks = {
  words: '#26476b',
  name: '#2e6fa8',
  small: '#6f8fab',
  rule: '#bcd2e6',
  mark: '#1f4b80',
};

/** Whether words are Chinese or Japanese for the most part. */
const brushed = (words: string) => {
  const letters = [...words.replace(/\s/g, '')];
  return letters.filter((letter) => cjk.test(letter)).length > letters.length / 2;
};
/**
 * The hand a card is written in: Latin letters lean, and Chinese ones stand in a brush script,
 * a little larger, as its strokes are finer.
 */
export const hand = (fonts: Fonts, size: number, words: string) =>
  `${cjk.test(words) ? '' : 'italic '}400 ${brushed(words) ? Math.round(size * 1.18) : size}px ${fonts.display}`;

function sheet(context: Context) {
  context.clearRect(0, 0, width, height);
  context.beginPath();
  context.roundRect(0, 0, width, height, 26);
}

/** Fills a box with a picture, cut where it is too long; `at` stays in it. */
function cover(
  context: Context,
  picture: HTMLImageElement,
  [x, y, w, h]: [number, number, number, number],
  at = [0.5, 0.5],
) {
  const scale = Math.max(w / picture.naturalWidth, h / picture.naturalHeight);
  const left = (picture.naturalWidth - w / scale) * at[0]!;
  const top = (picture.naturalHeight - h / scale) * at[1]!;
  context.drawImage(picture, left, top, w / scale, h / scale, x, y, w, h);
}

/** The side with the picture, and its line in the white under it. */
export function drawPicture(
  context: Context,
  { painting, at, line }: { painting?: HTMLImageElement; at: number[]; line: string },
  fonts: Fonts,
) {
  sheet(context);
  context.fillStyle = paper;
  context.fill();
  context.fillStyle = '#dcecfd';
  context.fillRect(48, 48, width - 96, 832);
  if (painting) cover(context, painting, [48, 48, width - 96, 832], at);
  context.fillStyle = inks.name;
  context.font = hand(fonts, 44, line);
  context.fillText(line, 52, 952);
  context.fillStyle = inks.small;
  context.font = `500 21px ${fonts.body}`;
  context.letterSpacing = '5px';
  context.textAlign = 'right';
  context.fillText('NYMPHILIA.COM', width - 48, 948);
  context.textAlign = 'left';
  context.letterSpacing = '0px';
}

/** The outline of a stamp, its holes on the edges: eight to its width, ten to its height. */
function perforated(w: number) {
  const hole = w / 8;
  const path = new Path2D();
  let [x, y] = [0, 0];
  for (const [side, holes] of [8, 10, 8, 10].entries()) {
    const angle = (side * Math.PI) / 2;
    for (let i = 1; i <= holes; i++) {
      x += Math.cos(angle) * hole;
      y += Math.sin(angle) * hole;
      // A hole goes half round on an edge, and a quarter round at its corner.
      path.arc(x, y, hole * 0.28, angle + Math.PI, i < holes ? angle : angle + Math.PI / 2, true);
    }
  }
  path.closePath();
  return path;
}

// styles/flower.svg, by its petal.
const petalOfFlower =
  'M0 0C1.7-.9 4.2-3.7 3.9-6.7 3.6-9 1.8-10.3.75-9.9.35-9.7.12-9.3 0-8.85-.12-9.3-.35-9.7-.75-9.9-1.8-10.3-3.6-9-3.9-6.7-4.2-3.7-1.7-.9 0 0Z';

/** A stamp, as the posts have them, with its corner at the origin. */
function drawStamp(context: Context, w: number, picture: HTMLImageElement, fonts: Fonts) {
  const em = w / 10;
  context.save();
  context.shadowColor = '#20477538';
  context.shadowBlur = 16;
  context.shadowOffsetY = 6;
  context.fillStyle = paper;
  context.fill(perforated(w));
  context.restore();
  cover(context, picture, [0.75 * em, 0.75 * em, 8.5 * em, 9.6 * em]);
  context.fillStyle = '#3a6a94';
  context.font = `italic 400 ${1.3 * em}px ${fonts.display}`;
  context.textAlign = 'right';
  context.fillText('Sky mail', 9.2 * em, 11.75 * em);
  context.textAlign = 'left';
  context.save();
  context.translate(1.5 * em, 11.35 * em);
  context.scale(em / 17, em / 17);
  context.fillStyle = '#f5a3bb';
  const leaf = new Path2D(petalOfFlower);
  for (let i = 0; i < 5; i++) {
    context.fill(leaf);
    context.rotate((Math.PI * 2) / 5);
  }
  context.restore();
}

const dayMonth = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' });

/** The postmark, as stamps/Postmark.tsx has it, 156 across from the origin. */
function drawMark(context: Context, words: string, date: Date, fonts: Fonts) {
  context.strokeStyle = context.fillStyle = inks.mark;
  context.lineCap = 'round';
  const ring = (radius: number, line: number) => {
    context.lineWidth = line;
    context.beginPath();
    context.arc(38, 38, radius, 0, Math.PI * 2);
    context.stroke();
  };
  ring(36.5, 1.4);
  ring(22.5, 0.9);
  context.lineWidth = 1.4;
  for (const y of [14, 26, 38, 50, 62]) {
    let x = 41.5 + Math.sqrt(36.5 ** 2 - (y - 38) ** 2);
    context.beginPath();
    context.moveTo(x, y);
    for (let i = 0; i < 4; i++, x += 18)
      context.quadraticCurveTo(x + 9, y + (i % 2 ? 7 : -7), x + 18, y);
    context.stroke();
  }
  // The words go round the ring from its foot, clockwise, spread over all of it.
  context.font = `600 7.4px ${fonts.body}`;
  const letters = [...words.toUpperCase()].map((letter) => ({
    letter,
    wide: context.measureText(letter).width,
  }));
  const gap = (160 - letters.reduce((sum, { wide }) => sum + wide, 0)) / letters.length;
  let along = 0;
  for (const { letter, wide } of letters) {
    context.save();
    context.translate(38, 38);
    context.rotate(Math.PI + (along + wide / 2) / 26.5);
    context.fillText(letter, -wide / 2, -26.5);
    context.restore();
    along += wide + gap;
  }
  context.font = `600 9px ${fonts.body}`;
  context.textAlign = 'center';
  context.fillText(dayMonth.format(date).toUpperCase(), 38, 37);
  context.fillText(String(date.getFullYear()), 38, 47);
  context.textAlign = 'left';
}

export interface Writing {
  stamp?: HTMLImageElement;
  words: string;
  name: string;
  to: string;
  address: string[];
  written: string[];
  date: Date;
}

const sizes = [54, 50, 46, 42, 38, 35, 32, 29, 26];
const leading = 1.56;
const message = { left: 86, top: 92, width: 736 };

/**
 * The side that is written on. `mark` is how far the postmark has come down, from 0, not there,
 * to 1. Returns where the words end and where the name does, for the pen.
 */
export function drawWriting(
  context: Context,
  { stamp, words, name, to, address, written, date }: Writing,
  fonts: Fonts,
  mark = 0,
) {
  const measure = (text: string) => context.measureText(text).width;
  sheet(context);
  const ground = context.createLinearGradient(0, 0, width, height * 0.6);
  ground.addColorStop(0, '#f1f8ff');
  ground.addColorStop(0.6, '#fdfeff');
  ground.addColorStop(1, '#f6faff');
  context.fillStyle = ground;
  context.fill();

  // The rose and blue of an airmail letter round it, as on the card it was opened from.
  context.save();
  const edge = new Path2D();
  edge.roundRect(0, 0, width, height, 26);
  edge.roundRect(20, 20, width - 40, height - 40, 14);
  context.clip(edge, 'evenodd');
  const stripe = 48;
  for (let x = -height, i = 0; x < width; x += stripe, i++) {
    context.fillStyle = ['#f5bdcf', '#fff', '#a6cef2', '#fff'][i % 4]!;
    context.beginPath();
    context.moveTo(x, height);
    context.lineTo(x + height, 0);
    context.lineTo(x + height + stripe, 0);
    context.lineTo(x + stripe, height);
    context.fill();
  }
  context.restore();

  context.fillStyle = inks.rule;
  context.fillRect(880, 340, 2, 566);

  // The words, as large as they fit over the name.
  const room = (name.trim() ? 816 : 890) - message.top;
  let size = sizes[0]!;
  let lines: string[] = [];
  let most = 1;
  for (size of sizes) {
    context.font = hand(fonts, size, words);
    lines = words
      .trimEnd()
      .split('\n')
      .flatMap((line) => (line.trim() ? wrapLines(line, message.width, measure) : ['']));
    most = Math.floor(room / (size * leading));
    if (lines.length <= most) break;
  }
  if (lines.length > most) {
    lines.length = most;
    lines[most - 1] = ellipsize(lines[most - 1]!, message.width, measure);
  }
  context.fillStyle = inks.words;
  const baseline = (line: number) => message.top + size + line * size * leading;
  lines.forEach((line, i) => context.fillText(line, message.left, baseline(i)));
  // Where the next letter would go: after a space or a new line that ends the words, too.
  const last = lines.at(-1) ?? '';
  const newLines = words.slice(words.trimEnd().length).split('\n').length - 1;
  const wordsEnd: Spot = {
    x: message.left + (newLines ? 0 : Math.min(measure(last), message.width)),
    y: baseline(Math.min(Math.max(0, lines.length - 1) + newLines, most - 1)),
  };

  const signed = name.trim();
  context.font = hand(fonts, 52, signed);
  const shown = signed && fitLine(signed, 640, measure);
  const right = message.left + message.width;
  context.fillStyle = inks.name;
  context.fillText(shown, right - measure(shown), 900);
  const nameEnd: Spot = { x: signed ? right : right - 220, y: 900 };

  // The address.
  const column = { left: 936, right: 1416 };
  context.font = `400 24px ${fonts.body}`;
  context.fillStyle = inks.small;
  context.fillText('To', column.left, 506);
  written.forEach((line, i) => context.fillText(line, column.left, 868 + i * 36));
  context.fillStyle = inks.words;
  context.font = hand(fonts, 48, to);
  context.fillText(to, column.left + 52, 506);
  address.forEach((line, i) => {
    context.font = hand(fonts, 38, line);
    context.fillText(line, column.left + 2, 598 + i * 92);
  });
  context.fillStyle = inks.rule;
  for (const y of [526, 618, 710]) context.fillRect(column.left, y, column.right - column.left, 2);

  if (stamp) {
    context.save();
    context.translate(1322, 206);
    context.rotate((3 * Math.PI) / 180);
    context.translate(-98, -122);
    drawStamp(context, 196, stamp, fonts);
    context.restore();
  }
  if (mark > 0) {
    context.save();
    context.translate(1206, 198);
    context.rotate(((14 - 21 * mark) * Math.PI) / 180);
    const scale = 2.36 * (1.7 - 0.7 * mark);
    context.scale(scale, scale);
    context.translate(-78, -38);
    // With a fine light edge, over the dark of a picture.
    context.shadowColor = '#fffd';
    context.shadowBlur = 3;
    context.globalAlpha = 0.74 * mark;
    drawMark(context, 'NYMPHILIA · UNDER ONE SKY ·', date, fonts);
    context.restore();
  }
  return { words: wordsEnd, name: nameEnd };
}

const petal =
  'M0 .5C.17 .41 .42 .13 .39-.17 .36-.4 .18-.53 .075-.49 .035-.47 .012-.43 0-.385-.012-.43-.035-.47-.075-.49-.18-.53-.36-.4-.39-.17-.42 .13-.17 .41 0 .5Z';

/** The picture to keep: both sides on a sky, the one with the painting above. */
export function drawBoth(sides: HTMLCanvasElement[], fonts: Fonts, night: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 1500;
  canvas.height = 2060;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas to draw the card on');
  const sky = context.createLinearGradient(0, 0, canvas.width, canvas.height * 0.5);
  const glow = context.createRadialGradient(1400, 0, 0, 1400, 0, 1100);
  const colours = night
    ? ['#15264b', '#1a3059', '#1d3866', '#382f66', '#382f6600']
    : ['#f4faff', '#e6f2ff', '#dcecfd', '#fdedf4', '#fdedf400'];
  sky.addColorStop(0, colours[0]!);
  sky.addColorStop(0.65, colours[1]!);
  sky.addColorStop(1, colours[2]!);
  glow.addColorStop(0, colours[3]!);
  glow.addColorStop(1, colours[4]!);
  for (const fill of [sky, glow]) {
    context.fillStyle = fill;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  // Petals of the site's cherry (components/petals/paint.ts), blown past the cards.
  context.fillStyle = night ? '#a994ee' : '#f3a9c4';
  for (const [x, y, size, turn, seen] of [
    [96, 1010, 46, -0.6, 0.75],
    [1424, 946, 34, 0.9, 0.6],
    [1392, 1978, 50, 2.2, 0.7],
    [182, 1962, 30, 0.4, 0.5],
    [1186, 58, 32, -2.1, 0.6],
  ] as const) {
    context.save();
    context.globalAlpha = seen;
    context.translate(x, y);
    context.rotate(turn);
    context.scale(size * 0.8, size);
    context.fill(new Path2D(petal));
    context.restore();
  }
  sides.forEach((side, i) => {
    context.save();
    context.translate(750, [526, 1454][i]!);
    context.rotate((([-1.8, 1.3][i] ?? 0) * Math.PI) / 180);
    context.shadowColor = night ? '#0207148c' : '#2047753d';
    context.shadowBlur = 60;
    context.shadowOffsetY = 26;
    context.imageSmoothingQuality = 'high';
    context.drawImage(side, -645, -430, 1290, 860);
    context.restore();
  });
  context.fillStyle = night ? '#a3c4e0' : '#527697';
  context.font = `500 24px ${fonts.body}`;
  context.letterSpacing = '6px';
  context.textAlign = 'center';
  context.fillText('NYMPHILIA.COM', 753, 1994);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The card could not be encoded'))),
      // A tenth of what the paintings would take as a PNG, small enough for an email.
      'image/jpeg',
      0.92,
    ),
  );
}
