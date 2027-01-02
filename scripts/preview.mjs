// A theme as a picture of Glint's window: an SVG with a folder open in it, every part where the theme puts it and in the
// colors it gives it. The measures are those of Glint's own window, so it shows what a theme does, if not every pixel of it.
//
// This runs in a browser as it does in Node, and asks for nothing from outside: `preview(theme, { dark, art })`, with the
// drawings that scripts/art.mjs reads from art/. Where one is missing, something plain is drawn in its place.

import {
  BLACK,
  READS,
  WHITE,
  contrast,
  coverOf,
  dress,
  fromHsl,
  hex,
  inMode,
  inksOf,
  kindTone,
  lightOf,
  middleOf,
  mostLight,
  paint,
  placeTone,
  readableOn,
  sceneColors,
  parse,
  toned,
  topOf,
  toward,
  underWords,
} from './colors.mjs';
import { WORKED_OUT, pictureOf, zoomOf } from './backdrops.mjs';
import { FINE, defined, woven } from './blends.mjs';
import { LINES_WIDE, reachOf, ruled, sidesIn, through, wayOf } from './cuts.mjs';
import { filled, readDrawing, shadesOf } from './drawings.mjs';
import { EMITTER, STICKER, asGlintReads, chosen, motifOf } from './format.mjs';
import { LOGO, Pictures, opened, renamed } from './pictures.mjs';
import { STAR, countsOf, specksOf } from './specks.mjs';
import { weatherOf } from './weather.mjs';

/** How large the window in the picture is. */
export const WIDE = 840;
export const HIGH = 525;

/** How much of the sidebar's height is kept clear for a sticker at the most, as in Glint. */
const MOST_CLEAR = 0.34;

/** The title bar, the sidebar, and the room round a card. */
const TITLE = 48;
const RAIL = 228;
const GAP = 8;
/** That room, by what a theme says of it. */
const GAPS = { compact: 4, regular: GAP, wide: 14, airy: 20 };
/** How much room Windows' three buttons take at the end of the title bar. */
const BUTTONS_WIDE = 101;
/** The room over the tabs in a title bar, and what the window's sign takes before them there. */
const OVER_TABS = 10;
const BEFORE_TABS = 52;
/** How high the row with the address is that is under them. */
const ADDRESS = 46;
/** What the toolbar is in, and how high it is where it goes from side to side, or is flat and over the files. */
const DOCK = 52;
const FLAT = 44;
/** The foot of the window while the toolbar is over the files, and only words are in it. */
const FOOT = 36;
/**
 * How much of its strength the window's pattern has under the files, where it is drawn again, and how much its weather: so much
 * where as much is seen through the files as Glint has, and all of it at the most.
 */
const PATTERN_UNDER_FILES = 0.55;
const WEATHER_UNDER_FILES = 0.6;
/** How many kinds of file have a chip of their own in the head, at the most. */
const CHIPS = 6;
/** How large the window's sign is, in the title bar. */
const SIGN = 20;
/** From this size on a folder has a sign on it: under it none could be told from another. */
const SIGNED = 28;
/** No tile of a pattern is larger. */
const LARGEST_TILE = 1600;

export const TIMES = { square: 0, slight: 0.5, soft: 1, round: 1.5, full: 2 };
/** How much higher or lower a row is. */
export const AIR = { compact: -4, regular: 0, roomy: 6 };
/**
 * A sign's lines: how wide, how they end and how they meet. The signs of Windows are in a font that comes with it, so the
 * pictures have Glint's in their place, with lines as wide.
 */
const STROKES = {
  thin: [1.25, 'round', 'round'],
  regular: [2, 'round', 'round'],
  thick: [2.75, 'round', 'round'],
  sharp: [2, 'square', 'miter'],
  windows: [1.5, 'round', 'round'],
};
/** How heavy text is, what stands out in it a little, and what stands out. */
const WEIGHTS = { regular: [400, 500, 600], semibold: [600, 700, 700], bold: [700, 700, 700] };
/** How heavy the name in the head is, where text is no heavier than usual. */
export const HEFT = { thin: 300, regular: 400, semibold: 600, heavy: 900 };

/** How the head's parts measure, by its size: the picture, the name and its line, the facts, and the air between. */
export const HEADS = {
  small: { picture: 24, title: 17, line: 24, facts: 12, isOneLine: true, over: 8, under: 6, gap: 6 },
  regular: { picture: 40, title: 22, line: 28, facts: 12, over: 14, under: 8, gap: 10 },
  large: { picture: 52, title: 30, line: 36, facts: 12, over: 18, under: 10, gap: 12 },
  huge: { picture: 72, title: 44, line: 52, facts: 14, over: 26, under: 12, gap: 16 },
  poster: { picture: 96, title: 72, line: 80, facts: 14, over: 26, under: 14, gap: 16 },
};
/**
 * How much of the head the words on it count for at the most, where a picture is behind them: so far from its start, or from
 * its middle to both sides. They don't cease to at once, so the end of that is so much of the head's width blurred.
 */
const WORDS = { start: 0.66, center: 0.36, blur: 0.027 };
/** And how far beyond them a picture still gives way. */
const AFTER_WORDS = 28;

/** The parts of the window that are of glass, as far as they are in the picture. */
const OF_GLASS = { none: [], floats: ['bar'], panels: ['bar', 'field', 'panel'], all: ['bar', 'field', 'panel', 'sheet'] };
/**
 * What each kind of glass makes of what is behind it: how far it is blurred, how much stronger its colors get, and what
 * becomes of black and of white in the light and in the dark. Then how bright its edge is, and how far that bends what is
 * behind it.
 */
const GLASSES = {
  clear: { blur: 1.2, colors: 1.4, light: [0.44, 1], dark: [0.03, 0.5], rim: 0.85, bent: 9 },
  soft: { blur: 4.2, colors: 1.95, light: [0.6, 1], dark: [0.05, 0.4], rim: 0.75, bent: 7 },
  thick: { blur: 11, colors: 2, light: [0.72, 1], dark: [0.07, 0.36], rim: 0.75, bent: 10 },
  acrylic: { blur: 24, colors: 1.4, light: [0.8, 1], dark: [0.09, 0.3], rim: 0.1, bent: 0 },
};

/** The one color of a part of the window, whatever it is filled with. */
const plainly = (fill) => (Array.isArray(fill) ? fill : (fill.rgb ?? middleOf(fill)));
/** The color that a part in the colors `t` has with a `fill` that is seen through, as those of a sheet and of a field are. */
const seenIn = (t, { rgb, a }) => toward(t.chrome, rgb, a);

/** How each pattern lies: how wide and high its tile is, and how plain it is to begin with. */
export const TILES = {
  dots: [240, 240, 0.16],
  grid: [240, 240, 0.1],
  lines: [240, 240, 0.07],
  hatch: [240, 240, 0.07],
  crosses: [240, 240, 0.16],
  checks: [240, 240, 0.035],
  waves: [240, 240, 0.08],
  honeycomb: [238, 240, 0.09],
  hills: [480, 480, 0.11],
  stars: [480, 480, 0.45],
  leaves: [360, 360, 0.12],
  confetti: [360, 360, 0.42],
};

/** How large a scene is in its file. */
const SCENE = [1600, 1000];
/** How far down a scene its heart is, from 0 to 1, where it isn't at 0.68: what a head shows that has it behind it. */
export const HEARTS = { planets: 0.35, clouds: 0.35, sunset: 0.5, rays: 0.5, shapes: 0.5, circuit: 0.5, own: 0.5 };

/** A sticker that says only what it shows, and a kind of specks that says only what they are. */
export const STUCK = Object.fromEntries(STICKER.map(({ key, usual }) => [key, usual]));
const FLOWN = Object.fromEntries(EMITTER.map(({ key, usual }) => [key, usual]));

/** How much farther apart the letters of the name in the head are, as a share of how large they are. */
const TRACKING = { tight: -0.02, normal: 0, wide: 0.06, editorial: 0.14 };
/** How many blocks a drive bar of blocks has, how far they are apart, and how wide the stripes of a striped one are. */
const BLOCKS = [12, 2];
const STRIPE = 5;
/** What is behind the parts of an address that are pills or tags, and how far a tab is slanted, at the most. */
const SLANT = 10;
/** How far round something its name in the head is drawn again for a glow, or for an outline. */
const ROUND = [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]];
/** Where a sticker's place is in a room, across and down: 0 for the start or the top, 1 for the middle, 2 for the end or the foot. */
export const spotOf = (at) => [at.endsWith('start') ? 0 : at.endsWith('end') ? 2 : 1, at.startsWith('top') ? 0 : at.startsWith('bottom') ? 2 : 1];

/** What text is written in where the theme's own font isn't installed, and what code is. */
const SANS = "'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif";
const MONO = "'Cascadia Mono', Consolas, monospace";
const EMOJI = "'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";

// ------------------------------------------------------------------------------------------------- What is in the window

const FILES = [
  { kind: 'folder', name: 'Atlas', date: 'Mar 9, 2026 5:40 PM', type: 'File folder' },
  { kind: 'folder', name: 'Harbor', date: 'Mar 2, 2026 9:12 AM', type: 'File folder' },
  { kind: 'folder', name: 'Nimbus', date: 'Feb 27, 2026 4:05 PM', type: 'File folder' },
  { kind: 'image', name: 'Bay at dawn.jpg', date: 'Mar 11, 2026 6:21 AM', type: 'JPG image', size: '4.6 MB' },
  { kind: 'document', name: 'Brief.docx', date: 'Mar 10, 2026 2:30 PM', type: 'Word document', size: '38 KB' },
  { kind: 'sheet', name: 'Budget.xlsx', date: 'Mar 6, 2026 11:48 AM', type: 'Excel sheet', size: '112 KB' },
  { kind: 'video', name: 'Intro.mp4', date: 'Mar 4, 2026 7:02 PM', type: 'MP4 video', size: '38.4 MB', bar: 1 },
  { kind: 'audio', name: 'Mixtape.mp3', date: 'Jan 18, 2026 8:15 PM', type: 'MP3 audio', size: '5.1 MB' },
  { kind: 'code', name: 'site.ts', date: 'Mar 11, 2026 3:33 PM', type: 'TypeScript file', size: '12 KB' },
  { kind: 'archive', name: 'Sources.zip', date: 'Feb 14, 2026 1:20 PM', type: 'ZIP archive', size: '21.7 MB', bar: 0.57 },
  { kind: 'pdf', name: 'Terms.pdf', date: 'Jan 5, 2026 10:00 AM', type: 'PDF document', size: '240 KB' },
];
/** The one of them that is selected. */
const SELECTED = 3;

/** The kinds the head counts: what each is called, how many there are, and its hue and how full it is. A folder has its own. */
const FACTS = [
  ['Folders', 3],
  ['Documents', 3, 4, 70],
  ['Images', 1, 199, 78],
  ['Videos', 1, 262, 66],
  ['Audio', 1, 322, 66],
  ['Archives', 1, 36, 86],
  ['Code and text', 1, 150, 50],
];

const PLACES = [
  ['recent', 'Recent', 'gallery', 'Gallery'],
  ['home', 'Home', 'desktop', 'Desktop'],
  ['documents', 'Documents', 'downloads', 'Downloads'],
  ['pictures', 'Pictures', 'music', 'Music'],
];

const DRIVES = [
  { letter: 'C', name: 'Local Disk (C:)', used: 0.92, isFull: true },
  { letter: 'D', name: 'Drive (D:)', used: 0.57 },
];

const TAGS = [
  ['city', 5, '#84cc16'],
  ['launch', 4, '#6366f1'],
];

/**
 * The toolbar's buttons in their groups, by the part of it they are left out with. Where there isn't room for all of it one
 * thing gives way after another: after so many steps a button `goes` into one of the menus, or is `silent` and a sign alone. What
 * is done to a file never has a word, and the last menu is always there: it has what is left out.
 */
const BUTTONS = [
  [{ part: 'new', sign: 'folder-plus', word: 'New folder', more: true, silent: 4 }],
  [
    { part: 'edits', sign: 'scissors', goes: 6 },
    { part: 'edits', sign: 'copy', goes: 6 },
    { part: 'paste', sign: 'clipboard-paste', goes: 6 },
    { part: 'edits', sign: 'pen-line', goes: 6 },
    { part: 'edits', sign: 'trash', goes: 6 },
  ],
  [{ part: 'tools', sign: 'wrench', word: 'Tools', more: true, silent: 5 }],
  [
    { part: 'views', signs: ['list', 'layout-grid', 'columns-3'], goes: 3 },
    { part: 'disk', sign: 'layout-dashboard', word: 'Disk usage', goes: 2 },
    { part: 'disk', sign: 'hard-drive', word: 'Folder sizes', goes: 2 },
    { part: 'palette', sign: 'command', word: 'Command palette', goes: 1 },
  ],
  [{ part: 'menu', sign: 'sliders-horizontal', word: 'View', more: true, silent: 5 }],
];
/** All the steps there are. */
const STEPS_BACK = [0, 1, 2, 3, 4, 5, 6];

// ------------------------------------------------------------------------------------------------------------------- Words

const widths = (text) => text.split(' ').map(Number);
/** How wide the letters of Segoe UI are, from the space to the tilde, in thousandths of their size. */
const LETTERS = {
  regular: widths(
    '274 284 392 591 539 818 800 230 302 302 417 684 217 400 217 390 539 539 539 539 539 539 539 539 539 539 217 217 684 684 684 448 955 645 573 619 701 506 488 686 710 266 357 580 471 898 748 754 560 754 598 531 524 687 621 934 590 553 570 302 379 302 684 415 268 509 588 462 589 523 313 589 566 242 242 497 242 861 566 586 588 589 348 424 339 566 479 723 459 484 452 302 239 302 684',
  ),
  strong: widths(
    '275 304 438 591 555 840 715 258 332 332 434 694 241 402 241 414 555 402 555 555 576 555 558 536 555 558 241 241 694 694 694 444 955 671 604 621 717 518 502 697 735 292 396 611 489 924 767 756 584 756 623 544 552 703 642 966 619 577 587 332 405 332 694 415 289 522 603 470 603 531 345 603 582 261 261 525 261 886 584 597 603 603 370 431 361 584 507 756 501 508 464 332 278 332 694',
  ),
};
/**
 * How wide the letters of a font are next to those of Segoe UI: its regular ones, its heavier ones, and its capitals. Of a font
 * that isn't here they are taken to be a little wider.
 */
const WIDTHS = {
  Arial: [1.02, 1.05, 1.09],
  'Arial Black': [1.25, 1.21, 1.23],
  Bahnschrift: [1.01, 0.98, 0.99],
  'Book Antiqua': [1.03, 1.04, 1.12],
  Calibri: [0.92, 0.91, 0.9],
  Cambria: [0.97, 1, 0.97],
  Candara: [0.95, 0.94, 0.95],
  'Century Gothic': [1.1, 1.06, 1.05],
  'Comic Sans MS': [1.06, 1.07, 1.15],
  Constantia: [0.99, 1.05, 1.07],
  Corbel: [0.94, 0.95, 0.97],
  'Franklin Gothic Medium': [0.99, 0.96, 0.97],
  Gabriola: [0.7, 0.68, 0.75],
  Garamond: [0.9, 0.96, 1.06],
  Georgia: [1.01, 1.14, 1.1],
  Impact: [0.92, 0.89, 0.82],
  'Ink Free': [0.97, 0.94, 1.05],
  'MV Boli': [1.07, 1.04, 1.13],
  'Palatino Linotype': [1.03, 1.04, 1.12],
  Rockwell: [1.04, 1.09, 1.06],
  'Segoe Print': [1.16, 1.12, 1.19],
  'Segoe Script': [1.24, 1.2, 1.24],
  'Segoe UI Black': [1.12, 1.08, 1.11],
  'Segoe UI Light': [0.95, 0.92, 0.96],
  'Sitka Banner': [0.87, 0.89, 0.91],
  'Sitka Display': [0.9, 0.92, 0.94],
  'Sitka Heading': [0.95, 0.97, 0.97],
  'Sitka Text': [1.07, 1.08, 1.08],
  Tahoma: [1, 1.11, 1.01],
  'Times New Roman': [0.93, 0.96, 1.06],
  'Trebuchet MS': [1, 1.01, 0.95],
  Verdana: [1.14, 1.24, 1.14],
};
/** The fonts whose letters are all as wide as each other. */
const EVEN = /mono|code|consol|courier|terminal|typewriter|fixed|cascadia/i;

