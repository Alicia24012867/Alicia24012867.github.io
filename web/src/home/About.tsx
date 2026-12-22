import Icon from '../components/Icon';
import { profile } from '../config/profile';
import NowCard from './NowCard';

const picture = `${import.meta.env.BASE_URL}images/summer-sky.webp`;

export default function About() {
  return (
    <section className="about-section section-space" id="about" aria-labelledby="about-title">
      <div className="page-width">
        <div className="section-heading" data-arrive="">
          <div>
            <p className="eyebrow">
              <span /> A LITTLE ABOUT ME
            </p>
            <h2 id="about-title">
              Glad you are here<span className="heading-dot">.</span>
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
              <img src={picture} alt="" width="1536" height="1024" loading="lazy" />
              <span className="profile-decoration">✧</span>
            </div>
            <div className="avatar-halo">
              <div className="avatar">
                <img
                  src={picture}
                  alt="Alicia's illustrated avatar with silver-lilac hair and a star hairpin"
                  width="1536"
                  height="1024"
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
            <span className="profile-card-footer">
              MORE THAN A README <span>✦</span>
            </span>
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
