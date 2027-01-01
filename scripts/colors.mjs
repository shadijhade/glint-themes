// From the few colors a theme names to the ones a window needs, as Glint works them out: crates/glint-model/src/style.rs and
// style/colors.rs for the rules, crates/glint-kit/src/theme.rs and theme/palette.rs for what each part of the window gets.
//
// A color is [red, green, blue], each a whole number from 0 to 255. A color with something seen through it is a paint:
// { rgb, a }. This runs in a browser as it does in Node.

export const WHITE = [255, 255, 255];
export const BLACK = [0, 0, 0];

/** How well text reads on what it is on, at the least (WCAG's AA for text of any size). */
export const READS = 4.5;
/** The same for text that stands back, over a light or a scene. */
const READS_QUIETLY = 3;

const clamp = (value, least, most) => Math.min(most, Math.max(least, value));
const byte = (value) => clamp(Math.round(value), 0, 255);

/** The color `text` writes, `#rrggbb` or `#rgb`. None where it writes none. */
export function parse(text) {
  if (typeof text !== 'string') return undefined;
  const digits = text.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(digits)) return [...digits].map((digit) => Number.parseInt(digit + digit, 16));
  if (/^[0-9a-f]{6}$/i.test(digits)) return [0, 2, 4].map((at) => Number.parseInt(digits.slice(at, at + 2), 16));
  return undefined;
}

export const hex = (color) => `#${color.map((part) => part.toString(16).padStart(2, '0')).join('')}`;
export const same = (a, b) => a.every((part, at) => part === b[at]);
export const paint = (rgb, a = 1) => ({ rgb, a });

