import { byHour } from './clock';
import Moon from './Moon';
import { SkyLight } from './Sky';

const bySun = byHour({ '--way': 'sunWay' });
const byMoon = byHour({ '--way': 'moonWay' });

/** The sky in a small round window: the sun and the moon come up out of the sea and go over it. */
export default function SkyDial() {
  return (
    <span className="sky-dial" aria-hidden="true">
      <span className="dial-window">
        <SkyLight />
        <span className="dial-way" ref={bySun}>
          <i />
        </span>
        <span className="dial-way" ref={byMoon}>
          <Moon />
        </span>
        <i className="dial-cloud" />
        <i className="dial-sea" />
      </span>
    </span>
  );
}
