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

// ------------------------------------------------------------------------------------------------------------------ Fills
//
// What a part of the window is filled with: a color, or one that goes to another. { first, second, angle }, the angle in
// degrees round the clock: 0 is up, 90 to the right.

/** The way a fill goes that doesn't say: down. */
const DOWN = 180;

export const solid = (color) => ({ first: color, second: undefined, angle: DOWN });

/** The fill `text` writes: `#1b1030`, `#1b1030 to #ff4d8d` or `#1b1030 to #ff4d8d at 90`. None where it writes none. */
export function parseFill(text) {
  if (typeof text !== 'string') return undefined;
  const cut = (whole, by) => (whole.includes(by) ? [whole.slice(0, whole.indexOf(by)), whole.slice(whole.indexOf(by) + by.length)] : [whole]);
  const [colors, way] = cut(text, ' at ');
  const [first, second] = cut(colors, ' to ').map((color) => parse(color) ?? null);
  if (first === null || second === null) return undefined;
  if (way === undefined) return { first, second, angle: DOWN };
  const turn = way.trim().replace(/(deg)+$/, '');
  return /^\d{1,5}$/.test(turn) && Number(turn) < 65536 ? { first, second, angle: Number(turn) % 360 } : undefined;
}

/** A fill as it is written. */
export function fillText({ first, second, angle }) {
  if (!second) return hex(first);
  return `${hex(first)} to ${hex(second)}${angle === DOWN ? '' : ` at ${angle}`}`;
}

/** The color a fill begins with and the one it ends with: the same, where it is one color. */
export const endsOf = ({ first, second }) => [first, second ?? first];
/** The color half way, which a window is told by. */
export const middleOf = ({ first, second }) => (second ? toward(first, second, 0.5) : first);
/** The color in the middle of its upper edge, which what is joined to it there has. */
export const topOf = ({ first, second, angle }) => (second ? toward(first, second, (1 + Math.cos((angle * Math.PI) / 180)) / 2) : first);
const mapped = ({ first, second, angle }, change) => ({ first: change(first), second: second && change(second), angle });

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

/** What a palette has that can go from one color to another, and what it has that is no color. */
export const FILLS = ['window', 'title', 'sidebar', 'head', 'toolbar', 'preview', 'accent', 'selection', 'glow'];
const NO_COLORS = ['scene', 'pattern', 'weather'];

/** The palette of a theme's `style` for the dark or the light, its colors and fills read. What doesn't read isn't in it. */
export function paletteOf(style, dark) {
  const named = Object.entries(style?.[dark ? 'dark' : 'light'] ?? {}).filter(([key]) => !NO_COLORS.includes(key));
  const read = named.map(([key, text]) => [key, FILLS.includes(key) ? parseFill(text) : parse(text)]);
  return Object.fromEntries(read.filter(([, color]) => color));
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
  const sheet = ground(
    open ? middleOf(window) : (palette.sheet ?? (along ? toward(middleOf(window), WHITE, dark ? 0.04 : 0.6) : usual.sheet)),
    dark,
  );
  const panel = ground(
    palette.panel ?? ((along ?? palette.sheet) ? toward(sheet, WHITE, dark ? 0.05 : 0.5) : usual.panel),
    dark,
  );
  // The ground a text has the hardest time on: the lightest in the dark, the darkest in the light.
  const grounds = [sheet, panel, ...(turned ? [] : endsOf(window))];
  const hardest = grounds.reduce((a, b) => (luminance(a) > luminance(b) === dark ? a : b));
  const text = readableOn(palette.text ?? usual.text, hardest, READS);
  const on = {
    text,
    quiet: readableOn(palette.quiet ?? toward(text, sheet, 0.36), hardest, READS),
    accent: readableOn(palette.accent?.first ?? usual.accent, hardest, READS),
    folder: palette.folder && readableOn(palette.folder, sheet, 1.5),
  };
  return { window, sheet, panel, turned, hardest, on, onWindow: turned ? writtenOn(palette, window, usual.accent) : on };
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
export const secondOf = (palette, t) => palette.accent?.second ?? (palette.glow && endsOf(palette.glow)[1]) ?? t.folder;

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
  if (palette.accent?.second) t.glint = endsOf(palette.accent);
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
  const style = theme.style ?? {};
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
  const style = theme.style ?? {};
  const times = (style.glowStrength ?? 50) / 50;
  if (times === 0) return undefined;
  if (style.glowFrom === 'own') {
    const [first, second] = endsOf(palette.glow ?? palette.accent ?? solid(t.primary));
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