/** How bright `color` is, from 0 to 1 (WCAG's relative luminance). */
export function luminance(color) {
  const [r, g, b] = color.map((part) => {
    const share = part / 255;
    return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The gray that is so bright, each part of it from 0 to 1. */
const grayOf = (light) => (light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055);

/** How well one is told from the other, from 1 to 21 (WCAG's contrast). */
export function contrast(a, b) {
  const [one, other] = [luminance(a), luminance(b)];
  return (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);
}

/** Whether white is read better on it than black. */
export const isDark = (color) => contrast(color, WHITE) >= contrast(color, BLACK);

/** The color `share` (0 to 1) of the way from `from` to `to`. */
export function toward(from, to, share) {
  const much = clamp(share, 0, 1);
  return from.map((part, at) => byte(part + (to[at] - part) * much));
}

/** `color` as it is where it reads on each of the `grounds`, or as much lighter or darker as that takes. */
export function readableOnEach(color, grounds, least) {
  const reads = (one) => Math.min(...grounds.map((ground) => contrast(one, ground)));
  if (reads(color) >= least) return color;
  const end = reads(WHITE) >= reads(BLACK) ? WHITE : BLACK;
  for (let step = 1; step <= 20; step += 1) {
    const next = toward(color, end, step / 20);
    if (reads(next) >= least) return next;
  }
  return end;
}

/** The same for one `ground`. */
export const readableOn = (color, ground, least) => readableOnEach(color, [ground], least);

/** The color that, covering `cover` of `under`, looks as `sheet` does. */
export function veilOver(sheet, under, cover) {
  if (cover <= 0) return sheet;
  return sheet.map((part, at) => byte((part - (1 - cover) * under[at]) / cover));
}

/** How much of `light` can be on `ground` for `text` to be read, up to `most`. */
export function mostLight(ground, light, text, least, most) {
  let share = 0;
  for (let step = 0; step <= 24; step += 1) {
    const next = (most * step) / 24;
    if (contrast(text, toward(ground, light, next)) < least) break;
    share = next;
  }
  return share;
}

/** In how many steps of light it is said how much of a veil there is. */
const LIGHTS = 48;

/**
 * What lies over a picture on a `ground` where there are words in `text` and in `quiet` on it: a veil in `color`, with `shares` of
 * it for what is seen there, from the darkest to the lightest. The further from the ground that is, the more it gives way, in light
 * and not in what is written of it. So a red stays red, and of two colors the plainer one stays the plainer one. A veil that
 * `isLight` is mixed with what it lies over in light too, and a dark one as they are written. As in crates/glint-kit/src/art/page.rs.
 */
export function underWords(ground, text, quiet) {
  const seen = luminance(ground);
  const isLight = luminance(text) <= seen;
  const room = (color, least) => {
    const light = luminance(color) + 0.05;
    return isLight ? seen + 0.05 - light * least : light / least - 0.05;
  };
  const space = Math.max(0.001, Math.min(room(text, READS), room(quiet, READS_QUIETLY)));
  // How far a color goes at the most, and how far as it is. The ground itself is no plainer than the ground.
  const most = isLight ? space : Math.max(space, seen);
  const free = isLight ? 0.45 * most : Math.max(0.45 * most, Math.min(seen, 0.85 * most));
  const rest = Math.max(most - free, 1e-6);
  const all = Math.max((isLight ? seen : 1) - free, rest);
  const bend = rest / Math.max(all - rest, 1e-6);
  const shares = Array.from({ length: LIGHTS + 1 }, (_, step) => {
    const light = step / LIGHTS;
    const far = isLight ? seen - light : light;
    if (far <= free) return 0;
    const along = (far - free) / all;
    const left = ((rest * along * (1 + bend)) / (along + bend) + free) / far;
    return 1 - (isLight ? left : grayOf(light * left) / grayOf(light));
  });
  return { color: isLight ? ground : BLACK, isLight, shares };
}

/** [hue 0–1, saturation 0–1, lightness 0–1] of `color`. */
export function toHsl(color) {
  const [r, g, b] = color.map((part) => part / 255);
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  const [spread, l] = [most - least, (most + least) / 2];
  if (spread === 0) return [0, 0, l];
  const s = spread / (1 - Math.abs(2 * l - 1));
  const turn = most === r ? ((g - b) / spread + 6) % 6 : most === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  return [turn / 6, s, l];
}

export function fromHsl([h, s, l]) {
  const spread = (1 - Math.abs(2 * l - 1)) * s;
  const turn = (((h % 1) + 1) % 1) * 6;
  const middle = spread * (1 - Math.abs((turn % 2) - 1));
  const sides = [
    [spread, middle, 0],
    [middle, spread, 0],
    [0, spread, middle],
    [0, middle, spread],
    [middle, 0, spread],
    [spread, 0, middle],
  ][Math.floor(turn) % 6];
  return sides.map((part) => byte((part + l - spread / 2) * 255));
}

const hsl = (h, s, l) => fromHsl([h / 360, s / 100, l / 100]);

/** White or nearly black, whichever is read better on `color`. */
export function textOn(color) {
  const light = luminance(color) + 0.05;
  return 1.05 / light >= light / 0.0563 ? WHITE : [18, 18, 18];
}

// ------------------------------------------------------------------------------------------------------------- As the eye has it

/** How light `color` is, and how far it goes from gray toward red and toward yellow (OKLab). */
export function labOf(color) {
  const [red, green, blue] = color.map((part) => (part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4));
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const middle = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  return [
    0.2104542553 * long + 0.793617785 * middle - 0.0040720468 * short,
    1.9779984951 * long - 2.428592205 * middle + 0.4505937099 * short,
    0.0259040371 * long + 0.7827717662 * middle - 0.808675766 * short,
  ];
}

/** How light `color` is, how much color it has, and which, in degrees round the wheel (OKLCH). */
export function lchOf(color) {
  const [light, toRed, toYellow] = labOf(color);
  return [light, Math.hypot(toRed, toYellow), ((Math.atan2(toYellow, toRed) * 180) / Math.PI + 360) % 360];
}

/** The light of a screen's red, green and blue that a color takes. Outside of 0 to 1 where no screen has it. */
function lampsOf([light, chroma, hue]) {
  const [toRed, toYellow] = [Math.cos, Math.sin].map((of) => chroma * of((hue * Math.PI) / 180));
  const long = (light + 0.3963377774 * toRed + 0.2158037573 * toYellow) ** 3;
  const middle = (light - 0.1055613458 * toRed - 0.0638541728 * toYellow) ** 3;
  const short = (light - 0.0894841775 * toRed - 1.291485548 * toYellow) ** 3;
  return [
    4.0767416621 * long - 3.3077115913 * middle + 0.2309699292 * short,
    2.6097574011 * middle - 1.2684380046 * long - 0.3413193965 * short,
    1.707614701 * short - 0.0041960863 * long - 0.7034186147 * middle,
  ];
}

/** The color of a screen that is the nearest to one of so much light, chroma and hue: the light and the hue are kept. */
export function fromLch([light, chroma, hue]) {
  const own = clamp(light, 0, 1);
  const isShown = (much) => lampsOf([own, much, hue]).every((lamp) => lamp >= -0.0005 && lamp <= 1.0005);
  let [least, most] = [0, Math.max(0, chroma)];
  if (isShown(most)) least = most;
  else for (let step = 0; step < 11; step += 1) [least, most] = isShown((least + most) / 2) ? [(least + most) / 2, most] : [least, (least + most) / 2];
  return lampsOf([own, least, hue]).map((lamp) => {
    const part = clamp(lamp, 0, 1);
    return byte((part <= 0.0031308 ? part * 12.92 : 1.055 * part ** (1 / 2.4) - 0.055) * 255);
  });
}

/** What the colors between two colors are, by its name in a file: `parts` of a color that are mixed, and the `color` of such. */
const SPACES = {
  srgb: { parts: (color) => color, color: (parts) => parts.map(byte) },
  oklab: { parts: labOf, color: ([light, red, yellow]) => fromLch([light, Math.hypot(red, yellow), ((Math.atan2(yellow, red) * 180) / Math.PI + 360) % 360]) },
  oklch: { parts: lchOf, color: fromLch },
};
/** The chroma below which a color has no hue to speak of. */
const GRAY = 0.004;

/** The color `share` (0 to 1) of the way from `from` to `to`, mixed in `space`. */
export function mixed(space, from, to, share) {
  const { parts, color } = SPACES[space];
  if (share <= 0) return from;
  if (share >= 1) return to;
  const [one, other] = [parts(from), parts(to)];
  const between = one.map((part, at) => part + (other[at] - part) * share);
  if (space === 'oklch') {
    // A gray has the hue of the color it goes to. Two colors go the short way round.
    const [isGray, isGrayThen] = [one, other].map(([, chroma]) => chroma < GRAY);
    const turn = ((((other[2] - one[2] + 180) % 360) + 360) % 360) - 180;
    between[2] = isGray ? other[2] : isGrayThen ? one[2] : (one[2] + turn * share + 360) % 360;
  }
  return color(between);
}

// ------------------------------------------------------------------------------------------------------------------ Fills
//
// What a part of the window is filled with: a color, or one that goes to another. { first, second, angle }, the angle in
// degrees round the clock: 0 is up, 90 to the right. A blend of more colors, or that goes another way than along a line, has a
// `spread` beside these, and they are what an older Glint draws of it. { kind, stops, space } with stops as { color, at }, the `at`
// from 0 to 100; `center` and `shape` where it goes out of a point, `center` and `from` where it goes round one. A mesh has
// { rows, columns, points, space } with points as { color, across, down }: how far each is from its place in the grid.

/** The way a fill goes that doesn't say: down. */
const DOWN = 180;
/** And that of what an older Glint draws of a mesh. */
const ACROSS = 135;
/** The most colors a blend goes through, and the points that a side of a mesh has. */
export const MOST_STOPS = 8;
const SIDES = [2, 3];
/** How far a point of a mesh can be from its place, in percent. */
const FAR = 50;
const MIDDLE = [50, 50];

export const solid = (color) => ({ first: color, second: undefined, angle: DOWN });

/** The angle that `text` writes, in degrees round the clock. */
function angleOf(text) {
  const turn = text.trim().replace(/(deg)+$/, '');
  return /^\d{1,5}$/.test(turn) && Number(turn) < 65536 ? Number(turn) % 360 : undefined;
}

/** A share in percent, as `45%`. More than all is all. */
const shareOf = (word) => (/^\d{1,5}%$/.test(word ?? '') ? Math.min(100, Number(word.slice(0, -1))) : undefined);
/** Where the `nth` of the stops from `from` to `to` is when they are evenly apart, and the last of them is the `last`. */
const evenly = (from, to, nth, last) => (last === 0 ? from : Math.round(from + ((to - from) * Math.min(nth, last)) / last));

/** `colors` as stops, each as [color, at]. One that doesn't say where it is, is evenly between those beside it that do. */
function placed(colors) {
  const last = colors.length - 1;
  if (last < 1 || last >= MOST_STOPS) return undefined;
  const said = colors.map(([, at], nth) => at ?? (nth === 0 ? 0 : nth === last ? 100 : undefined));
  let least = 0;
  return colors.map(([color], nth) => {
    const [before, after] = [said.findLastIndex((at, one) => one < nth && at !== undefined), said.findIndex((at, one) => one > nth && at !== undefined)];
    const at = said[nth] ?? evenly(said[before], said[after], nth - before, after - before);
    least = Math.max(least, at);
    return { color, at: least };
  });
}

/** What stands between the brackets of a blend: its colors, and after any of them what else is said of it. */
function readInside(inside) {
  const said = { center: MIDDLE, shape: 'circle', from: 0, space: undefined };
  const colors = [];
  for (const item of inside.split(',')) {
    const words = item.split(/\s+/).filter(Boolean);
    const color = parse(words.shift());
    if (!color) return undefined;
    let at;
    while (words.length > 0) {
      const word = words.shift();
      if (word === 'at') said.center = [shareOf(words.shift()), shareOf(words.shift())];
      else if (word === 'from') said.from = angleOf(words.shift() ?? '');
      else if (word === 'in') said.space = words.shift() ?? '';
      else if (word === 'circle' || word === 'ellipse') said.shape = word;
      else {
        at = shareOf(word);
        if (at === undefined) return undefined;
      }
    }
    colors.push([color, at]);
  }
  const isRead = said.center.every((share) => share !== undefined) && said.from !== undefined && (said.space === undefined || SPACES[said.space]);
  const stops = placed(colors);
  return isRead && stops ? { ...said, stops } : undefined;
}

/** The mesh that `3x3: #…, #… +10 -5, …` writes. */
function parseMesh(inside) {
  const [, rows, columns, space = 'oklab', all] = /^\s*(\d+)x(\d+)(?:\s+([a-z]+))?\s*:([\s\S]*)$/.exec(inside) ?? [];
  if (!SPACES[space] || ![rows, columns].every((side) => SIDES.includes(Number(side)))) return undefined;
  const points = all.split(',').map((point) => {
    const [color, ...far] = point.split(/\s+/).filter(Boolean);
    const [across = 0, down = 0] = far.map((by) => (/^[+-]?\d{1,3}$/.test(by) && Math.abs(Number(by)) < 128 ? clamp(Number(by), -FAR, FAR) : NaN));
    return parse(color) && [0, 2].includes(far.length) && Number.isFinite(across + down) ? { color: parse(color), across, down } : undefined;
  });
  if (points.length !== rows * columns || points.includes(undefined)) return undefined;
  const spread = { kind: 'mesh', rows: Number(rows), columns: Number(columns), points, space };
  return { first: points[0].color, second: points.at(-1).color, angle: ACROSS, spread };
}

/** A blend of these `stops` along a line, mixed in `space`. */
function linear(stops, angle, space) {
  const fill = { first: stops[0].color, second: stops.at(-1).color, angle };
  // Two colors from end to end, mixed as screens do, are what a fill always was.
  const isPlain = stops.length === 2 && stops[0].at === 0 && stops[1].at === 100 && space === 'srgb';
  return isPlain ? fill : { ...fill, spread: { kind: 'linear', stops, space } };
}

/** The blend that `text` writes: `oklch(#1b1030, #7a2060 45%, #ff4d8d) at 135`, `radial(…)`, `conic(…)` or `mesh(3x3: …)`. */
function parseBlend(text) {
  const [, name, inside, after] = /^([a-z]+)\s*\(([\s\S]*)\)([^)]*)$/.exec(text.trim()) ?? [];
  if (!name) return undefined;
  if (name === 'mesh') return after.trim() === '' ? parseMesh(inside) : undefined;
  const said = readInside(inside);
  if (!said) return undefined;
  const { stops, center, shape, from, space = 'srgb' } = said;
  const ends = { first: stops[0].color, second: stops.at(-1).color, angle: DOWN };
  if (name === 'radial' && after.trim() === '') return { ...ends, spread: { kind: 'radial', stops, center, shape, space } };
  if (name === 'conic' && after.trim() === '') {
    // Round a point the last color is often the first again: what is half way round tells more of it.
    const second = stops.length > 2 ? stops[Math.floor(stops.length / 2)].color : ends.second;
    return { ...ends, second, spread: { kind: 'conic', stops, center, from, space } };
  }
  if (name !== 'linear' && !SPACES[name]) return undefined;
  const angle = after.trim() === '' ? DOWN : after.trim().startsWith('at') ? angleOf(after.trim().slice(2)) : undefined;
  return angle === undefined ? undefined : linear(stops, angle, SPACES[name] ? name : space);
}

/**
 * The fill `text` writes: `#1b1030`, `#1b1030 to #ff4d8d` or `#1b1030 to #ff4d8d at 90`, or a blend of more colors. None where it
 * writes none.
 */
export function parseFill(text) {
  if (typeof text !== 'string') return undefined;
  if (text.includes('(')) return parseBlend(text);
  const cut = (whole, by) => (whole.includes(by) ? [whole.slice(0, whole.indexOf(by)), whole.slice(whole.indexOf(by) + by.length)] : [whole]);
  const [colors, way] = cut(text, ' at ');
  const [first, second] = cut(colors, ' to ').map((color) => parse(color) ?? null);
  if (first === null || second === null) return undefined;
  const angle = way === undefined ? DOWN : angleOf(way);
  return angle === undefined ? undefined : { first, second, angle };
}

/** The stops as they are written. One says where it is only where that doesn't follow from the others. */
function stopsText(stops) {
  const last = stops.length - 1;
  const isEven = stops.every(({ at }, nth) => at === evenly(stops[0].at, stops[last].at, nth, last));
  const says = (at, nth) => (nth === 0 ? at !== 0 : nth === last ? at !== 100 : !isEven);
  return stops.map(({ color, at }, nth) => `${hex(color)}${says(at, nth) ? ` ${at}%` : ''}`).join(', ');
}

/** A fill as it is written. */
export function fillText({ first, second, angle, spread }) {
  if (!spread) {
    if (!second) return hex(first);
    return `${hex(first)} to ${hex(second)}${angle === DOWN ? '' : ` at ${angle}`}`;
  }
  const { kind, stops, center = MIDDLE, shape, from, space } = spread;
  if (kind === 'mesh') {
    const signed = (by) => `${by < 0 ? '' : '+'}${by}`;
    const points = spread.points.map(({ color, across, down }) => `${hex(color)}${across || down ? ` ${signed(across)} ${signed(down)}` : ''}`);
    return `mesh(${spread.rows}x${spread.columns}${space === 'oklab' ? '' : ` ${space}`}: ${points.join(', ')})`;
  }
  if (kind === 'linear') return `${space}(${stopsText(stops)})${angle === DOWN ? '' : ` at ${angle}`}`;
  const place = same(center, MIDDLE) ? '' : ` at ${center[0]}% ${center[1]}%`;
  const more = kind === 'radial' ? (shape === 'ellipse' ? ' ellipse' : '') : from === 0 ? '' : ` from ${from}`;
  return `${kind}(${stopsText(stops)}${place}${more}${space === 'srgb' ? '' : ` in ${space}`})`;
}

/** As near to a fill as a Glint from before the blends can draw it. */
export const asBefore = ({ first, second, angle }) => ({ first, second, angle });

/** The color `share` (0 to 1) of the way along the stops of a blend. */
export function along({ stops, space }, share) {
  const after = stops.findIndex(({ at }) => at / 100 > share);
  if (after === 0) return stops[0].color;
  if (after < 0) return stops.at(-1).color;
  const [from, to] = [stops[after - 1], stops[after]];
  return mixed(space, from.color, to.color, (share - from.at / 100) / ((to.at - from.at) / 100));
}

/** Several colors are mixed at once as the eye mixes them, or as screens do: round the wheel there is no middle of three. */
export const forMany = (space) => (space === 'srgb' ? 'srgb' : 'oklab');

/** What `colors` come to together, each as [color, how much it counts]. */
export function weighed(space, colors) {
  const { parts, color } = SPACES[forMany(space)];
  const whole = colors.reduce((sum, [, counts]) => sum + counts, 0);
  const sums = colors.reduce((sum, [one, counts]) => parts(one).map((part, at) => sum[at] + (part * counts) / whole), [0, 0, 0]);
  return color(sums);
}

/** The colors that a fill names, in their order. */
export const colorsIn = ({ first, second, spread }) => (spread ? (spread.stops ?? spread.points).map(({ color }) => color) : second ? [first, second] : [first]);

/**
 * Every color that what is written on a fill has to be read on: the ones it names, and in a blend those half way between two that
 * are beside each other, which can be lighter or darker than both.
 */
export function endsOf(fill) {
  const { first, second, spread } = fill;
  if (!spread) return [first, second ?? first];
  const all = colorsIn(fill);
  if (spread.kind !== 'mesh') return [...all, ...all.slice(1).map((color, at) => mixed(spread.space, all[at], color, 0.5))];
  const space = forMany(spread.space);
  const beside = (at) => [(at + 1) % spread.columns === 0 ? undefined : all[at + 1], all[at + spread.columns]].filter(Boolean);
  return [...all, ...all.flatMap((color, at) => beside(at).map((other) => mixed(space, color, other, 0.5)))];
}

/** The color it begins with and the one it goes to: the same, where it is one color. Of a blend these are what an older Glint has. */
export const twoOf = ({ first, second }) => [first, second ?? first];

/** The color half way, which a window is told by. */
export function middleOf({ first, second, spread }) {
  if (!spread) return second ? toward(first, second, 0.5) : first;
  if (spread.kind === 'mesh') return weighed(spread.space, spread.points.map(({ color }) => [color, 1]));
  return along(spread, 0.5);
}

/** The color of a fill at a point of something `aspect` times as wide as it is high: x across and y down, each from 0 to 1. */
export function colorAt({ first, second, angle, spread }, x, y, aspect) {
  if (!second) return first;
  const { kind = 'linear', center = MIDDLE, space } = spread ?? {};
  const [cx, cy] = center.map((share) => share / 100);
  if (kind === 'mesh') {
    const place = (nth, of) => (nth % of) / (of - 1);
    const near = spread.points.map(({ color, across, down }, nth) => {
      const [px, py] = [place(nth, spread.columns) + across / 100, Math.floor(nth / spread.columns) / (spread.rows - 1) + down / 100];
      return [color, 1 / (Math.hypot((x - px) * aspect, y - py) ** 3 + 1e-9)];
    });
    return weighed(space, near);
  }
  if (kind === 'radial') {
    const wide = spread.shape === 'ellipse' ? 1 : aspect;
    const far = Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([one, other]) => Math.hypot((one - cx) * wide, other - cy)));
    return along(spread, Math.hypot((x - cx) * wide, y - cy) / far);
  }
  if (kind === 'conic') {
    const turn = Math.atan2((x - cx) * aspect, cy - y) / (2 * Math.PI) - spread.from / 360;
    return along(spread, ((turn % 1) + 1) % 1);
  }
  const [right, up] = [Math.sin, Math.cos].map((of) => of((angle * Math.PI) / 180));
  const long = Math.abs(aspect * right) + Math.abs(up);
  const share = clamp(((x - 0.5) * aspect * right) / long - ((y - 0.5) * up) / long + 0.5, 0, 1);
  return spread ? along(spread, share) : toward(first, second, share);
}

