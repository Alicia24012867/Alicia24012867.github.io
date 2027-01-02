import Part from '../components/layout/Part';
import { profile } from '../config/profile';
import Milestone from './Milestone';
import tsinghua from './tsinghua.webp?url';

const emblems: Record<string, string> = {
  'Tsinghua University': tsinghua,
};

/** Schools and degrees. */
export default function Education() {
  return (
    <Part id="education" title="Education">
      <ol className="entries">
        {profile.education.map(({ period, school, url, degree }) => {
          const emblem = emblems[school];
          return (
            <Milestone
              key={`${period}-${school}`}
              className="education"
              place={school}
              url={url}
              period={period}
              about={degree}
            >
              {emblem && (
                <img
                  className="education-emblem"
                  src={emblem}
                  alt=""
                  width="42"
                  height="42"
                  decoding="async"
                />
              )}
            </Milestone>
          );
        })}
      </ol>
    </Part>
  );
}
