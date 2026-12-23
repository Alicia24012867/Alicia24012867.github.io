import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import posts from 'virtual:articles';
import notes from 'virtual:notes';
import Icon from '../components/Icon';
import MusicButton from '../components/music/MusicButton';
import { interests } from '../config/interests';
import { albumSlug, albumUrl } from '../config/album';
import { textLanguage } from '../content/language.mjs';
import { takeFocus } from '../focus';
import Moon from '../sky/Moon';
import { useNow } from '../sky/clock';
import { moonName, moonPhase } from '../sky/hours';
import Constellation from './Constellation';
import { makeStars, randomStar, topics, type Star, type Topic } from './catalog';

const stars = makeStars(posts, notes);
const names = Object.keys(topics) as Topic[];
const groups = names.map((topic) => ({
  topic,
  entries: stars.filter((star) => star.topic === topic),
}));
const date = new Intl.DateTimeFormat('en', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
type Selection = 'index' | Topic | Star;
const kind = (star: Star) => (star.collection === 'blog' ? 'Blog' : 'Notes');

function Telescope() {
  return (
    <svg
      width="23"
      height="23"
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 10 12-6 4 8-13 4zM9.5 11l-6 3 2 4 6-3M4 16l-2 1m18-14 5.1 10M14 17v8m0-8-6 8m6-8 6 8" />
      <circle cx="14" cy="16" r="1.7" fill="currentColor" />
    </svg>
  );
}

function StarList({ entries, select }: { entries: Star[]; select: (s: Star) => void }) {
  return (
    <ul className="star-list">
      {entries.map((star) => (
        <li key={star.path}>
          <button onClick={() => select(star)}>
            <span lang={textLanguage(star.article.title)}>{star.article.title}</span>
            <small>{kind(star)}</small>
            <Icon name="arrow" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function SkyCard({
  item,
  select,
  close,
  surprise,
}: {
  item: Selection;
  select: (item: Selection) => void;
  close: () => void;
  surprise: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const card = dialog.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    card.showModal();
    return () => {
      card.close();
      document.body.style.overflow = previous;
    };
  }, []);
  useEffect(() => {
    dialog.current!.scrollTop = 0;
    takeFocus(heading.current, { preventScroll: true });
  }, [item]);
  const star = typeof item === 'object' ? item : null;
  const topic = typeof item === 'object' ? item.topic : item;
  const interest = interests.find((entry) => entry.id === topic);
  const title =
    typeof item === 'object' ? item.article.title : item === 'index' ? 'Star index' : topics[item];
  return (
    <dialog
      ref={dialog}
      className="sky-card"
      aria-labelledby="star-title"
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="sky-sheet">
        <button
          className="icon-button close-sky"
          aria-label="Close and return to the sky"
          onClick={close}
        >
          <Icon name="close" />
        </button>
        <p className="sky-kicker">
          {star ? kind(star) : topic === 'index' ? 'The observatory' : 'Constellation'}
        </p>
        <h2 ref={heading} id="star-title" tabIndex={-1} lang={textLanguage(title)}>
          {title}
        </h2>
        {star && (
          <>
            <div className="star-meta">
              <button onClick={() => select(star.topic)}>{topics[star.topic]}</button>
              <time dateTime={star.article.date}>
                {date.format(new Date(star.article.date.slice(0, 10)))}
              </time>
              <span>{star.article.readingMinutes} min read</span>
            </div>
            {star.article.description && (
              <p className="sky-description" lang={textLanguage(star.article.description)}>
                {star.article.description}
              </p>
            )}
            <div className="star-actions">
              <a className="sky-primary" href={star.path}>
                {star.collection === 'blog' ? 'Read post' : 'Read note'}
                <Icon name="arrow" />
              </a>
              {star.collection === 'blog' && star.article.slug === albumSlug && (
                <a href={albumUrl}>Open album</a>
              )}
            </div>
          </>
        )}
        {!star && (
          <>
            {interest && <p className="sky-description">{interest.detail}</p>}
            {groups
              .filter((group) => topic === 'index' || group.topic === topic)
              .map((group) => (
                <div className="sky-group" key={group.topic}>
                  {topic === 'index' && (
                    <button className="sky-index-topic" onClick={() => select(group.topic)}>
                      {topics[group.topic]}
                      <Icon name="arrow" />
                    </button>
                  )}
                  {group.entries.length > 0 && <StarList entries={group.entries} select={select} />}
                  {!group.entries.length && <p className="no-stars">No writing here yet.</p>}
                </div>
              ))}
            {interest && (
              <div className="sky-resources">
                {interest.links.map((link) => (
                  <a key={link.url} href={link.url} target="_blank" rel="noreferrer">
                    {link.label} ↗
                  </a>
                ))}
              </div>
            )}
          </>
        )}
        <div className="sky-card-foot">
          {item !== 'index' && (
            <button onClick={() => select('index')}>
              <Icon name="list" /> Star index
            </button>
          )}
          {stars.length > 1 && (
            <button onClick={surprise}>
              <Telescope /> {star ? 'Another star' : 'Surprise me'}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}

function ObservatoryHeader() {
  const moon = moonName(moonPhase(useNow()));
  return (
    <header className="observatory-header">
      <a href="/#home" className="brand" aria-label="Back to Alicia’s homepage">
        <Icon name="cloud" />
        <span>
          Alicia<span className="brand-dot">.</span>
        </span>
      </a>
      <div className="sky-tonight">
        <a href="/sky/" aria-label={`${moon} tonight. Look up at the real sky`}>
          <Moon />
          <span>{moon}</span>
        </a>
        <MusicButton />
      </div>
    </header>
  );
}

export default function Observatory() {
  const [item, setItem] = useState<Selection | undefined>(() => {
    const selected = history.state?.observatory;
    return stars.find((star) => star.path === selected);
  });
  const [previous, setPrevious] = useState(typeof item === 'object' ? item : undefined);
  function select(next?: Selection) {
    if (typeof next === 'object') setPrevious(next);
    // Remember the chosen star when the reader comes back from its article.
    history.replaceState(
      { ...history.state, observatory: typeof next === 'object' ? next.path : null },
      '',
    );
    setItem(next);
  }
  const surprise = () => select(randomStar(stars, previous));
  return (
    <main className="observatory" data-theme="night">
      <ObservatoryHeader />
      <div className="sky-welcome">
        <p className="sky-kicker">Alicia’s night sky</p>
        <h1>The Observatory</h1>
        <p>Choose a star to read or a constellation to explore.</p>
      </div>
      <div className="star-map">
        {groups.map(({ topic, entries }) => (
          <Constellation
            key={topic}
            topic={topic}
            stars={entries}
            selected={previous}
            select={select}
          />
        ))}
      </div>
      <div className="sky-tools">
        <button onClick={() => select('index')}>
          <Icon name="list" />
          Star index <small>{stars.length}</small>
        </button>
        {stars.length > 0 && (
          <button className="sky-primary" onClick={surprise}>
            <Telescope /> Surprise me
          </button>
        )}
      </div>
      {item && <SkyCard item={item} select={select} close={() => select()} surprise={surprise} />}
    </main>
  );
}
