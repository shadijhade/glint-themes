// What a theme does, for people who want to know before they put it on: its colors, and what it changes, in the words of
// Glint's own Settings. This runs in a browser as it does in Node.

import { colorsOf, dress, fillText, hex, isDark, middleOf, paletteOf, solid } from './colors.mjs';
import { DRAWN, LABEL, PALETTE, ROOT, STYLE, asGlintReads, chosen, drawingOf, modesOf, motifOf } from './format.mjs';

/** What a mode can have for itself, and the option that says how strong it is. */
const STRENGTHS = { scene: 'sceneStrength', pattern: 'patternStrength', weather: 'weatherStrength' };
const HEAD = STYLE.map(({ key }) => key).filter((key) => key.startsWith('head') && key !== 'head');
const CORNERS = STYLE.map(({ key }) => key).filter((key) => key.startsWith('corner') && key !== 'corners');

/** The palettes of a `theme` as they are written, for the modes it is made for. */
const palettesOf = (theme) => modesOf(theme).map((dark) => theme.style?.[dark ? 'dark' : 'light'] ?? {});
/** Whether it has a drawing called `name` for one of those modes. */
const hasDrawn = (theme, name) => modesOf(theme).some((dark) => drawingOf(theme, `${name}-${dark ? 'dark' : 'light'}`, name));

/** What does nothing where something else says so: the option, and whether it is idle in a theme. */
const IDLE = {
  glowFrom: (is) => is('glowStrength') === 0,
  glowShape: (is) => is('glowStrength') === 0,
  seeThrough: (is) => is('sheet') === 'open' || is('glass') === 'all',
  desktop: (_, theme) => theme.backdrop === 'solid' || palettesOf(theme).every(({ window }) => !window),
  glassKind: (is) => is('glass') === 'none',
  glassTint: (is) => is('glass') === 'none',
  tabMarks: (is) => is('tabMarks') === is('marks'),
  barFill: (_, theme) => palettesOf(theme).every(({ toolbar }) => toolbar),
  // Glint's own scenes are no other in a mirror.
  mirrors: (is, theme) => is('stickers').length === 0 && !hasDrawn(theme, 'scene') && !hasDrawn(theme, 'head'),
  ...Object.fromEntries(HEAD.map((key) => [key, (is) => is('head') === 'hidden'])),
  ...Object.fromEntries(CORNERS.map((key) => [key, (is) => is(key) === is('corners')])),
  ...Object.fromEntries(
    Object.entries(STRENGTHS).map(([key, strength]) => [strength, (_, theme) => modesOf(theme).every((dark) => chosen(theme, key, dark) === 'none')]),
  ),
};
/** Where what is written for a file's text would puzzle one who sees the theme alone. */
const INSTEAD = {
  glowFrom: { own: 'colors of its own' },
  headCover: { block: 'a block of color, from one side of the files to the other', card: 'a card of color that lies on the files', scene: 'the scene, and not behind the window' },
  scene: { own: 'a drawing of its own' },
  pattern: { own: 'a drawing of its own' },
  mirrors: { all: 'scenes and stickers', none: 'nothing' },
};

const sentence = (text) => text.charAt(0).toUpperCase() + text.slice(1);
/** `a`, `a and b`, `a, b and c`. */
const listed = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);

/** What the motif `text` is, in words. An emoji stands for itself. */
function motifSaid(text) {
  const { kind, name } = motifOf(text);
  const words = { sign: `the sign "${name}"`, emoji: name, words: `the words "${name}"`, own: 'a drawing of its own', art: `Glint's drawing "${name.replaceAll('-', ' ')}"` };
  return words[kind];
}

/** What is on the `stickers`: how many there are, and what the first few show. */
function stickersSaid(stickers) {
  const shown = [...new Set(stickers.map(({ draw }) => motifSaid(draw)))];
  const some = shown.length > 4 ? [...shown.slice(0, 4), 'more'] : shown;
  return stickers.length === 1 ? sentence(shown[0]) : `${stickers.length}: ${listed(some)}`;
}

/** What the theme has `drawings` for, of what is on every window. What a sticker or a scene shows is said there. */
function drawingsSaid(drawings) {
  const has = (name) => Object.hasOwn(drawings, name);
  const whole = { folder: 'folders', file: 'files', place: 'places' };
  const uses = DRAWN.filter(({ name }) => whole[name]).flatMap(({ name, of }) => {
    if (has(name)) return [whole[name]];
    return of.some((part) => has(`${name}-${part}`)) ? [`some ${whole[name]}`] : [];
  });
  return uses.length > 0 ? `Its own for ${listed(uses)}` : undefined;
}

