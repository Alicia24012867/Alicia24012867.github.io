import '../content/entry.css';
import Part from '../components/layout/Part';
import { interests } from '../config/interests';
import { profile } from '../config/profile';

/** Three topics, a sentence for each, and what Alicia works with. */
export default function Explore() {
  return (
    <Part id="explore" title="What I am exploring" about={<p>{profile.skills.join(', ')}</p>}>
      <ul className="entries">
        {interests.map(({ id, name, description }) => (
          <li className="entry" key={id}>
            <h3>{name}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ul>
    </Part>
  );
}
