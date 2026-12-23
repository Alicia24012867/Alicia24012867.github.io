import { passDay, useNow } from './clock';
import ClockTime from './ClockTime';
import SkyDial from './SkyDial';

const day = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' });

/**
 * The visitor's local time in the header, unless a larger clock is in sight. The header of a phone
 * has no room for it: there it is in the menu, with the date.
 */
export default function HeaderClock({ hidden = false, dated = false }) {
  const date = day.format(useNow());
  return (
    <span
      className={`header-clock${dated ? ' is-dated' : ''}${hidden ? ' is-away' : ''}`}
      title={`${date}, your local time`}
      // A little extra for the curious, like the stars in the homepage's sky.
      onClick={() => passDay()}
    >
      <SkyDial />
      <ClockTime />
      {dated && <span className="header-date">{date}</span>}
    </span>
  );
}
