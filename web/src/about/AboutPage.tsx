import PageHead from '../components/layout/PageHead';
import SiteLayout from '../components/layout/SiteLayout';
import { profile } from '../config/profile';
import Contact from './Contact';
import Education from './Education';
import Explore from './Explore';
import Portrait from './Portrait';
import RightNow from './RightNow';
import './about.css';

export default function AboutPage() {
  return (
    <SiteLayout section="about">
      <PageHead title="About" beside={<Portrait />}>
        I’m {profile.name}. {profile.intro} {profile.approach}
      </PageHead>
      <Education />
      <Explore />
      <RightNow />
      <Contact />
    </SiteLayout>
  );
}
