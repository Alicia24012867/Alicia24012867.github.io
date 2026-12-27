import { follow, skyTime } from '../../src/sky/clock';
import { litMoon, moonPhase } from '../../src/sky/hours';
import surface from '../../src/sky/moon.svg?url';

const ns = 'http://www.w3.org/2000/svg';
let nextId = 0;

function el(tag: string, attrs: Record<string, string>) {
  const node = document.createElementNS(ns, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

/** Paints the current lunar phase into one `<svg class="moon" data-moon>` and updates it on clock ticks. */
function bindMoon(svg: SVGSVGElement) {
  const id = `m${++nextId}`;
  const clipPath = el('path', {});
  const clip = el('clipPath', { id: `${id}-lit` });
  clip.append(clipPath);

  const grad = el('radialGradient', { id: `${id}-light`, cy: '48%', r: '56%' });
  for (const [offset, color] of [
    ['', '#fffef5'],
    ['0.67', '#fffbed'],
    ['0.88', '#f3f1e9'],
    ['1', '#d5dded'],
  ]) {
    const attrs: Record<string, string> = { 'stop-color': color };
    if (offset) attrs.offset = offset;
    grad.append(el('stop', attrs));
  }

  const filter = el('filter', {
    id: `${id}-soft`,
    filterUnits: 'userSpaceOnUse',
    x: '-10',
    y: '-10',
    width: '20',
    height: '20',
  });
  filter.append(el('feGaussianBlur', { stdDeviation: '0.85' }));

  const defs = el('defs', {});
  defs.append(clip, grad, filter);

  const shade = el('circle', { r: '10', class: 'moon-shade' });
  const lit = el('g', { 'clip-path': `url(#${id}-lit)` });
  const shadow = el('path', { fill: '#536181', filter: `url(#${id}-soft)` });
  lit.append(
    el('circle', { r: '10', fill: `url(#${id}-light)` }),
    el('image', { href: surface, x: '-10', y: '-10', width: '20', height: '20' }),
    shadow,
  );
  svg.replaceChildren(defs, shade, lit);

  let last = -1;
  return (phase: number) => {
    if (phase === last) return;
    last = phase;
    const sun = Math.sin(phase * 2 * Math.PI);
    clipPath.setAttribute('d', litMoon(phase, 10));
    grad.setAttribute('cx', String(0.5 + 0.36 * sun));
    shadow.setAttribute('d', litMoon((phase + 0.5) % 1, 10));
    shadow.setAttribute('opacity', String(0.72 * Math.abs(sun)));
  };
}

/** Keeps every `<svg data-moon>` in `scope` showing the real phase of the moon. */
export function paintMoons(scope: ParentNode) {
  const updaters = [...scope.querySelectorAll<SVGSVGElement>('svg[data-moon]')].map(bindMoon);
  if (!updaters.length) return () => {};
  const draw = () => {
    const phase = moonPhase(skyTime().now);
    for (const update of updaters) update(phase);
  };
  draw();
  return follow(draw);
}
