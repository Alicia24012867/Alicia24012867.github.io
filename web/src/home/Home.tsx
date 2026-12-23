import SiteLayout from '../components/layout/SiteLayout';
import Hero from './Hero';
import About from './About';
import Explore from './Explore';
import Flight from './Flight';
import Writing from './Writing';
import Desk from './Desk';
import Contact from './Contact';
import Links from './Links';
import DrawnLine from '../lines/DrawnLine';
import Ways from './Ways';

export default function Home() {
  return (
    <SiteLayout section="home">
      <Hero />

      <div className="page-width">
        <DrawnLine place="epigraph" />
      </div>
      <Ways />

      <About />
      <Flight way="out" />
      <Explore />
      <Flight way="back" />
      <Writing />
      <Desk />
      <Flight way="home" />
      <Contact />

      <Links />
    </SiteLayout>
  );
}
