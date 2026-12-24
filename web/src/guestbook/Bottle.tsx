import { useId } from 'react';

/** A letter in a bottle, come in on the waves: the sign over the guestbook. */
export default function Bottle() {
  const id = useId();
  return (
    <div className="bottle" aria-hidden="true">
      {/* The water behind it, the bottle, and the water it lies in: three sheets, so that it can rock. */}
      <svg className="bottle-water is-behind" viewBox="0 0 300 180">
        <defs>
          <linearGradient id={`${id}behind`}>
            <stop className="water-edge" />
            <stop className="water-far" offset="0.5" />
            <stop className="water-edge" offset="1" />
          </linearGradient>
        </defs>
        <path
          d="M6 112q17-9 34 0t34 0 34 0 34 0 34 0 34 0 34 0 34 0C262 146 40 146 6 112Z"
          fill={`url(#${id}behind)`}
        />
      </svg>
      <svg className="bottle-itself" viewBox="0 0 300 180">
        <defs>
          <linearGradient id={`${id}glass`} x2="0" y2="1">
            <stop className="glass-light" />
            <stop className="glass-deep" offset="1" />
          </linearGradient>
        </defs>
        <g transform="translate(74 118) rotate(-17)">
          <path
            className="cork"
            d="M160-7.5h15.5q2.5 0 2.5 2.5V5q0 2.5-2.5 2.5H160Z"
            strokeWidth="1.2"
          />
          <g className="letter" strokeWidth="1.3" strokeLinejoin="round">
            <path d="M12-13H86q7 0 7 13T86 13H12Q19 13 19 0T12-13Z" />
            <ellipse cx="12" cy="0" rx="6" ry="13" />
            <path d="M12-6.5q3.2 1 3.2 6.5T12 5.5" fill="none" />
          </g>
          <path className="ribbon" d="M49-13.5h7.5q4 13.5 0 27H49q4-13.5 0-27Z" />
          <path
            className="ribbon"
            d="M54-1C46-13 35-11 39-3.5 41 0 48 1 54 .5 60 1 68 0 70-3.5 73-11 62-13 54-1Z"
          />
          <path
            className="glass"
            d="M10-25H98C118-25 123-9.5 139-9H157V9H139C123 9.5 118 25 98 25H10C-3 25-9 15-9 0S-3-25 10-25Z"
            fill={`url(#${id}glass)`}
            strokeWidth="1.6"
          />
          <rect
            className="glass"
            x="155"
            y="-12"
            width="8"
            height="24"
            rx="3"
            strokeWidth="1.6"
            fill={`url(#${id}glass)`}
          />
          <path
            className="shine"
            d="M12-17.5H88M97-16.5q8 1.5 14 6"
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
          />
        </g>
        <path
          className="bottle-star"
          d="M232 30c1.3 8.3 3 10 11.3 11.3-8.3 1.3-10 3-11.3 11.3-1.3-8.3-3-10-11.3-11.3 8.3-1.3 10-3 11.3-11.3Z"
        />
        <path
          className="bottle-star is-small"
          d="M62 44c.8 5 1.8 6 6.8 6.8-5 .8-6 1.8-6.8 6.8-.8-5-1.8-6-6.8-6.8 5-.8 6-1.8 6.8-6.8Z"
        />
      </svg>
      <svg className="bottle-water" viewBox="0 0 300 180">
        <defs>
          <linearGradient id={`${id}before`}>
            <stop className="water-edge" />
            <stop className="water-near" offset="0.5" />
            <stop className="water-edge" offset="1" />
          </linearGradient>
        </defs>
        <path
          d="M14 128q17-10 34 0t34 0 34 0 34 0 34 0 34 0 34 0 34 0C252 170 48 170 14 128Z"
          fill={`url(#${id}before)`}
        />
        <path
          className="water-crest"
          d="M48 128q17 9 34 0t34 0 34 0 34 0 34 0M96 143q12 6 24 0t24 0 24 0"
          fill="none"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
