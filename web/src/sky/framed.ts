/** The size that places in the picture of the sky are told in. */
export const wide = 2000;
export const high = 1333;

/**
 * How the picture is shown: how many pixels of the page there are to one of its own, and what part
 * of it is in its box. It covers that from the place that its style names (painted.css).
 */
export function asPainted(picture: HTMLImageElement) {
  const { clientWidth: width, clientHeight: height } = picture;
  const scale = Math.max(width / wide, height / high) || 1;
  const [x, y] = getComputedStyle(picture).objectPosition.split(' ').map(parseFloat) as [
    number,
    number,
  ];
  const [across, down] = [width / scale, height / scale];
  return { scale, left: ((wide - across) * x) / 100, top: ((high - down) * y) / 100, across, down };
}
