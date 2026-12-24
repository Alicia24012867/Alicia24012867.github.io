import SiteLayout from '../components/layout/SiteLayout';
import DrawnLine from '../lines/DrawnLine';
import Contact from './Contact';
import Hero from './Hero';
import Intro from './Intro';
import Writing from './Writing';

export default function Home() {
  return (
    <SiteLayout section="home">
      <Hero />
      <div className="page-width">
        <DrawnLine place="epigraph" />
      </div>
      <Intro />
      <Writing />
      <Contact />
    </SiteLayout>
  );
}