/** The color in the middle of its upper edge, which what is joined to it there has. */
export function topOf(fill) {
  const { first, second, angle, spread } = fill;
  if (spread) return colorAt(fill, 0.5, 0, 1.6);
  return second ? toward(first, second, (1 + Math.cos((angle * Math.PI) / 180)) / 2) : first;
}

/** A fill with each of its colors as `change` makes it. */
function mapped({ first, second, angle, spread }, change) {
  const all = (some) => some?.map((one) => ({ ...one, color: change(one.color) }));
  const other = spread && { ...spread, ...(spread.stops ? { stops: all(spread.stops) } : { points: all(spread.points) }) };
  return { first: change(first), second: second && change(second), angle, ...(other && { spread: other }) };
}

/** How badly `color` reads on `fill` at the worst. */
export const readsOn = (fill, color) => Math.min(...endsOf(fill).map((end) => contrast(color, end)));
/** Whether what is on `fill` has to be light. */
export const isDarkFill = (fill) => readsOn(fill, WHITE) >= readsOn(fill, BLACK);

/** `color` as it is where it reads on all of `fill`, or as much lighter or darker as that takes. */
export const readableOnFill = (color, fill, least) => readableOnEach(color, endsOf(fill), least);

// ---------------------------------------------------------------------------------------------------------------- Palette

