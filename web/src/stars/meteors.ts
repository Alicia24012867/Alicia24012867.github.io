import { showers } from '../config/showers.ts';
import { showerOf } from '../sky/showers.ts';
import { direction, type Vector } from './heavens.ts';

/** A shooting star: where it is after a part of its way, how long it lasts and how bright it is. */
export interface Meteor {
  at(part: number): Vector;
  lasts: number;
  bright: number;
}
/** What draws them: the chart of the sky (chart.ts). */
export interface Sky {
  /** Whether a place is in the open sky, and not behind a note that stands before it. */
  inSight(at: Vector, note?: DOMRect): boolean;
  drawMeteor(meteor: Meteor, tail: number, head: number, light: number): void;
}

const radians = Math.PI / 180;
/** Where the shooting stars of a shower come from. */
export function radiantOf(shower: number) {
  const [right, up] = showers[shower]!.from;
  return direction(right, up);
}
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const along = (a: Vector, b: Vector, angle: number): Vector => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [a[0] * cos + b[0] * sin, a[1] * cos + b[1] * sin, a[2] * cos + b[2] * sin];
};

/** One that comes from a place in the heavens: it flies straight away from it, and the nearer to
 * it the shorter it looks, since it comes towards us there. */
export function meteorFrom(radiant: Vector, luck = Math.random): Meteor {
  const aside = cross(radiant, Math.abs(radiant[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]);
  const length = Math.hypot(...aside);
  const side: Vector = [aside[0] / length, aside[1] / length, aside[2] / length];
  const way = along(side, cross(radiant, side), luck() * 2 * Math.PI);
  const from = 6 + luck() * 66;
  const long = (9 + luck() * 19) * Math.sin(from * radians) ** 0.6;
  return {
    at: (part) => along(radiant, way, (from + long * part) * radians),
    lasts: 0.34 + long * 0.022,
    bright: luck() ** 2,
  };
}

/** The shooting stars over the page: now and then one from anywhere, and on some nights many out of
 * one place. They come faster than out of doors, where nobody waits for half a minute only. */
export class Meteors {
  private falling: { meteor: Meteor; age: number }[] = [];
  private wait = 4;

  /** Lets the next one come soon. */
  hurry() {
    this.wait = Math.min(this.wait, 1.3);
  }
  /** Goes on by a frame, and draws those that fall. */
  fall(dt: number, date: Date, sky: Sky, note: DOMRect | undefined, eager: boolean) {
    this.wait -= dt;
    if (this.wait < 0) {
      const now = showerOf(date);
      const many = now && showers[now.shower]!.hourly * now.strength;
      const mean = eager ? 2.4 : many ? 1.2 + 30 / Math.sqrt(many) : 15;
      this.wait = mean * (0.35 + Math.random() * 1.3);
      const meteor = this.find(now?.shower, sky, note);
      if (meteor) this.falling.push({ meteor, age: 0 });
    }
    this.falling = this.falling.filter((each) => {
      each.age += dt;
      const { lasts, bright } = each.meteor;
      const part = each.age / lasts;
      const after = Math.max(0, each.age - lasts) / (0.25 + bright * 0.8);
      if (after >= 1) return false;
      const head = Math.min(1, part);
      const light = Math.min(1, part * 5) * (0.6 + 0.4 * bright) * (1 - after) ** 1.5;
      sky.drawMeteor(each.meteor, Math.max(0, part - 0.7) * 0.5, head, light);
      return true;
    });
  }
  /** One that falls where the visitor looks, if a few tries find it. */
  private find(shower: number | undefined, sky: Sky, note?: DOMRect) {
    for (let i = 0; i < 24; i++) {
      const own = shower !== undefined && Math.random() < 0.8;
      const radiant = own
        ? radiantOf(shower)
        : direction(Math.random() * 360, Math.asin(Math.random() * 2 - 1) / radians);
      const meteor = meteorFrom(radiant);
      if (sky.inSight(meteor.at(0.2), note) && sky.inSight(meteor.at(1), note)) return meteor;
    }
    return undefined;
  }
}
