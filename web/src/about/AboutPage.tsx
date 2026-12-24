import PageHead from '../components/layout/PageHead';
import Part from '../components/layout/Part';
import SiteLayout from '../components/layout/SiteLayout';
import { profile } from '../config/profile';
import Contact from './Contact';
import Explore from './Explore';
import Portrait from './Portrait';
import RightNow from './RightNow';
import './about.css';

export default function AboutPage() {
  return (
    <SiteLayout section="about">
      <PageHead title="Glad you are here" beside={<Portrait />}>
        I’m {profile.name}. {profile.intro}
      </PageHead>
      <Part id="about" title="Always asking why">
        <div className="about-words">
          <p>{profile.approach} The best part of learning is the moment things finally click.</p>
          <p className="about-tools">{profile.skills.join(' · ')}</p>
        </div>
      </Part>
      <Explore />
      <RightNow />
      <Contact />
    </SiteLayout>
  );
}
