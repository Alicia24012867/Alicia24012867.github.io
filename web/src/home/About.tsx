import Icon from '../components/Icon';
import { profile } from '../config/profile';
import SummerSky from '../sky/SummerSky';
import NowCard from './NowCard';
import { albumUrl } from '../config/album';

export default function About() {
  return (
    <section className="about-section section-space" id="about" aria-labelledby="about-title">
      <i className="paint is-sky" data-arrive="" aria-hidden="true" />
      <i className="paint is-dawn" data-arrive="" aria-hidden="true" />
      <div className="page-width">
        <div className="section-heading" data-arrive="">
          <div>
            <p className="eyebrow">
              <span /> A LITTLE ABOUT ME
            </p>
            <h2 id="about-title">
              Glad you are <span className="brushed">here</span>
              <span className="heading-dot">.</span>
            </h2>
          </div>
          <span className="section-aside" lang="en">
            Nice to meet you
          </span>
        </div>
        <div className="about-layout">
          <aside className="profile-card" data-arrive="">
            {/* The sea of the picture at the top of the page. */}
            <div className="profile-cover" aria-hidden="true">
              <SummerSky alt="" loading="lazy" />
              <span className="profile-decoration">✧</span>
            </div>
            <div className="avatar-halo">
              <div className="avatar">
                <SummerSky
                  alt="Alicia's illustrated avatar with silver-lilac hair and a star hairpin"
                  loading="lazy"
                />
              </div>
              <span className="profile-sticker">HELLO!</span>
            </div>
            <h3>{profile.fullName}</h3>
            <a href={profile.github} target="_blank" rel="noreferrer">
              {profile.handle}
            </a>
            <div className="profile-facts">
              <p>
                <Icon name="book" />
                Student & lifelong learner
              </p>
              <p>
                <Icon name="cloud" />
                Growing at my own pace
              </p>
            </div>
            <div className="profile-card-footer">
              <a href={albumUrl}>
                <Icon name="image" />
                Memory album
                <Icon name="arrow" />
              </a>
            </div>
          </aside>
          <div className="about-copy" data-arrive="">
            <span className="about-hello">
              Hi, I'm Alicia <span aria-hidden="true">👋</span>
            </span>
            <h3>Always asking why.</h3>
            <p className="about-lead">{profile.description}</p>
            <p>
              I am exploring high-performance numerical computing, GPU programming, and ML systems.
              The best part of learning is the moment things finally click.
            </p>
            <div className="skill-list" aria-label="Technical interests">
              {profile.skills.map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>
            <div className="about-quote">
              <Icon name="sparkles" />
              <p>
                Make sense of complex ideas. <br className="quote-break" />
                Find joy in simple days.
              </p>
            </div>
          </div>
          <NowCard />
        </div>
      </div>
    </section>
  );
}
