import { useState } from 'react';
import Icon from '../components/Icon';
import { interests, type Interest } from '../config/interests';
import InterestArtwork from './InterestArtwork';
import InterestDialog from './InterestDialog';

/** Three topics, each with a drawing; a press on one tells more of it. */
export default function Explore() {
  const [interest, setInterest] = useState<Interest | null>(null);
  return (
    <section className="explore page-width" id="explore" aria-labelledby="explore-title">
      <header>
        <h2 id="explore-title">What I am exploring</h2>
        <a className="more-link" href="/desk/#laboratory">
          Try it in the Little Laboratory <Icon name="arrow" />
        </a>
      </header>
      <div className="interest-grid">
        {interests.map((item) => (
          <article className="interest-card" key={item.id} data-arrive="">
            <div className={`interest-visual is-${item.id}`}>
              <InterestArtwork kind={item.id} />
            </div>
            <div className="interest-content">
              <h3>
                <button type="button" aria-haspopup="dialog" onClick={() => setInterest(item)}>
                  {item.title}
                </button>
              </h3>
              <p>{item.description}</p>
            </div>
          </article>
        ))}
      </div>
      <InterestDialog interest={interest} close={() => setInterest(null)} />
    </section>
  );
}
