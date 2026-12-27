// A sprig of cosmos and forget-me-nots, tucked under the tape.
function Blossom({
  x,
  y,
  size,
  color,
  petals,
}: {
  x: number;
  y: number;
  size: number;
  color: string;
  petals: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${x}) scale(${size})`} fill={color}>
      {Array.from({ length: petals }, (_, i) => (
        <g key={i} transform={`rotate(${(i * 360) / petals}) scale(1 ${1 - (i % 3) * 0.06})`}>
          <path d="M0 3C-4-2-18-19-10-29Q-6-33-2-29Q1-34 5-30Q15-32 12-20Q10-9 0 3" opacity=".83" />
          <path d="M-5-24Q-1-8 0-5L4-21 3-5 7-13 0 1Z" fill="#fff6eb" opacity=".4" />
        </g>
      ))}
      <circle r="7" fill="#d39542" />
      <circle r="5.6" fill="#ffdc86" stroke="#ffeab4" strokeWidth="3" strokeDasharray="2 2" />
    </g>
  );
}

export default function PressedFlowers() {
  return (
    <div className="album-flowers" aria-hidden="true">
      <svg viewBox="0 0 220 196">
        <g fill="none" stroke="#659883" strokeWidth="1.8" strokeLinecap="round">
          <path d="M33 184Q103 110 141 39M39 185Q71 123 84 70M31 179Q119 124 170 99" />
          <path d="M56 155Q134 142 192 121M100 109Q118 75 175 66M67 130Q51 102 41 92" />
        </g>
        <g fill="#7da994">
          <path d="M78 136Q89 110 136 113Q112 133 78 136M107 98Q84 70 102 27Q109 71 107 98" />
          <path d="M63 144Q24 146 11 111Q51 123 63 144M132 81Q151 48 191 43Q168 68 132 81" />
          <path
            fill="#a4b982"
            d="M90 147Q114 138 148 167Q114 168 90 147M74 111Q55 87 58 52Q77 80 74 111"
          />
          <path
            fill="#608f80"
            d="M66 154Q108 153 116 184Q86 174 66 154M117 142Q159 115 200 145Q161 141 117 142"
          />
        </g>
        <g stroke="#f4edc1" strokeWidth="1" fill="none" opacity=".7">
          <path d="M80 134L125 117M64 143L19 118M107 97L102 47M91 147L131 161M66 154L104 174" />
        </g>
        <Blossom x={139} y={39} size={1.14} color="#e790ad" petals={8} />
        <Blossom x={83} y={72} size={0.72} color="#ac98d7" petals={7} />
        <Blossom x={164} y={98} size={0.68} color="#81addf" petals={5} />
        <Blossom x={185} y={76} size={0.46} color="#779acf" petals={5} />
        <Blossom x={193} y={119} size={0.37} color="#9ac4ee" petals={5} />
        <Blossom x={42} y={94} size={0.48} color="#e5a0b1" petals={6} />
      </svg>
    </div>
  );
}
