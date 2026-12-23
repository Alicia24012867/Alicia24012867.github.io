import { useMediaQuery } from '../hooks/useMediaQuery';
import { byHour, passDay, useNow } from '../sky/clock';
import ClockTime from '../sky/ClockTime';
import SkyDial from '../sky/SkyDial';
import { changeWeather, useWeather } from '../sky/weather';
import WeatherGlass from '../sky/WeatherGlass';
import { skyMood } from './skyMood';

const day = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' });
const byNight = byHour({ '--light': 'night' });

/**
 * The note in the homepage's sky: the visitor's local time, the weather that is in the skies of the
 * site just now, and a word for the day.
 */
export default function SkyNote() {
  const now = useNow();
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { id, name, line, clouds = 0, fog = 0 } = useWeather();
  const mood = skyMood(now, Math.max(clouds, fog) >= 0.4);
  return (
    <div className="sky-note" ref={byNight}>
      <div className="sky-note-clock">
        <SkyDial ring />
        <div>
          <ClockTime />
          <span className="sky-note-date">{day.format(now)}</span>
        </div>
        {!calm && (
          <button
            type="button"
            aria-label="Watch a day go by"
            title="Watch a day go by"
            onClick={() => passDay()}
          />
        )}
      </div>
      <div className="sky-note-weather">
        <WeatherGlass />
        {/* It comes in anew with each weather. */}
        <div key={id}>
          <span className="sky-note-label">In this sky</span>
          <strong>{name}</strong>
          <p>{line}</p>
        </div>
        <button
          type="button"
          aria-label={`${name} in this sky. Let another weather come`}
          title="Let another weather come"
          onClick={changeWeather}
        />
      </div>
      <p className={`sky-note-mood${mood.ordinary ? ' is-ordinary' : ''}`}>
        <span className="sky-note-label">{mood.label}</span> {mood.line}
      </p>
    </div>
  );
}
