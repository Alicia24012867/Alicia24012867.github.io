import type { CSSProperties } from 'react';
import { sky } from '../config/sky';
import { byHour } from './clock';
import Moon from './Moon';

const byNight = byHour({ '--light': 'night' });
const bySun = byHour({ '--way': 'sunWay', '--height': 'sunHeight' });
const byMoon = byHour({ '--way': 'moonWay', '--height': 'moonHeight' });

/** The moon takes a shallower, wider arc on phones. Leave room for it in both skies. */
const bright = [
  { x: 2.1, y: 25, phoneX: 6, phoneY: 6, size: 13, seconds: 8.7 },
  { x: 22, y: 5, phoneX: 18, phoneY: 38, size: 23, seconds: 11.2 },
  { x: 36, y: 11, phoneX: 34, phoneY: 23, size: 17, seconds: 9.6 },
  { x: 86, y: 3, phoneX: 64, phoneY: 4, size: 11, seconds: 12.5 },
  { x: 95, y: 18, phoneX: 45, phoneY: 31, size: 19, seconds: 10.3 },
];

/**
 * What is in the picture's sky (.painted-sky), which she looks into: the sun or the moon, where the
 * hour has brought it, and once it is dark the stars, and lights in the town by the sea.
 */
export default function SunAndMoon() {
  if (!sky.light) return null;
  return (
    <span className="sun-and-moon" aria-hidden="true">
      <i className="stars" ref={byNight} />
      <span className="bright-stars" ref={byNight}>
        {bright.map(({ x, y, phoneX, phoneY, size, seconds }, place) => (
          <i
            key={place}
            style={
              {
                '--wide': `${y}% auto auto ${x}%`,
                '--narrow': `${phoneY}% auto auto ${phoneX}%`,
                width: size,
                animationDuration: `${seconds}s`,
                animationDelay: `${place * -2.3}s`,
              } as CSSProperties
            }
          />
        ))}
      </span>
      <i className="town" ref={byNight} />
      <span className="sun-way" ref={bySun}>
        <i className="sun" />
        <Moon />
      </span>
      <span className="moon-way" ref={byMoon}>
        <Moon />
      </span>
    </span>
  );
}
