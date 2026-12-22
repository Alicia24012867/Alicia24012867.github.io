import { onIos } from './platform';

/**
 * Safari on phones fills the strip behind its clock with the colour of the page, but looks at
 * the page again only when something held at an edge of the window comes or goes. So after a
 * change of theme something does: a line at the foot of the window, there for a moment, which
 * no one sees (.edge-line in styles/global.css).
 */
export function recolourClockStrip() {
  if (!onIos) return;
  const line = document.createElement('div');
  line.className = 'edge-line';
  document.body.append(line);
  setTimeout(() => line.remove(), 60);
}
