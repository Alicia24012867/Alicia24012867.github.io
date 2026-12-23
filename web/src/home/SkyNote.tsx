import { useMediaQuery } from '../hooks/useMediaQuery';
import { byHour, passDay, useNow } from '../sky/clock';
import ClockTime from '../sky/ClockTime';
import SkyDial from '../sky/SkyDial';
import { skyMood } from './skyMood';

const day = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' });
const byNight = byHour({ '--light': 'night' });

/** The clock in the homepage's sky: the visitor's local time, and the mood of that time of day. */
export default function SkyNote() {
  const now = useNow();
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const mood = skyMood(now);
  return (
    <div className="sky-note" ref={byNight}>
      <SkyDial ring />
      <div className="sky-note-clock">
        <ClockTime />
        <span className="sky-note-date">{day.format(now)}</span>
      </div>
      <div className="sky-note-mood">
        <span className="sky-note-label">{mood.label}</span>
        <p>{mood.line}</p>
      </div>
      {/* The whole card is its button. */}
      {!calm && (
        <button
          className="sky-note-pass"
          type="button"
          aria-label="Watch a day go by"
          title="Watch a day go by"
          onClick={() => passDay()}
        />
      )}
    </div>
  );
}
