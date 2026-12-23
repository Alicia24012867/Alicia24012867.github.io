import Icon from '../components/Icon';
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

export default function Home() {
  return (
    <SiteLayout section="home">
      <Hero />

      <div className="page-width">
        <DrawnLine place="epigraph" />
      </div>
      <div className="introduction-strip">
        <div className="page-width">
          <span>
            <Icon name="code" />
            Build with code
          </span>
          <i>✧</i>
          <span>
            <Icon name="book" />
            Follow curiosity
          </span>
          <i>✧</i>
          <span>
            <Icon name="heart" />
            Find everyday joy
          </span>
        </div>
      </div>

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
