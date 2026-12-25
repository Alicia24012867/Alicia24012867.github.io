import type { PostcardPicture } from '../config/postcards';

const files = import.meta.glob<string>('./stamps/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** The two files of a stamp's picture, 200 and 360 across. */
export const stampOf = (picture: PostcardPicture) => ({
  small: files[`./stamps/${picture}-small.webp`]!,
  large: files[`./stamps/${picture}.webp`]!,
});

/** A stamp to choose: a picture on paper with holes along its edges. */
export default function Stamp({ picture, alt }: { picture: PostcardPicture; alt: string }) {
  const { small, large } = stampOf(picture);
  return (
    <span className="stamp">
      <span>
        <img
          src={small}
          srcSet={`${small} 200w, ${large} 360w`}
          sizes="66px"
          width={200}
          height={226}
          alt={alt}
          loading="lazy"
          decoding="async"
        />
      </span>
    </span>
  );
}
