// What moves in the air behind a window, as it is at one moment. Where a flake is follows from its number and the time alone,
// so here each is where Glint has it then: crates/glint-kit/src/art/weather.rs.

import { WHITE, hex, toward } from './colors.mjs';

/** The moment a picture shows, in seconds. A star falls just then. */
const TIME = 33.35;
/** How many flakes there are at the most, however large the window is. */
const MOST = 900;

/** What a flake is drawn as, on a grid of 24. */
const SHAPES = {
  petals: 'M12 2C17 5 20 11 17 17C15.5 20.5 13.5 21 12 18.6C10.5 21 8.5 20.5 7 17C4 11 7 5 12 2Z',
  leaves: 'M12 1.5C17.8 6 19.6 12.4 15.2 18L12.6 19.4V23H11.4V19.4L8.8 18C4.4 12.4 6.2 6 12 1.5Z',
  stars: 'M12 1.5L13.7 10.3L22.5 12L13.7 13.7L12 22.5L10.3 13.7L1.5 12L10.3 10.3Z',
};
/** How many of each there are in a room of a million pixels. */
const MANY = { snow: 110, rain: 150, petals: 34, leaves: 34, fireflies: 30, bubbles: 32, embers: 80, stars: 120 };

const LETTERS = '0123456789ABCDEF<>/{}=+*;:';
/** The room a letter has. */
const LETTER = [15, 17];

const TAU = Math.PI * 2;
const within = (value, most) => ((value % most) + most) % most;
const n = (value) => String(Math.round(value * 100) / 100);

/** A number from 0 to 1 that belongs to the `of`th thing about flake `i`: always the same one. */
export function chance(i, of) {
  let mixed = Math.imul(i, 0x9e3779b9) ^ Math.imul(of + 1, 0x85ebca6b);
  mixed ^= mixed >>> 16;
  mixed = Math.imul(mixed, 0x7feb352d);
  mixed ^= mixed >>> 15;
  mixed = Math.imul(mixed, 0x846ca68b);
  mixed ^= mixed >>> 16;
  return (mixed >>> 8) / 2 ** 24;
}

/**
 * The three colors its flakes have on a part of the window with the colors `t`, whose `inks` those are that can be named: the
 * `chosen` one and two lighter ones, or else what goes with the `weather`.
 */
function tints(weather, t, inks, chosen) {
  const lighter = (color, share) => toward(color, WHITE, share);
  if (chosen) return [chosen, lighter(chosen, 0.3), lighter(chosen, 0.55)];
  const { pink, orange, red, yellow, second } = inks;
  switch (weather) {
    case 'petals':
      return [pink, lighter(pink, 0.35), lighter(pink, 0.6)];
    case 'leaves':
      return [orange, red, yellow];
    case 'fireflies':
      return [yellow, lighter(yellow, 0.3), yellow];
    case 'bubbles':
      return [t.primary, lighter(t.primary, 0.3), second];
    case 'embers':
      return [orange, yellow, red];
    case 'code':
      return [t.primary, lighter(t.primary, 0.55), t.primary];
    default: {
      // White is seen on what is dark. In the light it is a shade of the sky instead.
      const color = t.dark ? t.foreground : toward(t.chrome, t.primary, 0.62);
      return [color, color, color];
    }
  }
}

/** The room there is and the time that has passed: what a flake's place follows from. */
class Air {
  constructor(wide, high, amount) {
    Object.assign(this, { wide, high, amount });
  }

  /** How many there are, where a room of a million pixels has `usual` of them. */
  many(usual) {
    return Math.min(MOST, Math.round(((this.wide * this.high) / 1e6) * usual * (0.3 + 1.4 * this.amount)));
  }

  /**
   * How far down something is that falls `speed` pixels a second, over and over from above the room to under it, `over` pixels
   * further than it is high. `from` (0 to 1) is where it began.
   */
  fallen(from, speed, over) {
    const way = this.high + 2 * over;
    return within(from * way + TIME * speed, way) - over;
  }

  /** Goes from -1 to 1 and back, once in `seconds`, beginning at `from` (0 to 1). */
  sway(from, seconds) {
    return Math.sin((TIME / seconds + from) * TAU);
  }

