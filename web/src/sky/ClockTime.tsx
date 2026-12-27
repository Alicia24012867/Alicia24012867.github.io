import { useEffect, useRef } from 'react';
import { useSkyMinute } from './useSky';
import { clockText } from './hours';

/** Whether the visitor's system tells the time in two halves of twelve hours. */
export const twelve = !!new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions()
  .hour12;

/** The time in figures, of which only those that change move. While a day goes by, they run. */
export default function ClockTime() {
  const hours = useSkyMinute() / 60;
  const { time, half } = clockText(hours, twelve);
  const before = useRef(time);
  useEffect(() => {
    before.current = time;
  }, [time]);
  return (
    <time
      className={`clock-time${half ? ' is-twelve' : ''}`}
      dateTime={clockText(hours, false).time}
    >
      <span className="visually-hidden">{half ? `${time} ${half}` : time}</span>
      <span aria-hidden="true">
        {[...time].map((figure, place) => (
          <span
            key={`${place}${figure}`}
            className={
              figure === ':' ? 'clock-colon' : figure === before.current[place] ? '' : 'is-new'
            }
          >
            {figure}
          </span>
        ))}
        {half && <small>{half}</small>}
      </span>
    </time>
  );
}