/** The colors that are told apart by, and where each ends on the wheel. Past the last it is red again. */
const HUES = [
  [12, 'red'],
  [42, 'orange'],
  [62, 'yellow'],
  [165, 'green'],
  [195, 'teal'],
  [226, 'blue'],
  [285, 'purple'],
  [335, 'pink'],
];

/** What a mode has where a theme says nothing. */
export const USUAL = {
  dark: { window: hsl(240, 7, 7.5), sheet: hsl(240, 6, 11), panel: hsl(240, 6, 15), text: hsl(240, 9, 95.5), accent: hsl(330, 81, 60) },
  light: { window: hsl(240, 6, 95.6), sheet: WHITE, panel: WHITE, text: hsl(240, 10, 10), accent: hsl(333, 71, 51) },
};

/** What a palette has that could go from one color to another from the first. */
export const FILLS = ['window', 'title', 'sidebar', 'head', 'toolbar', 'preview', 'accent', 'selection', 'glow'];
/** What was one color until it could be a blend too: a file has one color there for an older Glint, and the blend beside it. */
export const PAPERS = ['sheet', 'panel', 'card', 'line'];
/** What is one color. */
const PLAIN = ['text', 'quiet', 'driveBar', 'folder', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'patternColor', 'weatherColor'];

/**
 * The palette of a theme's `style` for the dark or the light, its colors and fills read. What doesn't read isn't in it. A blend
 * under the name of a color with `Fill` after it comes before that color. What is a paper is one color here, the one half way,
 * and where it is a blend that is beside it, as `sheetFill`.
 */
