import type { ReactNode } from 'react';
import Icon from '../components/Icon';
import type { StampPicture } from '../config/stamps';
import { filesOf } from './files';
import { pictureOf } from './marks';
import Postmark from './Postmark';
import { useMark } from './useMark';
import './stamps.css';

/** A day as it is kept, in words: December 23, 2026. */
const inWords = new Intl.DateTimeFormat('en', { dateStyle: 'long' });
export const readOn = (day: string) => inWords.format(new Date(`${day}T12:00`));

/** The paper of a stamp with its picture, and what else is on it. Without `alt` it says nothing. */
function Paper({
  picture,
  alt = '',
  sizes,
  children,
}: {
  picture: StampPicture;
  alt?: string;
  sizes: string;
  children?: ReactNode;
}) {
  const { small, large } = filesOf(picture);
  return (
    <span className="post-stamp-lies" aria-hidden={!alt || undefined}>
      <span className="post-stamp-paper">
        <span className="post-stamp-picture">
          <img
            src={small}
            srcSet={`${small} 200w, ${large} 360w`}
            sizes={sizes}
            width={200}
            height={226}
            alt={alt}
            loading="lazy"
            decoding="async"
          />
        </span>
        {children}
      </span>
    </span>
  );
}

/** A stamp too small for its value to be read: the picture alone, or with a lock on it. */
export function SmallStamp({
  picture,
  path,
  locked,
  alt,
}: {
  picture?: StampPicture;
  /** The address of the text it is on, if it is on one. */
  path?: string;
  locked?: boolean;
  alt?: string;
}) {
  return (
    <span className="post-stamp is-small" data-stamp={path}>
      <Paper picture={picture ?? pictureOf(path ?? '')} alt={alt} sizes="66px">
        {locked && <Icon name="lock" />}
      </Paper>
    </span>
  );
}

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
  // Twice, as the ink on the paper has another ground than the ink beside it.
  const postmark = day && (
    <Postmark words="NYMPHILIA · READ TO THE END ·" date={new Date(`${day}T12:00`)} />
  );
  return (
    <span className="post-stamp" data-stamp={path}>
      {postmark}
      <Paper picture={pictureOf(path)} sizes={large ? '(max-width: 600px) 62px, 116px' : '76px'}>
        <span className="post-stamp-value">
          <i />
          {locked || !readingMinutes ? <Icon name="lock" /> : `${readingMinutes} min`}
        </span>
        {postmark}
      </Paper>
      {day && <span className="visually-hidden">Read on {readOn(day)}</span>}
    </span>
  );
}
