import { byHour, useNow } from './clock';
import Moon from './Moon';
import { SkyLight } from './Sky';

const bySun = byHour({ '--way': 'sunWay' });
const byMoon = byHour({ '--way': 'moonWay' });

/**
 * The sky in a small round window: the sun and the moon come up out of the sea and go over it. The
 * ring around it, where there is one, fills as the hour goes by, and a spark goes round with the
 * seconds.
 */
export default function SkyDial({ ring = false }: { ring?: boolean }) {
  const now = useNow();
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
      {ring && (
        <>
          <svg className="dial-ring" viewBox="-32 -32 64 64">
            <circle r="31" />
            <circle r="31" pathLength="60" strokeDasharray={`${now.getMinutes()} 60`} />
          </svg>
          {/* Set right again with each minute. */}
          <i
            className="dial-second"
            key={now.getTime()}
            style={{ animationDelay: `${-(now.getTime() % 60_000)}ms` }}
          />
        </>
      )}
    </span>
  );
}