export function paletteOf(style, dark) {
  const said = style?.[dark ? 'dark' : 'light'] ?? {};
  const fillOf = (key) => parseFill(said[`${key}Fill`]) ?? parseFill(said[key]);
  const palette = {};
  for (const key of FILLS) palette[key] = fillOf(key);
  for (const key of PAPERS) {
    const fill = fillOf(key);
    palette[key] = fill && middleOf(fill);
    if (fill?.second) palette[`${key}Fill`] = fill;
  }
  for (const key of PLAIN) palette[key] = parse(said[key]);
  return Object.fromEntries(Object.entries(palette).filter(([, color]) => color));
}

/** What a mode can say for itself, among its colors, in the place of what the style says for both. */
export const OF_ONE_MODE = [
  ...['sceneStrength', 'patternStrength', 'weatherStrength', 'glowFrom', 'glowShape', 'glowStrength', 'seeThrough', 'desktop', 'film', 'postFx', 'backdropFx'],
  ...['glass', 'glassKind', 'glassTint', 'material', 'lines', 'lineStyle', 'lineWidth', 'depth', 'corners', 'cornerShape', 'marks', 'tabMarks', 'rows', 'tiles'],
  ...['icons', 'tones', 'names', 'strokes', 'headCover', 'headWeight', 'emblem', 'folderSign'],
];

/** `theme` as it is in one mode: what that says for itself is in the place of what the style says for both. */
export function inMode(theme, dark) {
  const said = theme.style?.[dark ? 'dark' : 'light'];
  const own = OF_ONE_MODE.filter((key) => said?.[key] !== undefined).map((key) => [key, said[key]]);
  return own.length > 0 ? { ...theme, style: { ...theme.style, ...Object.fromEntries(own) } } : theme;
}

const GROUNDS = ['window', 'sheet', 'panel', 'text', 'quiet'];
const hasGrounds = (palette) => GROUNDS.some((key) => palette[key]);

/** `color` as a ground in the dark or the light: as it is where text of that mode reads well on it, else darker or lighter. */
export function ground(color, dark) {
  const [text, end] = dark ? [WHITE, BLACK] : [BLACK, WHITE];
  for (let step = 0; step <= 20; step += 1) {
    const next = toward(color, end, step / 20);
    if (contrast(next, text) >= 9) return next;
  }
  return end;
}

/**
 * What is written on the `fill` of a part of the window that has its own: the palette's text where that reads there, and else
 * what the fill asks for.
 */
export function writtenOn(palette, fill, accent) {
  const middle = middleOf(fill);
  const isOwn = palette.text && readsOn(fill, palette.text) >= READS;
  const text = isOwn ? palette.text : readableOnFill(toward(middle, isDarkFill(fill) ? WHITE : BLACK, 0.92), fill, READS);
  return {
    text,
    quiet: readableOnFill(toward(text, middle, 0.32), fill, READS),
    accent: readableOnFill(palette.accent?.first ?? accent, fill, READS),
    folder: palette.folder && readableOnFill(palette.folder, fill, 1.5),
  };
}

