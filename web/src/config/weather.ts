// The weather in the skies of the site. It is made up here, and not that of the place where the
// visitor is: every season has its own weathers, one of them is drawn at random when a visitor
// comes, and another after a while. Most come in three degrees, from a light rain to a heavy one.
// To see one of them, add its name to the address of a page: `?weather=heavyRain`.

/** What else there may be in the sky. */
export type Sight = 'lightning' | 'rainbow' | 'fireflies' | 'glitter' | 'aurora';
export interface Weather {
  /** What it is called, and what is said of it on the homepage, in 34 characters or fewer. */
  name: string;
  line: string;
  /** What it is made of, which the little glass on the homepage shows. */
  kind: 'clear' | 'clouds' | 'wind' | 'rain' | 'snow' | 'fog' | 'petals' | 'leaves' | 'seeds';
  /** Light, moderate or heavy. */
  degree?: 1 | 2 | 3;
  /** How much of the sky is hidden, how hard it rains and snows and how thick the fog is: each from
   * 0 to 1. */
  clouds?: number;
  rain?: number;
  snow?: number;
  fog?: number;
  /** How hard the wind blows, beside the breeze of most days. */
  wind?: number;
  /** How much more it carries of what the season has (petals.ts). */
  carries?: number;
  sight?: Sight;
  /** Whether the girl in the picture puts up her umbrella. */
  umbrella?: true;
  /** For what is only to be seen by daylight, or in the dark. */
  only?: 'day' | 'night';
}

const library = {
  clear: { kind: 'clear', name: 'Clear skies', line: 'Nothing between you and the sky.' },

  fewClouds: {
    kind: 'clouds',
    degree: 1,
    name: 'A few clouds',
    line: 'Each one on its own errand.',
    clouds: 0.15,
  },
  cloudy: {
    kind: 'clouds',
    degree: 2,
    name: 'Cloudy',
    line: 'The sky has pulled up a blanket.',
    clouds: 0.5,
  },
  overcast: {
    kind: 'clouds',
    degree: 3,
    name: 'Overcast',
    line: 'Grey all over, good for reading.',
    clouds: 0.8,
    wind: 0.8,
  },

  breeze: {
    kind: 'wind',
    degree: 1,
    name: 'A light breeze',
    line: 'Just enough to lift a ribbon.',
    wind: 1.3,
    carries: 1.2,
  },
  windy: {
    kind: 'wind',
    degree: 2,
    name: 'Windy',
    line: 'Hold on to your hat and tabs.',
    clouds: 0.15,
    wind: 1.75,
    carries: 1.5,
  },
  strongWind: {
    kind: 'wind',
    degree: 3,
    name: 'Strong wind',
    line: 'Even the clouds are running.',
    clouds: 0.4,
    wind: 2.3,
    carries: 1.8,
  },

  lightRain: {
    kind: 'rain',
    degree: 1,
    name: 'Light rain',
    line: 'So fine that it hardly lands.',
    clouds: 0.45,
    rain: 0.28,
    wind: 0.8,
    umbrella: true,
  },
  rain: {
    kind: 'rain',
    degree: 2,
    name: 'Rain',
    line: 'A thousand small conversations.',
    clouds: 0.6,
    rain: 0.6,
    umbrella: true,
  },
  heavyRain: {
    kind: 'rain',
    degree: 3,
    name: 'Heavy rain',
    line: 'Stay a while, until it eases.',
    clouds: 0.85,
    rain: 1,
    wind: 1.3,
    umbrella: true,
  },
  thunderstorm: {
    kind: 'rain',
    degree: 3,
    name: 'Thunderstorm',
    line: 'Count from the flash to the roll.',
    clouds: 1,
    rain: 0.9,
    wind: 1.5,
    sight: 'lightning',
    umbrella: true,
  },
  sunshower: {
    kind: 'rain',
    degree: 1,
    name: 'Sunshower',
    line: 'Sun and rain, sharing one sky.',
    rain: 0.32,
    sight: 'rainbow',
    umbrella: true,
    only: 'day',
  },
  rainbow: {
    kind: 'clear',
    name: 'Rainbow',
    line: 'The rain left this behind.',
    clouds: 0.15,
    sight: 'rainbow',
    only: 'day',
  },

  mist: {
    kind: 'fog',
    degree: 1,
    name: 'Mist',
    line: 'The far shore is only a guess.',
    fog: 0.35,
    wind: 0.6,
  },
  fog: {
    kind: 'fog',
    degree: 2,
    name: 'Fog',
    line: 'The sea is somewhere in there.',
    clouds: 0.3,
    fog: 0.65,
    wind: 0.5,
  },
  denseFog: {
    kind: 'fog',
    degree: 3,
    name: 'Dense fog',
    line: 'Walk slowly; the world is close.',
    clouds: 0.75,
    fog: 1,
    wind: 0.4,
  },

  lightSnow: {
    kind: 'snow',
    degree: 1,
    name: 'Light snow',
    line: 'One flake, and then one more.',
    clouds: 0.3,
    snow: 0.28,
    wind: 0.8,
  },
  snow: {
    kind: 'snow',
    degree: 2,
    name: 'Snow',
    line: 'The sea keeps very quiet.',
    clouds: 0.5,
    snow: 0.6,
    wind: 0.9,
    umbrella: true,
  },
  heavySnow: {
    kind: 'snow',
    degree: 3,
    name: 'Heavy snow',
    line: 'By morning, a blank page.',
    clouds: 0.75,
    snow: 1,
    wind: 1.3,
    umbrella: true,
  },
  sleet: {
    kind: 'snow',
    degree: 2,
    name: 'Sleet',
    line: 'Rain, trying on a white dress.',
    clouds: 0.65,
    rain: 0.3,
    snow: 0.35,
    umbrella: true,
  },

  petalRain: {
    kind: 'petals',
    name: 'Petal rain',
    line: 'The trees let go all at once.',
    wind: 1.4,
    carries: 4,
  },
  fallingLeaves: {
    kind: 'leaves',
    name: 'Falling leaves',
    line: 'Every leaf takes the long way.',
    wind: 1.5,
    carries: 3,
  },
  dandelions: {
    kind: 'seeds',
    name: 'Dandelion weather',
    line: 'Make a wish and let it travel.',
    wind: 1.2,
    carries: 3,
  },
  fireflies: {
    kind: 'clear',
    name: 'Fireflies',
    line: 'The grass has stars of its own.',
    wind: 0.6,
    sight: 'fireflies',
    only: 'night',
  },
  diamondDust: {
    kind: 'snow',
    degree: 1,
    name: 'Diamond dust',
    line: 'The cold is showing its jewels.',
    wind: 0.5,
    sight: 'glitter',
    only: 'day',
  },
  aurora: {
    kind: 'clear',
    name: 'Aurora',
    line: 'The night is wearing silk.',
    wind: 0.7,
    sight: 'aurora',
    only: 'night',
  },
} as const satisfies Record<string, Weather>;

