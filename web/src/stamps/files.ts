import type { StampPicture } from '../config/stamps';

const files = import.meta.glob<string>('./pictures/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** The two files of a stamp's picture, 200 and 360 across. */
export const filesOf = (picture: StampPicture) => ({
  small: files[`./pictures/${picture}-small.webp`]!,
  large: files[`./pictures/${picture}.webp`]!,
});
