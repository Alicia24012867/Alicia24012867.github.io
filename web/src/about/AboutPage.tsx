import PageHead from '../components/layout/PageHead';
import SiteLayout from '../components/layout/SiteLayout';
import { profile } from '../config/profile';
import Explore from './Explore';
import Portrait from './Portrait';
import RightNow from './RightNow';
import './about.css';

export default function AboutPage() {
  return (
    <SiteLayout section="about">
      <PageHead kind="About" title="Glad you are here" drawing={<Portrait />}>
        I’m {profile.name}. {profile.intro}
      </PageHead>
      <section className="about-me journal-width" aria-labelledby="about-title">
        <div className="about-words">
          <h2 className="part-title" id="about-title">
            Always asking why
          </h2>
          <p>{profile.description}</p>
          <p>
            I am exploring high-performance numerical computing, GPU programming, and ML systems.
            The best part of learning is the moment things finally click.
          </p>
          <p className="about-tools">{profile.skills.join(' · ')}</p>
        </div>
        <RightNow />
      </section>
      <Explore />
    </SiteLayout>
  );
}
