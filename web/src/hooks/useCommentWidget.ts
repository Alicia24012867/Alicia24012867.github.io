import { useEffect, useState, type ComponentType, type RefObject } from 'react';
import type { GiscusProps } from '@giscus/react';
import { commentTheme } from '../content/reader/comments';
import { useNearLoad } from './useNearLoad';

const giscus = 'https://giscus.app';
const loadGiscus = () =>
  import('@giscus/react').then(({ default: Giscus }) => Giscus as ComponentType<GiscusProps>);

/**
 * The giscus widget and its dependencies are fetched once `container` is about a screen and
 * a half away, so it has usually settled before the reader reaches it. The widget follows
 * the site theme, and `backlink` tells the discussion where it lives. `ready` once the
 * discussion itself shows in it, and `late` if that takes long, as where giscus.app is blocked.
 */
export function useCommentWidget(container: RefObject<HTMLElement | null>, backlink: string) {
  // The widget comes from giscus.app, so without a connection it waits for one.
  const { value: Widget, failed, offline } = useNearLoad(container, loadGiscus);
  const [theme, setTheme] = useState(() => commentTheme(document.documentElement.dataset.theme));
  const [ready, setReady] = useState(false);
  const [late, setLate] = useState(false);

  // The widget tells the page how tall it has to be as soon as it has something to show, and
  // stays unseen until its frame has everything.
  useEffect(() => {
    setReady(false);
    let left = false;
    const show = () => !left && setReady(true);
    const onMessage = ({ origin, data }: MessageEvent) => {
      if (origin !== giscus || typeof data !== 'object' || !data?.giscus?.resizeHeight) return;
      window.removeEventListener('message', onMessage);
      const frame = container.current
        ?.querySelector('giscus-widget')
        ?.shadowRoot?.querySelector('iframe');
      if (frame?.classList.contains('loading'))
        frame.addEventListener('load', show, { once: true });
      else show();
    };
    window.addEventListener('message', onMessage);
    return () => {
      left = true;
      window.removeEventListener('message', onMessage);
    };
  }, [backlink, container]);

  useEffect(() => {
    if (!Widget || ready) return;
    const timer = setTimeout(() => setLate(true), 9000);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [Widget, ready]);

  useEffect(() => {
    const syncTheme = () => setTheme(commentTheme(document.documentElement.dataset.theme));
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'giscus:backlink';
    meta.content = backlink;
    document.head.append(meta);
    return () => meta.remove();
  }, [backlink]);

  return { Widget, ready, late, failed, offline, theme };
}
