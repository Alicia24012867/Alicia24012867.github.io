import { wordOfDay } from '../../src/home/wordOfDay';
import { follow, passDay, skyMinute, skyTime, watchHours } from '../../src/sky/clock';
import { clockText } from '../../src/sky/hours';
import { changeWeather, followWeather, weatherNow } from '../../src/sky/weather';
import { paintMoons } from './moon';

const twelve = !!new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12;

function createDial() {
  const dial = document.createElement('span');
  dial.className = 'sky-dial';
  dial.setAttribute('aria-hidden', 'true');
  dial.innerHTML =
    '<span class="dial-window">' +
    '<span class="sky-light" aria-hidden="true">' +
    '<i class="is-dawn" data-hour="dawn"></i>' +
    '<i class="is-gold" data-hour="gold"></i>' +
    '<i class="is-dusk" data-hour="dusk"></i>' +
    '<i class="is-night" data-hour="night"></i>' +
    '<i class="is-rainbow"></i>' +
    '<i class="is-cloudy"><i data-hour="night"></i></i>' +
    '</span>' +
    '<span class="dial-way" data-hour="dial-sun"><i></i></span>' +
    '<span class="dial-way" data-hour="dial-moon">' +
    '<svg class="moon" data-moon viewBox="-10 -10 20 20" aria-hidden="true"><circle r="10" class="moon-shade"></circle></svg>' +
    '</span>' +
    '<i class="dial-cloud"></i>' +
    '<i class="dial-sea"></i>' +
    '</span>';
  return dial;
}

/**
 * Populates `.sky-note` on the homepage: the dial, local clock, weather switcher, and on days of
 * note a word for the day.
 */
export function mountSkyNote(host: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const dial = createDial();
  const clock = document.createElement('time');
  clock.className = 'clock-time';
  const hiddenTime = document.createElement('span');
  hiddenTime.className = 'visually-hidden';
  const visibleTime = document.createElement('span');
  visibleTime.setAttribute('aria-hidden', 'true');
  clock.append(hiddenTime, visibleTime);

  const weatherButton = document.createElement('button');
  weatherButton.type = 'button';
  weatherButton.addEventListener('click', changeWeather);

  const wordLine = document.createElement('p');
  let timeHost: HTMLElement;

  const setTimeHost = () => {
    const next = calm.matches ? document.createElement('span') : document.createElement('button');
    if (next instanceof HTMLButtonElement) {
      next.type = 'button';
      next.title = 'Watch a day go by';
      next.addEventListener('click', () => passDay());
    }
    next.append(dial, clock);
    if (timeHost) timeHost.replaceWith(next);
    else host.replaceChildren(next, weatherButton);
    timeHost = next;
  };
  setTimeHost();

  let previousTime = '';
  const drawClock = () => {
    const hours = skyMinute() / 60;
    const { time, half } = clockText(hours, twelve);
    if (time === previousTime && clock.classList.contains('is-twelve') === !!half) return;
    clock.className = `clock-time${half ? ' is-twelve' : ''}`;
    clock.dateTime = clockText(hours, false).time;
    hiddenTime.textContent = half ? `${time} ${half}` : time;
    const nodes: Node[] = [];
    const initial = !previousTime;
    [...time].forEach((figure, place) => {
      const span = document.createElement('span');
      span.textContent = figure;
      if (figure === ':') span.className = 'clock-colon';
      else if (!initial && figure !== previousTime[place]) span.className = 'is-new';
      nodes.push(span);
    });
    if (half) {
      const small = document.createElement('small');
      small.textContent = half;
      nodes.push(small);
    }
    visibleTime.replaceChildren(...nodes);
    previousTime = time;
  };

  const drawDetails = () => {
    const { now } = skyTime();
    const { name, line, clouds = 0, fog = 0 } = weatherNow();
    weatherButton.textContent = name;
    weatherButton.title = line;
    weatherButton.setAttribute('aria-label', `${name} in this sky. Let another weather come`);
    const word = wordOfDay(now, Math.max(clouds, fog) >= 0.4);
    if (word) {
      wordLine.textContent = word;
      if (!wordLine.isConnected) host.append(wordLine);
    } else if (wordLine.isConnected) {
      wordLine.remove();
    }
  };

  const update = () => {
    drawClock();
    drawDetails();
  };
  update();

  const stopHours = watchHours(dial);
  const stopMoon = paintMoons(dial);
  const stopClock = follow(update);
  const stopWeather = followWeather(drawDetails);
  calm.addEventListener('change', setTimeHost);

  return () => {
    calm.removeEventListener('change', setTimeHost);
    stopHours();
    stopMoon();
    stopClock();
    stopWeather();
  };
}
