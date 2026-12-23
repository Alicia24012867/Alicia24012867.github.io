import { useWeather } from './weather';

const cloud =
  'M-12.5 6.5a6.2 6.2 0 0 1-.6-12.4 8.6 8.6 0 0 1 16.2-2.6A7 7 0 0 1 12 .2a3.3 3.3 0 0 1 .4 6.3z';
/** One, two or three of something, as the weather has a degree. */
const some = (degree: number, all: string[]) => all.slice(0, degree).join('');

/** The weather in the skies of the site, in a little ball of glass. */
export default function WeatherGlass() {
  const { kind, degree = 2, sight, clouds = 0, rain, snow } = useWeather();
  const cloudy = clouds >= 0.1 || !!(rain || snow);
  // Beside what is in front of it, the sun or the moon is small, and higher up.
  const aside = cloudy ? 'translate(9 -10) scale(.8)' : 'translate(11 -11) scale(.62)';
  const alone = !cloudy && (kind === 'clear' || kind === 'fog') && !sight;
  return (
    <span className={`weather-glass is-${sight ?? kind}`} aria-hidden="true">
      {/* What falls goes by behind the cloud, over and over. */}
      {!!rain && <i className="glass-rain" data-degree={degree} />}
      {!!snow && <i className="glass-snow" data-degree={degree} />}
      <svg viewBox="-26 -26 52 52">
        {(clouds < 0.4 || sight === 'rainbow') && sight !== 'aurora' && (
          <g className="glass-light" transform={alone ? undefined : aside}>
            <circle className="glass-sun" r="8" />
            <path className="glass-moon" d="M3-8.4A8.8 8.8 0 1 0 8.6 3 7 7 0 0 1 3-8.4" />
          </g>
        )}
        {sight === 'rainbow' && (
          <g className="glass-bow">
            {['#ff9fae', '#ffd08a', '#a5e6c8', '#a6b8ff'].map((colour, ring) => (
              <circle key={colour} cy="16" r={27 - ring * 2.6} stroke={colour} />
            ))}
          </g>
        )}
        {cloudy && (
          <path
            className="glass-cloud"
            d={cloud}
            transform={`translate(0 ${kind === 'clouds' ? 0 : kind === 'wind' ? -8 : -4})`}
          />
        )}
        {kind === 'clouds' && degree === 3 && (
          <path className="glass-cloud" d={cloud} transform="translate(8 9) scale(.86)" />
        )}
        {kind === 'fog' && (
          <path
            className="glass-lines"
            d={some(degree, [
              'M-15 9q5-3 10 0t10 0 10 0',
              'M-19 15q5-3 10 0t10 0 10 0',
              'M-12 3q5-3 10 0t10 0 8 0',
            ])}
          />
        )}
        {kind === 'wind' && (
          <path
            className="glass-lines"
            d={some(degree, [
              'M-18 9h24a5 5 0 1 0-4.6-7',
              'M-14 15h26a4.4 4.4 0 1 1-4 6.4',
              'M-19 3h12a4.6 4.6 0 1 0-4.4-6.2',
            ])}
          />
        )}
        {sight === 'lightning' && (
          <path className="glass-flash" d="M2 1-5 11h4.6L-2.4 20 6 8.4H1.2L4.4 1z" />
        )}
        {sight === 'aurora' && (
          <g className="glass-silk">
            <path d="M-26-6q8-12 17-5t17-3 18-5v17q-9-3-18 3t-17 2-17 5z" />
            <path d="M-26 6q10-9 18-3t17-3 17-2v9q-9-1-17 4t-17 1-18 3z" />
          </g>
        )}
        {(sight === 'fireflies' || sight === 'glitter') &&
          [
            [-9, 4, 1],
            [8, 9, 0.8],
            [2, -8, 0.7],
          ].map(([x, y, size]) => (
            <path
              key={x}
              className="glass-spark"
              d="M0-6Q.7-.7 6 0 .7.7 0 6-.7.7-6 0-.7-.7 0-6"
              transform={`translate(${x} ${y}) scale(${size})`}
            />
          ))}
        {kind === 'petals' && (
          <path
            className="glass-petal"
            d="M-10 1q-1-8 6-9 4 6-6 9M5-3q5-6 10-2-2 7-10 2M-2 14q-2-8 5-10 5 6-5 10"
          />
        )}
        {kind === 'leaves' && (
          <path
            className="glass-leaf"
            d="M-13 0q0-10 11-11 1 11-11 11m5-5-7 8M2 12Q5 2 15 4q-2 10-13 8m6-4-9 7"
          />
        )}
        {kind === 'seeds' && (
          <path
            className="glass-seed"
            d="M0 14V0m0 0-8-7M0 0l-4-10M0 0v-11M0 0l4-10M0 0l8-7M0 16v-3"
          />
        )}
      </svg>
    </span>
  );
}
