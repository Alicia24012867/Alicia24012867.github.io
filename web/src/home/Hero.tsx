import { useRef, type MouseEvent } from 'react';
import Icon from '../components/Icon';
import PetalSky from '../components/petals/PetalSky';
import { petals } from '../config/petals';
import { profile } from '../config/profile';
import { sky as settings } from '../config/sky';
import { byHour } from '../sky/clock';
import Sky from '../sky/Sky';
import SunAndMoon from '../sky/SunAndMoon';
import SkyNote from './SkyNote';
import { useShootingStars } from './useShootingStars';

const byLight = byHour({
  '--dawn-light': 'dawn',
  '--dusk-light': 'dusk',
  '--night-light': 'night',
});

export default function Hero() {
  const hero = useRef<HTMLElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const launch = useShootingStars(hero, sky);
  // A tap on the open sky sends a star from that point; words, buttons and cards keep their clicks.
  const onSkyClick = (event: MouseEvent<HTMLElement>) => {
    const target = event.target;
    if (!(target instanceof Element) || !sky.current) return;
    if (!target.matches('.hero, .hero-inner, .hero-image, .hero-wash')) return;
    const box = sky.current.getBoundingClientRect();
    launch({ x: event.clientX - box.left, y: event.clientY - box.top });
  };

  return (
    <Sky
      className="hero painted-sky over-clouds"
      id="home"
      aria-labelledby="hero-title"
      ref={hero}
      onClick={onSkyClick}
    >
      <img
        className="hero-image"
        src={`${import.meta.env.BASE_URL}images/summer-sky.webp`}
        alt="An illustrated girl with silver-lilac hair and a star hairpin looking toward a blue sky above the sea"
        fetchPriority="high"
        width="1536"
        height="1024"
      />
      <div className="hero-wash" />
      <SunAndMoon />
      <div className="shooting-sky" ref={sky} aria-hidden="true" />
      <PetalSky count={petals.inHomeSky} />
      <div className="hero-inner page-width">
        <div className="hero-copy">
          <div className="hero-eyebrow">
            <span className="tiny-line" />
            HELLO, WORLD<span className="tiny-star">✧</span>
          </div>
          <h1 id="hero-title">
            <span className="hello-line">Hello, I'm</span>
            <span className="hero-name">
              {profile.name}
              <span className="name-dot">.</span>
              <svg className="name-underline" viewBox="0 0 280 19" aria-hidden="true">
                <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                  <path d="M3 13C73 2 158 2 276 9" pathLength="1" />
                  <path d="M74 17c58-6 99-7 151-5" pathLength="1" />
                </g>
              </svg>
            </span>
            <span className="name-sparkle" aria-hidden="true" onClick={() => launch()}>
              <span>✦</span>
            </span>
          </h1>
          <p className="hero-subtitle">
            <span>Between code and blue skies,</span> <span>following my curiosity.</span>
          </p>
          <p className="hero-description">
            <span>{profile.intro}</span>{' '}
            <span>Exploring computing, finding wonder in everyday life.</span>
          </p>
          <div className="hero-buttons">
            <a className="button button-primary" href="#about">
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
              <Icon name="arrow" className="diagonal-arrow" />
            </a>
          </div>
          <div className="hero-status">
            <span className="status-dot" />
            <span>Stay curious. Keep exploring.</span>
            <span className="status-separator">/</span>
            <span className="small-japanese" lang="en">
              One step at a time.
            </span>
          </div>
        </div>
        <SkyNote />
        <span
          className="hero-side-note"
          aria-hidden="true"
          ref={settings.light ? byLight : undefined}
        >
          A LITTLE CORNER OF MY UNIVERSE
        </span>
      </div>
      <a className="scroll-cue" href="#about" aria-label="Scroll to explore">
        <span>SCROLL TO EXPLORE</span>
        <Icon name="down" />
      </a>
      <span className="hero-japanese" lang="en" aria-hidden="true">
        Blue skies. New possibilities.
      </span>
    </Sky>
  );
}
