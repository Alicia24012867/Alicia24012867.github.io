import { useId } from 'react';
import './stamps.css';

const dayMonth = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' });
// Waves run out from the ring, each from just beside it at its own height.
const waves = [14, 26, 38, 50, 62].map((y) => ({
  y,
  x: (41.5 + Math.sqrt(36.5 ** 2 - (y - 38) ** 2)).toFixed(1),
}));

/** The mark a post office puts over a stamp: a ring with words round a day, and waves. */
export default function Postmark({ words, date }: { words: string; date: Date }) {
  const ring = useId();
  return (
    <svg className="postmark" viewBox="0 0 156 76" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        <circle cx="38" cy="38" r="36.5" strokeWidth="1.4" />
        <circle cx="38" cy="38" r="22.5" strokeWidth="0.9" />
        <g className="postmark-waves" strokeWidth="1.4" strokeLinecap="round">
          {waves.map(({ x, y }) => (
            <path key={y} d={`M${x} ${y}q9-7 18 0t18 0 18 0 18 0`} />
          ))}
        </g>
      </g>
      <path id={ring} d="M38 64.5a26.5 26.5 0 1 1 .01 0" fill="none" />
      <g fill="currentColor">
        <text className="postmark-ring">
          <textPath href={`#${ring}`} textLength="160">
            {words}
          </textPath>
        </text>
        <text x="38" y="37" textAnchor="middle">
          {dayMonth.format(date)}
        </text>
        <text x="38" y="47" textAnchor="middle">
          {date.getFullYear()}
        </text>
      </g>
    </svg>
  );
}
