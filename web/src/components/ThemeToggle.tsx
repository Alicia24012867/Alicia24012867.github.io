import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Icon from './Icon';
import { recolourClockStrip } from '../clockStrip';
import { afterPassage, spreadFrom } from '../passage';

const themeKey = 'alicia-sky-theme';
const switchEvent = 'alicia-switch-theme';

/** The header and the lamp share a theme. The light spreads from whichever was pressed. */
export function switchTheme(from: HTMLElement) {
  window.dispatchEvent(new CustomEvent(switchEvent, { detail: from }));
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.dataset.theme === 'night' ? 'night' : 'day',
  );
  const [turned, setTurned] = useState(false);

  useEffect(() => {
    const toggle = (event: Event) =>
      spreadFrom((event as CustomEvent<HTMLElement>).detail, () =>
        flushSync(() => {
          setTheme((shown) => (shown === 'day' ? 'night' : 'day'));
          setTurned(true);
        }),
      );
    window.addEventListener(switchEvent, toggle);
    return () => window.removeEventListener(switchEvent, toggle);
  }, []);

  useEffect(() => {
    // The theme may have changed elsewhere since this page set it: in another tab, or while
    // the page waited unseen, opened ahead of a click or kept for the back button.
    const sync = () => {
      try {
        setTheme(localStorage.getItem(themeKey) === 'night' ? 'night' : 'day');
      } catch {
        /* Without storage, each page keeps its own theme. */
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === themeKey) sync();
    };
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) sync();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', onShow);
    document.addEventListener('prerenderingchange', sync);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', onShow);
      document.removeEventListener('prerenderingchange', sync);
    };
  }, []);

  // Before the page is shown again, so that the new colours can spread over the old.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'night' ? '#111e33' : '#f5faff');
    try {
      localStorage.setItem(themeKey, theme);
    } catch {
      /* Theme works without storage. */
    }
  }, [theme]);

  const last = useRef(theme);
  useEffect(() => {
    if (last.current === theme) return;
    last.current = theme;
    afterPassage(recolourClockStrip);
  }, [theme]);

  const label = theme === 'day' ? 'Switch to dark theme' : 'Switch to light theme';
  return (
    <button
      className={`icon-button theme-toggle${turned ? ' is-turned' : ''}`}
      onClick={(event) => switchTheme(event.currentTarget)}
      aria-label={label}
      title={label}
    >
      <Icon key={theme} name={theme === 'day' ? 'sun' : 'moon'} />
    </button>
  );
}
