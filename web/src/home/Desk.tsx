import Study from '../study/Study';
import { useEffect, useRef, useState } from 'react';
import Icon, { type IconName } from '../components/Icon';
import { switchTheme } from '../components/ThemeToggle';
import { openMusicPanel } from '../components/music/MusicButton';
import { playable } from '../components/music/music';
import { albumUrl } from '../config/album';
import { profile } from '../config/profile';
import { sky } from '../config/sky';
import { SkyLight } from '../sky/Sky';
import DeskWindow from './DeskWindow';
import './desk.css';

type ObjectOnDesk = {
  object: string;
  icon: IconName;
  label: string;
  name: string;
} & ({ href: string; external?: boolean } | { press: (from: HTMLElement) => void });

const objects: ObjectOnDesk[] = [
  {
    object: 'sky',
    icon: 'sparkles',
    label: 'Observatory',
    name: 'Through the window · Visit the observatory',
    href: '/observatory/',
  },
  {
    object: 'lamp',
    icon: 'moon',
    label: 'Theme',
    name: 'Desk lamp · Switch site theme',
    press: switchTheme,
  },
  {
    object: 'laptop',
    icon: 'github',
    label: 'Projects',
    name: 'Laptop · Projects on GitHub (new tab)',
    href: profile.github + '?tab=repositories',
    external: true,
  },
  {
    object: 'letters',
    icon: 'mail',
    label: 'Blog',
    name: 'Letters · Read the blog',
    href: '/blog/',
  },
  {
    object: 'headphones',
    icon: 'headphones',
    label: 'Music',
    name: 'Headphones · Open music player',
    press: openMusicPanel,
  },
  {
    object: 'notebook',
    icon: 'book',
    label: 'Notes',
    name: 'Notebook · Browse notes',
    href: '/notes/',
  },
  {
    object: 'album',
    icon: 'image',
    label: 'Album',
    name: 'Photo album · Open memory album',
    href: albumUrl,
  },
];

function DeskObject({ item }: { item: ObjectOnDesk }) {
  if (item.object === 'headphones' && !playable.length) return null;
  const props = {
    className: 'desk-object is-' + item.object,
    'aria-label': item.name,
  };
  const tag = (
    <span className="desk-tag" aria-hidden="true">
      <Icon name={item.icon} />
      {item.object === 'lamp' && <Icon name="sun" />}
      <span>{item.label}</span>
    </span>
  );
  return 'href' in item ? (
    <a
      {...props}
      href={item.href}
      target={item.external ? '_blank' : undefined}
      rel={item.external ? 'noreferrer' : undefined}
    >
      {tag}
    </a>
  ) : (
    <button {...props} type="button" onClick={(event) => item.press(event.currentTarget)}>
      {tag}
    </button>
  );
}

export default function Desk() {
  const heart = useRef<HTMLButtonElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [labels, setLabels] = useState(false);
  // The framed scene reserves its space, but its paintings wait until the desk is nearby.
  useEffect(() => {
    const place = scene.current;
    if (!place) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        for (const part of [place, place.closest('section')!]) part.dataset.near = '';
        watch.disconnect();
      },
      { rootMargin: '850px 0px' },
    );
    watch.observe(place);
    return () => watch.disconnect();
  }, []);
  return (
    <section id="desk" className="desk-section page-width" aria-labelledby="desk-title">
      <div className="section-heading" data-arrive="">
        <div>
          <p className="eyebrow">
            <span /> ALICIA’S STUDY
          </p>
          <h2 id="desk-title">
            A desk by the <span className="brushed">window</span>
            <span className="heading-dot">.</span>
          </h2>
        </div>
        <div className="desk-actions">
          <button
            ref={heart}
            type="button"
            className="desk-labels trace-heart"
            data-no-blossoms=""
            title="Draw a heart, or drag on the misted window to draw your own"
          >
            <Icon name="heart" /> Trace a heart
          </button>
          <button
            className="desk-labels"
            type="button"
            aria-pressed={labels}
            onClick={() => setLabels(!labels)}
          >
            <Icon name="sparkles" /> {labels ? 'Hide labels' : 'Show labels'}
          </button>
        </div>
      </div>
      <div className="desk-frame" data-arrive="">
        <div
          className="desk-scene"
          ref={scene}
          role="group"
          aria-label="Explore the objects on the desk"
          data-labels={labels}
        >
          {sky.light && <SkyLight />}
          <DeskWindow heart={heart} />
          {objects.map((item) => (
            <DeskObject key={item.object} item={item} />
          ))}
        </div>
      </div>
      <Study />{' '}
    </section>
  );
}
