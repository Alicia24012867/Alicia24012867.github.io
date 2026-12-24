import { useId, type ReactNode } from 'react';
import '../src/styles/doodle.css';
import './constellation.css';

const star = 'M0-9C.8-2.2 2.2-.8 9 0 2.2.8.8 2.2 0 9-.8 2.2-2.2.8-9 0-2.2-.8-.8-2.2 0-9Z';

/** A piece of knowledge on a card of its own. */
function Piece({
  at,
  turned,
  size,
  children,
}: {
  at: [number, number];
  turned: number;
  size: number;
  children: ReactNode;
}) {
  return (
    <g transform={`translate(${at.join(' ')}) rotate(${turned}) scale(${size})`}>
      <rect className="piece-shade" x="-28" y="-24" width="56" height="56" rx="15" />
      <rect className="piece" x="-28" y="-28" width="56" height="56" rx="15" strokeWidth="1.2" />
      {children}
    </g>
  );
}

/** Cards joined to a constellation: a formula, a source, an interface, an algorithm. */
export default function Constellation() {
  const id = useId();
  return (
    <svg className="constellation" viewBox="0 0 320 244">
      <defs>
        <radialGradient id={`${id}glow`} className="doodle-glow">
          <stop />
          <stop offset="1" />
        </radialGradient>
      </defs>
      <ellipse cx="160" cy="126" rx="172" ry="118" fill={`url(#${id}glow)`} />
      <g className="ways" fill="none" strokeWidth="1.4" strokeLinecap="round">
        <path d="M162 120 78 74M162 120 226 58M162 120 254 158M162 120 104 184" />
        <path d="M78 74Q148 28 226 58T254 158Q186 226 104 184T78 74" strokeDasharray="1 7" />
      </g>
      <g className="waystones">
        <circle cx="120" cy="97" r="2.6" />
        <circle cx="194" cy="89" r="2.2" />
        <circle cx="208" cy="139" r="2.6" />
        <circle cx="133" cy="152" r="2.2" />
      </g>
      <Piece at={[78, 74]} turned={-8} size={1.06}>
        <path className="sign is-blue" d="M10-11H-10L2 0-10 11H10" />
      </Piece>
      <Piece at={[226, 58]} turned={7} size={0.92}>
        <path className="sign is-pink" d="M-7-8-15 0-7 8M7-8 15 0 7 8M3-13-3 13" />
      </Piece>
      <Piece at={[254, 158]} turned={-6} size={1}>
        <path
          className="sign is-lilac"
          d="M-6-13Q-11-13-11-8V-4Q-11 0-15 0-11 0-11 4V8Q-11 13-6 13M6-13Q11-13 11-8V-4Q11 0 15 0 11 0 11 4V8Q11 13 6 13M-4 0H-3.9M4 0H3.9"
        />
      </Piece>
      <Piece at={[104, 184]} turned={6} size={0.96}>
        <path className="sign is-gold" d="M0-8V-3M0-3-10 6M0-3 10 6" />
        <g className="sign is-gold">
          <circle cy="-11" r="4" />
          <circle cx="-11" cy="9" r="4" />
          <circle cx="11" cy="9" r="4" />
        </g>
      </Piece>
      <path className="doodle-star is-lit" d={star} transform="translate(162 120) scale(2)" />
      <path className="doodle-star" d={star} transform="translate(148 30) scale(.8)" />
      <path className="doodle-star is-blue" d={star} transform="translate(292 96) scale(.7)" />
      <path className="doodle-star is-blue" d={star} transform="translate(38 134) scale(.8)" />
      <path className="doodle-star" d={star} transform="translate(188 214) scale(.6)" />
    </svg>
  );
}
