import { useId, useState } from 'react';

const day = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' });
// Waves run out from the ring, each from just beside it at its own height.
const waves = [14, 26, 38, 50, 62].map((y) => ({
  y,
  x: (41.5 + Math.sqrt(36.5 ** 2 - (y - 38) ** 2)).toFixed(1),
}));

/** A stamp of the sky above, and over it the mark of a letter posted today. */
export default function Postage() {
  const ring = useId();
  const [today] = useState(() => new Date());
  return (
    <div className="postage" aria-hidden="true">
      <div className="stamp">
        <div className="stamp-paper">
          <div className="stamp-picture">
            <img
              src={`${import.meta.env.BASE_URL}images/summer-sky.webp`}
              alt=""
              width="1536"
              height="1024"
              loading="lazy"
            />
          </div>
          <span>
            Sky mail
            <i />
          </span>
        </div>
      </div>
      <svg className="postmark" viewBox="0 0 156 76">
        <g fill="none" stroke="currentColor">
          <circle cx="38" cy="38" r="36.5" strokeWidth="1.4" />
          <circle cx="38" cy="38" r="22.5" strokeWidth="0.9" />
          {waves.map(({ x, y }) => (
            <path
              key={y}
              d={`M${x} ${y}q9-7 18 0t18 0 18 0 18 0`}
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          ))}
        </g>
        <path id={ring} d="M38 64.5a26.5 26.5 0 1 1 .01 0" fill="none" />
        <g fill="currentColor">
          <text className="postmark-ring">
            <textPath href={`#${ring}`} textLength="160">
              NYMPHILIA · UNDER ONE SKY ·
            </textPath>
          </text>
          <text x="38" y="37" textAnchor="middle">
            {day.format(today)}
          </text>
          <text x="38" y="47" textAnchor="middle">
            {today.getFullYear()}
          </text>
        </g>
      </svg>
    </div>
  );
}
