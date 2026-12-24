/** A fountain pen, its nib on the left and lowest: where it stands, it writes. */
export default function Pen() {
  return (
    <svg className="postcard-pen" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <linearGradient id="pen-barrel" x2="0" y2="1">
          <stop stopColor="#7ea3cf" />
          <stop offset=".3" stopColor="#3f6595" />
          <stop offset="1" stopColor="#213c62" />
        </linearGradient>
        <linearGradient id="pen-gold" x2="0" y2="1">
          <stop stopColor="#fff0c4" />
          <stop offset=".5" stopColor="#e2b964" />
          <stop offset="1" stopColor="#b98a3b" />
        </linearGradient>
      </defs>
      <g transform="translate(2 118) rotate(-50)">
        <path d="M0 0 18-4.6q5-.8 8-.6v10.4q-3 .2-8-.6Z" fill="url(#pen-gold)" />
        <path d="M3 0h14" stroke="#8a6428" strokeWidth=".7" />
        <path d="M25-5.4q12-1.4 20-1.8v14.4q-8-.4-20-1.8Z" fill="#1c3252" />
        <path d="M44-7.4h4v14.8h-4Z" fill="url(#pen-gold)" />
        <path
          d="M48-7.6q46-2 82-.6 9 .8 11 4.6 1 3.6 0 7.2-2 3.8-11 4.6-36 1.4-82-.6Z"
          fill="url(#pen-barrel)"
        />
        <path d="M128-8.2h3v16.4h-3Z" fill="url(#pen-gold)" />
      </g>
    </svg>
  );
}
