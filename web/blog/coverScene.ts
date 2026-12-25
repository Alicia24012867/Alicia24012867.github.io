/**
 * What moves on the album's cover: by day over summer.webp, by night over summer-night.webp
 * (scripts/night.py). All of it is in the pixels of the paintings, as their coast is.
 */
type Brush = CanvasRenderingContext2D;

const around = Math.PI * 2;
/** On a screen higher than wide, only the right of the painting is seen. */
const cropped = (ctx: Brush) => ctx.canvas.clientWidth > innerWidth * 1.3;

const parts = (
  [
    ['M-4 -77 Q-12 -43 -39 -12 L-4 -13Z', '#fffbeb', '#a9b6dd'],
    ['M-4 -77 Q-29 -36 -39 -12 Q-8 -37 -4 -77', '#ffefd4', '#8c9bcb'],
    ['M2 -69 Q13 -31 35 -10 L2 -15Z', '#fff', '#c5cfec'],
    ['M-42 -8 Q-5 -4 44 -11 L31 0 L-34 1Z', '#35567c', '#141f45'],
    ['M-41 -8 L42 -11 L38 -7 L-38 -4Z', '#ffcb90', '#77708d'],
    ['M-2 -80 L-19 -75 L-2 -72Z', '#c36357', '#80506a'],
  ] as const
).map(([path, day, night]) => ({ shape: new Path2D(path), day, night }));

/** A sailing boat on her way over the bay; small swells tip the hull and the water breaks up her
 * reflection. By night she carries a light. */
function boat(ctx: Brush, t: number, night: boolean) {
  const start = cropped(ctx) ? 645 : 190;
  const x = start + ((t * 9 + 873 - start) % (1040 - start)),
    y = 648 + Math.sin(t * 2) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.min(1, (x - start) / 60, (1040 - x) / 60);
  for (let i = 0; i < 14; i++) {
    if (night) ctx.fillStyle = i < 3 ? '#0a143899' : i % 3 ? '#b4c2ec2b' : '#ffd99a59';
    else ctx.fillStyle = i < 3 ? '#274d7666' : '#fffac765';
    ctx.fillRect(-25 + i * 1.6 + Math.sin(i + t * 3) * 7, 5 + i * 3, 50 - i * 3, 1.8);
  }
  ctx.rotate(Math.sin(t * 2.2) * 0.055);
  ctx.fillStyle = night ? '#544a63' : '#986951';
  ctx.fillRect(-2, -80, 2, 78);
  for (const part of parts) {
    ctx.fillStyle = night ? part.night : part.day;
    ctx.fill(part.shape);
  }
  if (night) {
    ctx.fillRect(35, -21, 1.4, 12);
    glow(ctx, 35.7, -22, 34, '#ffd894', 0.8);
  }
  ctx.restore();
}

/** A light with its halo. */
function glow(ctx: Brush, x: number, y: number, r: number, colour: string, strength: number) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r);
  halo.addColorStop(0, '#fffbe9');
  halo.addColorStop(0.1, colour);
  halo.addColorStop(0.24, colour + '4d');
  halo.addColorStop(1, colour + '00');
  ctx.save();
  ctx.globalAlpha *= strength;
  ctx.fillStyle = halo;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function petals(ctx: Brush, t: number, count: number, colours: [string, string]) {
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.translate(
      ((t * (44 + (i % 5) * 10) + i * 443) % 1840) - 75,
      950 - ((t * 23 + i * 123) % 990) + Math.sin(i + t) * 38,
    );
    ctx.rotate(t * 0.8 + i);
    ctx.scale(1, Math.cos(t * 2 + i) * 0.65);
    ctx.fillStyle = colours[i % 2]!;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6 + (i % 8), 6, 0, 0, around);
    ctx.fill();
    ctx.restore();
  }
}

function summer(ctx: Brush, t: number) {
  ctx.save();
  for (let i = 0; i < 170; i++) {
    const x = 125 + ((i * 179) % 957),
      y = 558 + ((i * 131) % 186);
    const strength = Math.max(0, Math.sin(t * 2.8 + i * 61)) ** 6;
    ctx.globalAlpha = strength * (1 - (y - 550) / 300);
    ctx.fillStyle = '#fffdec';
    ctx.fillRect(x + Math.sin(i + t) * 10, y + Math.cos(i + t * 2) * 3, 6 + (i % 22), 2);
    if (i % 7 === 0) ctx.fillRect(x + 7, y - 6, 1.7, 15);
  }
  ctx.restore();
  boat(ctx, t, false);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(
      1780 - ((t * 37 + 425 + i * 43) % 2050),
      405 + Math.sin(i * 2) * 31 + 25 * Math.sin(t * 0.4 + i * 0.5),
    );
    ctx.scale(1 - i * 0.09, 1 - i * 0.09);
    const wing = -10 + Math.sin(t * 4 + i) * 6;
    ctx.beginPath();
    ctx.moveTo(-20, wing);
    ctx.quadraticCurveTo(-8, wing - 4, 0, 0);
    ctx.quadraticCurveTo(9, wing - 4, 20, wing);
    ctx.strokeStyle = '#416184cc';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }
  petals(ctx, t, 26, ['#ffc7d6d9', '#fff7f1de']);
}

