import SummerSky from '../sky/SummerSky';
import './portrait.css';

/** The face in the homepage's picture, in a round frame. */
export default function Portrait() {
  return (
    <span className="portrait">
      <SummerSky alt="Alicia, drawn with silver-lilac hair and a star hairpin" loading="lazy" />
    </span>
  );
}
