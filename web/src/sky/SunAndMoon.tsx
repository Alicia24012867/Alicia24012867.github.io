import { sky } from '../config/sky';
import { byHour } from './clock';
import Moon from './Moon';

const byNight = byHour({ '--light': 'night' });
const bySun = byHour({ '--way': 'sunWay', '--height': 'sunHeight' });
const byMoon = byHour({ '--way': 'moonWay', '--height': 'moonHeight' });

/** Where a few of the brighter stars twinkle, in parts of the sky, and how large they are. */
const bright = [
  [45, 21, 9],
  [50.5, 34, 7],
  [57, 8, 11],
  [62, 27, 6],
  [88.5, 13, 8],
  [91.5, 5, 6],
];

/**
 * What is in the picture's sky (.painted-sky), which she looks into: the sun or the moon, where the
 * hour has brought it, and once it is dark the stars, and lights in the town by the sea.
 */
export default function SunAndMoon() {
  if (!sky.light) return null;
  return (
    <>
      <span className="sun-and-moon" aria-hidden="true">
        <i className="stars" ref={byNight} />
        <i className="town" ref={byNight} />
        <span className="sun-way" ref={bySun}>
          <i className="sun" />
          <Moon />
        </span>
        <span className="moon-way" ref={byMoon}>
          <Moon />
        </span>
      </span>
      <span className="bright-stars" aria-hidden="true" ref={byNight}>
        {bright.map(([x, y, size], place) => (
          <i
            key={place}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: size * 2,
              animationDelay: `${place * -1.3}s`,
            }}
          />
        ))}
      </span>
    </>
  );
}
