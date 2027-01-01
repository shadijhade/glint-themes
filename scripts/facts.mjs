// What is known of a theme that one can look for it by: the colors it is of, as somebody would say it who looks for a blue one,
// where it stands among the colors, whether something moves in it, and which others are like it. The gallery in Glint goes by
// the same rules (crates/glint-model/src/style/shade.rs and shelf.rs there): a theme stands at the same place here and there.

import { inMode, lchOf, middleOf, paletteOf, solid, twoOf } from './colors.mjs';
import { OPS, PRESETS, STYLE, chosen, modesOf } from './format.mjs';

/** Where one color ends and the next begins on the wheel, in degrees. */
export const ENDS = [
  [10, 'pink'],
  [40, 'red'],
  [74, 'orange'],
  [112, 'yellow'],
  [163, 'green'],
  [232, 'teal'],
  [285, 'blue'],
  [322, 'purple'],
  [360, 'pink'],
];
/** How much of the window the grounds are, and a sign: the window, the files, each bar, and the accent or a folder. */
export const MUCH_OF = { window: 2, sheet: 3, bar: 1, sign: 1.5 };
/** The least of the plainest color's share that another one has to have, to be one of the theme's too. */
export const BESIDE = 0.4;
/** From how much chroma on the eye sees a color and not a gray, on a ground and on a sign. */
export const COLORED = 0.045;
/** Where the wheel is cut when the themes stand by color: pinks that lean to red come first, with the reds. */
export const CUT = 12;

const share = (value, from, to) => Math.min(1, Math.max(0, (value - from) / (to - from)));

/** `color` as the eye has it: how light it is, how much color it has, and which, in degrees round the wheel (OKLCH). */
export function seenAs(color) {
  const [light, chroma, hue] = lchOf(color);
  return { light, chroma, hue };
}

/** Adds to `shares` how much of each color of the wheel there is to see of `palette`. */
function addShares(palette, dark, shares) {
  const add = (color, much, gray, full) => {
    const { chroma, hue } = seenAs(color);
    const at = Math.max(0, ENDS.findIndex(([end]) => hue < end));
    // Up to `gray` nobody would call it a color, and from `full` everybody does.
    shares[at] += much * share(chroma, gray, full);
  };
  const both = (fill, much, ...limits) => twoOf(fill).forEach((end) => add(end, much / 2, ...limits));
  // The dark shows its colors sooner than paper does.
  const ground = dark ? [0.015, 0.06] : [0.035, 0.085];
  const sign = [0.04, 0.12];
  if (palette.window) both(palette.window, MUCH_OF.window, ...ground);
  if (palette.sheet) both(solid(palette.sheet), MUCH_OF.sheet, ...ground);
  for (const bar of [palette.title, palette.sidebar, palette.head]) if (bar) both(bar, MUCH_OF.bar, ...ground);
  if (palette.accent) both(palette.accent, MUCH_OF.sign, ...sign);
  if (palette.folder) add(palette.folder, MUCH_OF.sign, ...sign);
}

/** The colors `theme` is of, the plainest first: at least one, and what the eye takes for gray counts for none. */
export function shadesIn(theme) {
  const shares = ENDS.map(() => 0);
  for (const dark of [...modesOf(theme)].reverse()) addShares(paletteOf(theme.style, dark), dark, shares);
  // Pink is on both ends of the wheel.
  const found = new Map();
  ENDS.forEach(([, shade], nth) => found.set(shade, (found.get(shade) ?? 0) + shares[nth]));
  const sorted = [...found].sort((one, other) => other[1] - one[1]);
  const most = sorted[0][1];
  const seen = sorted.filter(([, much]) => much > 0.2 && much >= most * BESIDE).map(([shade]) => shade);
  // Black, white, gray and paper, with one color to mark things by at the most.
  return seen.length < 2 && most <= MUCH_OF.sign ? [...seen, 'plain'] : seen;
}