/** The colors of a window in the dark or the light. `open`: the files are on the window itself. The window is a fill. */
export function colorsOf(palette, dark, open = false) {
  const usual = USUAL[dark ? 'dark' : 'light'];
  const named = palette.window ?? solid(palette.sheet ? toward(palette.sheet, BLACK, dark ? 0.3 : 0.05) : usual.window);
  // A dark window round light files, or a light one round dark ones.
  const turned = !open && palette.window !== undefined && isDarkFill(named) !== dark;
  const window = mapped(named, (color) => ground(color, dark !== turned));
  const along = turned ? undefined : palette.window;
  // Of a blend each color is made a ground, and the part is told by the one half way.
  const laid = (fill) => mapped(fill, (color) => ground(color, dark));
  const chosen = palette.sheetFill ?? (palette.sheet && solid(palette.sheet));
  const paper = laid(open ? solid(middleOf(window)) : (chosen ?? solid(along ? toward(middleOf(window), WHITE, dark ? 0.04 : 0.6) : usual.sheet)));
  const sheet = middleOf(paper);
  const floats = laid(palette.panelFill ?? solid(palette.panel ?? ((along ?? palette.sheet) ? toward(sheet, WHITE, dark ? 0.05 : 0.5) : usual.panel)));
  const panel = middleOf(floats);
  // The ground a text has the hardest time on: the lightest in the dark, the darkest in the light.
  const grounds = [...endsOf(paper), ...endsOf(floats), ...(turned ? [] : endsOf(window))];
  const hardest = grounds.reduce((a, b) => (luminance(a) > luminance(b) === dark ? a : b));
  const text = readableOn(palette.text ?? usual.text, hardest, READS);
  const on = {
    text,
    quiet: readableOn(palette.quiet ?? toward(text, sheet, 0.36), hardest, READS),
    accent: readableOn(palette.accent?.first ?? usual.accent, hardest, READS),
    folder: palette.folder && readableOnFill(palette.folder, paper, 1.5),
  };
  return { window, sheet, ...(paper.second && { sheetFill: paper }), panel, turned, hardest, on, onWindow: turned ? writtenOn(palette, window, usual.accent) : on };
}

/** The color a palette has for what is of the hue of `color`. None where it has none, or `color` is a gray. */
export function hueOf(palette, color) {
  const [r, g, b] = color;
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (most === 0 || (most - least) / most < 0.4) return undefined;
  const turn = toHsl(color)[0] * 360;
  const [, name] = HUES.find(([end]) => turn < end) ?? [0, 'red'];
  return palette[name];
}

/** The color a window has besides its accent `t.primary`: the one its accent goes to, or its light, or its folders'. */
export const secondOf = (palette, t) => palette.accent?.second ?? (palette.glow && twoOf(palette.glow)[1]) ?? t.folder;

// ------------------------------------------------------------------------------------------------------------------ Tokens

const INK = { dark: fromHsl([240 / 360, 0.2, 1]), light: hsl(240, 10, 10) };

/** Glint's own colors: `ink` is what its fills are made of. */
function own(dark) {
  const [usual, ink] = [USUAL[dark ? 'dark' : 'light'], INK[dark ? 'dark' : 'light']];
  const [current, hover, pressed, stroke] = dark ? [0.09, 0.07, 0.11, 0.08] : [0.075, 0.055, 0.1, 0.09];
  return {
    dark,
    background: usual.sheet,
    foreground: usual.text,
    chrome: usual.window,
    sheet: dark ? paint(ink, 0.034) : paint(WHITE, 0.58),
    current: paint(ink, current),
    hover: paint(ink, hover),
    pressed: paint(ink, pressed),
    glass: dark ? paint(ink, 0.085) : paint(WHITE, 0.62),
    card: dark ? hsl(240, 6, 13.5) : WHITE,
    raised: dark ? paint(usual.text, 0.16) : paint(WHITE),
    popover: usual.panel,
    primary: usual.accent,
    onPrimary: dark ? hsl(240, 10, 6) : WHITE,
    quiet: dark ? hsl(240, 5, 64.5) : hsl(240, 4, 40),
    selected: paint(usual.accent, dark ? 0.17 : 0.11),
    stroke: paint(ink, stroke),
    border: paint(dark ? hsl(240, 5, 18) : hsl(240, 6, 90)),
    input: paint(dark ? hsl(240, 5, 26) : hsl(240, 5, 82)),
    field: dark ? hsl(240, 6, 14.5) : WHITE,
    glint: dark ? [parse('#ff8fd0'), parse('#d946ef')] : [parse('#f472b6'), parse('#c026d3')],
    red: hsl(0, 72, dark ? 60 : 51),
    folder: parse('#f59e0b'),
    folderFill: paint(parse('#fbbf24'), dark ? 0.7 : 0.8),
  };
}

/** The accent, and what is tinted with it. */
function tint(t, accent, chosen) {
  if (same(accent, t.primary)) return;
  Object.assign(t, { primary: accent, onPrimary: textOn(accent), selected: paint(accent, t.selected.a) });
  if (chosen) t.glint = [toward(accent, WHITE, 0.35), toward(accent, BLACK, 0.15)];
}

/** Puts `t` on the grounds chosen, with what is written there. */
function lay(t, window, sheet, paper, panel, on) {
  const { dark } = t;
  const raise = (share) => toward(sheet, on.text, share);
  Object.assign(t, {
    background: sheet,
    foreground: on.text,
    chrome: window,
    sheet: paint(sheet, 0.9),
    glass: dark ? paint(on.text, 0.08) : paint(paper, 0.62),
    popover: panel,
    card: dark ? raise(0.03) : paper,
    raised: dark ? paint(on.text, 0.16) : paint(same(panel, sheet) ? paper : panel),
    quiet: on.quiet,
    current: paint(on.text, t.current.a),
    hover: paint(on.text, t.hover.a),
    pressed: paint(on.text, t.pressed.a),
    stroke: paint(on.text, t.stroke.a),
    border: paint(raise(dark ? 0.09 : 0.11)),
    input: paint(raise(dark ? 0.18 : 0.2)),
    field: dark ? raise(0.045) : paper,
    red: readableOn(t.red, sheet, READS),
  });
}

/** `color` as `tones` has the colors that things are told apart by. */
export function soften(color, tones, dark) {
  const [h, s, l] = toHsl(color);
  if (s <= 0.18) return color;
  if (tones === 'pastel') return fromHsl([h, 0.62, dark ? 0.76 : 0.68]);
  if (tones === 'muted') return fromHsl([h, 0.22, dark ? 0.62 : 0.52]);
  return fromHsl([h, s, l]);
}

function colorFolders(t, palette, folder, tones) {
  const color = tones === 'ink' ? t.foreground : (folder ?? hueOf(palette, t.folder) ?? soften(t.folder, tones, t.dark));
  if (!same(color, t.folder)) {
    t.folder = color;
    t.folderFill = paint(toward(color, WHITE, 0.15), t.folderFill.a);
  }
}

