import { useMediaQuery } from '../hooks/useMediaQuery';
import { passDay, useNow } from '../sky/clock';
import ClockTime from '../sky/ClockTime';
import SkyDial from '../sky/SkyDial';
import { changeWeather, useWeather } from '../sky/weather';
import { wordOfDay } from './wordOfDay';

/**
 * One line under the greeting: the visitor's local time, the weather that is in this sky, and on
 * a day of note a word for it. A press on the time lets a day go by, and one on the weather brings
 * another.
 */
export default function SkyNote() {
  const now = useNow();
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { name, line, clouds = 0, fog = 0 } = useWeather();
  const word = wordOfDay(now, Math.max(clouds, fog) >= 0.4);
  const time = (
    <>
      <SkyDial />
      <ClockTime />
    </>
  );
  return (
    <div className="sky-note">
      {calm ? (
        <span>{time}</span>
      ) : (
        <button type="button" title="Watch a day go by" onClick={() => passDay()}>
          {time}
        </button>
      )}
      <button
        type="button"
        aria-label={`${name} in this sky. Let another weather come`}
        title={line}
        onClick={changeWeather}
      >
        {name}
      </button>
      {word && <p>{word}</p>}
    </div>
  );
}
