import Portrait from '../about/Portrait';
import Icon from '../components/Icon';
import { profile } from '../config/profile';

/** Who Alicia is, in a few words; the rest is on a page of its own. */
export default function Intro() {
  return (
    <section className="intro section-space" id="about" aria-labelledby="about-title">
      <div className="journal-width" data-arrive="">
        <Portrait />
        <div>
          <h2 className="part-title" id="about-title">
            Always asking why
          </h2>
          <p>{profile.description}</p>
          <a className="more-link" href="/about/">
            More about me <Icon name="arrow" />
          </a>
        </div>
      </div>
    </section>
  );
}
