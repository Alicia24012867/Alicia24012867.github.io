import type { ComponentProps } from 'react';
import { sky } from '../config/sky';
import { byHour, useClock } from './clock';
import { useWeather } from './weather';
import './sky.css';
import './weather.css';

/**
 * A sky that goes by the visitor's clock, and has a weather of its own (weather.ts). The light of the
 * hour lies over what the sky is painted with and under all there is in it.
 */
export default function Sky({ children, ...section }: ComponentProps<'section'>) {
  // Somebody has to wait for the next minute and the next weather: every page has a sky.
  useClock();
  useWeather();
  return (
    <section {...section}>
      {sky.light && <SkyLight />}
      <Fog />
      {children}
    </section>
  );
}
const byNight = byHour({ '--light': 'night' });
/** Fog over what a sky is painted with. */
export const Fog = () => (
  <span className="sky-fog" aria-hidden="true" ref={byNight}>
    <i />
    <i />
  </span>
);

const lights = (['dawn', 'gold', 'dusk', 'night'] as const).map((name) => ({
  name,
  ref: byHour({ '--light': name }),
}));

/** One layer for each light, as strong as it is at the hour, and over them those of the weather. */
export const SkyLight = () => (
  <span className="sky-light" aria-hidden="true">
    {lights.map(({ name, ref }) => (
      <i key={name} className={`is-${name}`} ref={ref} />
    ))}
    <i className="is-rainbow" />
    <i className="is-cloudy">
      <i ref={byNight} />
    </i>
  </span>
);