/**
 * The bars that show how full a drive is, in the color the `palette` has for them, or in the nearest to it that is told from the
 * empty part of a bar. That lies on the `ground` in the sidebar, and on a pane of glass in This PC.
 */
function colorDriveBars(t, palette, ground) {
  if (!palette.driveBar) return;
  const under = (color, { rgb, a }) => toward(color, rgb, a);
  const empty = [...endsOf(ground), t.background].flatMap((color) => [color, under(color, t.glass)].map((on) => under(on, t.pressed)));
  t.driveBar = readableOnEach(palette.driveBar, empty, 1.5);
}

/** Lines as plain as `lines` says: [what is drawn on whatever is there, a divider, a field's outline]. */
const LINES = { none: [0, 0], clear: [0.24, 0.26, 0.4], bold: [0.88, 0.86, 0.9] };

/** `t` with lines as plain as `lines` says, and in the color `chosen` for them. */
function rule(t, lines, chosen) {
  if (chosen && lines !== 'none') return Object.assign(t, { stroke: paint(chosen), border: paint(chosen), input: paint(chosen) });
  const shares = LINES[lines];
  if (!shares) return t;
  const [stroke, border, input] = shares;
  const ofText = (share) => paint(toward(t.background, t.foreground, share));
  t.border = border > 0 ? ofText(border) : paint(t.border.rgb, 0);
  if (input !== undefined) t.input = ofText(input);
  t.stroke = paint(t.foreground, stroke);
  return t;
}

/** What is selected in the color `selection`: as much of it as leaves what is written there readable, and never too little to see. */
function select(t, selection) {
  const most = (text, least) => mostLight(t.background, selection, text, least, 1);
  t.selected = paint(selection, Math.max(0.12, Math.min(most(t.foreground, READS), most(t.quiet, READS_QUIETLY))));
}

/** What is told apart by a color, in those the palette has. */
function color(t, palette, folder, { tones = 'kinds' }) {
  if (palette.accent?.second) t.glint = twoOf(palette.accent);
  if (palette.red) t.red = readableOn(palette.red, t.background, READS);
  colorFolders(t, palette, folder, tones);
}

/** The colors of a part of the window that has a `fill` of its own. What `standsAlone` is all of it in that color. */
function onItsOwn(fill, standsAlone, written, palette, style) {
  const [dark, on] = [isDarkFill(fill), middleOf(fill)];
  const t = own(dark);
  tint(t, written.accent, true);
  const paper = toward(on, WHITE, dark ? 0.045 : 0.6);
  const [sheet, panel] = standsAlone ? [on, on] : [paper, toward(on, WHITE, dark ? 0.09 : 0.8)];
  lay(t, on, sheet, paper, panel, written);
  color(t, palette, written.folder, style);
  colorDriveBars(t, palette, fill);
  if (palette.selection && !standsAlone) select(t, palette.selection.first);
  t.ground = fill;
  return rule(t, style.lines ?? 'soft', palette.line);
}

/** How much of the window the sheet covers, where Glint's own covers `usual` of it. */
export function covers(through, usual) {
  const more = through / 50;
  return more <= 1 ? 1 - (1 - usual) * more : usual + (Math.min(0.35, usual) - usual) * (more - 1);
}

/** What is behind the head: a color named for it is a block of its own accord. */
export const coverOf = (palette, cover = 'none') => (cover === 'none' && palette.head ? 'block' : cover);

/**
 * The colors a theme's window is drawn in: those of the sheet, and those of each part, which are the sheet's or the window's
 * where it has none of its own. What a part is filled with is its `ground`. `cover` is only there with a block of color behind
 * the head, `card` with a color for what is a card among the files, and `mark` is what a whole color marks. `other` is the palette
 * of the other mode, which has the hues of a part that is as dark or as light as that.
 */
export function dress(theme, dark) {
  const style = inMode(theme, dark).style ?? {};
  const palette = paletteOf(style, dark);
  const open = style.sheet === 'open';
  const colors = colorsOf(palette, dark, open);
  // Glint's own is what it is on Glint's own grounds, and can be read on the ones chosen.
  const accent = palette.accent ?? solid(hasGrounds(palette) ? colors.on.accent : USUAL[dark ? 'dark' : 'light'].accent);
  const written = (fill) => writtenOn(palette, fill, colors.on.accent);
  const block = (fill) => onItsOwn(fill, true, written(fill), palette, style);
  const area = (fill) => onItsOwn(fill, false, written(fill), palette, style);
  const t = own(dark);
  if (palette.accent || hasGrounds(palette)) tint(t, colors.on.accent, palette.accent !== undefined);
  if (hasGrounds(palette)) {
    const paper = open && !dark ? toward(colors.sheet, WHITE, 0.6) : colors.sheet;
    lay(t, middleOf(colors.window), colors.sheet, paper, colors.panel, colors.on);
  }
  color(t, palette, colors.on.folder, style);
  // The sidebar is on the window, and has these colors too where it has none of its own.
  colorDriveBars(t, palette, colors.turned ? solid(colors.sheet) : colors.window);
  if (palette.selection) select(t, palette.selection.first);
  rule(t, style.lines ?? 'soft', palette.line);
  const through = style.seeThrough ?? 50;
  if (open) {
    t.background = t.chrome;
    t.sheet = paint(t.chrome, 0);
  } else if (through !== 50) {
    const cover = covers(through, t.sheet.a);
    t.sheet = paint(veilOver(t.background, t.chrome, cover), cover);
  }
  // A blend lies there as thick as one color would.
  if (colors.sheetFill) t.sheetFill = colors.sheetFill;
  const fill = palette.window ? colors.window : solid(t.chrome);
  const window = colors.turned ? onItsOwn(colors.window, false, colors.onWindow, palette, style) : { ...t, ground: fill };
  const inks = { ink: solid(colors.on.text), accent };
  const bar = palette.toolbar ?? inks[style.barFill];
  const behind = coverOf(palette, style.headCover);
  // On a picture nothing is filled with it but the tab that goes on into the head.
  const cover = ['block', 'card'].includes(behind) ? (palette.head ?? accent) : behind === 'scene' && palette.head;
  return {
    colors,
    palette,
    other: paletteOf(style, !dark),
    sheet: t,
    window,
    title: palette.title ? area(palette.title) : window,
    sidebar: palette.sidebar ? area(palette.sidebar) : window,
    pane: palette.preview ? block(palette.preview) : undefined,
    bar: bar ? block(bar) : t,
    hasBar: bar !== undefined,
    cover: cover ? block(cover) : undefined,
    card: palette.card && { ...block(solid(palette.card)), card: palette.card },
    mark: block(palette.selection ?? accent),
  };
}