/** Where `theme` stands when they stand by color, to compare: paper first, then so far round the wheel from red on, and ink last. */
export function hueIn(theme) {
  const dark = modesOf(theme).includes(true);
  const palette = paletteOf(theme.style, dark);
  const middle = (fill) => fill && middleOf(fill);
  const grounds = [middle(palette.window), palette.sheet, middle(palette.head), middle(palette.title), middle(palette.sidebar)];
  const signs = [palette.accent?.first, palette.folder];
  const told = (colors, least) => colors.filter(Boolean).map(seenAs).find(({ chroma }) => chroma >= least);
  const ground = grounds.slice(0, 2).find(Boolean);
  const light = ground ? seenAs(ground).light : dark ? 0.2 : 0.95;
  const color = told(grounds, COLORED) ?? told(signs, COLORED * 2);
  if (color) return [1, (color.hue - CUT + 360) % 360];
  return [light < 0.5 ? 2 : 0, 1 - light];
}

/** The picture behind the window of `theme` that Glint works out in the dark or in the light, where there is something of it to see. */
function pictureIn(theme, dark) {
  const said = chosen(theme, 'backdropFx', dark);
  const picture = typeof said === 'string' ? { kind: said } : said;
  return picture && picture.strength !== 0 ? picture : undefined;
}

/** Whether something moves in `theme`, in the dark or in the light. */
export function movesIn(theme, dark) {
  if (!modesOf(theme).includes(dark)) return false;
  const isThere = ({ mode = 'both' }) => mode === 'both' || mode === (dark ? 'dark' : 'light');
  const sticks = (theme.style?.stickers ?? []).some((one) => isThere(one) && ((one.moves ?? 'still') !== 'still' || (one.fps > 0 && one.frames?.length > 0)));
  const specks = (theme.style?.emitters ?? []).some((one) => isThere(one) && one.amount !== 0);
  const weather = chosen(theme, 'weather', dark) !== 'none' && chosen(theme, 'weatherStrength', dark) > 0;
  const { kind, speed, ops = [] } = pictureIn(theme, dark) ?? {};
  // Those that Glint has the steps for all go by the time.
  const reads = (source) => (kind === 'custom' ? ops.some(([name, , ...given]) => name in OPS && given.includes(source)) : kind !== undefined && source === 'time');
  return sticks || specks || weather || (speed !== 0 && reads('time')) || reads('scroll') || reads('pointer');
}

/** What `key` has to be called for `value`, in the words of Settings. */
const nameOf = (key, value) => STYLE.find((option) => option.key === key).values.find((one) => one.value === value)?.name;

/** What else `theme` is found by: the modes it is made for, what falls and what stands in it, and its fonts. */
export function wordsIn(theme) {
  const ofMode = (dark) => {
    const [weather, scene] = ['weather', 'scene'].map((key) => chosen(theme, key, dark));
    const sky = weather !== 'none' && chosen(theme, 'weatherStrength', dark) > 0 && nameOf('weather', weather);
    const behind = !['none', 'own'].includes(scene) && chosen(theme, 'sceneStrength', dark) > 0 && nameOf('scene', scene);
    const picture = PRESETS.find(({ value }) => value === pictureIn(theme, dark)?.kind)?.name;
    return [dark ? 'Dark' : 'Light', sky, behind, picture];
  };
  const { font, headFont, codeFont, numberFont } = theme;
  return [...new Set([...modesOf(theme).flatMap(ofMode), font, headFont, codeFont, numberFont].filter(Boolean))].join(' ');
}

/** The `most` of `themes` that are the most like `theme`, the likest first. */
export function likest(theme, themes, most) {
  const facts = new Map(themes.map((one) => [one, shadesIn(one)]));
  const own = facts.get(theme) ?? shadesIn(theme);
  const modes = String(modesOf(theme));
  const is = (one, key) => chosen(one, key);
  const alike = (other) => {
    const shades = facts.get(other);
    const both = (isSame, much) => (isSame ? much : 0);
    return (
      (other.tags ?? []).filter((tag) => theme.tags?.includes(tag)).length * 4 +
      shades.filter((shade) => own.includes(shade)).length +
      both(theme.author && other.author === theme.author, 1) +
      both(shades[0] === own[0], 2) +
      both(String(modesOf(other)) === modes, 2) +
      both(is(other, 'scene') === is(theme, 'scene') && is(theme, 'scene') !== 'own', 1) +
      both(is(other, 'sheet') === is(theme, 'sheet'), 1) +
      both(is(other, 'corners') === is(theme, 'corners'), 1) +
      both(theme.headFont && other.headFont === theme.headFont, 2)
    );
  };
  const others = themes.filter((other) => other !== theme).map((other) => [alike(other), other]);
  return others.sort((one, other) => other[0] - one[0]).slice(0, most).map(([, other]) => other);
}