export type WeatherName = keyof typeof library;
export const weathers: Record<WeatherName, Weather> = library;

/** The library of each season where the visitor lives, and how often each of it comes, beside the
 * others there. */
export const seasons: Record<
  'spring' | 'summer' | 'autumn' | 'winter',
  Partial<Record<WeatherName, number>>
> = {
  spring: {
    clear: 3,
    fewClouds: 3,
    cloudy: 2,
    overcast: 1,
    breeze: 3,
    windy: 1,
    lightRain: 4,
    rain: 2,
    heavyRain: 1,
    sunshower: 2,
    rainbow: 1,
    mist: 2,
    fog: 1,
    petalRain: 4,
  },
  summer: {
    clear: 4,
    fewClouds: 3,
    cloudy: 1,
    breeze: 3,
    strongWind: 1,
    lightRain: 1,
    rain: 2,
    heavyRain: 3,
    thunderstorm: 3,
    sunshower: 2,
    rainbow: 2,
    mist: 1,
    dandelions: 2,
    fireflies: 5,
  },
  autumn: {
    clear: 4,
    fewClouds: 3,
    cloudy: 2,
    overcast: 2,
    breeze: 2,
    windy: 2,
    strongWind: 1,
    lightRain: 3,
    rain: 2,
    heavyRain: 1,
    rainbow: 1,
    mist: 2,
    fog: 2,
    denseFog: 1,
    fallingLeaves: 5,
  },
  winter: {
    clear: 3,
    fewClouds: 2,
    cloudy: 2,
    overcast: 2,
    windy: 1,
    strongWind: 1,
    lightRain: 1,
    rain: 1,
    fog: 1,
    denseFog: 1,
    lightSnow: 5,
    snow: 4,
    heavySnow: 3,
    sleet: 1,
    diamondDust: 2,
    aurora: 4,
  },
};

/** How long each stays, in minutes: some while between these two. */
export const lasts = { least: 1.5, most: 5 };
