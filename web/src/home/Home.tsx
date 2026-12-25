import SiteLayout from '../components/layout/SiteLayout';
import DrawnLine from '../lines/DrawnLine';
import Shore from '../sky/Shore';
import Hero from './Hero';
import Writing from './Writing';

/** One painting, a short list, and a sentence to take along, written in the sky over the sea. */
export default function Home() {
  return (
    <SiteLayout section="home">
      <Hero />
      <Writing />
      <Shore>
        <DrawnLine />
      </Shore>
    </SiteLayout>
  );
}
