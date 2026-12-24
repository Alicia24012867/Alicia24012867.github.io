import { useState } from 'react';
import Icon from '../components/Icon';
import { interests, type Interest } from '../config/interests';
import InterestArtwork from './InterestArtwork';
import InterestDialog from './InterestDialog';

/** Three topics, each with a drawing; a press on one tells more of it. */
export default function Explore() {
  const [interest, setInterest] = useState<Interest | null>(null);
  return (
    <section className="explore journal-width" id="explore" aria-labelledby="explore-title">
      <h2 className="part-title" id="explore-title">
        What I am exploring
      </h2>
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
      <p className="explore-more">
        <a className="more-link" href="/desk/#laboratory">
          Try the experiments in the Little Laboratory <Icon name="arrow" />
        </a>
      </p>
      <InterestDialog interest={interest} close={() => setInterest(null)} />
    </section>
  );
}
