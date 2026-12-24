import { albumUrl } from '../config/album';
import { wikiUrl } from '../config/sites.mjs';
import { useState } from 'react';
import Save, { useCollection } from './Save';
import StampPage from './StampPage';
import { identity, type Keepsake } from './collection';
import { markOf } from '../lines/draw';
import { textLanguage } from '../content/language.mjs';

const flowers = [
  ['Cosmos', '#d8789c', 8],
  ['Forget-me-not', '#659cde', 5],
  ['Daisy', '#fff9dd', 14],
  ['Violet', '#a182cb', 5],
  ['Poppy', '#ea8667', 6],
] as const;
function Flower({ item }: { item: Keepsake }) {
  const [name, ink, count] = flowers[parseInt(markOf(identity(item)), 36) % flowers.length];
  return (
    <svg className="journal-flower" viewBox="0 0 76 110" role="img" aria-label={name}>
      <title>{name}</title>
      <path d="M29 100 Q48 65 40 32" fill="none" stroke="#648764" strokeWidth="2" />
      <path d="M39 78 Q11 66 14 48 Q32 54 39 78 M40 66Q47 47 64 48Q61 60 40 66" fill="#86ac7a" />
      <g transform="translate(39 33) rotate(14)">
        {Array.from({ length: count }, (_, i) => (
          <path
            key={i}
            transform={'rotate(' + (360 * i) / count + ') scale(' + 8 / count + ' 1)'}
            fill={ink}
            stroke="#9c5e6c33"
            opacity=".86"
            d="M0 0 Q-19 -31 -4 -29 Q0 -33 4 -29 Q16 -27 0 0"
          />
        ))}
        <circle r="8" fill="#e6aa4e" />
        <circle r="5" fill="#ffdf81" stroke="#b27753" strokeDasharray="1 3" />
      </g>
      <path d="M12 85l47 -8 2 12-47 9z" fill="#e3c595b5" />
    </svg>
  );
}
export default function Journal() {
  const items = useCollection();
  const [kind, setKind] = useState('All');
  if (!items) return <p role="alert">Your journal couldn’t be read. Check browser storage.</p>;
  const shown = items.filter((item) => kind === 'All' || item.kind === kind);
  return (
    <>
      <p>
        Keep a line, a photograph or a piece of writing with the heart beside it. Your collection
        lives in this browser.
      </p>
      {items.length > 0 && (
        <div className="room-options">
          {['All', 'Line', 'Photo', 'Post', 'Note', 'Stamp'].map((key) => (
            <button key={key} aria-pressed={key === kind} onClick={() => setKind(key)}>
              {key === 'All' ? 'All' : key + 's'}
            </button>
          ))}
        </div>
      )}
      {!shown.length && kind !== 'Stamp' && (
        <div className="journal-start">
          <i className="shelf-paint shelf-journal" aria-hidden="true" />
          <h3>{items.length ? 'Nothing here yet' : 'A blank first page'}</h3>
          <p>
            <a href={albumUrl}>Visit the album</a> · <a href="/blog/">Browse the blog</a> ·{' '}
            <a href={wikiUrl}>Open the wiki</a>
          </p>
        </div>
      )}
      <ul className="collected">
        {shown.map((item) => {
          const body = (
            <>
              <small>{item.kind}</small>
              <span lang={textLanguage(item.title)}>{item.title}</span>
              {item.detail && <small>{item.detail}</small>}
            </>
          );
          return (
            <li key={identity(item)}>
              <Flower item={item} />
              {item.href ? (
                <a href={item.href}>
                  {item.image && (
                    <img
                      src={item.image}
                      loading="lazy"
                      alt=""
                      onError={(event) => (event.currentTarget.hidden = true)}
                    />
                  )}
                  {body}
                </a>
              ) : (
                <div>{body}</div>
              )}
              <Save item={item} remove />
            </li>
          );
        })}
      </ul>
      {(kind === 'All' || kind === 'Stamp') && <StampPage />}
    </>
  );
}
