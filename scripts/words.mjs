// What a theme does, for people who want to know before they put it on: its colors, and what it changes, in the words of
// Glint's own Settings. This runs in a browser as it does in Node.

import { along, colorsOf, dress, fillText, hex, isDark, middleOf, paletteOf, solid } from './colors.mjs';
import { DRAWN, LABEL, PALETTE, PRESETS, ROOT, SPECKS, STYLE, asGlintReads, bothOf, chosen, drawingOf, isOfEnding, modesOf, motifOf } from './format.mjs';

/** What is drawn behind the window, and the option that says how strong it is. */
const STRENGTHS = { scene: 'sceneStrength', pattern: 'patternStrength', weather: 'weatherStrength' };
const KEYS = STYLE.map(({ key }) => key);
const HEAD = KEYS.filter((key) => key.startsWith('head') && key !== 'head');
const SHAPES = KEYS.filter((key) => key.startsWith('cornerShape') && key !== 'cornerShape');
const CORNERS = KEYS.filter((key) => /^corner[A-Z]/.test(key) && !key.startsWith('cornerShape'));
/** What is of no use in a window without something: the option, and what has to be another than none. */
const NEEDS = { glassKind: 'glass', glassTint: 'glass', material: 'glass', materials: 'glass', lineStyle: 'lines', lineWidth: 'lines' };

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
  cardGap: (is) => !['card', 'islands'].includes(is('sheet')) && is('railStyle') !== 'floating',
  railStyle: (is) => is('sheet') === 'islands',
  tabMarks: (is) => is('tabMarks') === is('marks'),
  barFill: (_, theme) => palettesOf(theme).every(({ toolbar }) => toolbar),
  // Glint's own scenes are no other in a mirror.
  mirrors: (is, theme) => is('stickers').length === 0 && !hasDrawn(theme, 'scene') && !hasDrawn(theme, 'head'),
  ...Object.fromEntries(HEAD.map((key) => [key, (is) => is('head') === 'hidden'])),
  ...Object.fromEntries(CORNERS.map((key) => [key, (is) => is(key) === is('corners')])),
  ...Object.fromEntries(SHAPES.map((key) => [key, (is) => is(key) === is('cornerShape')])),
  ...Object.fromEntries(Object.entries(NEEDS).map(([key, needed]) => [key, (is) => is(needed) === 'none'])),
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
  marks: { frame: 'a frame of its own' },
  tabMarks: { frame: 'a frame of its own' },
  buttons: { own: 'drawings of its own' },
};

const sentence = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const small = (text) => text.charAt(0).toLowerCase() + text.slice(1);
/** `a`, `a and b`, `a, b and c`. */
const listed = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);

/** What the motif `text` is, in words. An emoji stands for itself. */
function motifSaid(text) {
  const { kind, name } = motifOf(text);
  const words = { sign: `the sign "${name}"`, emoji: name, words: `the words "${name}"`, own: 'a drawing of its own', art: `Glint's drawing "${name.replaceAll('-', ' ')}"` };
  return words[kind];
}

/** What `all` of something show, each in words: what that is where there is one, and else how many there are and the first few. */
function shownBy(all) {
  const shown = [...new Set(all)];
  const some = shown.length > 4 ? [...shown.slice(0, 4), 'more'] : shown;
  return all.length === 1 ? sentence(shown[0]) : `${all.length}: ${listed(some)}`;
}
const stickersSaid = (stickers) => shownBy(stickers.map(({ draw }) => motifSaid(draw)));
/** What specks are: a shape, or what a sticker could show. */
const specksSaid = (emitters) => shownBy(emitters.map(({ draw }) => small(SPECKS.find(({ value }) => value === draw)?.name ?? motifSaid(draw))));

/** What the theme has `drawings` for, of what is on every window. What a sticker or a scene shows is said there. */
function drawingsSaid(drawings) {
  const all = Object.keys(drawings);
  const names = new Set(all.flatMap((name) => [name, bothOf(name)]));
  const whole = { folder: 'folders', file: 'files', place: 'places' };
  const uses = DRAWN.filter(({ name }) => whole[name]).flatMap(({ name, of }) => {
    if (names.has(name)) return [whole[name]];
    return of.some((part) => names.has(`${name}-${part}`)) || (name === 'file' && all.some(isOfEnding)) ? [`some ${whole[name]}`] : [];
  });
  if (['folder-back', 'folder-front'].some((name) => names.has(name))) uses.push('open folders');
  if (all.some((name) => name.startsWith('frame-') && name !== 'frame-selected')) uses.push('frames');
  return uses.length > 0 ? `Its own for ${listed(uses)}` : undefined;
}

/** What is in the group `is`, of which `value` says something. What glass is made of is more than anybody wants to know by name. */
function groupSaid(is, value) {
  const names = is.options.filter(({ key }) => value[key] !== undefined).map(({ title }) => title);
  if (is.key === 'material') return 'Of its own making';
  // Kinds of places are names.
  return is.key === 'moods' ? listed(names) : sentence(listed(names.map(small)));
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
    case 'records':
      return value.length > 0 ? specksSaid(value) : undefined;
    case 'group':
      return groupSaid(is, value);
    case 'backdrop':
      return sentence(PRESETS.find((preset) => preset.value === (value.kind ?? value))?.does ?? 'one of its own');
    case 'cycle':
      return `${value.stops.length}, each with a look of its own`;
    default:
      return value;
  }
}