  /** Flake `i` of a `weather`: where it is, how large and how strong, how it is turned, and which color it has. */
  flake(weather, i) {
    const of = (thing) => chance(i, thing);
    // Three depths: what is further back is smaller, slower and paler.
    const near = (i % 3) / 2;
    const [across, down] = [of(0) * this.wide, of(1) * this.high];
    const plain = { x: across, y: down, size: 3, strength: 1, turn: 0, seen: 1, tint: Number(of(5) > 0.45) + Number(of(5) > 0.8) };
    switch (weather) {
      case 'snow':
        return {
          ...plain,
          x: across + 16 * this.sway(of(2), 6 + 5 * of(3)),
          y: this.fallen(of(1), 20 + 30 * near + 10 * of(4), 20),
          size: 2.2 + 3 * near + of(6),
          strength: 0.35 + 0.45 * near,
        };
      case 'petals':
      case 'leaves':
        // The wind takes them along, and they come in again on the other side.
        return {
          ...plain,
          x: within(across + 34 * this.sway(of(2), 5 + 4 * of(3)) + TIME * (9 + 14 * near), this.wide + 60) - 30,
          y: this.fallen(of(1), 26 + 26 * near + 12 * of(4), 30),
          size: (weather === 'leaves' ? 13 : 9) + 5 * near,
          strength: 0.45 + 0.4 * near,
          turn: TIME * (0.5 + of(4)) + of(2) * TAU + 0.7 * this.sway(of(6), 4),
          seen: 0.25 + 0.75 * Math.abs(this.sway(of(7), 2.6 + 2 * of(3))),
        };
      case 'fireflies':
        return {
          ...plain,
          x: across + 60 * this.sway(of(2), 13 + 9 * of(3)),
          y: down + 44 * this.sway(of(4), 9 + 8 * of(6)),
          size: 3 + 1.4 * near,
          // Each glows up and goes out in its own time.
          strength: Math.max(0, this.sway(of(7), 3 + 4 * of(3))) ** 2,
        };
      case 'bubbles':
        return {
          ...plain,
          x: across + 12 * this.sway(of(2), 4 + 3 * of(3)),
          y: this.high - this.fallen(of(1), 22 + 26 * near + 14 * of(4), 40),
          size: 5 + 11 * near + 9 * of(6),
          strength: 0.3 + 0.3 * near,
        };
      case 'embers': {
        const rising = this.high - this.fallen(of(1), 34 + 46 * near + 26 * of(4), 20);
        // They go out on their way up.
        const left = Math.min(1, Math.max(0, rising / this.high));
        return {
          ...plain,
          x: across + 18 * this.sway(of(2), 3 + 3 * of(3)),
          y: rising,
          size: 1.8 + 1.8 * near,
          strength: left * (0.55 + 0.35 * this.sway(of(7), 0.7 + of(6))),
        };
      }
      case 'stars':
        return {
          ...plain,
          // Every ninth is a large one.
          size: i % 9 === 0 ? 9 + 5 * of(6) : 1.4 + 1.4 * of(6),
          strength: 0.5 + 0.35 * this.sway(of(7), 3 + 6 * of(3)),
        };
      default:
        return plain;
    }
  }
}

const disk = (x, y, across, color, strength) =>
  strength < 0.01 ? '' : `<circle cx="${n(x)}" cy="${n(y)}" r="${n(across / 2)}" fill="${hex(color)}" fill-opacity="${n(strength)}"/>`;

/** What is a picture or a disk each. */
function flakes(weather, air, colors) {
  let drawn = '';
  for (let i = 0; i < air.many(MANY[weather]); i += 1) {
    const { x, y, size, strength, turn, seen, tint } = air.flake(weather, i);
    if (strength < 0.01) continue;
    const color = colors[tint];
    if (SHAPES[weather] && size > 5) {
      const scale = Math.round(size) / 24;
      const at = `translate(${n(x)} ${n(y)}) rotate(${n((turn * 180) / Math.PI)}) scale(${n(scale * seen)} ${n(scale)}) translate(-12 -12)`;
      drawn += `<path d="${SHAPES[weather]}" transform="${at}" fill="${hex(color)}" fill-opacity="${n(strength)}"/>`;
    } else if (weather === 'bubbles') {
      drawn +=
        `<circle cx="${n(x)}" cy="${n(y)}" r="${n((size - 1) / 2)}" fill="${hex(color)}" fill-opacity="${n(strength * 0.16)}" stroke="${hex(color)}" stroke-opacity="${n(strength)}"/>` +
        disk(x - size * 0.2, y - size * 0.2, size * 0.2, color, strength);
    } else {
      // What glows has light round it.
      if (['fireflies', 'embers'].includes(weather)) drawn += disk(x, y, size * 5, color, strength * 0.1) + disk(x, y, size * 2.6, color, strength * 0.2);
      drawn += disk(x, y, size, color, strength);
    }
  }
  return drawn + (weather === 'stars' ? shootingStar(air, colors[0]) : '');
}

