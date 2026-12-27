import '../content/entry.css';
import Part from '../components/layout/Part';
import { profile } from '../config/profile';
import tsinghua from './tsinghua.webp?url';

const emblems: Record<string, string> = {
  'Tsinghua University': tsinghua,
};

/** Schools and degrees, set like everything else in a list: the name, the years, and a line. */
export default function Education() {
  return (
    <Part id="education" title="Education">
      <ol className="entries">
        {profile.education.map(({ period, school, url, degree }) => {
          const emblem = emblems[school];
          return (
            <li className="entry education" key={`${period}-${school}`}>
              <h3>
                {url ? (
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    {school}
                  </a>
                ) : (
                  school
                )}
              </h3>
              <p className="entry-day">{period}</p>
              <p>{degree}</p>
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
            </li>
          );
        })}
      </ol>
    </Part>
  );
}
