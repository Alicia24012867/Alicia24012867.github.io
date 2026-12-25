import SiteLayout from '../components/layout/SiteLayout';
import DrawnLine from '../lines/DrawnLine';
import Shore from '../sky/Shore';
import Hero from './Hero';
import TodayInHistory from './TodayInHistory';
import Writing from './Writing';

/** One painting, recent writing, today in history, and a sentence written in the sky over the sea. */
export default function Home() {
  return (
    <SiteLayout section="home">
      <Hero />
      <Writing />
      <TodayInHistory />
      <Shore>
        <DrawnLine />
      </Shore>
    </SiteLayout>
  );
}