/** Now and then one falls. */
function shootingStar(air, color) {
  const [every, falls, parts] = [11, 0.9, 14];
  const [turn, along] = [Math.floor(TIME / every), (TIME % every) / falls];
  if (along >= 1) return '';
  const [x, y] = [chance(turn, 0) * air.wide * 0.8, chance(turn, 1) * air.high * 0.4];
  return Array.from({ length: parts }, (_, part) => {
    const behind = part / parts;
    const way = Math.max(0, along - 0.22 * behind);
    return disk(x + 320 * way, y + 130 * way, 2.8 - 2.2 * behind, color, (1 - behind) * (1 - along));
  }).join('');
}

/** Lines, a little aslant. */
function rain(air, color) {
  const slant = 0.16;
  const wide = air.wide + slant * air.high;
  return [0, 1, 2]
    .map((depth) => {
      const near = depth / 2;
      let lines = '';
      for (let i = depth; i < air.many(MANY.rain); i += 3) {
        const long = 9 + 11 * near + 5 * chance(i, 2);
        const down = air.fallen(chance(i, 1), 420 + 420 * near + 90 * chance(i, 3), 30);
        lines += `M${n(chance(i, 0) * wide - slant * down)} ${n(down)}l${n(-long * slant)} ${n(long)}`;
      }
      return `<path d="${lines}" fill="none" stroke="${hex(color)}" stroke-opacity="${n(0.16 + 0.24 * near)}" stroke-width="${n(0.8 + 0.5 * near)}"/>`;
    })
    .join('');
}

/** Letters that fall in columns, the lowest of each the brightest. Those that are as strong as each other are one text. */
function code(air, colors, font) {
  const [columns, lines] = [Math.ceil(air.wide / LETTER[0]), Math.ceil(air.high / LETTER[1])];
  const alike = new Map();
  for (let column = 0; column < columns; column += 1) {
    if (chance(column, 0) >= 0.25 + 0.7 * air.amount) continue;
    const long = 7 + 12 * chance(column, 1);
    const head = air.fallen(chance(column, 2), 60 + 110 * chance(column, 3), long * LETTER[1]) / LETTER[1];
    for (let line = 0; line < lines; line += 1) {
      const behind = head - line;
      if (behind < 0 || behind > long) continue;
      const [tint, strength] = behind < 1 ? [1, 0.8] : [0, Math.round(10 * (1 - behind / long)) / 20];
      if (strength === 0) continue;
      const beat = Math.floor(TIME * 0.7 + 5 * chance(column, line + 9));
      const letter = LETTERS[Math.floor(chance(Math.imul(column, 61) ^ line, beat + 40) * LETTERS.length)];
      const key = `fill="${hex(colors[tint])}" fill-opacity="${n(strength)}"`;
      const one = alike.get(key) ?? { x: [], y: [], letters: '' };
      one.x.push(column * LETTER[0]);
      one.y.push(line * LETTER[1] + 13);
      one.letters += letter;
      alike.set(key, one);
    }
  }
  const text = ([key, { x, y, letters }]) => `<text x="${x.join(' ')}" y="${y.join(' ')}" ${key}>${letters.replace(/[<>]/g, (one) => (one === '<' ? '&lt;' : '&gt;'))}</text>`;
  return `<g font-family="${font}" font-size="13" font-weight="400">${[...alike].map(text).join('')}</g>`;
}

/**
 * The `weather` over a room so `wide` and `high`, as SVG. `amount` is how much of it there is, from 0 to 1, `t` and `inks` are
 * the colors of the part of the window it is on, `color` is the one the theme has for it, and `font` is what code is written in.
 */
export function weatherOf(weather, { wide, high, amount, t, inks, color, font }) {
  const [air, colors] = [new Air(wide, high, amount), tints(weather, t, inks, color)];
  if (weather === 'rain') return rain(air, colors[0]);
  return weather === 'code' ? code(air, colors, font) : flakes(weather, air, colors);
}