const lamp = { x: 1377, y: 396 };

/** The light turns: two beams, short as they swing past the one who looks, and a flash there. */
function lighthouse(ctx: Brush, t: number) {
  const turn = t * 0.45 + 0.42;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const side of [1, -1]) {
    const reach = 1150 * Math.cos(turn) * side,
      towards = Math.sin(turn) * side;
    const light = ctx.createLinearGradient(lamp.x, 0, lamp.x + reach, 0);
    light.addColorStop(0, '#ffeebe');
    light.addColorStop(0.16, '#ffe9b18c');
    light.addColorStop(0.55, '#ffe9b12e');
    light.addColorStop(1, '#ffe9b100');
    ctx.fillStyle = light;
    // Laid over one another, for soft edges.
    for (const width of [22, 42, 66]) {
      ctx.globalAlpha = 0.17;
      ctx.beginPath();
      ctx.moveTo(lamp.x, lamp.y - 3);
      ctx.lineTo(lamp.x + reach, lamp.y - 34 + towards * 34 - width);
      ctx.lineTo(lamp.x + reach, lamp.y - 34 + towards * 34 + width);
      ctx.lineTo(lamp.x, lamp.y + 3);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  glow(ctx, lamp.x, lamp.y, 60 + 150 * Math.abs(Math.sin(turn)) ** 30, '#ffe3a4', 0.9);
  ctx.restore();
}

function moonlit(ctx: Brush, t: number) {
  ctx.save();
  // Some of the stars twinkle.
  ctx.fillStyle = '#f2f5ff';
  for (let i = 0; i < 34; i++) {
    const x = 410 + ((i * 367) % 900),
      y = 16 + ((i * 151) % 330);
    const shine = Math.max(0, Math.sin(t * 1.3 + i * 17)) ** 5,
      ray = 1.5 + (i % 4) * 1.5;
    ctx.globalAlpha = 0.95 * shine;
    ctx.fillRect(x - ray, y - 0.6, ray * 2, 1.2);
    ctx.fillRect(x - 0.6, y - ray, 1.2, ray * 2);
  }
  // The way of the moon (cover.css) over the water, wider as it comes nearer.
  const upright = innerWidth <= innerHeight;
  const moon = upright ? 829 : 306;
  ctx.fillStyle = '#eef2ff';
  // To the left the painting glitters by itself.
  const lights = upright ? 330 : 150;
  for (let i = 0; i < lights; i++) {
    const near = ((i * 97) % lights) / lights,
      side = ((i * 59) % 101) / 50 - 1;
    const x = moon + side * Math.abs(side) * (55 + near * 175),
      y = 553 + near * near * 215;
    ctx.globalAlpha = 0.85 * Math.max(0, Math.sin(t * 2.2 + i * 61)) ** 4 * (1 - near * 0.55);
    ctx.fillRect(x + Math.sin(i + t) * 8, y, 5 + near * (9 + (i % 13)), 1.4 + near);
  }
  ctx.restore();
  boat(ctx, t, true);
  lighthouse(ctx, t);
  // Now and then a star falls.
  const count = Math.floor((t + 13) / 21),
    fallen = ((t + 13) % 21) / 0.95;
  if (fallen < 1) {
    const x = 690 + ((count * 263) % 480) - 330 * fallen,
      y = 48 + ((count * 71) % 90) + 125 * fallen;
    const trail = ctx.createLinearGradient(x, y, x + 150, y - 57);
    trail.addColorStop(0, '#fffdf2');
    trail.addColorStop(1, '#cfdcff00');
    ctx.save();
    ctx.globalAlpha = Math.sin(fallen * Math.PI);
    ctx.strokeStyle = trail;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 150, y - 57);
    ctx.stroke();
    ctx.restore();
  }
  petals(ctx, t, 9, ['#c9cdf2b3', '#dfe5ffb8']);
  // Fireflies over the grass on either side.
  for (let i = 0; i < 22; i++) {
    const x = (i % 2 ? 1060 : 20) + ((i * 211) % 560) + Math.sin(t * 0.5 + i * 1.7) * 34,
      y = 730 + ((i * 83) % 165) + Math.cos(t * 0.7 + i * 2.3) * 22;
    const shine = Math.max(0, Math.sin(t * 0.9 + i * 2.4)) ** 2;
    if (shine > 0.02) glow(ctx, x, y, 17, '#f5e48d', shine);
  }
}

/** Draws the moment `t`, in seconds, of the scene. */
export function drawCover(ctx: Brush, t: number, night: boolean) {
  ctx.clearRect(0, 0, 1672, 941);
  if (night) moonlit(ctx, t);
  else summer(ctx, t);
}
