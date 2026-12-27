const themeKey = 'alicia-sky-theme';
// The wiki and the homepage keep to one theme: a cookie of the domain they share tells each what
// was chosen on the other. It is there only once the night has been.
const domain = /(?:^|\.)nymphilia\.com$/.test(window.location.hostname)
  ? '; domain=nymphilia.com'
  : '';
const chosen = () => document.cookie.match(new RegExp(`${themeKey}=(\\w+)`))?.[1];
export const savedTheme = (): 'day' | 'night' =>
  (chosen() ?? localStorage.getItem(themeKey)) === 'night' ? 'night' : 'day';
function saveTheme(theme: 'day' | 'night') {
  localStorage.setItem(themeKey, theme);
  if (theme === 'night' || chosen())
    document.cookie = `${themeKey}=${theme}; path=/; max-age=31536000; samesite=lax${domain}`;
}

export function followTheme(setTheme: (theme: 'day' | 'night') => void) {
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
}

export function showTheme(theme: 'day' | 'night') {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'night' ? '#111e33' : '#f5faff');
  try {
    saveTheme(theme);
  } catch {
    /* Theme works without storage. */
  }
}
