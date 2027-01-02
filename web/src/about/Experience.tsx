import Part from '../components/layout/Part';
import type { Job } from '../config/profile';
import Milestone from './Milestone';

/** Where Alicia has worked, as what, and on what. */
export default function Experience({ jobs }: { jobs: Job[] }) {
  return (
    <Part id="experience" title="Experience">
      <ol className="entries">
        {jobs.map(({ period, place, url, role, work }) => (
          <Milestone
            key={`${period}-${place}`}
            place={place}
            url={url}
            period={period}
            about={[role, work].filter(Boolean).join('\u00a0· ')}
          />
        ))}
      </ol>
    </Part>
  );
}
