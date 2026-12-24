import { useRef } from 'react';
import Icon from '../components/Icon';
import PetalSky from '../components/petals/PetalSky';
import { petals } from '../config/petals';
import { profile } from '../config/profile';
import Festival from '../sky/Festival';
import Painting from '../sky/Painting';
import Sky from '../sky/Sky';
import SunAndMoon from '../sky/SunAndMoon';
import SkyNote from './SkyNote';
import { useShootingStars } from './useShootingStars';

export default function Hero() {
  const hero = useRef<HTMLElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  useShootingStars(hero, sky);

  return (
    <Sky className="hero painted-sky over-clouds" id="home" aria-labelledby="hero-title" ref={hero}>
      <Painting alt="An illustrated girl with silver-lilac hair and a star hairpin looking toward a blue sky above the sea" />
      <div className="hero-wash" />
      <SunAndMoon />
      <Festival />
      <div className="shooting-sky" ref={sky} aria-hidden="true" />
      <PetalSky count={petals.inHomeSky} />
      <div className="hero-inner page-width">
        <div className="hero-copy">
          <h1 id="hero-title">
            <span className="hello-line">Hello, I’m</span>
            <span className="hero-name">
              {profile.name}
              <span className="name-dot">.</span>
              <svg className="name-underline" viewBox="0 0 280 19" aria-hidden="true">
                <path
                  d="M3 13C73 2 158 2 276 9"
                  pathLength="1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>
          <p className="hero-subtitle">
            <span>Between code and blue skies,</span> <span>following my curiosity.</span>
          </p>
          <p className="hero-description">{profile.intro}</p>
          <div className="hero-buttons">
            <a className="button button-primary" href="/about/">
              Meet Alicia
              <Icon name="arrow" />
            </a>
            <a
              className="button button-ghost"
              href={profile.github}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="github" />
              My GitHub
            </a>
          </div>
          <SkyNote />
        </div>
      </div>
    </Sky>
  );
}
