import { useState, type CSSProperties } from 'react';
import { topics, type Star, type Topic } from './catalog';
import { textLanguage } from '../content/language.mjs';

// The three brightest vertices in each drawing hold writing. The smaller joints trace
// the shape even while a subject is waiting for its first piece.
type Drawing = {
  path: string;
  lights: [number, number][];
  joints: [number, number][];
  color: string;
};
const drawings: Record<Topic, Drawing> = {
  journal: {
    // A folded paper plane.
    path: 'M15 58 181 11 121 122 88 79 65 107 60 74Z M60 74 181 11 88 79 M65 107 88 79',
    lights: [
      [181, 11],
      [15, 58],
      [121, 122],
    ],
    joints: [
      [60, 74],
      [88, 79],
      [65, 107],
      [104, 33],
    ],
    color: '#ffccdc',
  },
  science: {
    // A planet and its orbit.
    path: 'M31 109 49 57 96 20 155 41 174 88 109 120 64 114Z M49 57 104 72 155 41 M104 72 109 120',
    lights: [
      [104, 72],
      [31, 109],
      [174, 88],
    ],
    joints: [
      [49, 57],
      [155, 41],
      [96, 20],
      [109, 120],
      [64, 114],
    ],
    color: '#a1eafa',
  },
  ml: {
    // Three layers of a network.
    path: 'M16 45 91 10 182 49 108 122 27 103 91 10 M16 45 100 65 182 49 M27 103 100 65 174 104 91 10 M16 45 108 122 174 104',
    lights: [
      [100, 65],
      [16, 45],
      [182, 49],
    ],
    joints: [
      [108, 122],
      [91, 10],
      [27, 103],
      [174, 104],
    ],
    color: '#d6c1ff',
  },
  hpc: {
    // Parallel edges of a cube.
    path: 'M29 40 102 6 174 39 102 74Z M29 40 29 99 102 132 174 98 174 39 M102 74V132 M29 99 102 65 174 98 M102 6V65',
    lights: [
      [102, 74],
      [29, 40],
      [174, 39],
    ],
    joints: [
      [102, 6],
      [29, 99],
      [174, 98],
      [102, 132],
      [102, 65],
    ],
    color: '#ffdc9f',
  },
};

export default function Constellation({
  topic,
  stars,
  selected,
  select,
}: {
  topic: Topic;
  stars: Star[];
  selected?: Star;
  select: (item: Topic | Star) => void;
}) {
  const { path, lights, joints, color } = drawings[topic];
  // Follow a star picked from the index or telescope, even on a later page.
  const position = selected ? stars.indexOf(selected) : -1;
  const selectedPage = Math.max(0, Math.floor(position / lights.length));
  const [paging, setPaging] = useState({ position, page: selectedPage });
  const page = paging.position === position ? paging.page : selectedPage;
  if (paging.position !== position) setPaging({ position, page });
  const pages = Math.ceil(stars.length / lights.length);
  const start = page * lights.length;
  const shown = stars.slice(start, start + lights.length);
  return (
    <section
      className={`constellation sky-${topic}`}
      aria-label={topics[topic]}
      style={{ '--starlight': color } as CSSProperties}
    >
      <div className="star-figure">
        <button
          className="sky-topic"
          onClick={() => select(topic)}
          aria-label={`Explore ${topics[topic]}`}
        >
          <svg viewBox="0 0 200 140" aria-hidden="true">
            {topic === 'science' && (
              <ellipse
                className="star-orbit"
                cx="100"
                cy="70"
                rx="105"
                ry="26"
                transform="rotate(-24 100 70)"
              />
            )}
            {topic === 'journal' && (
              <path className="star-orbit" d="M65 107Q27 154 4 124T24 121Q28 144-14 136" />
            )}
            <path className="star-lines" d={path} />
            {[...joints, ...lights.slice(shown.length)].map(([x, y]) => (
              <circle key={x + '-' + y} cx={x} cy={y} r="2.6" />
            ))}
          </svg>
          <span>{topics[topic]}</span>
        </button>
        {shown.map((star, i) => (
          <button
            key={star.path}
            className="writing-star"
            data-selected={star === selected || undefined}
            aria-label={star.article.title}
            style={{
              left: lights[i][0] / 2 + '%',
              top: lights[i][1] / 1.4 + '%',
              animationDelay: i * -1.3 + 's',
            }}
            onClick={() => select(star)}
          >
            <span className="star-glow" aria-hidden="true" />
            <span className="star-tip" lang={textLanguage(star.article.title)} aria-hidden="true">
              {star.article.title}
            </span>
          </button>
        ))}
      </div>
      {pages > 1 && (
        <button
          className="more-stars"
          aria-label={`More stars in ${topics[topic]}, page ${page + 1} of ${pages}`}
          onClick={() => setPaging({ position, page: (page + 1) % pages })}
        >
          {page + 1} / {pages} →
        </button>
      )}
    </section>
  );
}
