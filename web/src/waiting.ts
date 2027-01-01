import styles from './styles/waiting.css?inline';
import type { WaitView } from './wait';

const signature: string = import.meta.env.VITE_SIGNATURE ?? '';

const isWhole = (place: Element) =>
  place === document.body ||
  place === document.documentElement ||
  Boolean(place.querySelector(':scope > .site-header'));

/** Mounts the shared waiting view inside `place` and returns controls to update or remove it. */
export function showWaiting(place: Element, label: string, onDismiss: () => void): WaitView {
  const whole = isWhole(place);
  let positioned = false;
  if (!whole && place instanceof HTMLElement && getComputedStyle(place).position === 'static') {
    place.setAttribute('data-waiting-host', '');
    positioned = true;
  }

  const root = document.createElement('div');
  root.className = 'waiting';
  if (whole) root.dataset.whole = '';
  root.innerHTML =
    `<style>${styles}</style>` +
    '<span class="visually-hidden" role="status"></span>' +
    signature +
    '<small aria-hidden="true"></small>' +
    '<p aria-hidden="true">Still on its way…</p>';

  const status = root.querySelector<HTMLElement>('[role="status"]')!;
  const svg = root.querySelector<SVGSVGElement>('svg')!;
  const small = root.querySelector<HTMLElement>('small')!;
  const { style } = svg;
  let currentLabel = label;

  let dismiss = onDismiss;
  let slow = 0;
  let gone = false;

  const armSlow = (ms: number) => {
    clearTimeout(slow);
    delete root.dataset.slow;
    slow = window.setTimeout(() => {
      if (!gone) root.dataset.slow = '';
    }, ms);
  };
  // 9 s from the start of waiting (half a second has already passed before mount).
  armSlow(8500);

  const onClick = (event: MouseEvent) => {
    event.stopPropagation();
    dismiss();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') dismiss();
  };
  root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  place.append(root);
  // Screen readers announce what changes in a region they already know.
  setTimeout(() => (status.textContent = currentLabel), 50);

  return {
    reach(part, words) {
      if (gone) return;
      small.textContent = words ?? '';
      if (!('known' in root.dataset)) {
        // Freeze the pen where it is (or at 0 on a fresh mount) so the transition starts cleanly.
        const cur = +getComputedStyle(svg).getPropertyValue('--written');
        style.setProperty('--written', String(cur > 0 && cur <= part ? cur : 0));
        root.dataset.known = '';
        getComputedStyle(svg).getPropertyValue('--written');
      }
      style.setProperty('--written', String(part));
    },
    take(nextLabel, nextDismiss) {
      if (gone) return;
      dismiss = nextDismiss;
      if (nextLabel !== currentLabel) {
        currentLabel = nextLabel;
        status.textContent = nextLabel;
      }
      delete root.dataset.known;
      style.removeProperty('--written');
      small.textContent = '';
      armSlow(9000);
    },
    end() {
      if (gone) return;
      gone = true;
      clearTimeout(slow);
      root.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      root.remove();
      if (positioned) place.removeAttribute('data-waiting-host');
    },
  };
}