/** `{ title, said }` of what is `told` of something in each mode, as `[dark, words]`: once where that is the same, and else for each. */
function inEachMode(title, told) {
  const isSame = told.every(([, words]) => words === told[0][1]);
  return (isSame ? told.slice(0, 1) : told)
    .filter(([, words]) => words)
    .map(([dark, words]) => ({ title: isSame ? title : `${title} in the ${dark ? 'dark' : 'light'}`, said: words }));
}

/** What `theme` changes beside its colors: `{ title, said }` for each. */
export function changesOf(theme) {
  const read = asGlintReads(theme);
  const words = (option, value, dark) => {
    const { key, usual } = option;
    if (value === undefined || JSON.stringify(value) === JSON.stringify(usual) || IDLE[key]?.((one) => chosen(read, one, dark), read)) return undefined;
    // Behind the head a drawing for that alone comes before the scene.
    return key === 'headCover' && value === 'scene' && hasDrawn(read, 'head') ? 'A drawing of its own' : said(option, value);
  };
  const inModes = (title, of) => inEachMode(title, modesOf(read).map((dark) => [dark, of(dark)]));
  const [syntax, treemap] = ['syntax', 'treemap'].map((key) => PALETTE.find((is) => is.key === key));
  const inPalette = (dark, { key }) => read.style?.[dark ? 'dark' : 'light']?.[key];
  return [
    ...STYLE.filter(({ type }) => type !== 'palette').flatMap((option) => inModes(option.title, (dark) => words(option, chosen(read, option.key, dark), dark))),
    ...inModes(syntax.title, (dark) => (inPalette(dark, syntax) ? 'Its own' : undefined)),
    ...inModes(treemap.title, (dark) => words(treemap, inPalette(dark, treemap), dark)),
    ...ROOT.filter(({ key }) => !LABEL.includes(key) && key !== 'style').flatMap((option) => {
      const own = words(option, read[option.key]);
      return own ? [{ title: option.title, said: own }] : [];
    }),
  ];
}

/** Colors that are there and shown nowhere: the light's without a light of its own, the pattern's without a pattern, and so on. */
const UNSEEN = {
  glow: (theme, dark) => chosen(theme, 'glowFrom', dark) !== 'own' || chosen(theme, 'glowStrength', dark) === 0,
  card: (theme, dark) => chosen(theme, 'rows', dark) !== 'cards' && chosen(theme, 'tiles', dark) === 'plain',
  patternColor: (theme, dark) => chosen(theme, 'pattern', dark) === 'none',
  weatherColor: (theme, dark) => chosen(theme, 'weather', dark) === 'none',
  sheet: (theme) => chosen(theme, 'sheet') === 'open',
};

/** In so many steps a page is told how a blend goes. */
const STEPS = 8;
/** How a page fills something small with a blend, in the words of a style sheet. A mesh is lit by each of its points. */
function cssOf(fill) {
  const { angle, spread } = fill;
  const { kind, center = [50, 50], shape, from, rows, columns, points } = spread;
  if (kind === 'mesh') {
    const at = (nth, of) => `${(100 * nth) / (of - 1)}%`;
    const lights = points.map(({ color }, nth) => `radial-gradient(circle at ${at(nth % columns, columns)} ${at(Math.floor(nth / columns), rows)}, ${hex(color)}, ${hex(color)}00 75%)`);
    return [...lights, hex(middleOf(fill))].join(', ');
  }
  const colors = Array.from({ length: STEPS + 1 }, (_, step) => hex(along(spread, step / STEPS))).join(', ');
  const place = `at ${center.map((share) => `${share}%`).join(' ')}`;
  if (kind === 'radial') return `radial-gradient(${shape} ${place}, ${colors})`;
  return kind === 'conic' ? `conic-gradient(from ${from}deg ${place}, ${colors})` : `linear-gradient(${angle}deg, ${colors})`;
}

/**
 * The colors `theme` has of its own in each mode it is made for, as Glint shows them: `{ dark, colors }`, a color as
 * `{ title, color }`, with the one it goes `to` and the `angle` of the way there where it goes to another, and with what a style
 * sheet says for it (`css`) where it is a blend of more.
 */
export function swatchesOf(theme) {
  const read = asGlintReads(theme);
  return modesOf(read).flatMap((dark) => {
    const palette = paletteOf(read.style, dark);
    const shown = colorsOf(palette, dark, chosen(read, 'sheet') === 'open');
    const isColor = ({ key, type }) => ['color', 'fill'].includes(type) && palette[key] && !UNSEEN[key]?.(read, dark);
    const colors = PALETTE.filter(isColor).map(({ key, title }) => {
      const own = palette[key];
      const asFill = (color) => (Array.isArray(color) ? solid(color) : color);
      // Of the highlight color only the one it begins with is written in, and made readable for that.
      const isPlainAccent = key === 'accent' && !own.spread;
      const fill = isPlainAccent ? { ...own, first: shown.on.accent } : key === 'accent' ? own : asFill(shown[`${key}Fill`] ?? shown[key] ?? shown.on[key] ?? own);
      const goes = fill.second && { to: hex(fill.second), angle: fill.angle, text: fillText(fill) };
      return { title, color: hex(fill.first), ...goes, ...(fill.spread && { css: cssOf(fill) }) };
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
