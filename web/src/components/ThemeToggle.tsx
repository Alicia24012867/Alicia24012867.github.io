import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Icon from './Icon';
import { recolourClockStrip } from '../clockStrip';
import { afterPassage, spreadFrom } from '../passage';

import { followTheme, showTheme } from '../theme';

/** The day and the night theme. The new light spreads from the button. */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<'day' | 'night'>(() =>
    document.documentElement.dataset.theme === 'night' ? 'night' : 'day',
  );
  const [turned, setTurned] = useState(false);

  const toggle = (button: HTMLElement) =>
    spreadFrom(button, () =>
      flushSync(() => {
        setTheme((shown) => (shown === 'day' ? 'night' : 'day'));
        setTurned(true);
      }),
    );

  useEffect(() => followTheme(setTheme), []);
  useLayoutEffect(() => showTheme(theme), [theme]);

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
      onClick={(event) => toggle(event.currentTarget)}
      aria-label={label}
      title={label}
    >
      <Icon key={theme} name={theme === 'day' ? 'sun' : 'moon'} />
    </button>
  );
}
