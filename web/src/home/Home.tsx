import SiteLayout from '../components/layout/SiteLayout';
import DrawnLine from '../lines/DrawnLine';
import Hero from './Hero';
import Writing from './Writing';

export default function Home() {
  return (
    <SiteLayout section="home">
      <Hero />
      <div className="page-width">
        <DrawnLine place="epigraph" />
      </div>
      <Writing />
    </SiteLayout>
  );
}
