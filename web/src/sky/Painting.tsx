import { useEffect, useRef } from 'react';
import SummerSky from './SummerSky';
import { byHour } from './clock';
import { tellStyles } from './umbrella';
import { useBreeze } from './useBreeze';
import { useWeather } from './weather';
import './painted.css';

const byNight = byHour({ '--light': 'night' });

/**
 * The picture that the homepage and the page for wrong addresses open with: a girl by the sea,
 * looking into the sky. It begins under the header, and its sky goes on above it, behind the
 * header. A breeze goes through it, and in the theme for the night the moon shines on it, and there
 * is light in the town. In rain and snow she has a white umbrella.
 */
export default function Painting({ alt }: { alt: string }) {
  const painting = useRef<HTMLDivElement>(null);
  useBreeze(painting);
  const { umbrella } = useWeather();
  useEffect(tellStyles, [umbrella]);
  return (
    <>
      <div className="painting" ref={painting}>
        <i className="painting-above" />
        <SummerSky alt={alt} fetchPriority="high" />
        <i className="moonlight" />
        <i className="moonlight is-on-the-sky" />
        <i className="hair-light" ref={byNight} />
      </div>
      <div className="distant-snow" aria-hidden="true">
        <canvas width="0" height="0" />
      </div>
      <div className="moving-figure" aria-hidden="true" />
      <div className="umbrella" aria-hidden="true" ref={byNight}>
        {umbrella && <i />}
      </div>
    </>
  );
}
