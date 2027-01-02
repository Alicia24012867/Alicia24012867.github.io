import { positions, strokes } from './signature-strokes';

/**
 * Each physical stroke owns its outline and mask. Shared crossing ink keeps the pen continuous
 * without revealing a later stroke's branches. `id` tells apart two signatures in one page.
 */
export const signatureSvg = (id: string) => {
  const masks = strokes.map(
    ({ d, width }, index) =>
      `<mask id="${id}-${index}" maskUnits="userSpaceOnUse" x="-50" y="-120" width="1400" height="800">` +
      `<path data-pen="" d="${d}" pathLength="1" fill="none" stroke="white" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"></path></mask>`,
  );
  const ink = strokes.map(
    ({ outline, letter }, index) =>
      `<path d="${outline}" transform="translate(${positions[letter]} 0)" mask="url(#${id}-${index})"></path>`,
  );
  return (
    `<svg viewBox="-35 -650 2460 810" role="img" aria-label="Alicia" focusable="false">` +
    `<defs>${masks.join('')}</defs>` +
    `<g class="signature-ink" transform="scale(1 -1)" fill="currentColor">${ink.join('')}</g></svg>`
  );
};