const escaped = (text) => text.replace(/[&<>"']/g, (letter) => `&#${letter.codePointAt(0)};`);
/** A number as short as it can be written, to a hundredth, or to one part of so `many`. */
const n = (value, many = 100) => String(Math.round(value * many) / many);
const clamp = (value, least, most) => Math.min(most, Math.max(least, value));

// ------------------------------------------------------------------------------------------------------------------- Light

/** One at 0, and from there down as a bell does. */
const bell = (off, reach) => Math.exp(-((off / reach) ** 2));
const STEPS = Array.from({ length: 13 }, (_, step) => step / 12);

/** Two colors mixed as light mixes. */
const lit = ([a, b], along) => a.map((part, at) => Math.round(Math.sqrt(part ** 2 * (1 - along) + b[at] ** 2 * along)));

/** What is behind the window: the light, as `[definitions, drawing]`. */
function shone(shape, { colors, strong }) {
  const stop = (at, color, much) => `<stop offset="${n(at)}" stop-color="${hex(color)}" stop-opacity="${n(much, 1000)}"/>`;
  /** The stops of the colors, from the first to the second, with `much` of the light at each place. */
  const stops = (much = () => 1, along = (at) => at) =>
    STEPS.map((at) => {
      const part = clamp(along(at), 0, 1);
      return stop(at, lit(colors, part), (strong[0] + (strong[1] - strong[0]) * part) * much(at));
    }).join('');
  const all = (fill) => `<rect width="${WIDE}" height="${HIGH}" fill="url(#${fill})"/>`;
  /** Less and less of what it is put on, along x or along y. */
  const fading = (id, isDown, much) => {
    const slope = STEPS.map((at) => stop(at, WHITE, much(at))).join('');
    return (
      `<linearGradient id="${id}s" x2="${isDown ? 0 : 1}" y2="${isDown ? 1 : 0}">${slope}</linearGradient>` +
      `<mask id="${id}"><rect width="${WIDE}" height="${HIGH}" fill="url(#${id}s)"/></mask>`
    );
  };
  const line = (x1, y1, x2, y2, inside) => `<linearGradient id="lc" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${inside}</linearGradient>`;
  const masked = `<g mask="url(#lx)"><g mask="url(#ly)">${all('lc')}</g></g>`;
  if (shape === 'lamp') {
    // Its reach is twice as far as the light goes over to the second color.
    const far = 1.9;
    const round = `gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${WIDE / 2} 0) scale(${n(WIDE * 0.5 * far)} ${n(HIGH * 0.62 * far)})"`;
    const inside = stops(
      (at) => bell(at * far, 0.8),
      (at) => (at * far) / 0.95,
    );
    return [`<radialGradient id="lc" ${round}>${inside}</radialGradient>`, all('lc')];
  }
  if (shape === 'corners') {
    const corner = (id, x, y, color, much) => {
      const slope = STEPS.map((at) => stop(at, color, much * bell(at * 1.3, 0.5))).join('');
      const at = `translate(${x} ${y}) scale(${n(WIDE * 1.3)} ${n((HIGH / 0.8) * 1.3)})`;
      return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="${at}">${slope}</radialGradient>`;
    };
    const both = corner('lc', 0, 0, colors[0], strong[0]) + corner('ld', WIDE, HIGH, colors[1], strong[1]);
    return [both, all('lc') + all('ld')];
  }
  if (shape === 'whole') return [line(0, 0, 1, 1, stops(() => 0.72)), all('lc')];
  if (shape === 'horizon') {
    const color = line(0, 1, 0, 0, stops(undefined, (at) => at / 0.5));
    const down = fading('ly', true, (y) => bell(1 - y, 0.46));
    return [color + down + fading('lx', false, (x) => 0.62 + 0.38 * bell(x - 0.5, 0.42)), masked];
  }
  // From the sidebar's corner, thinner along the top.
  const color = line(0.0882, 0.0529, 0.6029, 0.3618, stops());
  const down = fading('ly', true, (y) => bell(y, 0.33));
  return [color + down + fading('lx', false, (x) => 0.28 + 0.72 * bell(x, 0.44)), masked];
}

/**
 * What leaves so many shades of each color of a picture. Those stand for the others by how many of them there are at a place, so it
 * is as light as it was: grains are laid on it before it is cut down to a few.
 */
function strewn({ kind, levels }) {
  const shades = Array.from({ length: levels }, (_, at) => n(at / (levels - 1), 1000)).join(' ');
  const parts = ['R', 'G', 'B'].map((part) => `<feFunc${part} type="discrete" tableValues="${shades}"/>`).join('');
  return (
    `<feColorMatrix result="all" type="saturate" values="1"/><feTurbulence type="fractalNoise" baseFrequency="${{ bayer4: 0.5, bayer8: 0.7, bluenoise: 0.95 }[kind]}" numOctaves="1" seed="3"/>` +
    '<feColorMatrix values="2.2 0 0 0 -.6 2.2 0 0 0 -.6 2.2 0 0 0 -.6 0 0 0 0 1" result="grains"/>' +
    `<feComposite in="all" in2="grains" operator="arithmetic" k2="${n((levels - 1) / levels, 1000)}" k3="${n(1 / levels, 1000)}"/><feComponentTransfer>${parts}</feComponentTransfer>`
  );
}

/** Two ridges, where a scene has no drawing here. */
const RIDGES =
  '<path d="M0 700C220 600 360 640 540 700S900 800 1120 690S1460 560 1600 640V1000H0Z" fill="@G2"/>' +
  '<path d="M0 860C260 760 420 800 660 850S1180 900 1600 780V1000H0Z" fill="@A1"/>';

// ---------------------------------------------------------------------------------------------------------------- The window

const arc = (radius, toX, toY) => (radius > 0 ? `A${n(radius)} ${n(radius)} 0 0 1 ${n(toX)} ${n(toY)}` : '');

/** The other way round: out of a corner. */
const bend = (radius, toX, toY) => (radius > 0 ? `A${n(radius)} ${n(radius)} 0 0 0 ${n(toX)} ${n(toY)}` : '');

/** How round a tab's foot is, to its corners. */
const TAB_FOOT = 0.75;

/**
 * The way up one side of a tab that stands on y, over it, and down again. `by`: so far inside it. At its foot it bends into the
 * edge of what the tab is a part of.
 */
function wayOver(tab, y, by = 0) {
  if (!tab) return '';
  const [x, right, top, round] = [tab.x + by, tab.right - by, tab.y + by, Math.max(0, tab.round - by)];
  const foot = Math.max(0, tab.round * TAB_FOOT - 1 + by);
  const [up, down] = [`H${n(x - foot)}${bend(foot, x, y - foot)}`, `V${n(y - foot)}${bend(foot, right + foot, y)}`];
  return `${up}V${n(top + round)}${arc(round, x + round, top)}H${n(right - round)}${arc(round, right, top + round)}${down}`;
}

/**
 * The way round a box whose corners are as round as `corners` says, from the upper left on, and round the `tab` that is a
 * part of it. `by`: so far inside it.
 */
function wayRound(box, corners, tab, by = 0) {
  const [x, y, right, bottom] = [box.x + by, box.y + by, box.right - by, box.bottom - by];
  const [a, b, c, d] = corners.map((round) => Math.max(0, round - by));
  return (
    `M${n(x)} ${n(y + a)}${arc(a, x + a, y)}${wayOver(tab, y, by)}H${n(right - b)}${arc(b, right, y + b)}V${n(bottom - c)}${arc(c, right - c, bottom)}` +
    `H${n(x + d)}${arc(d, x, bottom - d)}Z`
  );
}

export class Drawing {
  constructor(theme, dark, art) {
    // As it is in this mode, at none of its times of day and in no kind of place: the theme itself.
    this.theme = inMode(asGlintReads(theme), dark);
    this.dark = dark;
    this.art = art;
    // The colors of the sheet and of the window round it, and of each part, which are those where it has none of its own.
    // `marked` are the ones on what a whole color marks.
    const { sheet, window, title, sidebar, bar, hasBar, cover, card, mark, palette, other } = dress(this.theme, dark);
    Object.assign(this, { sheet, window, title, rail: sidebar, bar, hasBar, cover, carded: card ?? sheet, marked: mark, palette, other });
    this.headCover = coverOf(palette, this.is('headCover'));
    [this.weight, this.medium, this.strong] = WEIGHTS[this.theme.textWeight ?? 'regular'];
    this.isLeft = this.is('sidebar') === 'start';
    // A sidebar with a color of its own has it from the window's top to its foot, but on a card of its own.
    this.isRailApart = sidebar !== window && !this.isRailOnCard;
    // The theme's own drawings, and those of Glint's that are asked for, once they are read.
    this.own = new Map();
    for (const [name, svg] of Object.entries(this.theme.style?.drawings ?? {})) {
      const { drawing } = readDrawing(svg);
      if (drawing) this.own.set(name, drawing);
    }
    // What is drawn for this mode alone comes before what is drawn for both.
    const ending = dark ? '-dark' : '-light';
    for (const [name, drawing] of [...this.own]) if (name.endsWith(ending)) this.own.set(name.slice(0, -ending.length), drawing);
    this.pictures = new Pictures(this.is('icons'), art, this.own);
    this.airs = new Map();
    this.fills = 0;
    this.defs = [];
    this.drawn = [];
  }

  /** What the theme's style says for `key`, in this mode. */
  is(key) {
    return chosen(this.theme, key, this.dark);
  }

  /** The palette that says what things are told apart by in the colors `t`: a dark part of a light window has that of the dark. */
  huesOn(t) {
    return t.dark === this.sheet.dark ? this.palette : this.other;
  }

  /** `color`, which something is told apart by, on a part of the window with the colors `t`. */
  toned(color, t) {
    return toned(color, t, this.huesOn(t), this.is('tones'));
  }

  /** The colors a drawing can name, on a part of the window with the colors `t`. */
  inks(t) {
    return inksOf(t, this.palette, this.is('tones'), this.huesOn(t));
  }

  add(...svg) {
    this.drawn.push(...svg);
  }

  /** What stands in `defs`, once. */
  define(svg) {
    if (!this.defs.includes(svg)) this.defs.push(svg);
  }

  /**
   * A corner that is `usual` where corners are Glint's own, of one of the `Rows`, `Tabs`, `Controls` or `Panels`, of the `Sheet`
   * or of the `Bar`. `pill`: an end that is half a circle.
   */
  round(of, usual) {
    const corners = this.is(`corner${of}`) ?? this.is('corners');
    if (usual === 'pill') return corners === 'square' ? 0 : corners === 'slight' ? 4 : 999;
    return usual * TIMES[corners];
  }

  row(usual) {
    return usual + AIR[this.is('density')];
  }

  /** The room round a card. */
  get gap() {
    return GAPS[this.is('cardGap')];
  }

  /** Whether the sidebar is on a card of its own. */
  get isRailOnCard() {
    return this.is('sheet') === 'islands' || this.is('railStyle') === 'floating';
  }

  /**
   * How the corners of one of the parts that `round` names are cut, which are so `round` on something whose smaller side is `small`.
   * What is a circle or a pill stays one, unless its part has a cut of its own. Without a part, it is that of all.
   */
  cut(of, small, round) {
    const all = this.is('cornerShape');
    const own = of && this.is(`cornerShape${of}`);
    if (own && own !== all) return own;
    return round >= small / 2 ? 'round' : all;
  }

  /** The way round something with these corners, which is `of` one of those parts and has the `tab` as a part of it. */
  wayRound(box, corners, tab, by = 0, of = 'Sheet') {
    const small = Math.min(box.right - box.x, box.bottom - box.y);
    const cut = this.cut(of, small, Math.max(...corners));
    const its = tab && this.cut('Tabs', Math.min(tab.right - tab.x, box.y - tab.y), tab.round);
    if (cut === 'round' && (!tab || its === 'round')) return wayRound(box, corners, tab, by);
    if (!tab) return wayOf(box, corners, cut, by);
    const { x, y, right, bottom } = { x: box.x + by, y: box.y + by, right: box.right - by, bottom: box.bottom - by };
    const [left, end, top] = [tab.x + by, tab.right - by, tab.y + by];
    const own = corners.map((round) => Math.max(0, round - by));
    const reach = own.map((round) => reachOf(cut, round, small));
    const over = reachOf(its, tab.round, box.y - tab.y);
    const [up, on, down, back] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    // At its foot a round one bends into the sheet, and one that is cut stands on it.
    const foot = ['round', 'squircle'].includes(its) ? Math.max(0, tab.round * TAB_FOOT - 1 + by) : 0;
    const bent = (way) => (foot > 0 ? `a${n(foot)} ${n(foot)} 0 0 0 ${n(foot)} ${n(foot * way)}` : '');
    return (
      `M${n(x)} ${n(y + reach[0])}${through(cut, own[0], small, up, on)}H${n(left - foot)}${bent(-1)}V${n(top + over)}` +
      `${through(its, tab.round, box.y - tab.y, up, on)}H${n(end - over)}${through(its, tab.round, box.y - tab.y, on, down)}V${n(y - foot)}${bent(1)}` +
      `H${n(right - reach[1])}${through(cut, own[1], small, on, down)}V${n(bottom - reach[2])}${through(cut, own[2], small, down, back)}` +
      `H${n(x + reach[3])}${through(cut, own[3], small, back, up)}Z`
    );
  }

  /**
   * The line round a part of the window, just inside its edge, in the style that the theme has for those. `edge` is a way along it
   * where it isn't one all round.
   */
  rule(box, corners, line, { tab, of = 'Sheet', edge } = {}) {
    const { rgb, a } = Array.isArray(line) ? paint(line) : line;
    if (a <= 0) return;
    const [style, wide] = [this.is('lineStyle'), LINES_WIDE[this.is('lineWidth')]];
    const cut = this.cut(of, Math.min(box.right - box.x, box.bottom - box.y), Math.max(...corners));
    const way = (by) => edge ?? this.wayRound(box, corners, tab, by, of);
    // Only what is a box by itself has sides that look up and down.
    const sides = (by) => (edge || tab ? [] : sidesIn(box, corners, cut, by));
    for (const { d, wide: width, much, color, more = '' } of ruled(style, wide, a, way, sides)) {
      this.add(`<path d="${d}" fill="none" ${this.painted('stroke', paint(color ? parse(color) : rgb, much))}${width === 1 ? '' : ` stroke-width="${n(width)}"`}${more}/>`);
    }
  }

  /** The theme's own frame for a `part`, round a box: its corners as they were drawn, and its sides as long as that takes. */
  frame(part, { x, y, right, bottom }, t = this.sheet) {
    const own = this.own.get(`frame-${part}`);
    if (!own?.slice) return false;
    const [left, top, wide, high] = own.box;
    const { slice } = own;
    const [across, down] = [right - x, bottom - y];
    const before = [slice.x - left, slice.y - top];
    const after = [left + wide - slice.x - slice.wide, top + high - slice.y - slice.high];
    const less = Math.min(1, across / (before[0] + after[0] || 1), down / (before[1] + after[1] || 1));
    const strips = (at, side, long, whole, inside) => {
      const [first, last] = [before[at] * less, after[at] * less];
      const left_ = long - first - last;
      const many = slice.isRepeated && inside > 0 ? clamp(Math.ceil(left_ / inside), 1, 32) : 1;
      const each = slice.isRepeated && many < 32 ? inside : left_ / many;
      const middle = Array.from({ length: many }, (_, nth) => {
        const seen = Math.min(each, left_ - nth * each);
        return { from: side + before[at], much: each > 0 ? (inside * seen) / each : 0, to: first + nth * each, long: seen };
      });
      const all = [{ from: side, much: before[at], to: 0, long: first }, ...middle, { from: side + whole - after[at], much: after[at], to: long - last, long: last }];
      return all.filter(({ much, long: seen }) => much > 0 && seen > 0);
    };
    const id = `frame-${part}`;
    this.define(`<g id="${id}">${filled(own, { ...this.inks(t), ...shadesOf(t.primary) }, `${id}-`)}</g>`);
    const columns = strips(0, left, across, wide, slice.wide);
    for (const row of strips(1, top, down, high, slice.high)) {
      for (const column of columns) {
        const place = `x="${n(x + column.to)}" y="${n(y + row.to)}" width="${n(column.long)}" height="${n(row.long)}"`;
        const view = `viewBox="${n(column.from)} ${n(row.from)} ${n(column.much)} ${n(row.much)}" preserveAspectRatio="none"`;
        this.add(`<svg ${place} ${view}><use href="#${id}"/></svg>`);
      }
    }
    return true;
  }

  /** Whether a part of the window is of glass: the `bar`, the `field` of the address, a `panel` beside the files, or their `sheet`. */
  isGlass(part) {
    return OF_GLASS[this.is('glass')].includes(part);
  }

  /**
   * A pane of glass, whose edge goes round as `way(by)` says, so far inside it: what is behind the window, bent along that edge,
   * blurred and lit, then some of the part's `own` color, and the light on the edge. `id` is its name.
   */
  pane(id, way, { x, y, right, bottom }, own, part) {
    const usual = GLASSES[this.is('glassKind')];
    // What it is made of is what the theme says of this part, or of all glass, or what its kind has.
    const made = { ...this.is('material'), ...(part && this.is('materials')?.[part]) };
    const { light, dark } = usual;
    // Glint counts a blur in pixels of its own window, which are twice as many as there are here.
    const [blur, colors, bent] = [made.blur === undefined ? usual.blur : made.blur / 2, (made.saturation ?? usual.colors * 100) / 100, Math.abs(made.refraction ?? usual.bent)];
    const rim = Math.min(1, (usual.rim * (made.rimIntensity ?? 100)) / 100);
    const filter = Object.keys(made).length > 0 ? `glass-${part ?? 'all'}` : 'glass';
    const [darkest, lightest] = this.dark ? dark : light;
    const ranged = ['R', 'G', 'B'].map((part) => `<feFunc${part} type="linear" slope="${n(lightest - darkest)}" intercept="${darkest}"/>`).join('');
    // Beyond the window there is nothing, which is not to be blurred into it.
    this.define(
      `<filter id="${filter}" filterUnits="userSpaceOnUse" x="0" y="0" width="${WIDE}" height="${HIGH}" color-interpolation-filters="sRGB">` +
        `<feFlood flood-color="${hex(plainly(this.window.ground))}" result="ground"/><feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="soft"/>` +
        '<feMerge><feMergeNode in="ground"/><feMergeNode in="soft"/></feMerge>' +
        `<feColorMatrix type="saturate" values="${colors}"/><feComponentTransfer>${ranged}</feComponentTransfer></filter>`,
    );
    this.define(`<clipPath id="${id}"><path d="${way(0)}"/></clipPath>`);
    this.add(`<g clip-path="url(#${id})"><use href="#behind" filter="url(#${filter})"/>`);
    if (bent > 0) {
      // Near its edge it is a lens, and shows what is further in.
      const [mx, my, wide, high] = [(x + right) / 2, (y + bottom) / 2, right - x, bottom - y];
      const [across, down] = [1 + (bent * 4) / wide, 1 + (bent * 2) / Math.max(high, bent * 4)];
      const bend = `translate(${n(mx)} ${n(my)}) scale(${n(across, 1000)} ${n(down, 1000)}) translate(${n(-mx)} ${n(-my)})`;
      this.define(`<clipPath id="${id}-edge"><path d="${way(0)}${way(bent)}" clip-rule="evenodd"/></clipPath>`);
      this.add(`<g clip-path="url(#${id}-edge)"><g filter="url(#${filter})"><use href="#behind" transform="${bend}"/></g></g>`);
    }
    this.add(`<path d="${way(0)}" ${this.painted('fill', paint(own, this.is('glassTint') / 100))}/>`);
    const shine = [[0, 1], [0.3, 0.35], [0.7, 0.25], [1, 0.7]].map(([at, much]) => `<stop offset="${at}" stop-color="#fff" stop-opacity="${n(rim * much, 1000)}"/>`);
    const lit = filter === 'glass' ? 'shine' : `${filter}-shine`;
    this.define(`<linearGradient id="${lit}" x2="1" y2="1">${shine.join('')}</linearGradient>`);
    this.finish(made.finish, { x, y, right, bottom });
    this.add('</g>');
    const thick = made.rimWidth === undefined ? '' : ` stroke-width="${n(made.rimWidth / 10)}"`;
    this.add(`<path d="${way(0)}" fill="none" stroke="#000" stroke-opacity="${this.dark ? 0.35 : 0.12}"/><path d="${way(0.75)}" fill="none" stroke="url(#${lit})"${thick}/>`);
  }

  /** What the surface of a pane of glass is, over all of its box. */
  finish(finish, { x, y, right, bottom }) {
    const all = `x="${n(x)}" y="${n(y)}" width="${n(right - x)}" height="${n(bottom - y)}"`;
    // How fine what is strewn on it is, across and down, and how plain: brushed metal is drawn out along its grain.
    const [grain, much] = { frostedCrystal: ['.9 .9', 0.14], brushedMetal: ['.006 .9', 0.2], paperFiber: ['.04 .3', 0.14] }[finish] ?? [];
    if (grain) {
      this.define(
        `<filter id="${finish}" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="${grain}" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 1.4 0 0 0 -.35"/></filter>`,
      );
      this.add(`<rect ${all} filter="url(#${finish})" opacity="${much}"/>`);
    }
    if (finish === 'linen') {
      this.define('<pattern id="linen" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 .5h3M.5 0v3" stroke="#fff" stroke-opacity=".5" stroke-width=".6"/></pattern>');
      this.add(`<rect ${all} fill="url(#linen)" opacity=".22"/>`);
    }
    if (finish === 'iridescent') {
      const colors = ['#ff5fa2', '#ffd166', '#5fe0c0', '#5fa8ff', '#c08cff'].map((color, at) => `<stop offset="${at / 4}" stop-color="${color}"/>`);
      this.define(`<linearGradient id="iridescent" x2="1" y2="1">${colors.join('')}</linearGradient>`);
      this.add(`<rect ${all} fill="url(#iridescent)" opacity=".16"/>`);
    }
  }

  /** `pane` for a plain box, which is `of` one of the parts that `round` names and made as the `part` is. */
  glassBox(id, x, y, wide, high, round, own, of, part) {
    const box = { x, y, right: x + wide, bottom: y + high };
    const corner = Math.min(round, wide / 2, high / 2);
    this.pane(id, (by) => this.wayRound(box, [corner, corner, corner, corner], undefined, by, of), box, own, part);
  }

  painted(what, color) {
    if (!color) return `${what}="none"`;
    const { rgb, a } = Array.isArray(color) ? paint(color) : color;
    return a <= 0 ? `${what}="none"` : `${what}="${hex(rgb)}"${a < 1 ? ` ${what}-opacity="${n(a, 1000)}"` : ''}`;
  }

  /** What says that a box is filled with `fill`: with a color, or with one that goes to another across all of the box. */
  filled(fill, room) {
    if (!fill?.second) return this.painted('fill', fill?.first ?? fill);
    const id = `fill${this.fills}`;
    this.fills += 1;
    this.define(defined(id, fill, room));
    return `fill="url(#${id})"${fill.a < 1 ? ` fill-opacity="${n(fill.a, 1000)}"` : ''}`;
  }

  /** A box, with `line` just inside its edge. Its corners are cut as those `of` a part are, or as those of all. */
  box(x, y, wide, high, { round = 0, fill, line, thick = 1, of } = {}) {
    if (wide <= 0 || high <= 0) return;
    const small = Math.min(wide, high);
    const corner = Math.min(round, small / 2);
    const cut = corner > 0 ? this.cut(of, small, corner) : 'round';
    if (cut !== 'round') {
      const way = (by) => wayOf({ x, y, right: x + wide, bottom: y + high }, [corner, corner, corner, corner], cut, by);
      if (fill && (fill.a === undefined || fill.a > 0)) this.add(`<path d="${way(0)}" ${this.filled(fill, { x, y, wide, high })}/>`);
      if (line && (line.a === undefined || line.a > 0)) this.add(`<path d="${way(thick / 2)}" fill="none" ${this.painted('stroke', line)} stroke-width="${thick}"/>`);
      return;
    }
    const shape = (by) => {
      const radius = Math.max(0, Math.min(round, wide / 2, high / 2) - by);
      return `x="${n(x + by)}" y="${n(y + by)}" width="${n(wide - by * 2)}" height="${n(high - by * 2)}"${radius > 0 ? ` rx="${n(radius)}"` : ''}`;
    };
    const seen = (color) => color && (color.a === undefined || color.a > 0);
    if (seen(fill)) this.add(`<rect ${shape(0)} ${this.filled(fill, { x, y, wide, high })}/>`);
    if (seen(line)) this.add(`<rect ${shape(thick / 2)} fill="none" ${this.painted('stroke', line)} stroke-width="${thick}"/>`);
  }

  /** The shadow of a box, as deep as the theme has them. */
  shadow(x, y, wide, high, round, ink) {
    const depth = this.is('depth');
    if (depth === 'none') return;
    if (depth === 'hard') {
      this.box(x + 2, y + 2, wide, high, { round, fill: ink });
      return;
    }
    const much = (light, dark) => (this.dark ? dark : light);
    const [near, far] = depth === 'soft' ? [[1, 1, much(0.08, 0.35)], [2, 2.6, much(0.06, 0.25)]] : [[2, 2.5, much(0.12, 0.42)], [8, 9, much(0.16, 0.45)]];
    const one = ([down, blur, alpha], name) =>
      `<feGaussianBlur in="SourceAlpha" stdDeviation="${blur}"/><feOffset dy="${down}"/><feComponentTransfer><feFuncA type="linear" slope="${alpha}"/></feComponentTransfer>` +
      `<feComposite in2="SourceAlpha" operator="out" result="${name}"/>`;
    this.define(
      `<filter id="shadow" x="-10%" y="-40%" width="120%" height="200%">${one(near, 'a')}${one(far, 'b')}<feMerge><feMergeNode in="a"/><feMergeNode in="b"/></feMerge></filter>`,
    );
    this.add('<g filter="url(#shadow)">');
    this.box(x, y, wide, high, { round, fill: BLACK });
    this.add('</g>');
  }

  /** How heavy the name in the head is. Where all text is heavier than usual it is so too, up to bold. */
  get heft() {
    const own = HEFT[this.is('headWeight')];
    return Math.max(own, Math.min(700, own + this.weight - 400));
  }

  /** How wide `text` is at `size`, in the theme's font or in the head's, and as heavy as text is or as said. */
  wide(text, size, { weight = this.weight, font = this.theme.font } = {}) {
    if (font && EVEN.test(font)) return text.length * size * 0.59;
    const letters = LETTERS[weight < 600 ? 'regular' : 'strong'];
    const all = [...text].reduce((sum, letter) => sum + (letters[letter.charCodeAt(0) - 32] ?? 560), 0);
    const known = WIDTHS[font];
    if (!known) return (all / 1000) * size * (font ? 1.03 : 1) * (weight < 400 ? 0.94 : weight > 700 ? 1.085 : 1);
    const [regular, strong, capitals] = known;
    const isInCapitals = text === text.toUpperCase();
    return (all / 1000) * size * (weight < 600 ? regular : strong) * (isInCapitals ? capitals / regular : 1);
  }

  /** Writes `text` from x on, with the middle of its line at y. It is as wide as `fits`, whatever font it is written in there. */
  say(text, x, y, { size = 14, color = this.sheet.foreground, weight = this.weight, to = 'start', room, font, fits, spacing = 0, fill } = {}) {
    let shown = text;
    if (room !== undefined) {
      while (shown.length > 1 && this.wide(shown === text ? text : `${shown}\u2026`, size, { weight }) > room) shown = shown.slice(0, -1);
      if (shown !== text) shown = `${shown.trimEnd()}\u2026`;
    }
    const heavy = weight === this.weight ? '' : ` font-weight="${weight}"`;
    const anchor = to === 'start' ? '' : ` text-anchor="${to}"`;
    const family = font ? ` font-family="${this.family(font)}"` : '';
    const long = fits ? ` textLength="${n(fits)}" lengthAdjust="spacingAndGlyphs"` : '';
    const apart = spacing ? ` letter-spacing="${n(spacing)}"` : '';
    this.add(`<text x="${n(x)}" y="${n(y + size * 0.38)}" font-size="${n(size)}"${heavy}${anchor}${family}${long}${apart} ${fill ? `fill="${fill}"` : this.painted('fill', color)}>${escaped(shown)}</text>`);
  }

  /** The families to write in: `font` where it is installed, else Glint's `own`. */
  family(font, own = SANS) {
    return escaped(`${font ? `'${font.replace(/['"\\]/g, '')}', ` : ''}${own}`);
  }

  /** The sign `name`, its middle at (x, y). It looks the other way where `flip` says so, and is turned `turn` degrees. */
  sign(name, x, y, color, size = 16, { turn = 0, flip = false } = {}) {
    const inside = this.pictures.icon(name);
    if (!inside) return;
    const [width, cap, join] = STROKES[this.is('strokes')];
    const scale = n(size / 24, 10000);
    const posed = `translate(${n(x)} ${n(y)}) rotate(${turn}) scale(${flip ? `-${scale} ` : ''}${scale}) translate(-12 -12)`;
    const at = turn || flip ? posed : `translate(${n(x - size / 2)} ${n(y - size / 2)}) scale(${scale})`;
    this.add(`<g transform="${at}" fill="none" ${this.painted('stroke', color)} stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="${join}">${inside}</g>`);
  }

  /** What `inside` adds, as far as it is on what `shape` draws. */
  clipped(id, shape, inside) {
    const before = this.drawn;
    this.drawn = [];
    inside();
    const added = this.drawn;
    this.drawn = before;
    if (added.length === 0) return;
    this.define(`<clipPath id="${id}">${shape}</clipPath>`);
    this.add(`<g clip-path="url(#${id})">`, ...added, '</g>');
  }

  /** What marks the open tab, which can be something else than on the rest. */
  get tabMarks() {
    return this.is('tabMarks') ?? this.is('marks');
  }

  /** What marks a box as the one that is chosen: its `fill` alone, a whole color, an outline, or a line at its edge. */
  mark(x, y, wide, high, fill, t, round, { marks = this.is('marks'), isAtFoot = false, of = 'Rows' } = {}) {
    if (marks === 'frame' && this.frame('selected', { x, y, right: x + wide, bottom: y + high }, t)) return;
    if (marks === 'glow') {
      // A soft light under it: wider and fainter the farther it is.
      for (const [far, much] of [[6, 0.1], [4, 0.14], [2, 0.2]]) this.box(x - far, y - far, wide + far * 2, high + far * 2, { round: round + far, fill: paint(t.primary, much), of });
    }
    if (marks === 'solid') this.box(x, y, wide, high, { round, fill: this.marked.ground, of });
    else if (marks === 'outline' || marks === 'frame') this.box(x, y, wide, high, { round, line: t.primary, thick: 1.25, of });
    else this.box(x, y, wide, high, { round, fill: ['line', 'brackets'].includes(marks) ? paint(fill.rgb, fill.a * 0.55) : fill, of });
    if (marks === 'brackets') {
      const long = Math.min(9, high / 3, wide / 3);
      const [right, foot] = [x + wide, y + high];
      const ticks = [[x, y, 1, 1], [right, y, -1, 1], [x, foot, 1, -1], [right, foot, -1, -1]];
      const way = ticks.map(([at, over, on, down]) => `M${n(at)} ${n(over + long * down)}V${n(over)}H${n(at + long * on)}`).join('');
      this.add(`<path d="${way}" fill="none" ${this.painted('stroke', t.primary)} stroke-width="1.5"/>`);
    }
    if (marks !== 'line') return;
    if (isAtFoot) this.box(x + 10, y + high - 3, wide - 20, 3, { round: this.round('Controls', 'pill'), fill: t.primary });
    else this.box(x, y + high * 0.2, 3, high * 0.6, { round: this.round('Controls', 'pill'), fill: t.primary });
  }

  /** The colors of what is marked, on a part of the window with the colors `t`. */
  onMark(t, marks = this.is('marks')) {
    return marks === 'solid' ? this.marked : t;
  }

  // ----------------------------------------------------------------------------------------------- Signs, words and drawings

  /** The drawing `motif` is, where it is one: the theme's own, or one that comes with Glint. */
  drawingOf({ kind, name }) {
    const key = kind === 'art' ? `art:${name}` : name;
    const file = kind === 'art' && this.art.stickers?.[name];
    if (file && !this.own.has(key)) this.own.set(key, readDrawing(file).drawing);
    return this.own.get(key);
  }

  /** Whether there is something to see of `motif`: a sign or a drawing that isn't there is not drawn. */
  isThere(motif) {
    if (motif?.kind === 'sign') return this.pictures.icon(motif.name) !== '';
    return ['emoji', 'words'].includes(motif?.kind) || (motif !== undefined && this.drawingOf(motif) !== undefined);
  }

  /** How wide `motif` is where it is so `high`. */
  wideOf(motif, high) {
    if (motif.kind === 'words') return this.wide(motif.name, high * 0.8, { font: this.theme.headFont ?? this.theme.font });
    const [, , wide, own] = this.drawingOf(motif)?.box ?? [0, 0, 1, 1];
    return ['art', 'own'].includes(motif.kind) ? (high * wide) / own : high;
  }

  /**
   * `motif`, so `high` and with its middle at (x, y), in `color` on a part of the window with the colors `t`. Words begin at x
   * or end there where `to` says so. Emoji and words are never turned, and never look the other way.
   */
  motif(motif, x, y, high, color, t, { turn = 0, flip = false, to = 'middle' } = {}) {
    const { kind, name } = motif;
    if (kind === 'sign') this.sign(name, x, y, color, high, { turn, flip });
    else if (kind === 'words') this.say(name, x, y, { size: high * 0.8, color, to, font: this.theme.headFont });
    else if (kind === 'emoji') {
      const size = high * 0.78;
      this.add(`<text x="${n(x)}" y="${n(y + size * 0.36)}" font-size="${n(size)}" text-anchor="middle" font-family="${escaped(EMOJI)}">${escaped(name)}</text>`);
    } else {
      const wide = this.wideOf(motif, high);
      const box = [x - wide / 2, y - high / 2, wide, high];
      const inks = { ...this.inks(t), ...shadesOf(color) };
      const drawn = this.pictures.drawing(`${kind} ${name} ${hex(color)} ${t.chrome} ${t.background}`, this.drawingOf(motif), inks, box);
      const pose = [turn && `rotate(${turn} ${n(x)} ${n(y)})`, flip && `translate(${n(x * 2)} 0) scale(-1 1)`].filter(Boolean).join(' ');
      this.add(pose ? `<g transform="${pose}">${drawn}</g>` : drawn);
    }
  }

  /**
   * What is stuck on one `layer` of the window, which is all of the box and has the colors `t`. What goes out of a head is on that
   * as well.
   */
  stickers(layer, { x, y, right, bottom }, t) {
    const isOn = (on) => on === layer || (layer === 'head' && on === 'breakout');
    const { isThere } = this.kept(bottom - y);
    for (const said of this.is('stickers')) {
      const sticker = { ...STUCK, ...said };
      if (!isOn(sticker.on) || !this.isIn(sticker) || sticker.strength === 0 || right - x < sticker.room || !this.isThere(motifOf(sticker.draw)) || !isThere(sticker)) continue;
      this.stick(sticker, this.placeOf(sticker, { x, y, right, bottom }), t);
    }
    if (layer !== 'breakout') this.specks(layer, { x, y, right, bottom }, t);
  }

  /** Whether what has a `mode` is there in this one. */
  isIn({ mode = 'both' }) {
    return mode === 'both' || mode === (this.dark ? 'dark' : 'light');
  }

  /** Where a sticker is in a box: the corner of it that is up and at the start, and its sides. */
  placeOf(sticker, { x, y, right, bottom }) {
    const [wide, tall] = this.boxOf(sticker);
    const along = (part, off, from, to, side) => [from + off, (from + to - side) / 2 + off, to - side - off][part];
    const [across, down] = spotOf(sticker.at);
    return { left: along(across, sticker.x, x, right, wide), top: along(down, sticker.y, y, bottom, tall), wide, tall };
  }

  /** A sticker in its place on a part of the window with the colors `t`, so many `times` as large as it is said to be. */
  stick(sticker, { left, top, wide, tall }, t, times = 1) {
    const motif = motifOf(sticker.draw);
    const color = parse(sticker.color) ?? this.inks(t)[sticker.color];
    const { turn, flip } = ['emoji', 'words'].includes(motif.kind) ? STUCK : sticker;
    // How wide words are is only about right here, so they begin, or end, where they do in Glint.
    const ends = [['start', left], ['middle', left + wide / 2], ['end', left + wide]];
    const [to, at] = motif.kind === 'words' ? ends[spotOf(sticker.at)[0]] : ends[1];
    if (sticker.strength < 100) this.add(`<g opacity="${sticker.strength / 100}">`);
    this.motif(motif, at, top + tall / 2, sticker.size * times, color, t, { turn, flip, to });
    if (sticker.strength < 100) this.add('</g>');
  }

  /** The sides of the box that holds all of a sticker, turned as it is. */
  boxOf(sticker) {
    const motif = motifOf(sticker.draw);
    const turn = ['emoji', 'words'].includes(motif.kind) ? 0 : sticker.turn;
    const [sin, cos] = [Math.sin, Math.cos].map((of) => Math.abs(of((turn * Math.PI) / 180)));
    const [own, high] = [this.wideOf(motif, sticker.size), sticker.size];
    return [own * cos + high * sin, own * sin + high * cos];
  }

  /** How much of the top and of the foot of a sidebar so `high` nothing lies on but a sticker, and which stickers are there. */
  kept(high) {
    const farOf = (sticker) => {
      const down = spotOf(sticker.at)[1];
      return sticker.keepsClear && sticker.on === 'sidebar' && down !== 1 ? Math.max(0, sticker.y + this.boxOf(sticker)[1]) : 0;
    };
    const isThere = (sticker) => farOf(sticker) <= high * MOST_CLEAR;
    const all = this.is('stickers').map((said) => ({ ...STUCK, ...said }));
    const there = all.filter((sticker) => isThere(sticker) && this.isIn(sticker) && RAIL >= sticker.room && this.isThere(motifOf(sticker.draw)));
    const [top, , foot] = [0, 1, 2].map((part) => Math.max(0, ...there.filter(({ at }) => spotOf(at)[1] === part).map(farOf)));
    return { top, foot, isThere };
  }

  // ----------------------------------------------------------------------------------------------------- Behind everything

  behind() {
    const t = this.window;
    const all = { x: 0, y: 0, right: WIDE, bottom: HIGH };
    this.box(0, 0, WIDE, HIGH, { fill: t.ground });
    this.light(t);
    this.backdrop(t);
    // The foot of a scene is at the foot of the window. It is behind the head instead where that has a picture and none of its own.
    if (this.headCover !== 'scene' || this.own.has('head')) this.scene(t, all, 1);
    this.pattern(t, 1);
    this.weather(t, 1);
    // The rows over all of the window have a color of their own.
    const from = this.hasRows ? this.top.end : 0;
    if (this.isRailApart) this.box(this.isLeft ? 0 : WIDE - RAIL, from, RAIL, HIGH - from, { fill: this.rail.ground });
    this.stickers('window', all, t);
    // Glass shows it all once more.
    if (this.is('glass') !== 'none') this.drawn = ['<g id="behind">', ...this.drawn, '</g>'];
  }

  /** The picture that is worked out for the window, as it is while it stands still: as much of it as leaves all readable. */
  backdrop(t) {
    const said = this.is('backdropFx');
    if (!said) return;
    const { kind, ops = WORKED_OUT[kind], strength = 50, scale = 50 } = typeof said === 'string' ? { kind: said } : said;
    // What is written has to be read whatever its steps make of it.
    const worst = t.dark ? WHITE : BLACK;
    const much = Math.min(mostLight(t.chrome, worst, t.foreground, READS, strength / 100), mostLight(t.chrome, worst, t.quiet, 3, strength / 100));
    if (much <= 0) return;
    const { accent, second, folder } = this.inks(t);
    const glow = this.palette.glow ? middleOf(this.palette.glow) : accent;
    const colorAt = pictureOf(ops, { aspect: WIDE / HIGH, zoom: zoomOf(scale), colors: { window: t.chrome, accent, second, glow, folder } });
    this.define(woven('backdrop', FINE, colorAt));
    const turned = this.isLeft ? '' : ` transform="translate(${WIDE} 0) scale(-1 1)"`;
    this.add(`<rect width="${WIDE}" height="${HIGH}" fill="url(#backdrop)" opacity="${n(much, 1000)}"${turned}/>`);
  }

  /** What falls, rises or drifts on one `layer` of the window, which is all of the box and has the colors `t`. */
  specks(layer, { x, y, right, bottom }, t) {
    const emitters = this.is('emitters') ?? [];
    const counts = countsOf(emitters, this.dark);
    for (const [nth, said] of emitters.entries()) {
      const emitter = { ...FLOWN, ...said };
      if (counts[nth] === 0 || !(emitter.on === layer || (layer === 'head' && emitter.on === 'breakout'))) continue;
      const inks = this.inks(t);
      // White in the dark, and a shade of the window in the light.
      const usual = [this.palette.weatherColor ?? (t.dark ? t.foreground : toward(t.chrome, t.primary, 0.62))];
      const colors = emitter.colors?.length > 0 ? emitter.colors.map((ink) => parse(ink) ?? inks[ink]) : usual;
      for (const speck of specksOf(emitter, nth, counts[nth], { wide: right - x, high: bottom - y })) {
        const color = colors[Math.min(colors.length - 1, Math.floor(speck.tint * colors.length))];
        const at = { ...speck, x: x + speck.x, y: y + speck.y };
        if (emitter.halo) for (const [times, much] of [[2.5, 0.1], [1.3, 0.2]]) this.add(`<circle cx="${n(at.x)}" cy="${n(at.y)}" r="${n(at.size * times)}" ${this.painted('fill', paint(color, at.much * much))}/>`);
        this.speck(emitter.draw, at, color, t);
      }
    }
  }

  /** One speck, which is something that needs no drawing, or what a sticker can show. Of words it is one of their letters. */
  speck(draw, { x, y, size, much, turn, narrow, way, letter }, color, t) {
    const ink = (what) => this.painted(what, paint(color, much));
    if (draw === 'disk') return this.add(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(size / 2)}" ${ink('fill')}/>`);
    if (draw === 'ring') {
      const line = Math.max(1, size * 0.14);
      return this.add(`<circle cx="${n(x)}" cy="${n(y)}" r="${n((size - line) / 2)}" fill="none" ${ink('stroke')} stroke-width="${n(line)}"/>`);
    }
    if (draw === 'streak') {
      const [across, down] = way[0] === 0 && way[1] === 0 ? [0, 1] : way;
      const line = `M${n(x - (across * size) / 2)} ${n(y - (down * size) / 2)}l${n(across * size)} ${n(down * size)}`;
      return this.add(`<path d="${line}" fill="none" ${ink('stroke')} stroke-width="${n(clamp(size * 0.05, 0.8, 3))}"/>`);
    }
    const posed = `translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${n(narrow)} 1)`;
    if (draw === 'spark') return this.add(`<g transform="${posed} scale(${n(size / 24, 1000)}) translate(-12 -12)"><path d="${STAR}" ${ink('fill')}/></g>`);
    const motif = motifOf(draw);
    if (!this.isThere(motif)) return undefined;
    const letters = motif.kind === 'words' ? [...motif.name.replace(/\s/g, '')] : [];
    const shown = letters.length > 0 ? { ...motif, name: letters[Math.min(letters.length - 1, Math.floor(letter * letters.length))] } : motif;
    this.add(`<g transform="${posed}"${much < 1 ? ` opacity="${n(much)}"` : ''}>`);
    this.motif(shown, 0, 0, size, color, t);
    return this.add('</g>');
  }

  /** The light over all of the window, from the side the sidebar is at. */
  light(t) {
    const light = lightOf(this.theme, t, this.palette);
    if (!light) return;
    const [defs, drawn] = shone(this.is('glowShape'), light);
    this.define(defs);
    this.add(this.isLeft ? drawn : `<g transform="translate(${WIDE} 0) scale(-1 1)">${drawn}</g>`);
  }

  /**
   * The scene behind the window, whose colors are `t`, or with `isBanner` behind the head on a sheet of those. It is over all of
   * the box: as much of it is gone at one side as at the other, and of what is gone over and under it the part `above` is over it.
   */
  scene(t, box, above, isBanner = false) {
    const [scene, strength, own] = [this.is('scene'), this.is('sceneStrength'), this.own.get('scene')];
    if (scene === 'none' || strength === 0 || (scene === 'own' && !own)) return;
    const { x, y, right, bottom } = box;
    const [wide, high] = scene === 'own' ? own.box.slice(2) : SCENE;
    const scale = Math.max((right - x) / wide, (bottom - y) / high);
    const [left, top] = [(x + right - wide * scale) / 2, y - (high * scale - bottom + y) * above];
    if (scene === 'own') {
      const drawn = this.backcloth('scene', own, t, [left, top, wide * scale, high * scale], isBanner ? box : undefined);
      this.add(`<g opacity="${strength / 100}">${drawn}</g>`);
      return;
    }
    const file = this.art.scenes?.[scene];
    const inside = file ? opened(file)[1] : RIDGES;
    const on = isBanner ? { ...t, chrome: t.background } : t;
    const colored = sceneColors(on, this.palette).reduce((svg, [name, color]) => svg.replaceAll(name, color), inside);
    this.add(`<g transform="translate(${n(left)} ${n(top)}) scale(${n(scale, 10000)})" opacity="${strength / 100}">${renamed(colored, 'scene')}</g>`);
  }

  /**
   * The theme's own drawing `name` in `place`, behind words in the colors `t`. Under them its colors give way, as far as they
   * have to: everywhere, or in a `head`, which is a box, only where its words are. Beyond them it is as it was drawn.
   */
  backcloth(name, own, t, place, head, reach) {
    const drawn = this.pictures.drawing(name, own, { ...this.inks(t), ...shadesOf(t.primary) }, place);
    return `<g filter="${this.veil(name, head ? t.background : t.chrome, t, head, reach)}">${drawn}</g>`;
  }

  /**
   * The filter that makes the picture `name` on a `ground` give way to words in the colors `t`, all over the window or in a `head`.
   * It lays a veil over what is seen of the picture and the ground together, and then takes the ground away again. `reach`: how
   * far the words go there, as a share of the head's width.
   */
  veil(name, ground, t, head, reach = 1) {
    const { color, isLight, shares } = underWords(ground, t.foreground, t.quiet);
    const { x, right, y, bottom } = head ?? { x: 0, right: WIDE, y: 0, bottom: HIGH };
    const { words, before = 0, over = 0 } = head ? this.wordsOn(head, reach) : { words: '' };
    this.define(
      `<filter id="${name}-veil" filterUnits="userSpaceOnUse" x="${n(x - before)}" y="${n(y - over)}" width="${n(right - x + before)}" height="${n(bottom - y + over)}" color-interpolation-filters="sRGB">` +
        `<feFlood flood-color="${hex(ground)}" result="ground"/><feComposite in="SourceGraphic" in2="ground" result="seen"/>` +
        // How light that is, and how much of the veil there is for so much light, where there are words.
        '<feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .2126 .7152 .0722 0 0" color-interpolation-filters="linearRGB"/>' +
        `<feComponentTransfer result="much"><feFuncA type="table" tableValues="${shares.map((share) => n(share, 1000)).join(' ')}"/></feComponentTransfer>${words}` +
        `<feFlood flood-color="${hex(color)}"/><feComposite in2="much" operator="in"/>` +
        `<feComposite in2="seen"${isLight ? ' color-interpolation-filters="linearRGB"' : ''} result="read"/>` +
        '<feComposite in="ground" in2="SourceGraphic" operator="out" result="rest"/>' +
        '<feComposite in="read" in2="rest" operator="arithmetic" k2="1" k3="-1"/></filter>',
    );
    return `url(#${name}-veil)`;
  }

  /**
   * What makes a veil fade out beyond the words on a head, which go so far into it as `reach` says. A blur takes in what is
   * beside it, so there has to be more of the veil `before` the head's start, or `over` its top, than is seen.
   */
  wordsOn({ x, right }, reach) {
    const wide = right - x;
    const isMiddle = this.is('headAlign') === 'center';
    const far = Math.min(reach, isMiddle ? WORDS.center : WORDS.start);
    const [from, to] = isMiddle ? [0.5 - far, 0.5 + far] : [-1, far];
    const blur = wide * WORDS.blur;
    const words =
      `<feFlood x="${n(x + wide * from)}" width="${n(wide * (to - from))}"/><feGaussianBlur x="0" width="${WIDE}" stdDeviation="${n(blur)} 0"/>` +
      '<feComposite in2="much" operator="in" result="much"/>';
    return { words, before: blur * 3 };
  }

  /** The pattern over all of the window, at `share` of its strength. */
  pattern(t, share) {
    const [pattern, own] = [this.is('pattern'), this.own.get('pattern')];
    const much = (this.is('patternStrength') / 100) * share;
    const file = this.art.patterns?.[pattern];
    if (much <= 0 || !(pattern === 'own' ? own : file)) return;
    const id = t === this.window ? 'tile' : 'tiles';
    const ink = this.palette.patternColor ?? t.foreground;
    let veil = '';
    if (pattern === 'own') {
      const [wide, high] = own.box.slice(2).map((side) => Math.min(side, LARGEST_TILE));
      const inside = filled(own, { ...this.inks(t), ...shadesOf(ink) }, `${id}-`);
      const box = `viewBox="${own.box.join(' ')}" preserveAspectRatio="none"`;
      veil = ` filter="${this.veil(id, t === this.window ? t.chrome : t.background, t)}"`;
      this.define(`<pattern id="${id}" width="${wide}" height="${high}" patternUnits="userSpaceOnUse" ${box}>${inside}</pattern>`);
    } else {
      const [wide, high, weight] = TILES[pattern];
      const names = [['ALPHA', String(Math.min(1, weight * 2))], ['INK', hex(ink)], ['TINT', hex(t.primary)], ['WARM', hex(t.folder)]];
      const inside = names.reduce((svg, [name, value]) => svg.replaceAll(name, value), opened(file)[1]);
      this.define(`<pattern id="${id}" width="${wide}" height="${high}" patternUnits="userSpaceOnUse">${renamed(inside, id)}</pattern>`);
    }
    this.add(`<rect width="${WIDE}" height="${HIGH}" fill="url(#${id})"${veil} opacity="${n(much, 1000)}"/>`);
  }

  /** The weather over all of the window, at `share` of its strength. The same flakes are in the same places on each part of it. */
  weather(t, share) {
    const [weather, amount] = [this.is('weather'), this.is('weatherStrength') / 100];
    if (weather === 'none' || amount === 0 || share === 0) return;
    const more = { inks: this.inks(t), color: this.palette.weatherColor, font: this.family(this.theme.codeFont, MONO) };
    const drawn = weatherOf(weather, { wide: WIDE, high: HIGH, amount, t, ...more });
    if (!this.airs.has(drawn)) {
      this.airs.set(drawn, `air${this.airs.size}`);
      this.define(`<g id="${this.airs.get(drawn)}">${drawn}</g>`);
    }
    this.add(`<use href="#${this.airs.get(drawn)}"${share < 1 ? ` opacity="${n(share, 1000)}"` : ''}/>`);
  }

  // ------------------------------------------------------------------------------------------------------------- Title bar

  /**
   * What is over the sidebar and the files, from one side of the window to the other: how high the `title` bar is, where the
   * `rows` under it are where it has the tabs in it, and where all the rest begins.
   */
  get top() {
    if (this.is('tabs') !== 'title') return { title: TITLE, end: TITLE };
    // The rows are on a card where the files are.
    const gap = this.hasRows && this.isOnCards ? this.gap : 0;
    const title = this.row(30) + OVER_TABS;
    const bottom = title + ADDRESS + (this.isBarUnderAddress ? FLAT : 0);
    return { title, rows: { x: gap, y: title, right: WIDE - gap, bottom }, end: bottom + gap };
  }

  /** Whether those rows are a part of the window, which the open tab goes on into. In one of glass the address is on the window itself. */
  get hasRows() {
    return this.is('tabs') === 'title' && !this.isSheetOfGlass;
  }

  /** Whether the toolbar is in them, under the address: where it is at the top and doesn't float. */
  get isBarUnderAddress() {
    return this.hasRows && this.is('bar') === 'top' && this.is('barShape') !== 'floating';
  }

  titleBar() {
    const t = this.title;
    const { title, rows } = this.top;
    const isApart = t !== this.window;
    if (isApart) this.box(0, 0, WIDE, title, { fill: t.ground });
    // What is over the sidebar's own color goes with that, while the title bar has none.
    const over = (isOnRail) => (isOnRail && this.isRailApart && !isApart && !this.hasRows ? this.rail : t);
    const start = rows ? BEFORE_TABS : this.isLeft ? RAIL + 15 : 143;
    this.emblem(18, title, start - 16, over(this.isLeft));
    this.windowButtons(over(!this.isLeft), title / 2);
    if (!rows) this.address(start, WIDE - BUTTONS_WIDE - 8, title / 2, t);
  }

  /** The rows under a title bar that has the tabs in it: what they are on, the address, and the tabs over it. */
  rows() {
    const { title, rows } = this.top;
    if (!rows) return;
    const isStrip = this.isBarUnderAddress && this.is('barShape') === 'strip';
    // They have the colors of the toolbar where that is a strip of them.
    const t = isStrip ? this.bar : this.sheet;
    const high = this.row(30);
    const tab = this.tabs({ x: BEFORE_TABS, y: this.hasRows ? title - high : (title - high) / 2, on: this.title }, { t });
    if (this.hasRows) {
      const round = this.isOnCards ? this.rounding : 0;
      const usual = isStrip && !this.isOnCards ? this.sheet.popover : this.filling(this.sheet);
      // Nothing that is drawn on the window is drawn here again: the address is to be read.
      const how = { tab, t, ground: isStrip && this.hasBar ? t.ground : usual };
      if (this.isOnCards) this.shadow(rows.x, rows.y, rows.right - rows.x, rows.bottom - rows.y, round, t.foreground);
      // From one side of the window to the other they have no line at their ends.
      this.sheetOf(this.isOnCards ? rows : { ...rows, x: -2, right: WIDE + 2 }, [round, round, round, round], how);
    }
    tab?.write();
    this.address(rows.x + 24, rows.right - 8, rows.y + ADDRESS / 2, t);
  }

  /** The ways back, forward and up from x on, and after them the address up to `to`, and what searches in it. */
  address(x, to, middle, t) {
    for (const [sign, isQuiet] of [['arrow-left'], ['arrow-right', true], ['arrow-up'], ['rotate-cw']]) {
      this.sign(sign, x, middle, paint(t.foreground, isQuiet ? 0.4 : 1));
      x += 32;
    }
    const [from, y, shape] = [x - 10, middle - 17, this.is('address')];
    if (shape === 'box' || shape === 'pill') {
      const round = this.round('Controls', shape === 'pill' ? 'pill' : 8);
      if (this.isGlass('field')) this.glassBox('field', from, y, to - from, 34, round, seenIn(t, t.glass), 'Controls', 'fields');
      else {
        const isFramed = this.own.get('frame-field')?.slice;
        this.box(from, y, to - from, 34, { round, fill: t.glass, line: isFramed ? undefined : t.stroke, of: 'Controls' });
      }
      this.frame('field', { x: from, y, right: to, bottom: y + 34 }, t);
    }
    if (shape === 'line') this.box(from, y + 33, to - from, 1, { fill: t.input });
    x = from + 19;
    this.sign('monitor', x, middle, t.quiet);
    const crumbs = this.is('crumbStyle');
    const step = (text, how) => {
      x += 24;
      if (crumbs === 'slashes') this.add(`<path d="M${n(x - 2.5)} ${n(middle + 5.5)}l5 -11" fill="none" ${this.painted('stroke', paint(t.quiet, 0.6))} stroke-width="1.2"/>`);
      else if (crumbs === 'chevrons' || !text) this.sign('chevron-right', x, middle, paint(t.quiet, 0.8), 12);
      if (!text) return;
      x += 14;
      const wide = this.wide(text, 14, how);
      // The folder stands on a pill, or on a tag that points to the next.
      const tag = { x: x - 8, y: middle - 12, right: x + wide + (crumbs === 'ribbons' ? 14 : 8), bottom: middle + 12 };
      const under = this.painted('fill', paint(t.foreground, 0.08));
      if (crumbs === 'pills') this.add(`<path d="${wayOf(tag, [12, 12, 12, 12], 'round')}" ${under}/>`);
      if (crumbs === 'ribbons') this.add(`<path d="${wayOf(tag, [0, 12, 12, 0], 'chamfer')}" ${under}/>`);
      this.say(text, x, middle, how);
      x += wide - 6;
    };
    step('Drive (D:)', { color: t.quiet });
    step('Studio', { color: t.foreground, weight: this.medium });
    step();
    const search = Math.max(x + 16, from + (to - from) * 0.62);
    this.box(search, middle - 9, 1, 18, { fill: t.stroke });
    this.sign('search', search + 18, middle, t.quiet);
    const isWide = this.wide('Search Studio', 14) > to - search - 40;
    this.say(isWide ? 'Search' : 'Search Studio', search + 32, middle, { color: t.quiet });
  }

  /** What stands for the window at its corner in a bar so `high`, from x on and up to `end`: Glint's mark, or the theme's own. */
  emblem(x, high, end, t) {
    const [motif, middle] = [motifOf(this.is('emblem')), high / 2];
    if (!this.isThere(motif)) {
      this.add(`<g transform="translate(${x} ${middle - SIGN / 2}) scale(${n(SIGN / 1024, 100000)})">${renamed(opened(LOGO)[1], 'logo')}</g>`);
      return;
    }
    const wide = this.wideOf(motif, SIGN);
    const at = motif.kind === 'words' && wide > SIGN ? ['start', x] : ['middle', x + Math.max(SIGN, wide) / 2];
    this.clipped('emblem', `<rect width="${end}" height="${n(high)}"/>`, () => this.motif(motif, at[1], middle, SIGN, t.primary, t, { to: at[0] }));
  }

  windowButtons(t, middle) {
    const isDots = this.is('buttons') === 'dots';
    const places = [84.8, 51.2, 17.6].map((off) => WIDE - off);
    if (isDots) {
      // Round whatever the corners of the others are.
      ['#febc2e', '#28c840', '#ff5f57'].forEach((color, at) => {
        this.box(places[at] - 6.5, middle - 6.5, 13, 13, { round: 6.5, fill: this.toned(parse(color), t) });
      });
      return;
    }
    const [low, large, close] = places.map((at) => n(at));
    const style = this.is('buttons');
    if (style === 'geometric') {
      const way = `M${n(low - 5)} ${middle}h10M${n(large - 5)} ${middle - 5}h10v10h-10zM${close} ${middle - 5}l5 5 -5 5 -5 -5z`;
      this.add(`<path d="${way}" fill="none" ${this.painted('stroke', t.foreground)} stroke-width="1.1"/>`);
      return;
    }
    const own = ['btn-min', 'btn-max', 'btn-close'].map((name) => style === 'own' && this.own.get(name));
    if (own.some(Boolean)) {
      own.forEach((drawing, nth) => {
        const at = places[nth];
        if (drawing) this.add(this.pictures.drawing(`button ${nth} ${t.chrome}`, drawing, { ...this.inks(t), ...shadesOf(t.foreground) }, [at - 8, middle - 8, 16, 16]));
        else this.add(`<path d="${[`M${n(at - 5)} ${middle}h10`, `M${n(at - 4.5)} ${middle - 4.5}h9v9h-9z`, `M${n(at - 5)} ${middle - 5}l10 10m0-10l-10 10`][nth]}" fill="none" ${this.painted('stroke', t.foreground)} stroke-width="1.1"/>`);
      });
      return;
    }
    const paths = `M${n(low - 5)} ${middle}h10M${n(large - 4.5)} ${middle - 4.5}h9v9h-9zM${n(close - 5)} ${middle - 5}l10 10m0-10l-10 10`;
    this.add(`<path d="${paths}" fill="none" ${this.painted('stroke', t.foreground)} stroke-width="1.1"/>`);
  }

  // --------------------------------------------------------------------------------------------------------------- Sidebar

  sidebar() {
    // On a card of its own it has a little less room. While it has no color itself that is a sheet on the window, as the files' is.
    const isCard = this.isRailOnCard;
    const [gap, isRuled] = [this.gap, !isCard && this.is('railStyle') === 'ruled'];
    const t = this.rail;
    const ground = t === this.window ? undefined : t.ground;
    const pictures = this.pictured(t, isCard && !ground ? t.background : t.chrome);
    const side = this.isLeft ? 0 : WIDE - RAIL;
    const [x, right] = isCard ? [side + (this.isLeft ? gap : gap / 2), side + RAIL - (this.isLeft ? gap / 2 : gap)] : [side, side + RAIL];
    const over = this.top.end;
    const all = { x, y: over, right, bottom: isCard ? HIGH - gap : HIGH };
    if (isCard) this.card(all, { t, ground, glass: this.isGlass('panel'), frame: 'card', material: 'sidebar' });
    if (isRuled) this.box(this.isLeft ? right - 1 : x, over, 1, HIGH - over, { fill: t.border });
    const { top, foot } = this.kept(all.bottom - all.y);
    const bottom = foot > 0 ? all.bottom - foot : HIGH - GAP;
    const round = isCard ? this.rounding : 0;
    this.clipped('side', `<path d="${this.wayRound(all, [round, round, round, round])}"/>`, () => this.stickers('sidebar', all, t));
    const row = this.row(32);
    const label = (text, at) => {
      this.say(text, x + 16, at, { size: 12, color: t.quiet, weight: this.strong });
      if (isRuled) this.box(x + 12, at + 10, right - x - 24, 1, { fill: t.border });
    };
    // What isn't shown at the moment stands back a little.
    const name = { color: paint(t.foreground, 0.9) };
    let y = over + top + (isCard ? 6 : 0);

    if (this.is('tabs') === 'sidebar') {
      label('Open tabs', y + 14);
      y += 28;
      const [high, marks] = [this.row(28), this.tabMarks];
      const on = this.onMark(t, marks);
      // Only tabs that stand side by side have a top to be cut at or to hang from.
      const [shape, box] = [this.is('tabShape'), { x: x + 8, y, right: right - 8, bottom: y + high }];
      const isPrint = shape === 'editorial';
      if (isPrint) this.box(box.x, y, 2, high, { fill: t.primary });
      else this.mark(box.x, y, right - x - 16, high, t.current, t, shape === 'pills' ? high / 2 : this.round('Tabs', 6), { marks, of: 'Tabs' });
      const its = isPrint ? t : on;
      const named = (nth, at, color, how) => {
        if (isPrint) this.say(`0${nth}`, x + 18, at, { size: 11, color: t.quiet, font: this.theme.numberFont });
        return this.say(['Studio', 'Downloads'][nth - 1], x + 42, at, { color, ...how });
      };
      if (!isPrint) (its === t ? pictures : this.pictured(its)).folder(x + 18, y + high / 2 - 8, 16);
      named(1, y + high / 2, its.foreground, { weight: this.medium });
      this.sign('x', right - 21, y + high / 2, its.quiet, 12);
      y += high + 2;
      if (!isPrint) pictures.emblem(x + 18, y + high / 2 - 8, 16, 'downloads');
      named(2, y + high / 2, t.quiet);
      y += high + 9;
      this.box(x + 8, y, right - x - 16, 1, { fill: t.border });
      y += 9;
    } else if (!isCard) y += 6;

    label('Quick access', y + 12);
    y += 25;
    const second = x + (right - x) / 2;
    for (const [one, oneName, other, otherName] of PLACES) {
      for (const [at, place, called] of [[x + 14, one, oneName], [second + 6, other, otherName]]) {
        pictures.emblem(at, y + row / 2 - 8, 16, place);
        this.say(called, at + 22, y + row / 2, name);
      }
      y += row;
    }

    y += 10;
    if (y + 22 + this.row(38) > bottom) return;
    label('This PC', y + 9);
    y += 22;
    for (const { letter, name: called, used, isFull } of DRIVES) {
      const [high, color] = [this.row(38), isFull ? t.red : undefined];
      if (y + high > bottom) return;
      const middle = y + high / 2 - 3;
      this.sign('chevron-right', x + 20, middle, paint(t.quiet, 0.8), 12);
      pictures.emblem(x + 33, middle - 7, 16, 'drive', { color, letter });
      this.say(called, x + 58, middle, name);
      this.meter({ x: x + 58, y: middle + 12, wide: right - x - 74, high: 4 }, used, [isFull ? t.red : (t.driveBar ?? paint(t.quiet, 0.7)), paint(t.foreground, 0.12)]);
      y += high;
    }
    if (y + row < bottom) {
      pictures.emblem(x + 33, y + row / 2 - 8, 16, 'bin');
      this.say('Recycle Bin', x + 58, y + row / 2, name);
      y += row + 10;
    }
    if (y + 46 < bottom) {
      label('Tags', y + 8);
      y += 20;
      let at = x + 14;
      for (const [tag, count, color] of TAGS) {
        const wide = 24 + this.wide(tag, 12) + 16;
        if (at + wide > right - 6) break;
        // A tag has the shape and the color it has everywhere.
        this.box(at, y, wide, 24, { round: 12, line: t.stroke });
        this.box(at + 8, y + 8, 8, 8, { round: 4, fill: parse(color) });
        this.say(tag, at + 20, y + 12, { size: 12, color: t.foreground });
        this.say(String(count), at + wide - 9, y + 12, { size: 12, color: t.quiet, to: 'end' });
        at += wide + 6;
      }
      y += 24;
    }
    // Plugins, Themes and Settings at its foot: stacked rows when there is room, a single compact icon row when only
    // one row fits, and none otherwise.
    const items = [
      ['plugins', 'Plugins'],
      ['themes', 'Themes'],
      ['settings', 'Settings'],
    ];
    const fullTop = all.bottom - foot - GAP - row * items.length;
    const compactTop = all.bottom - foot - GAP - row;
    if (y + 6 <= fullTop) {
      this.box(x + 8, fullTop - 4, right - x - 16, 1, { fill: t.stroke });
      for (const [ix, [place, label]] of items.entries()) {
        const middle = fullTop + row * ix + row / 2;
        pictures.emblem(x + 18, middle - 8, 16, place, { color: t.primary });
        this.say(label, x + 42, middle, { color: t.quiet });
      }
    } else if (y + 6 <= compactTop) {
      this.box(x + 8, compactTop - 4, right - x - 16, 1, { fill: t.stroke });
      const middle = compactTop + row / 2;
      const step = (right - x - 16) / items.length;
      for (const [ix, [place]] of items.entries()) {
        pictures.emblem(x + 8 + step * (ix + 0.5) - 8, middle - 8, 16, place, { color: t.primary });
      }
    }
  }

  /** What says how full a drive is: the share `used` of it filled with the one color, and the rest with the other. */
  meter({ x, y, wide, high }, used, [full, empty]) {
    const style = this.is('meterStyle');
    if (style === 'segmented') {
      const [many, between] = BLOCKS;
      const each = (wide + between) / many;
      const lit = Math.min(Math.max(1, Math.ceil(used * many)), used < 1 ? many - 1 : many);
      for (let nth = 0; nth < many; nth += 1) this.box(x + nth * each, y, each - between, high, { round: 1, fill: nth < lit ? full : empty });
      return;
    }
    const [tall, round] = style === 'thin' ? [2, 0] : [high, 2];
    this.box(x, y, wide, tall, { round, fill: empty });
    this.box(x, y, wide * used, tall, { round: style === 'striped' ? 0 : round, fill: full });
    if (style !== 'striped') return;
    const stripes = Array.from({ length: Math.floor((wide * used) / (STRIPE * 2)) }, (_, nth) => `M${n(x + nth * STRIPE * 2)} ${n(y + high)}h${STRIPE}l${high} -${high}h-${STRIPE}z`);
    this.add(`<path d="${stripes.join('')}" fill="#fff" fill-opacity=".26"/>`);
  }

  /** The pictures in the colors `t` of a part of the window, on its `ground`. */
  pictured(t, ground = t.background) {
    const [tones, sign] = [this.is('tones'), motifOf(this.is('folderSign'))];
    const { pictures } = this;
    const palette = this.huesOn(t);
    const on = { ...t, background: ground, inks: this.inks(t) };
    // A sign is pressed into the folder. Anything else is white on its front, and on a folder of the theme's own there is none.
    const folder = (x, y, size) => {
      this.add(pictures.folder(x, y, size, t.folder, on, sign?.kind === 'sign' ? sign.name : undefined));
      const isOver = size >= SIGNED && sign?.kind !== 'sign' && !this.own.has('folder') && this.isThere(sign);
      if (isOver) this.motif(sign, x + size / 2, y + (size * 28.6) / 48, size / 3, WHITE, t);
    };
    return {
      folder,
      page: (x, y, size, { kind, name }) => this.add(pictures.page(x, y, size, kind, kindTone(kind, t, palette, tones), on, name.split('.').at(-1))),
      emblem: (x, y, size, place, { color, ...more } = {}) => this.add(pictures.emblem(x, y, size, place, color ?? placeTone(place, t, palette, tones), on, more)),
    };
  }

  // --------------------------------------------------------------------------------------------------- The sheet and its tabs

  /** How round the sheet is, and what is as large as it. */
  get rounding() {
    return Math.min(this.round('Sheet', 10), 20);
  }

  /** What a sheet in the colors `t` is filled with. A card with a hard shadow is no veil: the shadow would be seen through it. */
  filling({ sheet, chrome }) {
    const isCard = ['card', 'islands'].includes(this.is('sheet'));
    return isCard && this.is('depth') === 'hard' ? paint(toward(chrome, sheet.rgb, sheet.a)) : sheet;
  }

  /** A card that lies on the window, in the files' colors or in others. For the rest see `sheetOf`. */
  card(box, { t = this.sheet, ...more } = {}) {
    const round = this.rounding;
    this.shadow(box.x, box.y, box.right - box.x, box.bottom - box.y, round, t.foreground);
    this.sheetOf(box, [round, round, round, round], { t, ...more });
  }

  /**
   * A sheet in the colors `t`, of which `tab` is a part: its fill, the window's pattern and weather once more, what is `stuck` on
   * it, and the line round it, or where `edge` says. One on a `ground` of its own is plain, and `glass` shows the window itself.
   */
  sheetOf(box, corners, { tab, t = this.sheet, ground, stuck, glass = false, edge, frame = 'sheet', material = 'sheet' }) {
    const way = this.wayRound(box, corners, tab);
    const sides = { x: box.x, y: box.y, wide: box.right - box.x, high: box.bottom - box.y };
    if (glass) {
      this.pane(`pane${n(box.x)}`, (by) => this.wayRound(box, corners, undefined, by), box, ground ? plainly(ground) : seenIn(t, t.sheet), material);
      if (stuck) this.clipped(`on${n(box.x)}`, `<path d="${way}"/>`, stuck);
      return;
    }
    // A sheet of more colors than one lies there as thick as one of a single color.
    const blend = !ground && t === this.sheet && t.sheetFill ? { ...t.sheetFill, a: this.filling(t).a } : undefined;
    this.add(`<path d="${way}" ${this.filled(ground ?? blend ?? this.filling(t), sides)}/>`);
    this.clipped(`on${n(box.x)}`, `<path d="${way}"/>`, () => {
      if (!ground) {
        // The more is seen through it, the more of them is.
        const share = (usual) => Math.min(1, (usual * this.is('seeThrough')) / 50);
        this.pattern(t, share(PATTERN_UNDER_FILES));
        this.weather(t, share(WEATHER_UNDER_FILES));
      }
      stuck?.();
    });
    this.fillTab(tab, box.y);
    // A frame is there in the place of the line.
    if (!this.frame(frame, box, t)) this.rule(box, corners, t.stroke, { tab, edge });
  }

  /** What is at the head of the sheet that starts at y, on the `tab` that is a part of it. */
  fillTab(tab, y) {
    if (tab?.fill) this.add(`<path d="M${n(tab.x)} ${n(y + 1)}${wayOver(tab, y + 1)}Z" ${this.painted('fill', tab.fill)}/>`);
  }

  /** What a tab that is a part of the sheet goes on with: the colors at the sheet's head, and what is over its fill there. */
  get atHead() {
    if (this.is('bar') === 'top' && this.is('sheet') !== 'islands') {
      if (this.is('barShape') !== 'strip') return { t: this.sheet };
      return { t: this.bar, fill: this.hasBar ? topOf(this.bar.ground) : this.bar.popover };
    }
    const cover = this.is('head') === 'hidden' ? 'none' : this.headCover;
    // What color a picture has at its top isn't known: a theme can say one for the head.
    const isOnPicture = cover === 'scene' && this.hasBanner;
    if (cover === 'block' || (isOnPicture && this.cover)) return { t: this.cover, fill: topOf(this.cover.ground) };
    return { t: this.sheet, fill: cover === 'wash' || (cover === 'scene' && !isOnPicture) ? this.washed : undefined };
  }

  /** Where the tabs are. No tab goes on into a sheet of glass, so those of paper folders are only a row over it. */
  get tabsAt() {
    const tabs = this.is('tabs');
    return tabs === 'folder' && (this.isSheetOfGlass || !this.isTabJoined) ? 'top' : tabs;
  }

  /** Whether a tab can be a part of the sheet: one with a shape of its own never is. */
  get isTabJoined() {
    return this.is('tabShape') === 'plain';
  }

  /** Whether there is a sheet and it is a piece of glass. */
  get isSheetOfGlass() {
    return this.isGlass('sheet') && this.is('sheet') !== 'open';
  }

  /** Whether the files are on a card, and with them all else that is a part of the window. */
  get isOnCards() {
    return ['card', 'islands'].includes(this.is('sheet'));
  }

  /**
   * Where the parts beside the sidebar are, from the title bar down: the row of tabs, the sheet, and the toolbar and the words
   * at the foot. Those are on the sheet, but between islands they are on the window, and so is a strip, as an island more.
   */
  get layout() {
    const [style, shape, tabs] = [this.is('sheet'), this.is('barShape'), this.tabsAt];
    const isApart = style === 'islands';
    const isTop = this.is('bar') === 'top';
    const { gap } = this;
    const [near, far] = isApart ? [gap / 2, gap] : [0, style === 'card' ? gap : 0];
    const [x, right] = this.isLeft ? [RAIL + near, WIDE - far] : [far, WIDE - RAIL - near];
    const air = isApart && shape === 'strip' ? gap : 0;
    const high = shape === 'strip' || (isTop && shape === 'flat') ? FLAT : DOCK;
    const { rows, end } = this.top;
    const isInRows = this.isBarUnderAddress;
    const over = isTop && !isInRows ? high + air : 0;
    const under = isTop ? FOOT : high + air * 2;
    const row = ['sidebar', 'title'].includes(tabs) ? 0 : this.row(30) + (tabs === 'folder' ? 0 : 4);
    // A tab that is a part of the files' island is right over it.
    const isBarFirst = isApart && tabs === 'folder';
    const foot = HIGH - (isApart ? 0 : far);
    const sheet = { x, right, y: end + row + (isApart ? over : 0), bottom: foot - (isApart ? under : 0) };
    const bar = { x, right, y: isTop ? end + (isBarFirst ? 0 : row) : foot - under + air, high };
    return {
      sheet,
      tabs: { x: this.isLeft ? RAIL + near : 0, y: end + (isBarFirst ? over : 0) },
      bar: isInRows ? { x: rows.x, right: rows.right, y: rows.bottom - high, high } : bar,
      files: { x, right, y: sheet.y + (isApart ? 0 : over), bottom: sheet.bottom - (isApart ? 0 : under) },
      words: isTop ? foot - FOOT / 2 : foot - under + air + high / 2,
    };
  }

  files() {
    const { sheet, tabs, bar, files, words } = this.layout;
    const style = this.is('sheet');
    const round = this.rounding;
    // Part of the window, it has one round corner: where the title bar and the sidebar meet, unless it goes on from rows between.
    const isCard = this.isOnCards;
    const isPlain = style === 'open' || this.hasRows;
    const corners = isCard ? [round, round, round, round] : isPlain ? [0, 0, 0, 0] : this.isLeft ? [round, 0, 0, 0] : [0, round, 0, 0];
    const isOver = ['top', 'folder'].includes(this.tabsAt);
    const tab = isOver ? this.tabs({ ...tabs, on: this.window }, { ...this.atHead, after: sheet.x + corners[0] }) : undefined;
    const stuck = () => this.stickers('files', sheet, this.sheet);
    const glass = this.isGlass('sheet');
    if (isCard) this.card(sheet, { tab, stuck, glass });
    // It goes on past the window's edges, where it has no line, nor the edge of glass.
    else if (style === 'joined') {
      const past = glass ? 24 : 2;
      // The rows over it have a line at their foot.
      const edge = this.hasRows ? `M${n(this.isLeft ? sheet.x + 0.5 : sheet.right - 0.5)} ${n(sheet.y)}V${HIGH}` : undefined;
      this.sheetOf({ ...sheet, ...(this.isLeft ? { right: WIDE + past } : { x: -past }), bottom: HIGH + past }, corners, { tab, stuck, glass, edge });
    }
    // The files are on the window itself, and so is a tab that belongs to them.
    else {
      this.clipped('stuck', `<path d="${this.wayRound(sheet, corners)}"/>`, stuck);
      if (tab) {
        this.fillTab(tab, sheet.y);
        this.add(`<path d="M${n(sheet.x)} ${n(sheet.y + 0.5)}${wayOver(tab, sheet.y + 0.5, 0.5)}H${n(sheet.right)}" fill="none" ${this.painted('stroke', this.sheet.stroke)}/>`);
      }
    }
    tab?.write();
    this.clipped('files', `<path d="${this.wayRound(sheet, corners, undefined, 1)}"/>`, () => this.list({ ...files, y: this.head(files) }));
    this.outOfHead();
    this.toolbar(bar, sheet, corners, words);
  }

  /**
   * The tabs in a row that begins at (x, y) and is `on` a part of the window. Gives the open one where it is a part of what is
   * under them, which has the colors `t` and `fill` over its own there: what is on it is written after that. No tab is over a
   * round corner of the sheet, which ends at `after`.
   */
  tabs({ x, y, on: t }, { t: inside, fill, after }) {
    const marks = this.tabMarks;
    const isJoined = this.isTabJoined && (this.tabsAt === 'folder' || this.hasRows);
    const high = this.row(30);
    const aside = after !== undefined && this.rounding > 0 ? this.rounding + 4 : 0;
    const from = isJoined ? Math.max(x + aside, after ?? 0) : x + 6;
    const wide = 200;
    const shape = this.is('tabShape');
    const isPrint = shape === 'editorial';
    /** What is written on a tab from `at` on: its picture, or its number where tabs are set as print is. */
    const begun = (at, nth, middle, colors, draw) => (isPrint ? this.say(`0${nth}`, at + 13, middle, { size: 12, color: colors.quiet, font: this.theme.numberFont }) : draw());
    const write = (colors, middle) => {
      begun(from, 1, middle, colors, () => this.pictured(colors, isJoined ? colors.background : colors.chrome).folder(from + 11, middle - 9, 18));
      this.say('Studio', from + 35, middle, { color: colors.foreground, weight: this.medium });
      this.sign('x', from + wide - 16, middle, colors.quiet, 12);
    };
    if (isPrint) {
      this.box(from + 1, y + high - 2, wide - 2, 2, { fill: t.primary });
      write(t, y + high / 2);
    } else if (['angled', 'ribbons'].includes(shape)) {
      // Slanted at its head, or with a foot that is cut as a ribbon's end is.
      const slant = Math.min(high / 3, SLANT);
      const way = wayOf({ x: from + 1, y, right: from + wide - 1, bottom: y + high }, shape === 'angled' ? [slant, slant, 0, 0] : [0, 0, slant, slant], 'chamfer');
      const how = { solid: ['fill', middleOf(this.marked.ground)], outline: ['stroke', t.primary], frame: ['stroke', t.primary] }[marks] ?? ['fill', t.current];
      this.add(`<path d="${way}" ${how[0] === 'stroke' ? 'fill="none" ' : ''}${this.painted(how[0], how[1])}/>`);
      write(this.onMark(t, marks), y + high / 2);
    } else if (!isJoined) {
      if (marks === 'fill' && this.isGlass('field')) this.glassBox('open', from + 1, y, wide - 2, high, shape === 'pills' ? high / 2 : this.round('Tabs', 6), seenIn(t, t.glass), 'Tabs', 'fields');
      else this.mark(from + 1, y, wide - 2, high, t.current, t, shape === 'pills' ? high / 2 : this.round('Tabs', 6), { marks, isAtFoot: true, of: 'Tabs' });
      write(this.onMark(t, marks), y + high / 2);
    }
    const [next, middle] = [from + wide, y + (high - (isJoined ? 4 : 0)) / 2];
    begun(next, 2, middle, t, () => this.pictured(t, t.chrome).emblem(next + 11, middle - 9, 18, 'downloads'));
    this.say('Downloads', next + 35, middle, { color: t.quiet });
    this.sign('plus', next + wide + 14, middle, t.quiet, 14);
    if (!isJoined) return undefined;
    return {
      x: from,
      y,
      right: next,
      round: Math.min(this.round('Tabs', 8), high / 2),
      fill,
      write: () => {
        if (marks === 'line') this.box(from + 10, y, wide - 20, 2, { round: this.round('Controls', 'pill'), fill: inside.primary });
        write(inside, y + high / 2);
      },
    };
  }

  // ------------------------------------------------------------------------------------------------------------------ Head

  /** The head over the files. Gives where it ends. */
  head({ x, right, y }) {
    const size = this.is('head');
    if (size === 'hidden') return y;
    const cover = this.headCover;
    const t = this.cover ?? this.sheet;
    const { picture, line, facts, isOneLine, over, under, gap } = HEADS[size];
    const [isPictured, hasChips, hasBand] = ['headPicture', 'headChips', 'headBand'].map((key) => this.is(key));
    // In the middle all of it is one under the other, but for the smallest, which stays on its line.
    const isMiddle = this.is('headAlign') === 'center';
    const isStacked = isMiddle && !isOneLine;
    const block = isOneLine ? line : line + facts + 4;
    const high = isStacked ? (isPictured ? picture + 8 : 0) + block + (hasChips ? 40 : 0) : Math.max(isPictured ? picture + 4 : 0, block, 32);
    // A card has some of the sheet round it.
    const [side, above, below] = cover === 'card' ? [8, 8, 4] : [0, 0, 0];
    const box = { x: x + side, right: right - side, y: y + above, bottom: y + above + over + high + (hasBand ? gap + 2 : 0) + under };
    const name = { plain: 'Studio', upper: 'STUDIO', lower: 'studio' }[this.is('headCase')];
    const said = '3 folders \u00b7 8 files \u00b7 70.2 MB';
    const heavy = { weight: this.heft, font: this.theme.headFont ?? this.theme.font };
    const title = this.titled(name, HEADS[size], right - x, heavy);
    const spacing = TRACKING[this.is('headTracking')] * title;
    const nameWide = this.wide(name, title, heavy) + spacing * name.length;
    const factsWide = this.wide(said, facts);
    const words = isOneLine ? nameWide + 10 + factsWide : Math.max(nameWide, factsWide);
    // The picture gives way to them, and to some air after them.
    const taken = isStacked ? words / 2 : 12 + (isPictured ? picture + 27 : 0) + words;
    this.behindHead(cover, box, t, (taken + AFTER_WORDS) / (box.right - box.x));
    this.frame('head', box, t);
    const edge = `width="${n(box.right - box.x)}" height="${n(box.bottom - box.y)}"${cover === 'card' ? ` rx="${this.rounding}"` : ''}`;
    // One line has no room for what is stuck on it.
    if (!isOneLine) {
      this.clipped('head', `<rect x="${n(box.x)}" y="${n(box.y)}" ${edge}/>`, () => this.stickers('head', box, t));
      this.stuckHead = { box, t };
    }

    const [from, to, top] = [box.x + 12, box.right - 12, box.y + over];
    const middle = isStacked ? (from + to) / 2 : top + high / 2;
    const drawn = { size: title, color: t.foreground, weight: this.heft, font: this.theme.headFont };
    const quietly = { size: facts, color: t.quiet };
    const pictured = (left, center) => {
      this.pictured(t, cover === 'block' || cover === 'card' ? t.chrome : t.background).folder(left, center - picture / 2, picture);
      this.sign('chevron-down', left + picture + 8, center, paint(t.quiet, 0.7), 12);
    };
    if (isStacked) {
      let at = top;
      if (isPictured) {
        pictured(middle - picture / 2, at + picture / 2 + 2);
        at += picture + 8;
      }
      this.name(name, middle, at + line / 2, { ...drawn, spacing, to: 'middle' }, t);
      this.say(said, middle, at + line + facts / 2 + 2, { ...quietly, to: 'middle' });
      if (hasChips) this.chips(from, to, at + block + 24, t, true);
    } else {
      const before = isPictured ? picture + 27 : 0;
      // As much room before the name as after it.
      const start = isMiddle ? Math.max(from, from + (to - from - before - words) / 2 - 12) : from;
      if (isPictured) pictured(start, middle);
      const at = start + before;
      if (isOneLine) {
        this.name(name, at, middle, { ...drawn, spacing }, t);
        this.say(said, at + nameWide + 10, middle + 1.5, quietly);
      } else {
        this.name(name, at, middle - block / 2 + line / 2, { ...drawn, spacing }, t);
        this.say(said, at, middle - block / 2 + line + facts / 2 + 2, quietly);
      }
      if (hasChips) this.chips(at + words + 12, to, middle, t);
    }
    if (hasBand) this.band(from, to, top + high + gap, t);
    return box.bottom + below;
  }

  /** The name in the head, with what the theme does to it. */
  name(text, x, y, how, t) {
    const effect = this.is('headEffect');
    const again = (far, color) => ROUND.forEach(([across, down]) => this.say(text, x + across * far, y + down * far, { ...how, color }));
    if (effect === 'gradient') {
      this.define(`<linearGradient id="name"><stop stop-color="${hex(t.foreground)}"/><stop offset="1" stop-color="${hex(toward(t.foreground, t.primary, 0.85))}"/></linearGradient>`);
      this.say(text, x, y, { ...how, fill: 'url(#name)' });
      return;
    }
    if (effect === 'shadow') this.say(text, x + 0.8, y + 2, { ...how, color: paint(BLACK, 0.4) });
    if (effect === 'glow') again(2, paint(t.primary, 0.2));
    if (effect === 'outline') {
      again(1, t.foreground);
      this.say(text, x, y, { ...how, color: t.background });
      return;
    }
    this.say(text, x, y, how);
  }

  /** What goes out over the top of the head: the part of it that is over that. */
  outOfHead() {
    if (!this.stuckHead || !this.is('stickers').some(({ on }) => on === 'breakout')) return;
    const { box, t } = this.stuckHead;
    // The files end a pixel inside of their sheet, whose line would be seen through it there.
    const over = `<rect x="${n(box.x)}" width="${n(box.right - box.x)}" height="${n(box.y + 1)}"/>`;
    this.clipped('over', over, () => this.stickers('breakout', box, t));
  }

  /** How large `name` is in a head so much `across`: as large as such a head has it, or as there is room for all of it. */
  titled(name, { title, picture }, across, heavy) {
    const least = HEADS.regular.title;
    if (title <= least) return title;
    const share = this.is('headAlign') !== 'center' ? 0.62 : this.headCover === 'scene' ? 0.58 : 0.8;
    const room = (across - (this.is('headPicture') ? picture + 40 : 24)) * share;
    return Math.max(least, title * Math.min(1, room / this.wide(name, title, heavy)));
  }

  /** The accent as it is at the top of a wash: as much of it as leaves readable what is written there. */
  get washed() {
    const { background, primary, foreground, quiet } = this.sheet;
    return paint(primary, Math.min(mostLight(background, primary, foreground, READS, 0.34), mostLight(background, primary, quiet, 3, 0.34)));
  }

  /** Whether there is a picture for the head where that has one behind it: a drawing for the head alone, or the scene. */
  get hasBanner() {
    return this.own.has('head') || (this.is('scene') !== 'none' && this.is('sceneStrength') > 0);
  }

  /** What is behind the head, over all of its `box`, of whose width its words take the share `reach`. */
  behindHead(cover, box, t, reach) {
    const [x, y, wide, high] = [box.x, box.y, box.right - box.x, box.bottom - box.y];
    if (cover === 'block') this.box(x, y, wide, high, { fill: t.ground });
    if (cover === 'card') {
      this.shadow(x, y, wide, high, this.rounding, t.foreground);
      this.box(x, y, wide, high, { round: this.rounding, fill: t.ground, of: 'Sheet' });
    }
    if (cover === 'scene' && this.hasBanner) {
      this.clipped('band', `<rect x="${n(x)}" y="${n(y)}" width="${n(wide)}" height="${n(high)}"/>`, () => {
        const own = this.own.get('head');
        if (!own) return this.scene(t, box, HEARTS[this.is('scene')] ?? 0.68, true);
        // As high as the head and kept at its end: what there is no room for is gone at its start.
        const across = (own.box[2] * high) / own.box[3];
        return this.add(this.backcloth('head', own, t, [box.right - across, y, across, high], box, reach));
      });
    }
    if (cover === 'wash' || (cover === 'scene' && !this.hasBanner)) {
      const { rgb, a } = this.washed;
      const stop = (at, share) => `<stop offset="${at}" stop-color="${hex(rgb)}" stop-opacity="${n(share, 1000)}"/>`;
      this.define(`<linearGradient id="wash" x2="0" y2="1">${stop(0, a)}${stop(1, 0)}</linearGradient>`);
      this.add(`<rect x="${n(x)}" y="${n(y)}" width="${n(wide)}" height="${n(high)}" fill="url(#wash)"/>`);
    }
  }

  /** The color of one of the kinds the head counts. */
  factTone(hue, full, t) {
    return hue === undefined ? t.folder : this.toned(fromHsl([hue / 360, full / 100, 0.54]), t);
  }

  /** As many chips as there is room for between `from` and `to`, and one for the others: at the end, or in the middle. */
  chips(from, to, middle, t, isMiddle = false) {
    const wide = (name, count) => 26 + this.wide(name, 12) + 6 + this.wide(String(count), 12) + 12;
    const [rest, high] = [40, 32];
    let shown = CHIPS;
    const all = (many) => FACTS.slice(0, many).reduce((sum, [name, count]) => sum + wide(name, count) + 6, rest);
    while (shown > 0 && all(shown) > to - from) shown -= 1;
    if (shown === 0) return;
    let x = isMiddle ? (from + to - all(shown)) / 2 : to - all(shown);
    const round = this.round('Controls', 'pill');
    const isOnPicture = this.headCover === 'scene' && this.hasBanner;
    const chip = (across) => {
      // Over a picture they have the ground of the files under them.
      if (isOnPicture) this.box(x, middle - high / 2, across, high, { round, fill: t.background });
      this.box(x, middle - high / 2, across, high, { round, fill: paint(t.hover.rgb, t.hover.a * 0.6), line: t.stroke });
    };
    for (const [name, count, hue, full] of FACTS.slice(0, shown)) {
      const across = wide(name, count);
      chip(across);
      this.box(x + 12, middle - 4, 8, 8, { round: 4, fill: this.factTone(hue, full, t) });
      this.say(name, x + 26, middle, { size: 12, color: t.quiet });
      this.say(String(count), x + across - 12, middle, { size: 12, color: paint(t.quiet, 0.75), to: 'end' });
      x += across + 6;
    }
    chip(rest);
    this.say(`+${FACTS.length - shown}`, x + rest / 2, middle, { size: 12, color: t.quiet, to: 'middle' });
  }

  /** The line under the head: how much there is of each kind. */
  band(from, to, y, t) {
    const all = FACTS.reduce((sum, [, count]) => sum + count, 0);
    const room = to - from - (FACTS.length - 1) * 2;
    let x = from;
    for (const [, count, hue, full] of FACTS) {
      const wide = (room * count) / all;
      this.box(x, y, wide, 2, { round: this.round('Controls', 'pill'), fill: paint(this.factTone(hue, full, t), 0.6) });
      x += wide + 2;
    }
  }

  // ----------------------------------------------------------------------------------------------------------------- Files

  list({ x, y, right, bottom }) {
    const t = this.sheet;
    const wide = right - x;
    const [dates, types] = [x + wide * 0.435, x + wide * 0.68];
    const heading = (text, at, to, color = t.quiet) => this.say(text, at, y + 16, { size: 12, color, weight: this.medium, to });
    heading('Name', x + 12, 'start', t.foreground);
    this.sign('chevron-up', x + 12 + this.wide('Name', 12, { weight: this.medium }) + 12, y + 16, t.foreground, 12);
    heading('Date modified', dates);
    heading('Type', types);
    heading('Size', right - 12, 'end');
    this.box(x, y + 31, wide, 1, { fill: t.border });

    const isCards = this.is('rows') === 'cards';
    const high = this.row(32) + (isCards ? 4 : 0);
    this.define(`<clipPath id="rows"><rect x="${n(x)}" y="${n(y + 32)}" width="${n(wide)}" height="${n(Math.max(0, bottom - y - 32))}"/></clipPath>`);
    this.add('<g clip-path="url(#rows)">');
    const air = isCards ? 2 : 1;
    // In a wide font the days are said without the time.
    const hasTimes = FILES.every(({ date }) => this.wide(date, 12.5) < types - dates - 10);
    FILES.forEach((file, nth) => {
      const top = y + 32 + nth * high + (isCards ? 2 : 0);
      if (top < bottom) this.file(hasTimes ? file : { ...file, date: file.date.slice(0, file.date.indexOf(' 2026') + 5) }, nth, { x: x + 6, y: top + air, wide: wide - 12, high: high - air * 2 }, [dates, types, right]);
    });
    this.add('</g>');
  }

  file({ kind, name, date, type, size, bar }, nth, { x, y, wide, high }, [dates, types, right]) {
    const isSelected = nth === SELECTED;
    const [rows, round] = [this.is('rows'), this.round('Rows', 6)];
    const isCard = rows === 'cards';
    const on = isCard ? this.carded : this.sheet;
    const t = isSelected ? this.onMark(on) : on;
    // What marks a card lies on the card.
    if (isCard) this.box(x, y, wide, high, { round, fill: on.card, line: isSelected ? undefined : on.stroke, of: 'Rows' });
    if (isSelected) this.mark(x, y, wide, high, t.selected, t, round);
    else if (!isCard && this.theme.stripes && nth % 2 === 1) this.box(x, y, wide, high, { round, fill: paint(t.hover.rgb, t.hover.a / 2) });
    // Whoever asks for ruled rows means these lines, also where the window has no others.
    if (rows === 'ruled') this.box(x, y + high, wide, 1, { fill: this.sheet.stroke.a > 0 ? this.sheet.stroke : paint(this.sheet.foreground, 0.09) });

    const middle = y + high / 2;
    if (kind === 'folder') this.pictured(t).folder(x + 6, middle - 9, 18);
    else this.pictured(t).page(x + 6, middle - 9, 18, { kind, name });
    const names = this.is('names');
    const isColored = names === 'kinds' || (names === 'folders' && kind === 'folder');
    const color = isColored ? readableOn(kindTone(kind, t, this.huesOn(t), this.is('tones')), isCard && !isSelected ? t.card : t.background, READS) : t.foreground;
    this.say(name, x + 33, middle, { color, room: dates - x - 42 });
    const numbers = { size: 12.5, color: t.quiet, font: this.theme.numberFont };
    this.say(date, dates, middle, numbers);
    this.say(type, types, middle, { size: 12.5, color: t.quiet, room: right - types - 78 });
    if (bar) this.box(right - 11 - 84 * bar, middle - 9, 84 * bar, 18, { round: this.round('Controls', 4), fill: paint(t.foreground, 0.07) });
    if (size) this.say(size, right - 16, middle, { ...numbers, to: 'end' });
  }

  // --------------------------------------------------------------------------------------------------------------- Toolbar

  /** How wide a button is, with its word or without. */
  buttonWide({ signs, word, more }) {
    if (signs) return signs.length * 24 + 6;
    return word ? 44 + this.wide(word, 14) + (more ? 22 : 0) : more ? 52 : 32;
  }

  /** The toolbar at its edge of the sheet, or between islands on the window, and the words at the foot. */
  toolbar(at, sheet, corners, foot) {
    const [shape, align, style] = ['barShape', 'barAlign', 'sheet'].map((key) => this.is(key));
    const isTop = this.is('bar') === 'top';
    const isApart = style === 'islands';
    const isInRows = this.isBarUnderAddress;
    const around = isApart ? this.window : this.sheet;
    const t = this.hasBar ? this.bar : shape === 'flat' && !isInRows ? around : this.sheet;
    const fill = this.hasBar ? t.ground : t.popover;
    const [hidden, isWorded] = [this.is('barHides'), this.is('barWords') === 'auto'];
    const after = (steps) =>
      BUTTONS.flatMap((group, nth) => {
        const there = group.filter(({ part, goes = Infinity }) => !hidden.includes(part) && steps < goes);
        return there.map(({ word, silent = Infinity, ...one }) => ({ ...one, group: nth, word: isWorded && steps < silent ? word : undefined }));
      });
    const between = (one, before) => (!before ? 0 : one.group === before.group ? 2 : 11);
    const across = (shown) => 14 + shown.reduce((sum, one, nth) => sum + between(one, shown[nth - 1]) + this.buttonWide(one), 0);
    // At the foot of a wide window the words there keep their room beside it.
    const dock = at.right - at.x;
    const room = dock - 13 - (isTop ? 0 : clamp(dock - 480, 0, 320));
    const ways = STEPS_BACK.map(after);
    const shown = ways.find((some) => across(some) <= room) ?? ways.at(-1);
    const wide = across(shown);
    const left = align === 'start' ? at.x + 8 : align === 'end' ? at.right - 8 - wide : (at.x + at.right - wide) / 2;
    const middle = at.y + at.high / 2;
    // In the rows under a title bar it is on what they are on.
    const isStrip = shape === 'strip' && !isInRows;
    const lined = (box, round) => {
      const edge = Math.min(round, (box.bottom - box.y) / 2);
      if (!this.frame('bar', box, t)) this.rule(box, [edge, edge, edge, edge], t.stroke, { of: 'Bar' });
    };
    if (isStrip && isApart && this.isGlass('bar')) {
      this.glassBox('dock', at.x, at.y, at.right - at.x, at.high, this.rounding, plainly(fill), 'Bar', 'toolbar');
    } else if (isStrip && isApart) {
      this.shadow(at.x, at.y, at.right - at.x, at.high, this.rounding, t.foreground);
      this.box(at.x, at.y, at.right - at.x, at.high, { round: this.rounding, fill, of: 'Bar' });
      lined({ x: at.x, y: at.y, right: at.right, bottom: at.y + at.high }, this.rounding);
    } else if (isStrip) {
      // It ends where the sheet does. On one of glass there is less of it, so that the glass is seen there too.
      this.clipped('strip', `<path d="${this.wayRound(sheet, corners, undefined, style === 'open' ? 0 : 1)}"/>`, () => {
        if (this.isGlass('sheet')) this.add('<g opacity="0.55">');
        this.box(at.x, at.y, at.right - at.x, at.high, { fill });
        if (this.isGlass('sheet')) this.add('</g>');
        this.box(at.x, isTop ? at.y + at.high - 1 : at.y, at.right - at.x, 1, { fill: t.stroke });
      });
    } else if (shape === 'floating' || (shape === 'flat' && this.hasBar)) {
      const round = Math.min(this.round('Bar', 10), 20);
      if (shape === 'floating') this.shadow(left, middle - 20, wide, 40, round, t.foreground);
      if (shape === 'floating' && this.isGlass('bar')) this.glassBox('dock', left, middle - 20, wide, 40, round, plainly(fill), 'Bar', 'toolbar');
      else this.box(left, middle - 20, wide, 40, { round, fill, of: 'Bar' });
      if (shape === 'floating' && !this.isGlass('bar')) lined({ x: left, y: middle - 20, right: left + wide, bottom: middle + 20 }, round);
    }

    let x = left + 7;
    shown.forEach((button, nth) => {
      const off = between(button, shown[nth - 1]);
      x += off;
      if (off > 2) this.box(x - 6, middle - 10, 1, 20, { fill: t.border });
      this.button(button, x, middle, t);
      x += this.buttonWide(button);
    });
    if (isTop) this.words(sheet, foot, around);
    else if (align === 'start') this.words({ ...at, x: left + wide }, foot, shape === 'strip' ? t : around);
    else if (align === 'end') this.words({ ...at, right: left }, foot, shape === 'strip' ? t : around);
    else this.words(at, foot, shape === 'strip' ? t : around, wide);
  }

  button(button, x, middle, t) {
    const { part, sign, signs, word, more } = button;
    const wide = this.buttonWide(button);
    if (signs) {
      this.box(x, middle - 14, wide, 28, { round: this.round('Bar', 6), fill: paint(t.foreground, 0.06) });
      this.box(x + 2, middle - 12, 26, 24, { round: this.round('Bar', 5), fill: paint(t.primary, 0.16) });
      signs.forEach((name, nth) => this.sign(name, x + 15 + nth * 24, middle, nth === 0 ? t.primary : t.quiet, 14));
      return;
    }
    this.sign(sign, x + (word || more ? 18 : 16), middle, ['edits', 'paste'].includes(part) ? t.quiet : t.foreground);
    if (word) this.say(word, x + 34, middle, { color: t.foreground });
    if (more) this.sign('chevron-down', x + wide - 14, middle, paint(t.foreground, 0.7), 12);
  }

  /**
   * What the foot of the files says in the colors `t`: what is there and selected at its start, and how fast it was there at its
   * end. Each has half of the room that is left beside what is so wide and `between` them, and says less where that is little.
   */
  words(at, middle, t, between = 0) {
    const side = (at.right - at.x - between) / 2 - 24;
    const [x, right] = [at.x + 16, at.right - 16];
    const quietly = { color: t.quiet, room: side };
    if (side >= 240) this.say('11 items \u00b7 1 selected item \u00b7 4.6 MB', x, middle, { size: 12, ...quietly });
    else if (side >= 56) {
      this.say('1 selected item', x, middle - 8, { size: 12, ...quietly });
      this.say('4.6 MB', x, middle + 8, { size: 11, ...quietly });
    }
    const time = 'shown in 96 ms';
    const timeWide = side >= 128 ? this.wide(time, 12) + 4 : 0;
    this.sign('zap', right - timeWide - 6, middle, t.quiet, 12);
    if (timeWide > 0) this.say(time, right, middle, { size: 12, color: t.quiet, to: 'end' });
  }

  // ------------------------------------------------------------------------------------------------------- Over everything

  film() {
    const film = this.is('film');
    const over = (id, much) => this.add(`<rect width="${WIDE}" height="${HIGH}" fill="url(#${id})" opacity="${much}"/>`);
    const edges = (much) => {
      const stops = STEPS.map((at) => `<stop offset="${n(0.438 + at * 0.562)}" stop-opacity="${n(at * at * (3 - 2 * at))}"/>`).join('');
      this.define(`<radialGradient id="edges" r=".707">${stops}</radialGradient>`);
      over('edges', much);
    };
    if (film === 'vignette') edges(this.dark ? 0.55 : 0.2);
    if (film === 'scan') {
      this.define(
        '<pattern id="scan" width="40" height="2.5" patternUnits="userSpaceOnUse"><rect width="40" height=".83"/><rect y=".83" width="40" height=".83" opacity=".35"/></pattern>',
      );
      over('scan', this.dark ? 0.2 : 0.055);
      edges(this.dark ? 0.32 : 0.08);
    }
    if (film === 'grain') {
      const tone = ['R', 'G', 'B'].map((part) => `<feFunc${part} type="discrete" tableValues="0 1"/>`).join('');
      this.define(
        `<filter id="grain" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="7"/>` +
          `<feColorMatrix values="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0"/><feComponentTransfer>${tone}<feFuncA type="table" tableValues="1 1 .8 .35 0 .35 .8 1 1"/></feComponentTransfer></filter>`,
      );
      this.add(`<rect width="${WIDE}" height="${HIGH}" filter="url(#grain)" opacity="${this.dark ? 0.09 : 0.07}"/>`);
    }
  }

  /** What is done to the picture of the whole window: what lies over it is added, and gives what changes the picture itself. */
  post() {
    const { crt, print, dither, bloom, grain, vignette } = this.is('postFx') ?? {};
    const all = `width="${WIDE}" height="${HIGH}"`;
    const inkOf = (tint, usual) => (tint ? (parse(tint) ?? this.inks(this.window)[tint]) : usual);
    const corners = (id, much, color) => {
      const stops = STEPS.map((at) => `<stop offset="${n(0.438 + at * 0.562)}" stop-color="${hex(color)}" stop-opacity="${n(at * at * (3 - 2 * at))}"/>`).join('');
      this.define(`<radialGradient id="${id}" r=".707">${stops}</radialGradient>`);
      if (much > 0) this.add(`<rect ${all} fill="url(#${id})" opacity="${n(much)}"/>`);
    };
    if (print) {
      const cell = 9 - 0.06 * print.frequency;
      const [ink, isRisograph] = [this.sheet.foreground, print.kind === 'risograph'];
      const dot = (color, off) => `<circle cx="${n(cell / 2 + off)}" cy="${n(cell / 2 + off)}" r="${n(cell * 0.3)}" fill="${hex(color)}"/>`;
      const off = print.offset ? 1.2 : 0;
      const dots = isRisograph ? dot(this.sheet.primary, 0) + dot(this.sheet.folder, off + 1) : dot(ink, 0) + (print.offset ? dot(this.sheet.primary, off) : '');
      this.define(`<pattern id="print" width="${n(cell)}" height="${n(cell)}" patternUnits="userSpaceOnUse" patternTransform="rotate(${print.angle})">${dots}</pattern>`);
      this.add(`<rect ${all} fill="url(#print)" opacity="${isRisograph ? 0.16 : 0.12}"/>`);
    }
    if (crt) {
      this.define('<pattern id="crt" width="40" height="3" patternUnits="userSpaceOnUse"><rect width="40" height="1.2"/></pattern>');
      this.define('<pattern id="crt-mask" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M.5 0v3" stroke="red"/><path d="M1.5 0v3" stroke="#0f0"/><path d="M2.5 0v3" stroke="blue"/></pattern>');
      if (crt.scanlines > 0) this.add(`<rect ${all} fill="url(#crt)" opacity="${n(crt.scanlines / 250)}"/>`);
      if (crt.mask > 0) this.add(`<rect ${all} fill="url(#crt-mask)" opacity="${n(crt.mask / 1000, 1000)}"/>`);
      corners('crt-corners', crt.curvature / 125, BLACK);
    }
    if (grain && grain.strength > 0) {
      const [r, g, b] = inkOf(grain.tint, this.dark ? WHITE : BLACK).map((part) => n(part / 255));
      this.define(
        `<filter id="post-grain" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 2.4 0 0 0 -.95"/></filter>`,
      );
      this.add(`<rect ${all} filter="url(#post-grain)" opacity="${n(grain.strength / 250)}"/>`);
    }
    if (vignette) corners('post-corners', (vignette.strength / 100) * (this.dark ? 0.9 : 0.55), inkOf(vignette.tint, BLACK));
    const glow = Math.max(bloom ? bloom.strength : 0, crt ? crt.bloom : 0) / 100;
    if (glow === 0 && !dither) return '';
    // What is brighter than it has to be is laid over the picture once more, blurred. Few colors come last.
    const from = bloom ? bloom.threshold / 100 : 0.7;
    const lit = ['R', 'G', 'B'].map((part) => `<feFunc${part} type="linear" slope="${n(1 / (1.05 - from))}" intercept="${n(-from / (1.05 - from))}"/>`).join('');
    const shine = `<feComponentTransfer in="SourceGraphic">${lit}</feComponentTransfer><feGaussianBlur stdDeviation="7"/><feComponentTransfer result="shine"><feFuncA type="linear" slope="${n(glow)}"/></feComponentTransfer><feBlend in="shine" in2="SourceGraphic" mode="screen"/>`;
    this.define(`<filter id="post" filterUnits="userSpaceOnUse" x="0" y="0" ${all} color-interpolation-filters="sRGB">${glow > 0 ? shine : ''}${dither ? strewn(dither) : ''}</filter>`);
    return ' filter="url(#post)"';
  }

  /** The line Windows draws round a window: its own, or one as plain as the theme's lines are. */
  get edge() {
    const { chrome, stroke } = this.window;
    const lines = this.is('lines');
    if (lines === 'none') return undefined;
    if (lines !== 'soft') return toward(chrome, stroke.rgb, stroke.a);
    return contrast(chrome, WHITE) > 3 ? paint(WHITE, 0.14) : paint(BLACK, 0.16);
  }

  svg() {
    this.behind();
    this.titleBar();
    this.rows();
    this.sidebar();
    this.files();
    this.stickers('top', { x: 0, y: 0, right: WIDE, bottom: HIGH }, this.sheet);
    this.film();
    const changed = this.post();
    const { name = 'A theme', font } = this.theme;
    const round = cornerOf(this.theme);
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${HIGH}" width="${WIDE}" height="${HIGH}" role="img" font-family="${this.family(font)}" font-weight="${this.weight}">` +
      `<title>${escaped(name)}, in the ${this.dark ? 'dark' : 'light'}</title>` +
      `<defs><clipPath id="window"><rect width="${WIDE}" height="${HIGH}" rx="${round}"/></clipPath>${this.defs.join('')}${this.pictures.defs}</defs>` +
      `<g clip-path="url(#window)">${changed ? `<g${changed}>` : ''}${this.drawn.join('')}${changed ? '</g>' : ''}</g>` +
      `<rect x=".5" y=".5" width="${WIDE - 1}" height="${HIGH - 1}" rx="${Math.max(0, round - 0.5)}" fill="none" ${this.painted('stroke', this.edge)}/></svg>`
    );
  }
}

/** How round the window is in the picture. Windows gives it the corners the sheet has, but none rounder than its own. */
export function cornerOf(theme) {
  const read = asGlintReads(theme);
  return Math.min(8, 8 * TIMES[chosen(read, 'cornerSheet') ?? chosen(read, 'corners')]);
}

/** `theme` as a picture of the window, in its dark colors or in its light ones. */
export const preview = (theme, { dark, art = {} }) => new Drawing(theme, dark, art).svg();
