import type { ComponentProps } from 'react';
import { sky } from '../config/sky';
import { byHour } from './clock';
import './sky.css';

/**
 * A sky that goes by the visitor's clock. The light of the hour lies over what the sky is painted
 * with and under all there is in it.
 */
export default function Sky({ children, ...section }: ComponentProps<'section'>) {
  return (
    <section {...section}>
      {sky.light && <SkyLight />}
      {children}
    </section>
  );
}

const lights = (['dawn', 'gold', 'dusk', 'night'] as const).map((name) => ({
  name,
  ref: byHour({ '--light': name }),
}));

/** One layer for each light, as strong as it is at the hour. */
export const SkyLight = () => (
  <span className="sky-light" aria-hidden="true">
    {lights.map(({ name, ref }) => (
      <i key={name} className={`is-${name}`} ref={ref} />
    ))}
  </span>
);