/** What the option `is` has with `value`, in words. None where there is nothing to say of it. */
function said(is, value) {
  switch (is.type) {
    case 'choice':
      return sentence(INSTEAD[is.key]?.[value] ?? is.values.find((one) => one.value === value).does);
    case 'list':
      return is.values.filter((one) => value.includes(one.value)).map(({ name }) => name).join(', ');
    case 'percent':
      return value === 0 ? 'None' : `${value} of 100, where Glint has ${is.usual}`;
    case 'switch':
      return value ? 'On' : 'Off';
    case 'motif':
      return sentence(motifSaid(value));
    case 'stickers':
      return stickersSaid(value);
    case 'drawings':
      return drawingsSaid(value);
    default:
      return value;
  }
}

/** What `option` has in each mode the theme is made for: once where that is the same, and else for each by itself. */
function inEachMode(theme, option) {
  const values = modesOf(theme).map((dark) => [dark, chosen(theme, option.key, dark)]);
  const isSame = values.every(([, value]) => value === values[0][1]);
  return (isSame ? values.slice(0, 1) : values)
    .filter(([, value]) => value !== 'none')
    .map(([dark, value]) => ({ title: isSame ? option.title : `${option.title} in the ${dark ? 'dark' : 'light'}`, said: said(option, value) }));
}

/** What `theme` changes beside its colors: `{ title, said }` for each. */
export function changesOf(theme) {
  const read = asGlintReads(theme);
  const is = (key) => chosen(read, key);
  const change = (option, value) => {
    const { key, usual, title } = option;
    if (value === undefined || JSON.stringify(value) === JSON.stringify(usual) || IDLE[key]?.(is, read)) return [];
    // Behind the head a drawing for that alone comes before the scene.
    const words = key === 'headCover' && value === 'scene' && hasDrawn(read, 'head') ? 'A drawing of its own' : said(option, value);
    return words ? [{ title, said: words }] : [];
  };
  return [
    ...STYLE.flatMap((option) => {
      if (option.type === 'palette') return [];
      return STRENGTHS[option.key] ? inEachMode(read, option) : change(option, read.style?.[option.key]);
    }),
    ...ROOT.filter(({ key }) => !LABEL.includes(key) && key !== 'style').flatMap((option) => change(option, read[option.key])),
  ];
}

/** Colors that are there and shown nowhere: the light's without a light of its own, the pattern's without a pattern, and so on. */
const UNSEEN = {
  glow: (theme) => chosen(theme, 'glowFrom') !== 'own' || chosen(theme, 'glowStrength') === 0,
  card: (theme) => chosen(theme, 'rows') !== 'cards' && chosen(theme, 'tiles') === 'plain',
  patternColor: (theme, dark) => chosen(theme, 'pattern', dark) === 'none',
  weatherColor: (theme, dark) => chosen(theme, 'weather', dark) === 'none',
  sheet: (theme) => chosen(theme, 'sheet') === 'open',
};

/**
 * The colors `theme` has of its own in each mode it is made for, as Glint shows them: `{ dark, colors }`, a color as
 * `{ title, color }`, with the one it goes `to` and the `angle` of the way there where it goes to another.
 */
export function swatchesOf(theme) {
  const read = asGlintReads(theme);
  return modesOf(read).flatMap((dark) => {
    const palette = paletteOf(read.style, dark);
    const shown = colorsOf(palette, dark, chosen(read, 'sheet') === 'open');
    const colors = PALETTE.filter(({ key }) => palette[key] && !UNSEEN[key]?.(read, dark)).map(({ key, title }) => {
      const own = palette[key];
      const asFill = (color) => (Array.isArray(color) ? solid(color) : color);
      // Of the highlight color only the one it begins with is written in, and made readable for that.
      const fill = key === 'accent' ? { ...own, first: shown.on.accent } : asFill(shown[key] ?? shown.on[key] ?? own);
      return { title, color: hex(fill.first), ...(fill.second && { to: hex(fill.second), angle: fill.angle, text: fillText(fill) }) };
    });
    return colors.length > 0 ? [{ dark, colors }] : [];
  });
}

/**
 * What a page has on that wears `theme` in the dark or in the light: the color of its window, what is written on that, plainly
 * and quietly, and what a button is filled with and written in. `dark` says what the window itself is.
 */
export function wornOf(theme, dark) {
  const { window: t } = dress(theme, dark);
  const wall = middleOf(t.ground);
  const color = { wall, ink: t.foreground, quiet: t.quiet, fill: t.primary, words: t.onPrimary };
  return { ...Object.fromEntries(Object.entries(color).map(([key, own]) => [key, hex(own)])), dark: isDark(wall) };
}
