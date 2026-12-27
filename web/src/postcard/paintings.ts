import summer from './summer.webp?url';
import type { PostcardPicture } from '../config/postcards';
import bay from '../observatory/bay.webp?url';
import deskDay from './desk-day.webp?url';
import deskNight from './desk-night.webp?url';

/** The painting on each card, and the point of it that has to be in the picture. */
export const paintings: Record<PostcardPicture, { src: string; at: [number, number] }> = {
  her: { src: '/images/summer-sky.avif', at: [0.5, 0.3] },
  lighthouse: { src: summer, at: [0.5, 0.6] },
  vase: { src: deskDay, at: [0.5, 0.5] },
  lamp: { src: deskNight, at: [0.5, 0.5] },
  observatory: { src: bay, at: [0.3, 1] },
};
