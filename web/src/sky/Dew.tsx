import './dew.css';

/** A little lens on a petal. Its glint follows the daylight. */
export default function Dew({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g className="dew" transform={`translate(${x} ${y}) scale(${size})`} stroke="none">
      <circle r="2.4" fill="#9acaf3" stroke="#527ca388" strokeWidth=".6" />
      <circle cx="-.7" cy="-.8" r=".95" fill="white" />
      <path d="M-1 -8 Q-.5 -2 5 -1 Q-.5 -.5 -1 5 Q-1.5 -.5 -7 -1 Q-1.5 -2 -1 -8" fill="white" />
    </g>
  );
}
