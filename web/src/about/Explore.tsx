import { useState } from 'react';
import '../content/entry.css';
import Part from '../components/layout/Part';
import { interests, type Interest } from '../config/interests';
import InterestDialog from './InterestDialog';

/** Three topics, a line for each; a press on one tells more of it. */
export default function Explore() {
  const [interest, setInterest] = useState<Interest | null>(null);
  return (
    <Part id="explore" title="What I am exploring">
      <ul className="entries">
        {interests.map((item) => (
          <li className="entry" key={item.id}>
            <h3>
              <button type="button" aria-haspopup="dialog" onClick={() => setInterest(item)}>
                {item.name}
              </button>
            </h3>
            <p>{item.description}</p>
          </li>
        ))}
      </ul>
      <InterestDialog interest={interest} close={() => setInterest(null)} />
    </Part>
  );
}
