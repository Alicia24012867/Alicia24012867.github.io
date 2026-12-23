import { useState } from 'react';
import SummerSky from '../sky/SummerSky';
import Postmark from '../stamps/Postmark';

/** A stamp of the sky above, and over it the mark of a letter posted today. */
export default function Postage() {
  const [today] = useState(() => new Date());
  return (
    <div className="postage" aria-hidden="true">
      <div className="stamp">
        <div className="stamp-paper">
          <div className="stamp-picture">
            <SummerSky alt="" loading="lazy" />
          </div>
          <span>
            Sky mail
            <i />
          </span>
        </div>
      </div>
      <Postmark words="NYMPHILIA · UNDER ONE SKY ·" date={today} />
    </div>
  );
}
