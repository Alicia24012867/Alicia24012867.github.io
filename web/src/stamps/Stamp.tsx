import Icon from '../components/Icon';
import { pictureOf } from './marks';
import Postmark from './Postmark';
import { useMark } from './useMark';
import './stamps.css';

const files = import.meta.glob<string>('./pictures/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** A day as it is kept, in words: December 23, 2026. */
const inWords = new Intl.DateTimeFormat('en', { dateStyle: 'long' });
export const readOn = (day: string) => inWords.format(new Date(`${day}T12:00`));

/**
 * The stamp of a post or note (config/stamps.ts), with a postmark over it once the visitor has
 * read the text to its end.
 */
export default function Stamp({
  path,
  of: { locked, readingMinutes },
  large = false,
}: {
  /** The address of the text. */
  path: string;
  /** Its value is the minutes it takes. How long a sealed text is stays sealed too. */
  of: { locked?: unknown; readingMinutes?: number };
  /** As at the head of the text, where it is wider than in a list. */
  large?: boolean;
}) {
  const day = useMark(path);
  const picture = `./pictures/${pictureOf(path)}`;
  const small = files[`${picture}-small.webp`];
  // Twice, as the ink on the paper has another ground than the ink beside it.
  const postmark = day && (
    <Postmark words="NYMPHILIA · READ TO THE END ·" date={new Date(`${day}T12:00`)} />
  );
  return (
    <span className="post-stamp" data-stamp={path}>
      {postmark}
      <span className="post-stamp-lies" aria-hidden="true">
        <span className="post-stamp-paper">
          <span className="post-stamp-picture">
            <img
              src={small}
              srcSet={`${small} 200w, ${files[`${picture}.webp`]} 360w`}
              sizes={large ? '(max-width: 600px) 62px, 116px' : '76px'}
              width={200}
              height={226}
              alt=""
              loading="lazy"
              decoding="async"
            />
          </span>
          <span className="post-stamp-value">
            <i />
            {locked || !readingMinutes ? <Icon name="lock" /> : `${readingMinutes} min`}
          </span>
          {postmark}
        </span>
      </span>
      {day && <span className="visually-hidden">Read on {readOn(day)}</span>}
    </span>
  );
}
