import { useId } from 'react';
import '../styles/doodle.css';

/** One petal of styles/flower.svg, from its base. */
const petal =
  'M0 0C1.7-.9 4.2-3.7 3.9-6.7 3.6-9 1.8-10.3.75-9.9.35-9.7.12-9.3 0-8.85-.12-9.3-.35-9.7-.75-9.9-1.8-10.3-3.6-9-3.9-6.7-4.2-3.7-1.7-.9 0 0Z';
const star = 'M0-9C.8-2.2 2.2-.8 9 0 2.2.8.8 2.2 0 9-.8 2.2-2.2.8-9 0-2.2-.8-.8-2.2 0-9Z';

/** Where the petals are that have left the page: how large, how far turned, and which colour. */
const petals: [x: number, y: number, size: number, turned: number, colour: string][] = [
  [240, 82, 1.5, 62, 'pink'],
  [262, 58, 1.8, 28, 'pink'],
  [234, 40, 1.2, -24, 'lilac'],
  [288, 74, 1.1, 98, 'blue'],
  [286, 32, 1.5, 48, 'pink'],
  [250, 14, 1.25, 12, 'pink'],
  [204, 20, 1.45, -52, 'pink'],
  [170, 38, 1, -88, 'blue'],
  [148, 10, 1.3, -40, 'lilac'],
  [112, 40, 1.05, -70, 'pink'],
];

/** An open book whose page turns into petals: the picture over the posts. */
export default function OpenBook() {
  const id = useId();
  return (
    <svg className="open-book" viewBox="0 0 320 244">
      <defs>
        <radialGradient id={`${id}glow`} className="doodle-glow">
          <stop />
          <stop offset="1" />
        </radialGradient>
        <linearGradient id={`${id}fold`} gradientUnits="userSpaceOnUse" x1="126" x2="194">
          <stop className="fold-edge" />
          <stop className="fold" offset="0.5" />
          <stop className="fold-edge" offset="1" />
        </linearGradient>
        <linearGradient id={`${id}leaf`} x1="0" x2="1" y1="0.9" y2="0.1">
          <stop className="leaf-foot" />
          <stop className="leaf" offset="0.7" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="140" rx="172" ry="112" fill={`url(#${id}glow)`} />
      <path
        className="ribbon"
        d="M155 196C154 212 150 224 143 236L152 233 159 240C164 226 165 212 165 198Z"
      />
      <path
        className="cover"
        d="M160 212C131 198 88 193 41 201L28 117C78 106 126 110 160 126 194 110 242 106 292 117L279 201C232 193 189 198 160 212Z"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <g className="leaves" strokeWidth="1" strokeLinejoin="round">
        <path d="M160 206C131 191 90 187 47 194L36 115C82 105 128 109 160 125 192 109 238 105 284 115L273 194C230 187 189 191 160 206Z" />
        <path d="M160 202C131 187 92 183 49 190L39 112C84 102 128 106 160 122 192 106 236 102 281 112L271 190C228 183 189 187 160 202Z" />
        <path
          className="is-open"
          d="M160 198C132 183 94 179 51 186L41 108C86 98 129 102 160 118 191 102 234 98 279 108L269 186C226 179 188 183 160 198Z"
        />
      </g>
      <path
        d="M160 198C132 183 94 179 51 186L41 108C86 98 129 102 160 118 191 102 234 98 279 108L269 186C226 179 188 183 160 198Z"
        fill={`url(#${id}fold)`}
      />
      <g className="lines" fill="none" strokeWidth="3" strokeLinecap="round">
        <path d="M58 122C90 115 120 118 146 129M60 136C92 129 121 132 147 143M62 150C93 143 122 146 147 157M64 164C82 160 98 160 114 163" />
        <path d="M174 157C198 145 226 141 256 146M174 171C196 160 218 156 238 157" />
      </g>
      <g className="flower" transform="translate(248 124) skewY(-4) scale(1.2)">
        {[0, 72, 144, 216, 288].map((turned) => (
          <path key={turned} d={petal} transform={`rotate(${turned})`} />
        ))}
        <circle r="2" />
      </g>
      {/* The page on the turn, and what flies from it. */}
      <path
        className="turning"
        d="M160 118C169 84 188 60 215 50 220 74 225 100 227 126 202 134 176 162 160 198Z"
        fill={`url(#${id}leaf)`}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        className="lines"
        d="M172 122C180 98 194 80 212 70M174 140C182 116 196 98 214 88M176 156C184 134 196 118 212 108"
        fill="none"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {petals.map(([x, y, size, turned, colour]) => (
        <path
          key={`${x} ${y}`}
          className={`petal is-${colour}`}
          d={petal}
          transform={`translate(${x} ${y}) rotate(${turned}) scale(${size})`}
        />
      ))}
      <path className="doodle-star" d={star} transform="translate(82 74)" />
      <path className="doodle-star is-blue" d={star} transform="translate(306 116) scale(.62)" />
      <path className="doodle-star is-blue" d={star} transform="translate(52 44) scale(.5)" />
    </svg>
  );
}
