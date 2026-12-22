import type { ImgHTMLAttributes } from 'react';

/**
 * The picture this site is painted after: a girl by the sea, looking into the sky. Browsers that do
 * not read AVIF take the WebP, which the share cards and the quote cards are made from too.
 */
export default function SummerSky(props: ImgHTMLAttributes<HTMLImageElement>) {
  const picture = `${import.meta.env.BASE_URL}images/summer-sky`;
  return (
    <picture>
      <source srcSet={`${picture}.avif`} type="image/avif" />
      <img {...props} src={`${picture}.webp`} width="2000" height="1333" />
    </picture>
  );
}
