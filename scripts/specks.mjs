// What falls, rises or drifts over a window by a theme's `emitters`, as it is at one moment: where each speck is, how large and how
// plain, and how it is turned. As in crates/glint-model/src/style/emitter.rs and the studio's pictures. This runs in a browser as it
// does in Node.

import { chance } from './weather.mjs';

const clamp = (value, least, most) => Math.min(most, Math.max(least, value));

/** The size of a window that has as many specks as they say, in pixels, and how many all kinds have together at the most. */
const WHOLE = 1_000_000;
const MOST = 300;
const MOST_OF_ALL = 900;
/** How far down the specks of a header are born, at the most: as a share of the window and in pixels. */
const HEADER = [0.125, 140];
/** A star with four rays, on a ground of 24 by 24. */
export const STAR = 'M12 1.5L13.7 10.3L22.5 12L13.7 13.7L12 22.5L10.3 13.7L1.5 12L10.3 10.3Z';

/** One number after the other from 0 to 1, which are the same each time for the same `seed`. */
function throwsOf(seed) {
  let of = 0;
  return () => {
    of += 1;
    return chance(seed, of);
  };
}

/** How many specks each of `emitters` has in the dark or in the light: what it asks for, or less of each where that is too much. */
export function countsOf(emitters, dark) {
  const isThere = ({ mode = 'both' }) => mode === 'both' || mode === (dark ? 'dark' : 'light');
  const asked = emitters.map((emitter) => (isThere(emitter) ? Math.round((MOST * (emitter.amount ?? 50)) / 100) : 0));
  const all = asked.reduce((sum, many) => sum + many, 0);
  return all <= MOST_OF_ALL ? asked : asked.map((many) => Math.floor((many * MOST_OF_ALL) / all));
}

/** One speck of an `emitter`, which has all its options, somewhere on its way through a room so `wide` and `high`. */
function speckOf(emitter, nth, { wide, high }, next) {
  const [least, most] = emitter.size;
  const far = 1 - 0.22 * (nth % emitter.planes);
  const size = Math.max(1, least + (most - least) * next()) * far;
  const turn = (emitter.spread / 100) * (next() - 0.5);
  const [across, down] = emitter.velocity;
  let way = [across * Math.cos(turn) - down * Math.sin(turn), across * Math.sin(turn) + down * Math.cos(turn)];
  if (emitter.from === 'top') way = [way[0], Math.abs(way[1])];
  if (emitter.from === 'bottom') way = [way[0], -Math.abs(way[1])];
  if (emitter.from === 'start') way = [Math.abs(way[0]), way[1]];
  if (emitter.from === 'end') way = [-Math.abs(way[0]), way[1]];
  const speed = Math.hypot(...way);
  const to = speed > 1 ? way.map((part) => part / speed) : [0, 0];
  const [place, other, age, isStart, isTop] = [next(), next(), next(), next() < 0.5, next() < 0.5];
  const round = (long, at) => ((at % long) + long) % long;
  const half = Math.hypot(wide, high) / 2;
  const at = {
    top: () => [place * wide, age * high],
    bottom: () => [place * wide, (1 - age) * high],
    start: () => [age * wide, other * high],
    end: () => [(1 - age) * wide, other * high],
    corners() {
      const long = age * Math.min(wide, high);
      const [x, y] = to.map((part) => Math.abs(part) * long);
      return [isStart ? x : wide - x, isTop ? y : high - y];
    },
    anywhere: () => [round(wide, place * wide + to[0] * age * half), round(high, other * high + to[1] * age * half)],
    header: () => [round(wide, place * wide + to[0] * age * half), round(high, other * Math.max(high * HEADER[0], Math.min(HEADER[1], high)) + to[1] * age * half)],
  }[emitter.from]();
  // To either side of its way, and across where it has none.
  const swing = emitter.sway[0] * Math.sin(next() * Math.PI * 2);
  const aside = speed > 1 ? [-to[1], to[0]] : [1, 0];
  const beat = Math.sin(next() * Math.PI * 2);
  const curve = { endless: 1, fadeOut: 1 - age, twinkle: 0.5 + 0.5 * beat, pulse: 0.35 + 0.65 * beat * beat, emberRise: (1 - age) * (0.6 + 0.4 * beat) }[emitter.life];
  return {
    x: at[0] + aside[0] * swing,
    y: at[1] + aside[1] * swing,
    size,
    much: clamp(curve * far, 0, 1),
    turn: emitter.spin === 0 ? 0 : next() * 360,
    narrow: emitter.tumble ? 0.2 + 0.8 * Math.abs(Math.sin(next() * Math.PI)) : 1,
    way: to,
    /** Which of its colors it has, and which of some letters it is, each from 0 to 1. */
    tint: next(),
    letter: next(),
  };
}

/** The specks of the `emitter`, which is the `nth` of the theme's, in a room so `wide` and `high`: as many as `count` asks for there. */
export function specksOf(emitter, nth, count, room) {
  const many = Math.ceil(count * Math.min(1, (room.wide * room.high) / WHOLE));
  const specks = Array.from({ length: many }, (_, one) => speckOf(emitter, one, room, throwsOf(nth * 7919 + one * 104729 + 17)));
  return specks.filter(({ much }) => much >= 0.02);
}
