import Part from '../components/layout/Part';
import { profile } from '../config/profile';
import tsinghua from './tsinghua.webp';

const emblems: Record<string, string> = {
  'Tsinghua University': tsinghua,
};

/** Schools and degrees, in the same two-column rhythm as the rest of the site. */
export default function Education() {
  return (
    <Part id="education" title="Education">
      <ol className="education-list">
        {profile.education.map(({ period, school, url, degree }) => {
          const emblem = emblems[school];
          return (
            <li className="education-item" key={`${period}-${school}`}>
              <p className="education-period">{period}</p>
              <div className={emblem ? 'education-school has-emblem' : 'education-school'}>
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
                <h3>
                  {url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      {school}
                      <span className="education-arrow" aria-hidden="true">
                        ↗
                      </span>
                    </a>
                  ) : (
                    school
                  )}
                </h3>
                <p className="education-degree">{degree}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </Part>
  );
}
