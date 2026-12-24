import Icon from '../components/Icon';
import Part from '../components/layout/Part';
import { profile } from '../config/profile';

/** Who Alicia is, in a few words; the rest is on a page of its own. */
export default function Intro() {
  return (
    <Part id="about" title="Always asking why" className="intro">
      <div>
        <p>{profile.description}</p>
        <a className="more-link" href="/about/">
          More about me <Icon name="arrow" />
        </a>
      </div>
    </Part>
  );
}
