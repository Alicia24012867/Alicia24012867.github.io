import summer from '../blog/summer.webp';
import type { PostcardPicture } from '../config/postcards';
import deskDay from '../desk/desk-day.webp';
import deskNight from '../desk/desk-night.webp';
import bay from '../observatory/bay.webp';

/** The painting on each card, and the point of it that has to be in the picture. */
export const paintings: Record<PostcardPicture, { src: string; at: [number, number] }> = {
  her: { src: '/images/summer-sky.avif', at: [0.5, 0.3] },
  lighthouse: { src: summer, at: [0.5, 0.6] },
  vase: { src: deskDay, at: [0.5, 0.5] },
  lamp: { src: deskNight, at: [0.5, 0.5] },
  observatory: { src: bay, at: [0.3, 1] },
};
