import { useRef, useState } from 'react';
import Icon, { type IconName } from '../components/Icon';
import { switchTheme } from '../components/ThemeToggle';
import PageHead from '../components/layout/PageHead';
import SiteLayout from '../components/layout/SiteLayout';
import { openMusicPanel } from '../components/music/MusicButton';
import { playable } from '../components/music/music';
import { albumUrl } from '../config/album';
import { profile } from '../config/profile';
import { wikiUrl } from '../config/sites.mjs';
import { sky } from '../config/sky';
import { useClock } from '../sky/clock';
import { SkyLight } from '../sky/Sky';
import Study from '../study/Study';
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
    label: 'Wiki',
    name: 'Notebook · Open the wiki',
    href: wikiUrl,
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

export default function DeskPage() {
  useClock();
  const heart = useRef<HTMLButtonElement>(null);
  const [labels, setLabels] = useState(false);
  return (
    <SiteLayout section="desk">
      <div className="desk-place">
        <PageHead title="A desk by the window">Every little thing on it opens something.</PageHead>
        <div
          className="desk-scene page-width"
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
        <div className="desk-below page-width">
          <Study />
          <div className="desk-actions">
            <button
              ref={heart}
              type="button"
              className="trace-heart"
              data-no-blossoms=""
              title="Draw a heart, or drag on the misted window to draw your own"
            >
              Trace a heart
            </button>
            <button type="button" aria-pressed={labels} onClick={() => setLabels(!labels)}>
              {labels ? 'Hide labels' : 'Show labels'}
            </button>
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}
