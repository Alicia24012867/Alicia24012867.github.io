import { chipFor, type Swing } from './chip';
import { skyTime } from './clock';
import { lightAt } from './hours';
import { box, hold, lean, middle } from './umbrella';
import reflection from './umbrella-behind.webp';
import her from './umbrella-her.webp';
import umbrella from './umbrella.webp';
import { snowNow, weatherNow } from './weather';
import windMap from './wind.webp';

/**
 * The umbrella in the picture of the sky, as she opens and folds it: in the light of the sky,
 * behind her hair as that waves in the wind.
 */
const main = `
uniform sampler2D umbrella, her, reflection;
uniform vec3 light;    // that falls on it
uniform vec3 shade;    // how far it is open, how it sways and the depth of snow

const vec2 up = vec2(${lean.x}, ${lean.y}), aside = vec2(${-lean.y}, ${lean.x});
const vec2 middle = vec2(${middle.x}, ${middle.y});
const vec4 box = vec4(${box.x}, ${box.y}, ${box.width}, ${box.height});

void main() {
  look();
  // It sways round the hand that holds it, and opens from its shaft: folded, it lies along that.
  vec2 hand = middle - up * 420.;
  float s = sin(shade.y), c = cos(shade.y);
  vec2 from = hand + mat2(c, -s, s, c) * (place - hand) - middle;
  float far = dot(from, up), wide = dot(from, aside) / mix(.06, 1., shade.x);
  far /= far > 0. ? max(shade.x, .01) : mix(.8, 1., shade.x);
  vec2 cloth = middle + up * far + aside * wide - box.xy;
  colour = texture(umbrella, cloth / box.zw);
  // The upper three ribs in the painted umbrella, before it sways. Snow slips off the steep side.
  if (shade.z > 0. && cloth.x > 48. && cloth.x < 745.) {
    float x = cloth.x;
    float t = x < 266. ? (x-41.)/225. : x < 583. ? (x-266.)/317. : (x-583.)/188.;
    float edge = x < 266. ? mix(162.,52.,t) + 36.*t*(1.-t)
               : x < 583. ? mix(52.,148.,t) - 26.*t*(1.-t)
               : mix(148.,388.,t) - 22.*t*(1.-t);
    float depth = shade.z * smoothstep(48.,114.,x) * (1.-smoothstep(537.,745.,x));
    float drift = depth * (16. + 2.5*sin(x*.085) + 1.6*cos(x*.19));
    float y = cloth.y - edge;
    float cap = smoothstep(-drift-1., -drift+1., y) * (1.-smoothstep(drift, drift+2., y));
    vec3 snow = mix(vec3(1.), vec3(.64,.77,.94), smoothstep(-1., drift+1., y));
    colour = mix(colour, vec4(snow, 1.), cap * min(1., depth*5.));
  }
  // She is before it, wherever her hair is now.
  vec2 strand = (swung() - box.xy) / box.zw;
  float cover = texture(her, strand).a;
  colour *= smoothstep(0., .16, shade.x) * (1. - cover);
  colour.rgb *= light;
  // Light reflected by the open cloth follows the same strand as the cutout.
  float bounce = .19 * smoothstep(.85, 1., shade.x) * texture(reflection, strand).a * cover;
  colour += vec4(.776, .863, 1., 1.) * bounce * (1. - colour.a);
}`;

/** What is left of white in the lights of a day, and under the moon. */
const hues = {
  dawn: [0.98, 0.95, 0.99],
  gold: [1, 0.975, 0.94],
  dusk: [0.86, 0.84, 0.945],
  night: [0.63, 0.69, 0.83],
};
const moonlit = [0.39, 0.475, 0.67];
function lightNow() {
  if (document.documentElement.dataset.theme === 'night') return moonlit;
  const strong = lightAt(skyTime().hours);
  return [0, 1, 2].map((part) =>
    Object.entries(hues).reduce(
      (left, [name, hue]) => left * (1 - strong[name as keyof typeof hues] * (1 - hue[part]!)),
      1,
    ),
  );
}

/** Brings her umbrella into its place beside the picture, folded, or `open` where it was up. */
export async function canopyIn(place: HTMLElement, open: boolean) {
  const chip = await chipFor('umbrella-held', main, {
    wind: [windMap, { colorSpaceConversion: 'none' }],
    umbrella: [umbrella, { premultiplyAlpha: 'premultiply' }],
    her: [her, { premultiplyAlpha: 'premultiply' }],
    reflection: [reflection],
  });
  if (!chip) return;
  place.append(chip.canvas);
  const measure = new ResizeObserver(() => {
    if (chip.canvas.clientWidth) chip.lay([box.x, box.y, box.width, box.height]);
  });
  measure.observe(chip.canvas);
  let [far, speed, wait] = [+open, 0, 0];
  return {
    /** Draws it, unless it is folded and gone. */
    draw(by: number, time: number, strength: number, swing: Swing) {
      const wanted = !!weatherNow().umbrella;
      const up = far > 0.5;
      // She waits for the first drops before she puts it up, and until they are over to fold it.
      wait = wanted === up ? 0 : wait + by;
      const goal = +(wait > 1.8 ? wanted : up);
      speed += ((goal - far) * 62 - speed * 10.5) * by;
      far = Math.max(0, far + speed * by);
      hold(far);
      if (!wanted && far < 0.01) return false;
      const sways = 0.008 * Math.sin(time * 0.9) + 0.01 * strength * Math.sin(time * 1.7);
      chip.tell('shade', [far, sways, snowNow()]);
      chip.tell('light', lightNow());
      chip.draw(swing);
      return true;
    },
    end() {
      measure.disconnect();
      chip.end();
    },
  };
}