// ------------------------------------------------------------------------------------------------------------ Kinds of things

/** The color of each kind of file, in the light and in the dark (Tailwind's, as Glint has them). */
export const KINDS = {
  image: ['#0ea5e9', '#0ea5e9'],
  video: ['#8b5cf6', '#8b5cf6'],
  audio: ['#ec4899', '#ec4899'],
  archive: ['#d97706', '#f59e0b'],
  pdf: ['#ef4444', '#ef4444'],
  document: ['#2563eb', '#60a5fa'],
  sheet: ['#16a34a', '#22c55e'],
  slides: ['#f97316', '#f97316'],
  json: ['#ca8a04', '#eab308'],
  code: ['#10b981', '#10b981'],
  program: ['#64748b', '#94a3b8'],
  font: ['#f43f5e', '#f43f5e'],
  database: ['#0d9488', '#2dd4bf'],
};

/** The color of each place in the sidebar. */
export const PLACES = {
  home: '#e5a02c',
  recent: '#8b5cf6',
  gallery: '#d946ef',
  desktop: '#0ea5e9',
  documents: '#3b82f6',
  downloads: '#10b981',
  pictures: '#f43f5e',
  music: '#f97316',
  videos: '#6366f1',
  drive: '#64748b',
  bin: '#64748b',
};

const ONE_TONE = { two: 'primary', one: 'folder', ink: 'foreground' };

/** `color`, which something is told apart by, as `tones` has such colors. */
export function toned(color, t, palette, tones) {
  if (ONE_TONE[tones]) return t[ONE_TONE[tones]];
  const hue = toHsl(color)[1] < 0.18 ? undefined : hueOf(palette, color);
  return soften(hue ?? color, tones ?? 'kinds', t.dark);
}

/** The color of a kind of file in the colors `t`. Folders have their own there, and text is the quiet color. */
export function kindTone(kind, t, palette, tones) {
  if (kind === 'folder') return t.folder;
  const color = KINDS[kind] ? parse(KINDS[kind][t.dark ? 1 : 0]) : t.quiet;
  return toned(color, t, palette, tones);
}

/** The color of a place. */
export const placeTone = (place, t, palette, tones) => toned(parse(PLACES[place]), t, palette, tones);

// ------------------------------------------------------------------------------------------------- Light, scene and drawings

/** The light behind a window of the colors `t`: its two colors, and how much there is of each where there is the most. */
export function lightOf(theme, t, palette) {
  const style = inMode(theme, t.dark).style ?? {};
  const times = (style.glowStrength ?? 50) / 50;
  if (times === 0) return undefined;
  if (style.glowFrom === 'own') {
    const [first, second] = twoOf(palette.glow ?? palette.accent ?? solid(t.primary));
    const much = (color) => bounded(t, color, 0.36 * times);
    return { colors: [first, second], strong: [much(first), much(second)] };
  }
  // The folder that is shown in a preview is an ordinary one, and those have the accent's light.
  const [h, s] = toHsl(t.primary);
  if (s < 0.06) return undefined;
  const color = fromHsl([Math.round(h * 120) / 120, 0.78, t.dark ? 0.6 : 0.62]);
  return { colors: [color, color], strong: [0.16 * times, 0.16 * times] };
}

/** How much of `color` there can be on the window for what is written there to be read, up to `most`. */
export function bounded(t, color, most) {
  return Math.min(mostLight(t.chrome, color, t.foreground, READS, most), mostLight(t.chrome, color, t.quiet, READS_QUIETLY, most));
}

/** What a scene's names stand for in the window's colors `t`. The longest names are first, so that none is taken for another. */
export function sceneColors(t, palette) {
  const paper = t.chrome;
  const at = (color, most) => hex(toward(paper, color, bounded(t, color, most)));
  const ink = toward(t.foreground, t.primary, 0.35);
  const light = isDark(paper) ? WHITE : t.primary;
  const steps = (name, color, shares) => shares.map((share, nth) => [`@${name}${nth + 1}`, at(color, share)]);
  const tints = [0.08, 0.17, 0.3, 0.48];
  return [
    ['@GROUND', hex(paper)],
    ['@LIT', hex(toward(paper, toward(t.primary, light, 0.5), 0.72))],
    ...steps('G', ink, [0.035, 0.065, 0.1, 0.145, 0.2, 0.27]),
    ...steps('A', t.primary, tints),
    ...steps('B', secondOf(palette, t), tints),
  ];
}

/** The hues a drawing can name, where the theme has none of its own: `[light, dark]`. */
export const INK_HUES = {
  red: ['#ef4444', '#ef4444'],
  orange: ['#f97316', '#f97316'],
  yellow: ['#eab308', '#eab308'],
  green: ['#10b981', '#10b981'],
  teal: ['#0d9488', '#2dd4bf'],
  blue: ['#2563eb', '#60a5fa'],
  purple: ['#8b5cf6', '#8b5cf6'],
  pink: ['#ec4899', '#ec4899'],
};

/**
 * The colors that drawings, signs and words name by what they are for, in a part of the window with the colors `t`. `hues` is the
 * palette that says what things are told apart by there.
 */
export function inksOf(t, palette, tones = 'kinds', hues = palette) {
  const told = Object.entries(INK_HUES).map(([name, colors]) => {
    const own = parse(colors[t.dark ? 1 : 0]);
    return [name, soften(hueOf(hues, own) ?? own, tones, t.dark)];
  });
  return {
    accent: t.primary,
    second: secondOf(palette, t),
    text: t.foreground,
    quiet: t.quiet,
    folder: t.folder,
    window: t.chrome,
    sheet: t.background,
    panel: t.popover,
    ...Object.fromEntries(told),
  };
}
