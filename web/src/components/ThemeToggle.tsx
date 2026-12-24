import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Icon from './Icon';
import { recolourClockStrip } from '../clockStrip';
import { afterPassage, spreadFrom } from '../passage';

const themeKey = 'alicia-sky-theme';
// The wiki and the homepage keep to one theme: a cookie of the domain they share tells each what
// was chosen on the other. It is there only once the night has been.
const domain = /(?:^|\.)nymphilia\.com$/.test(window.location.hostname)
  ? '; domain=nymphilia.com'
  : '';
const chosen = () => document.cookie.match(new RegExp(`${themeKey}=(\\w+)`))?.[1];
const savedTheme = () =>
  (chosen() ?? localStorage.getItem(themeKey)) === 'night' ? 'night' : 'day';
function saveTheme(theme: 'day' | 'night') {
  localStorage.setItem(themeKey, theme);
  if (theme === 'night' || chosen())
    document.cookie = `${themeKey}=${theme}; path=/; max-age=31536000; samesite=lax${domain}`;
}
const switchEvent = 'alicia-switch-theme';

/** The header and the lamp share a theme. The light spreads from whichever was pressed. */
export function switchTheme(from: HTMLElement) {
  window.dispatchEvent(new CustomEvent(switchEvent, { detail: from }));
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<'day' | 'night'>(() =>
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
    // The theme may have changed elsewhere since this page set it: in another tab, on the other
    // site, or while the page waited unseen, opened ahead of a click or kept for the back button.
    const sync = () => {
      try {
        setTheme(savedTheme());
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
    const onReturn = () => {
      if (document.visibilityState === 'visible') sync();
    };
    window.addEventListener('pageshow', onShow);
    document.addEventListener('visibilitychange', onReturn);
    document.addEventListener('prerenderingchange', sync);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', onShow);
      document.removeEventListener('visibilitychange', onReturn);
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
      saveTheme(theme);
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
