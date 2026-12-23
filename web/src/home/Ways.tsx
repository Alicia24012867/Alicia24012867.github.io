import { Fragment } from 'react';
import { albumUrl } from '../config/album';
import laptop from '../stamps/pictures/laptop-small.webp';
import lighthouse from '../stamps/pictures/lighthouse-small.webp';
import observatory from '../stamps/pictures/observatory-small.webp';

const ways = [
  { words: 'Build with code', place: 'What I am exploring', href: '#explore', view: laptop },
  {
    words: 'Follow curiosity',
    place: 'The observatory',
    href: '/observatory/',
    view: observatory,
  },
  { words: 'Find everyday joy', place: 'The memory album', href: albumUrl, view: lighthouse },
];

/** Three ways on from the first screen, and a round window to each. */
export default function Ways() {
  return (
    <nav className="ways-on page-width" aria-label="Ways on from here">
      {ways.map(({ words, place, href, view }, i) => (
        <Fragment key={href}>
          {i > 0 && <i aria-hidden="true">✧</i>}
          <a href={href}>
            <span className="way-view">
              <img src={view} width={200} height={226} alt="" loading="lazy" decoding="async" />
            </span>
            <span className="way-words">
              {words}
              <small>{place}</small>
            </span>
          </a>
        </Fragment>
      ))}
    </nav>
  );
}
