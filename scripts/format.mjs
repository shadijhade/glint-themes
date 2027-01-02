// What a theme's file can say: every option, its values and what each does.
//
// This is the only place that is written down. The checks read it, and so do the schema (schema/theme.schema.json), the
// tables in OPTIONS.md and the words of the site. It follows Glint's own source, crates/glint-model/src/style.rs and what is
// in style/ beside it; `GLINT_SOURCE=<a checkout of Glint> npm test` compares the two.

import { FILLS, MOST_STOPS, OF_ONE_MODE, PAPERS, fillText, hex, parse, parseFill } from './colors.mjs';

/** The version of the format this repository knows. */
export const VERSION = 1;

const KB = 1024;

/** What a file, and each part of it, may have at the most. Glint cuts what is longer, and doesn't read what is larger. */
export const LIMITS = {
  bytes: 1024 * KB,
  name: 40,
  author: 40,
  about: 160,
  font: 64,
  tags: 5,
  tag: 16,
  words: 40,
  emoji: 12,
  stickers: 64,
  drawings: 192,
  drawing: 64 * KB,
  drawingName: 40,
  /** The drawings that a sticker shows one after another, after its first. */
  frames: 8,
  /** What an ending can be long that files have a drawing by. */
  ending: 16,
  /** The kinds of specks that fall, rise or drift, and the colors that each of them has. */
  emitters: 8,
  inks: 4,
  /** The times of day a theme is another at. There are two at the least. */
  stops: 6,
  /** The steps that a picture behind the window is worked out in, and how many different numbers and colors are in them. */
  ops: 32,
  opNumbers: 32,
  /** The list of all themes. */
  list: 4 * KB * KB,
};
/** With more bytes of drawings than this a theme is in the list of all without them: everyone loads that, and its own file has them. */
export const MUCH = 64 * KB;

const HEX = '#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})';
const ANGLE = '(?:[0-9]|[1-9][0-9]|[12][0-9]{2}|3[0-5][0-9])';
const PERCENT = '(?:[0-9]|[1-9][0-9]|100)%';
const STOPS = `${HEX}(?: ${PERCENT})?(?:, ${HEX}(?: ${PERCENT})?){1,${MOST_STOPS - 1}}`;
const BY = '[+-](?:[0-9]|[1-4][0-9]|50)';
const POINT = `${HEX}(?: ${BY} ${BY})?`;
const meshOf = (sides, points) => `mesh\\((?:${sides})(?: (?:srgb|oklch))?: ${POINT}(?:, ${POINT}){${points - 1}}\\)`;
/** How colors are written, for a regular expression: one, one that goes to another, and a blend of more or that goes another way. */
export const WRITTEN = {
  color: HEX,
  two: `${HEX} to ${HEX}(?: at ${ANGLE})?`,
  blend: [
    `(?:srgb|oklab|oklch)\\(${STOPS}\\)(?: at ${ANGLE})?`,
    `radial\\(${STOPS}(?: at ${PERCENT} ${PERCENT})?(?: ellipse)?(?: in (?:oklab|oklch))?\\)`,
    `conic\\(${STOPS}(?: at ${PERCENT} ${PERCENT})?(?: from ${ANGLE})?(?: in (?:oklab|oklch))?\\)`,
    meshOf('2x2', 4),
    meshOf('2x3|3x2', 6),
    meshOf('3x3', 9),
  ].join('|'),
};

const text = (key, title, about, longest) => ({ key, type: 'text', title, about, longest });
const color = (key, title, about) => ({ key, type: FILLS.includes(key) ? 'fill' : 'color', title, about });
const percent = (key, title, about, usual) => ({ key, type: 'percent', title, about, usual });
const number = (key, title, about, usual, least, most) => ({ key, type: 'number', title, about, usual, least, most });
const onOff = (key, title, about, usual) => ({ key, type: 'switch', title, about, usual });
const motif = (key, title, about) => ({ key, type: 'motif', title, about });
/** Options that stand together in { and }, each of the `options` once. Its `name` is what that is called in a sentence. */
const group = (key, title, about, name, options) => ({ key, type: 'group', title, about, name, options });
/** A list of such, `most` of them at the most. Each needs what is in `needs`. */
const records = (key, title, about, name, most, needs, options) => ({ key, type: 'records', title, about, name, most, needs, options });
/** Two whole numbers in [ and ]. Each `end` is `[what it is, its least, its most]`. */
const pair = (key, title, about, usual, ends) => ({ key, type: 'pair', title, about, usual, ends });
/** Values as `[as it is written, as Glint's Settings call it, what it does]`. */
const valuesOf = (values) => values.map(([value, name, does]) => ({ value, name, does }));
/** One of a few. Without a `usual` one, Glint takes it from elsewhere where a theme says nothing. */
const choice = (key, title, about, usual, values) => ({ key, type: 'choice', title, about, usual, values: valuesOf(values) });
/** Any of a few. */
const list = (key, title, about, values) => ({ ...choice(key, title, about, [], values), type: 'list' });

const CORNERS = [
  ['square', 'Square', 'not round at all'],
  ['slight', 'Slight', 'half as round as usual'],
  ['soft', 'Soft', 'as Glint has them'],
  ['round', 'Round', 'rounder'],
  ['full', 'Very round', 'twice as round as usual'],
];
const PATTERNS = [
  ['none', 'None', 'nothing'],
  ['dots', 'Dots', 'rows of dots'],
  ['grid', 'Grid', 'squared paper'],
  ['lines', 'Scan lines', 'fine lines across, as an old screen has them'],
  ['hatch', 'Hatching', 'fine slanted lines'],
  ['crosses', 'Crosses', 'small crosses, far apart'],
  ['checks', 'Checks', 'a chessboard'],
  ['waves', 'Waves', 'waves, as they are drawn in Japan'],
  ['honeycomb', 'Honeycomb', 'cells with six sides'],
  ['hills', 'Map of hills', 'the lines of a map of hills'],
  ['stars', 'Stars', 'the night sky'],
  ['leaves', 'Leaves', 'leaves'],
  ['confetti', 'Confetti', "bits of paper in the theme's colors"],
  ['own', 'Your own', 'the tile called "pattern" in "drawings"'],
];
const SCENES = [
  ['none', 'None', 'nothing'],
  ['peaks', 'Mountains', 'ranges of mountains, one behind the other'],
  ['dunes', 'Dunes', 'a desert under a low sun'],
  ['forest', 'Forest', 'pines in the fog'],
  ['meadow', 'Meadow', 'grass, flowers and fireflies'],
  ['sea', 'Sea', 'waves and a lighthouse'],
  ['reef', 'Reef', 'fish and corals'],
  ['clouds', 'Clouds', 'round clouds'],
  ['blossom', 'Blossom', 'a branch in flower'],
  ['city', 'City', 'a town by night'],
  ['rooftops', 'Rooftops', 'a cat on the roofs'],
  ['planets', 'Planets', 'planets and their paths'],
  ['sunset', 'Retro sunset', 'a sun going down over a grid'],
  ['rays', 'Rays', 'rays from a corner'],
  ['shapes', 'Shapes', 'circles, arcs and zigzags'],
  ['ribbons', 'Ribbons', 'bands that flow'],
  ['circuit', 'Circuit board', 'the paths of a circuit board'],
  ['own', 'Your own', 'the drawing called "scene" in "drawings"'],
];
const WEATHERS = [
  ['none', 'None', 'nothing'],
  ['snow', 'Snow', 'snow'],
  ['rain', 'Rain', 'rain'],
  ['petals', 'Petals', 'petals in the wind'],
  ['leaves', 'Falling leaves', 'leaves in the wind'],
  ['fireflies', 'Fireflies', 'fireflies'],
  ['bubbles', 'Bubbles', 'bubbles that rise'],
  ['embers', 'Embers', 'sparks of a fire'],
  ['stars', 'Twinkling stars', 'stars that twinkle'],
  ['code', 'Falling code', 'letters that fall, as on an old terminal'],
];

/**
 * The blend of a color, beside the color itself. Glint could go from one color to another from the first, and learned the other
 * ways later. So a theme says such a blend twice: as near to it as an older Glint can draw it, and as it is.
 */
const blend = (key, title) => ({
  key: `${key}Fill`,
  type: 'blend',
  of: key,
  // What was one color only is written so where it goes to a second one, too.
  canBeTwo: PAPERS.includes(key),
  title: `${title}, as a blend`,
  about: `What \`${key}\` is where that is [a blend](#blends) of more colors, or one that goes another way. It comes before \`${key}\`, which is for a Glint from before 1.3.`,
});
/** A color that can be a blend, and that blend. */
const blended = (key, title, about) => [color(key, title, about), blend(key, title)];

/** What code is written in, and what changed between two texts. */
export const SYNTAX = [
  color('keyword', 'Words of the language', 'The words of a language: `fn`, `if`, `return`.'),
  color('string', 'Texts', 'Texts between quotes.'),
  color('number', 'Numbers', 'Numbers.'),
  color('function', 'Functions', 'The names of functions.'),
  color('typeName', 'Types', 'The names of types.'),
  color('comment', 'Comments', 'Comments. They can be quieter than the rest.'),
  color('operator', 'Signs', 'Signs between values: `+`, `=>`, `::`.'),
  color('tag', 'Tags', 'The tags of a markup, such as those of a web page.'),
  color('attr', 'Attributes', 'What a tag is given, and the keys of an object.'),
  color('macroName', 'Macros', 'The names of macros.'),
  color('diffAdd', 'Lines added', 'Lines that one of two texts has more.'),
  color('diffMod', 'Lines changed', 'Lines that are in both and differ.'),
  color('diffDel', 'Lines taken away', 'Lines that one of two texts has no more.'),
];
const TREEMAPS = [
  ['kinds', 'Each kind its own', 'each kind of file its own color'],
  ['harmonic', 'In harmony with the accent', 'colors evenly round the wheel from the highlight color'],
  ['monochrome', 'Shades of the accent', 'shades of the highlight color, the strongest for what takes up the most'],
  ['neon', 'Neon', 'as strong as a screen has them'],
  ['pastel', 'Pastel', 'light and soft'],
  ['thermal', 'By heat', 'from red for what takes up the most to blue for what takes up the least'],
];

/** What a mode has of its own: its colors, and what is behind its window. What isn't there is Glint's, or comes from what is. */
export const PALETTE = [
  ...blended('window', 'Window', 'The window itself: the title bar and the sidebar. It can be dark round light files, or the other way round.'),
  ...blended('title', 'Title bar', "The title bar, where it isn't to be as the window is."),
  ...blended('sidebar', 'Sidebar', "The sidebar, where it isn't to be as the window is."),
  ...blended('sheet', 'File list', 'What the files lie on.'),
  ...blended('head', 'Header', 'What is behind the head over the files. Without it, nothing, or what headCover says. Where a drawing is behind the head, the folder\'s own tab has this color.'),
  ...blended('toolbar', 'Toolbar', "The toolbar, where it isn't to be as menus are."),
  ...blended('preview', 'Preview pane', "The preview pane, where it isn't to be as the file list is."),
  ...blended('panel', 'Menus', 'What floats: menus, dialogs and the toolbar.'),
  ...blended('card', 'Cards', 'What rows, tiles and prints lie on where they are cards, and the boards of shelves. Without it, the same as menus.'),
  color('text', 'Text', 'Names, and everything else that is read.'),
  color('quiet', 'Second text', 'Text that stands back: dates, sizes and hints.'),
  ...blended('accent', 'Highlight', 'What is selected or on, and what else is to be noticed.'),
  ...blended('selection', 'Selected items', "What marks what is selected, where the highlight color isn't to."),
  ...blended('line', 'Lines', 'The lines between the parts of the window.'),
  color('driveBar', 'Drive bars', 'The bars that show how full each drive is. One that is nearly full stays red. Without it, gray in the sidebar and the highlight color in This PC.'),
  color('folder', 'Folders', 'The pictures of folders that have no color of their own.'),
  color('red', 'Red', 'Pictures, and what is wrong.'),
  color('orange', 'Orange', 'Music and archives.'),
  color('yellow', 'Yellow', 'Shortcuts and keys.'),
  color('green', 'Green', 'Spreadsheets, downloads, and what went well.'),
  color('teal', 'Teal', "Programs' own files."),
  color('blue', 'Blue', 'Documents.'),
  color('purple', 'Purple', 'Videos and code.'),
  color('pink', 'Pink', 'The gallery.'),
  ...blended('glow', 'Light', 'The light behind the window, where glowFrom is "own". Without it, the highlight color.'),
  color('patternColor', 'Color of the pattern', 'What the pattern is drawn in. Without it, the text color.'),
  color('weatherColor', 'Color of the weather', 'What the weather is drawn in, and two lighter ones beside it. Without it, colors from the theme.'),
  choice('scene', 'Scene in this mode', 'The scene in this mode alone: a meadow by day can be a town by night.', undefined, SCENES),
  choice('pattern', 'Pattern in this mode', 'The pattern in this mode alone.', undefined, PATTERNS),
  choice('weather', 'Weather in this mode', 'The weather in this mode alone.', undefined, WEATHERS),
  group('syntax', 'Colors of code', 'What code is written in, in the preview and in the editor. What it has none for is the nearest of the colors above, from `red` to `pink`, and all of it is made as strong as it takes to read it.', 'the colors of code', SYNTAX),
  choice('treemap', 'Colors of the disk map', 'What the map of a disk tells kinds of files apart by. Without it, each kind has its own.', undefined, TREEMAPS),
];

const MARKS = [
  ['fill', 'Fill', 'one even fill'],
  ['solid', 'Full color', 'the whole color, with what is written on it in one that reads there'],
  ['outline', 'Outlined', 'an outline'],
  ['line', 'Line at the edge', 'a line at the edge'],
  ['brackets', 'Corner ticks', 'ticks at its corners, as in the viewfinder of a camera'],
  ['glow', 'Glow', 'a soft light under it'],
  ['frame', 'Your own frame', 'the frame called "frame-selected" in "drawings"'],
];

/** What can be cut, drawn as a line or worked out has a default only for all of it: what a part says for itself has none. */
const SHAPES_OF_CORNERS = [
  ['round', 'Round', 'round'],
  ['squircle', 'Squircle', 'round, and flatter toward the sides'],
  ['chamfer', 'Cut off', 'cut off straight'],
  ['notch', 'Scooped', 'scooped out, as an old ticket is'],
  ['step', 'Stepped', 'in two steps, as in large pixels'],
];

const share = (key, title, about, usual = 50) => percent(key, title, about, usual);

/** What glass is made of. What it doesn't say is as its `glassKind` has it. */
export const MATERIAL = [
  number('blur', 'Blur', 'How blurred what is behind it is, in pixels.', undefined, 0, 48),
  number('refraction', 'Bent edge', 'How many pixels its edge bends what is behind it. Less than 0 is the other way.', undefined, -40, 40),
  number('bevelDepth', 'Width of the cut', 'How many pixels wide the cut of its edge is.', undefined, 0, 48),
  choice('bevelProfile', 'Cut of the edge', 'What its edge is cut as.', undefined, [
    ['quarterCircle', 'Round', 'a quarter of a circle'],
    ['squircle', 'Squircle', 'a curve that begins sooner and turns later'],
    ['chamferFlat', 'Cut flat', 'cut off straight, with a flat face'],
    ['doubleRidge', 'Two ridges', 'two ridges, one inside the other'],
    ['concaveLens', 'Hollow', 'hollow, as a lens that makes things small'],
  ]),
  number('dispersion', 'Colors at the edge', 'How far its edge takes light apart into its colors, in hundredths.', undefined, 0, 45),
  number('saturation', 'Strength of the colors', 'How strong the colors behind it are. 100 is as they are.', undefined, 0, 300),
  number('rimIntensity', 'Light on the rim', "How bright the light on its rim is. 100 is Glint's own.", undefined, 0, 200),
  number('rimWidth', 'Width of that light', 'How wide that light is, in tenths of a pixel.', undefined, 5, 60),
  number('causticShadow', 'Light in the shadow', 'How much of the light it gathers falls into its shadow, of 100.', undefined, 0, 100),
  choice('finish', 'Surface', 'What its surface is.', undefined, [
    ['smooth', 'Smooth', 'clear, as glass is'],
    ['frostedCrystal', 'Frosted', 'frosted, with a very fine grain'],
    ['brushedMetal', 'Brushed metal', 'metal that is brushed one way'],
    ['paperFiber', 'Paper', 'the fibers of paper'],
    ['linen', 'Linen', 'the weave of cloth'],
    ['iridescent', 'Iridescent', 'colors that go with the angle, as oil on water'],
  ]),
  choice('lightMode', 'Where its light is from', 'Where the light on it comes from.', undefined, [
    ['fixed', 'From one side', 'always from the same side'],
    ['pointer', 'From the pointer', 'from the pointer, while the window is in front'],
  ]),
];
const madeOf = (key, title, whose) => group(key, title, `What the glass of ${whose} is made of. What it doesn't say is as \`material\` has it.`, 'what the glass is made of', MATERIAL);
/** The parts of the window whose glass can be of something else. */
export const MATERIALS = [
  madeOf('sheet', 'File list', 'the sheet under the files'),
  madeOf('sidebar', 'Sidebar', 'the sidebar'),
  madeOf('toolbar', 'Toolbar', 'the toolbar'),
  madeOf('floating', 'Menus', 'what floats: menus and dialogs'),
  madeOf('cards', 'Cards', 'rows and tiles that are cards'),
  madeOf('fields', 'Fields', 'the address and the other fields'),
  madeOf('head', 'Header', 'the head over the files'),
];

/** The pictures behind the window that Glint can work out itself. */
export const PRESETS = valuesOf([
  ['aurora', 'Northern lights', 'northern lights'],
  ['fluidMesh', 'Flowing colors', 'colors that flow into each other'],
  ['caustics', 'Light in water', 'the light on the ground of a pool'],
  ['nebula', 'Nebula', 'clouds among the stars'],
  ['synthGrid', 'Grid to the horizon', 'a grid that goes to the horizon'],
  ['isolines', 'Contour lines', 'the lines of a map of hills'],
  ['silkWaves', 'Silk', 'folds of silk'],
]);
/** What a picture behind the window says beside which it is. */
export const BACKDROP = [
  { key: 'kind', type: 'preset', title: 'Which', about: 'Which picture it is: one of those, or `custom` for the one that `ops` works out.', values: PRESETS },
  share('strength', 'Strength', 'How plain it is.'),
  share('speed', 'Speed', 'How fast it moves. 0 is a still picture, 50 is as it comes.'),
  share('scale', 'Size', 'How large what is in it is. 50 is as it comes.'),
  { key: 'ops', type: 'ops', title: 'Steps', about: `The steps that work it out, where \`kind\` is \`custom\`: [${LIMITS.ops} at the most](#a-picture-of-your-own).` },
];
/** What a step can do: what it is called, how many values it takes, and what it makes of them. */
export const STEPS = [
  ['set', 1, 'It puts it there as it is'],
  ['add', 2, 'The sum of two'],
  ['sub', 2, 'The first less the second'],
  ['mul', 2, 'The product of two'],
  ['div', 2, 'The first divided by the second'],
  ['pow', 2, 'The first, without its sign, to the power of the second'],
  ['abs', 1, 'It without its sign'],
  ['fract', 1, 'What is after its point'],
  ['min', 2, 'The lesser of two'],
  ['max', 2, 'The greater of two'],
  ['sin', 1, 'Its sine'],
  ['sinCos', 1, 'The sine and the cosine of its first number, and those of its second'],
  ['length', 1, 'How long it is'],
  ['dot', 2, 'The sum of the products of two, number by number'],
  ['rotate', 2, 'The point turned round the middle by the second, in radians'],
  ['polar', 1, 'How far the point is from the middle, and where round it, from 0 to 1'],
  ['fold', 2, 'The point folded into one of so many slices, as in a kaleidoscope'],
  ['smoothstep', 3, 'From 0 where the third is at the first, smoothly to 1 where it is at the second'],
  ['mix', 3, 'From the first to the second, as far as the third says'],
  ['noise', 2, 'Soft noise at the point, as fine as the second says: 0 to 1'],
  ['worley', 2, 'How far the point is from the nearest of some that are strewn about, as fine as the second says'],
  ['fbm', 3, 'Noise of several sizes at once, as fine as the second says, of one to five sizes'],
  ['warp', 2, 'The point moved by noise, as far as the second says'],
  ['circle', 3, 'How far the point is outside a circle round the second, as large as the third. Inside it is less than 0'],
  ['box', 3, 'How far it is outside a box round the second, half as wide and high as the third'],
  ['ring', 3, 'How far it is from a ring round the second, with the third as its radius and half its width'],
  ['line', 3, 'How far it is from the line between the two points of the second, less the third'],
  ['palette', 3, 'A color for the first number: the second is where on the wheel it begins, and the third how often it goes round'],
  ['step', 2, '1 where the second is at least the first, and else 0'],
  ['clamp', 3, 'The first kept between the second and the third'],
  ['pick', 2, 'One number of the first, the one that the second counts to from 0'],
  ['vec', 3, 'The first numbers of the three as one value'],
].map(([name, takes, does]) => ({ name, takes, does }));
/** How many values each of them takes, by its name. */
export const OPS = Object.fromEntries(STEPS.map(({ name, takes }) => [name, takes]));
/** What a value of a step can be by its name, beside a register, a color and numbers. */
export const GIVEN = ['uv', 'p', 'time', 'scroll', 'pointer', '@window', '@accent', '@second', '@glow', '@folder'];
/** The registers that a step puts its result in, and the largest number in one. */
export const REGISTERS = 8;
export const FAR_NUMBER = 10000;

const inked = (key, title, about) => ({ key, type: 'ink', title, about, get values() { return ROLES; } });
/** Each of these is there with its own numbers, or as it comes where a theme writes `true`. */
const effect = (key, title, about, name, options) => ({ ...group(key, title, about, name, options), canBeTrue: true });
/** What is done to the picture of the whole window. */
export const POST = [
  effect('crt', 'Old screen', 'The glass of an old screen.', 'an old screen', [
    share('scanlines', 'Lines', 'How plain the lines across it are.'),
    share('mask', 'Dots', 'How plain the three colors of each of its dots are.', 30),
    share('curvature', 'Bent', 'How dark its corners are, and how far they are bent back.', 0),
    share('bloom', 'Light', 'How much light there is round what is bright.', 20),
  ]),
  effect('print', 'Print', 'The window as something printed.', 'a print', [
    choice('kind', 'Made of', 'What it is made of.', 'halftone', [
      ['halftone', 'Newspaper dots', 'dots that are larger where it is darker'],
      ['risograph', 'Two inks', "two inks that don't quite lie on each other"],
    ]),
    number('angle', 'Angle', 'The way its rows of dots go, in degrees.', 45, 0, 179),
    share('frequency', 'Fineness', 'How fine its dots are.'),
    onOff('offset', 'Shifted', 'Whether one ink lies a pixel beside the other.', false),
  ]),
  effect('dither', 'Few colors', 'The window in a few colors, as early screens had it.', 'the few colors', [
    choice('kind', 'Pattern', 'How the colors are strewn that stand for the others.', 'bayer4', [
      ['bayer4', 'Coarse pattern', 'in a pattern of four by four'],
      ['bayer8', 'Fine pattern', 'in one of eight by eight'],
      ['bluenoise', 'Without a pattern', 'as evenly as sand'],
    ]),
    number('levels', 'Shades', 'How many shades there are of each of red, green and blue.', 2, 2, 8),
  ]),
  effect('bloom', 'Glow', 'Light round what is bright.', 'that light', [
    share('strength', 'Strength', 'How much of it there is.', 40),
    share('threshold', 'From', 'How bright something has to be to have it.', 70),
  ]),
  effect('grain', 'Grain', 'The grain of film, in place of the one of `film`.', 'the grain', [
    share('strength', 'Strength', 'How much of it there is.'),
    inked('tint', 'Color', 'What color it has. Without it, what suits the window.'),
  ]),
  effect('vignette', 'Darker corners', 'Darker corners, in place of those of `film`.', 'the darker corners', [
    share('strength', 'Strength', 'How dark they are.'),
    inked('tint', 'Color', 'What color they have. Without it, black.'),
  ]),
];

const MODES = [
  ['both', 'Light and dark', 'in both'],
  ['dark', 'Only in the dark', 'in the dark alone'],
  ['light', 'Only in the light', 'in the light alone'],
];

/** Specks that need no drawing. */
export const SPECKS = valuesOf([
  ['disk', 'Dots', 'a dot'],
  ['ring', 'Rings', 'a ring'],
  ['streak', 'Streaks', 'a short line along its way'],
  ['spark', 'Sparks', 'a star of four rays'],
]);

/** What moves behind everything has the place, in a file and here, that a sticker has. */
const LAYERS = [
  ['window', 'Behind', 'behind everything'],
  ['files', 'Under the files', 'on the sheet, under the files; at its top it ends where they do, also with a preview beside them'],
  ['head', 'Folder header', 'on the head over the files, behind its words'],
  ['breakout', 'Out of the header', 'on the head too, and out over its top where it is higher than that: over the tabs and the title bar, and over the words there'],
  ['sidebar', 'Sidebar', 'on the sidebar, behind its words, also where that is a card'],
  ['top', 'On top', 'over everything; the pointer goes through it'],
];

/** What says how one kind of specks looks and goes. Only what they are has to be there. */
export const EMITTER = [
  { key: 'draw', type: 'mote', title: 'What they are', about: 'What each of them is: `disk`, `ring`, `streak`, `spark`, or [a sign, an emoji, words or a drawing](#signs-emoji-words-and-drawings). Of words, each speck is one of the letters.', values: SPECKS },
  choice('on', 'Layer', 'How far to the front they are.', 'window', LAYERS),
  choice('from', 'From', 'Where they come from.', 'top', [
    ['top', 'From the top', 'the top'],
    ['bottom', 'From the bottom', 'the foot'],
    ['start', 'From the left', 'the left side'],
    ['end', 'From the right', 'the right side'],
    ['anywhere', 'Everywhere', 'anywhere'],
    ['header', 'From the header', 'the foot of the head over the files'],
    ['corners', 'From the corners', 'the four corners'],
  ]),
  share('amount', 'How many', 'How many there are. 100 is 300 of them; all kinds together have 900 at the most.'),
  pair('size', 'Size', 'How many pixels the smallest and the largest is high.', [2, 6], [['the smallest', 1, 400], ['the largest', 1, 400]]),
  number('planes', 'Distances', 'How many distances from the eye they are at. Those farther away are smaller, slower and paler.', 2, 1, 4),
  pair('velocity', 'Way', 'How many pixels they go in a second, across and down.', [0, 40], [['across', -2000, 2000], ['down', -2000, 2000]]),
  share('spread', 'Differences', 'How much each of them differs from the rest in where it goes and how fast.', 30),
  pair('sway', 'Sway', 'How many pixels they sway to either side, and how quickly, from 0 to 100.', [0, 50], [['how far', 0, 400], ['how quickly', 0, 100]]),
  onOff('tumble', 'Turn over', 'Whether each turns over as it goes, as a leaf does.', false),
  number('spin', 'Spin', 'How many degrees they turn in a second, round the clock.', 0, -720, 720),
  choice('life', 'Come and go', 'How each of them comes and goes on its way.', 'endless', [
    ['endless', 'Always there', 'it is there all the way'],
    ['fadeOut', 'Fades away', 'it is paler the farther it has come'],
    ['twinkle', 'Twinkles', 'it is there and gone again, quickly, as a star'],
    ['pulse', 'Pulses', 'it comes and goes slowly, as a firefly'],
    ['emberRise', 'Burns out', 'it is bright at first, then smaller and paler, as a spark of a fire'],
  ]),
  onOff('halo', 'Halo', 'Whether each has a soft light round it.', false),
  { key: 'colors', type: 'inks', title: 'Colors', about: `What colors they have, ${LIMITS.inks} at the most, each a name from [the colors by what they are for](#colors-by-what-they-are-for) or a color. Without it, what suits the window.`, get values() { return ROLES; } },
  choice('mode', 'Mode', 'The mode they are there in.', 'both', MODES),
];

/** What stands under "style". */
export const STYLE = [
  {
    key: 'light',
    type: 'palette',
    title: 'Colors in the light',
    about: 'The colors Glint has in its light mode. Name as many as you like: the others follow from them.',
  },
  {
    key: 'dark',
    type: 'palette',
    title: 'Colors in the dark',
    about: 'The colors Glint has in its dark mode. Name as many as you like: the others follow from them.',
  },
  choice('accentFrom', 'Highlight color from', 'Whose highlight color it is: `accent` of the theme, or the accent color that somebody has chosen in Windows.', 'own', [
    ['own', 'The theme', "the theme's own"],
    ['windows', 'Windows', 'the accent color chosen in Windows'],
  ]),
  choice('corners', 'Corners', 'How round corners are.', 'soft', CORNERS),
  ...[
    ['cornerRows', 'Corners of rows', 'what is selected is, in the list and in the grid'],
    ['cornerTabs', 'Corners of tabs', 'tabs are'],
    ['cornerControls', 'Corners of buttons', 'buttons and fields are'],
    ['cornerPanels', 'Corners of menus', 'menus, dialogs and cards are'],
    ['cornerSheet', 'Corners of the file list', 'the sheet under the files is'],
    ['cornerBar', 'Corners of the toolbar', 'the toolbar is'],
  ].map(([key, title, whose]) => choice(key, title, `How round ${whose}. Without it, the same as corners.`, undefined, CORNERS)),
  choice('density', 'Row height', 'How much air there is in the rows of files, tabs and places.', 'regular', [
    ['compact', 'Compact', 'lower rows, so more of them fit'],
    ['regular', 'Regular', 'as Glint has them'],
    ['roomy', 'Roomy', 'higher rows, with more air'],
  ]),
  choice('glowFrom', 'Color of the light', 'What the light behind the window takes its color from.', 'place', [
    ['place', 'The folder', 'Pictures, Music and the other places each have a color'],
    ['accent', 'The accent color', 'the highlight color, everywhere'],
    ['own', 'My own', 'the color called glow, in "dark" and in "light"'],
  ]),
  choice('glowShape', 'Where the light is from', 'Where the light behind the window comes from.', 'corner', [
    ['corner', 'From the sidebar', 'the corner over the sidebar, thinner along the top'],
    ['lamp', 'From above', 'the middle of the top edge'],
    ['horizon', 'From below', 'the foot of the window'],
    ['corners', 'From two corners', 'two corners that face each other, each with its own color'],
    ['whole', 'All over', 'everywhere, from one color to the other'],
  ]),
  percent('glowStrength', 'Strength of the light', 'How strong the light behind the window is. 0 is no light, 50 is what Glint has.', 50),
  percent(
    'seeThrough',
    'Seen through the file list',
    'How much of what is behind the window is seen through the file list. 0 is nothing, 50 is what Glint has.',
    50,
  ),
  percent(
    'desktop',
    'Seen of the desktop',
    'How much of the desktop\'s color is seen through the color called window, with "backdrop": "mica". 0 is nothing, 100 is Mica as the title bars of Windows 11 have it. The parts with a color of their own cover it.',
    18,
  ),
  choice('pattern', 'Pattern', 'What is drawn on the window, under everything else.', 'none', PATTERNS),
  percent('patternStrength', 'Strength of the pattern', 'How plain the pattern is. 0 is nothing, 50 is what Glint has.', 50),
  choice('scene', 'Scene', "A scene drawn behind everything, in the theme's own colors.", 'none', SCENES),
  percent('sceneStrength', 'Strength of the scene', 'How plain the scene is. 0 is nothing, 70 is what Glint has.', 70),
  choice('weather', 'Weather', 'What moves behind the parts of the window, while the window is in front.', 'none', WEATHERS),
  percent('weatherStrength', 'Strength of the weather', 'How much of the weather there is. 0 is nothing, 50 is what Glint has.', 50),
  choice('film', 'Film', 'What lies over the whole window.', 'none', [
    ['none', 'None', 'nothing'],
    ['scan', 'Old screen', 'the lines of an old screen'],
    ['grain', 'Grain', 'the grain of paper and film'],
    ['vignette', 'Dark edges', 'darker toward the edges'],
  ]),
  choice('lines', 'Lines', 'How plain the lines between the parts of the window are.', 'soft', [
    ['none', 'None', 'no lines'],
    ['soft', 'Soft', 'as Glint has them'],
    ['clear', 'Distinct', 'plain to see'],
    ['bold', 'Strong', 'in the text color'],
  ]),
  choice('depth', 'Shadows', 'How far what floats stands off the window.', 'soft', [
    ['none', 'No shadows', 'no shadows'],
    ['soft', 'Soft', 'as Glint has them'],
    ['deep', 'Deep', 'wide shadows'],
    ['hard', 'Hard', 'shadows with an edge, as a print has that is stuck on'],
  ]),
  choice(
    'glass',
    'Made of glass',
    'What of the window is of glass, which shows what is behind it, blurred and bent at its edges. There has to be something to see: a scene, a pattern, a light or a window in two colors.',
    'none',
    [
      ['none', 'None', 'nothing'],
      ['floats', 'Menus and the toolbar', 'what floats: menus, dialogs, and a toolbar that is "floating"'],
      ['panels', 'The panels too', 'the address as well, and the sidebar and the preview where the sheet is "islands"'],
      ['all', "The files' sheet too", 'the sheet under the files as well'],
    ],
  ),
  choice('glassKind', 'Kind of glass', 'What kind of glass that is.', 'soft', [
    ['clear', 'Clear as water', 'hardly blurred, with thick edges that bend what is behind them'],
    ['soft', 'Frosted', 'frosted a little'],
    ['thick', 'Milky', 'thick and milky, with only the colors behind it to be seen'],
    ['acrylic', 'Acrylic', 'flat and very blurred, as the menus of Windows 11'],
  ]),
  percent('glassTint', 'Color in the glass', "How much of the part's own color is in the glass. 0 is none, 30 is what Glint has.", 30),
  choice('marks', 'Selected items', 'What marks what is selected, and the tab and the place you are in.', 'fill', [
    ...MARKS.slice(0, 3),
    ['line', 'Line at the edge', 'a line at the edge, and one at the foot of the field that you type in'],
    ...MARKS.slice(4),
  ]),
  choice('rows', 'Rows', 'What the rows of files look like.', 'plain', [
    ['plain', 'Plain', 'plain rows'],
    ['ruled', 'Lines between', 'a line under each row'],
    ['cards', 'Cards', 'each row a card'],
  ]),
  choice('tiles', 'Tiles', 'What the tiles of the grid look like.', 'plain', [
    ['plain', 'Plain', 'pictures with their names under them'],
    ['card', 'Cards', 'each on a card'],
    ['polaroid', 'Prints', 'each a print with a white edge'],
    ['shelf', 'Shelves', 'in rows on shelves'],
  ]),
  choice('motion', 'Motion', 'How things come, go and turn.', 'usual', [
    ['quick', 'Quick', 'in half the time'],
    ['usual', 'Usual', 'as Glint has it'],
    ['slow', 'Slow', 'with more time'],
    ['springy', 'Springy', 'a little past where they go, and back'],
  ]),
  choice('icons', 'Icons', 'How folders, files and places are drawn.', 'glint', [
    ['glint', 'Glint', 'as Glint draws them'],
    ['flat', 'Flat', 'plain shapes'],
    ['line', 'Outlined', 'outlines'],
    ['glass', 'Glass', 'bright glass'],
    ['block', 'Block', 'thick lines and hard shadows'],
    ['pixel', 'Pixels', 'large pixels'],
    ['sketch', 'Sketch', 'drawn by hand'],
    ['neon', 'Neon', 'glowing tubes'],
  ]),
  choice('tones', 'Colors of the icons', 'What colors the pictures of files and places have.', 'kinds', [
    ['kinds', 'Each kind its own', 'each kind of file its own color'],
    ['pastel', 'Pastel', 'each kind its own, light and soft'],
    ['muted', 'Muted', 'each kind its own, nearly gray'],
    ['two', 'Two colors', 'folders in their color, all else in the highlight color'],
    ['one', 'One color', 'all in the color of folders'],
    ['ink', 'The text color', 'all in the text color'],
  ]),
  choice('names', 'Colors of the names', 'What color the names of files are written in.', 'plain', [
    ['plain', 'The text color', 'the text color'],
    ['folders', 'Folders in color', 'folders in the color of folders'],
    ['kinds', 'All in color', 'each in the color of its kind'],
  ]),
  choice('strokes', 'Signs', 'How the small signs on buttons and in menus are drawn.', 'regular', [
    ['thin', 'Thin', 'thin lines'],
    ['regular', 'Regular', 'as Glint has them'],
    ['thick', 'Thick', 'thick lines'],
    ['sharp', 'Sharp', 'corners instead of round ends'],
    ['windows', 'Like Windows', 'the signs of Windows itself, in thin lines'],
  ]),
  choice('sheet', 'File list', 'What the files lie on.', 'joined', [
    ['joined', 'Part of the window', 'a sheet that goes to the edges of the window'],
    ['card', 'Card', 'a card, with the window round it'],
    ['islands', 'Islands', 'the files, the sidebar and the preview each on a card'],
    ['open', 'None', 'nothing: the files are on the window itself'],
  ]),
  choice('buttons', "The window's buttons", 'The buttons that minimize, maximize and close the window.', 'windows', [
    ['windows', 'Like Windows', 'as Windows has them'],
    ['dots', 'Dots', 'three dots'],
    ['geometric', 'Shapes', 'a line, a square and a diamond'],
    ['own', 'Your own', 'the drawings called "btn-min", "btn-max" and "btn-close" in "drawings", and those of Windows for one that isn\'t there'],
  ]),
  choice('head', 'Header size', "How large the head over the files is: the folder's picture and its name.", 'regular', [
    ['hidden', 'Hidden', 'no head'],
    ['small', 'Small', 'one line'],
    ['regular', 'Regular', 'as Glint has it'],
    ['large', 'Large', 'larger'],
    ['huge', 'Huge', 'a title page'],
    ['poster', 'As on a poster', 'a poster: the name as large as there is room for'],
  ]),
  choice('headAlign', 'Place of the name', "Where the folder's name is in the head.", 'start', [
    ['start', 'In line with the files', 'where the rows under it begin'],
    ['center', 'In the middle', 'in the middle, as a title page has it'],
  ]),
  choice('headCase', 'Letters of the name', "How the folder's name is written in the head.", 'plain', [
    ['plain', 'As it is', 'as it is'],
    ['upper', 'Capitals', 'IN CAPITALS'],
    ['lower', 'Small letters', 'in small letters'],
  ]),
  choice('headWeight', 'Weight of the name', "How heavy the folder's name is in the head.", 'semibold', [
    ['thin', 'Thin', 'thin'],
    ['regular', 'Regular', 'as text is'],
    ['semibold', 'Semibold', 'as Glint has it'],
    ['heavy', 'Heavy', 'as heavy as the font gets'],
  ]),
  choice('headCover', 'Behind the head', 'What is behind the head.', 'none', [
    ['none', 'None', 'nothing'],
    ['wash', 'A wash of color', 'the color of the place, gone before the files begin'],
    ['block', 'A block of color', 'a block of the color called head, or of the highlight color, from one side of the files to the other'],
    ['card', 'A card of color', 'a card of that color that lies on the files'],
    ['scene', 'The scene', 'the drawing called "head", or else the scene, here and not behind the window (a wash of color where there is neither)'],
  ]),
  onOff('headPicture', 'Folder picture', "Whether the folder's picture is beside its name.", true),
  onOff('headChips', 'Folder facts', 'Whether the head counts each kind of file.', true),
  onOff('headBand', 'Band of color', 'Whether there is a band under the head with the share of each kind of file.', true),
  choice('tabs', 'Tabs', 'Where the open tabs are.', 'sidebar', [
    ['sidebar', 'In the sidebar', 'a list at the top of the sidebar'],
    ['top', 'On top', 'a row over the files'],
    ['folder', 'Folder tabs', 'a row over the files, the open one a part of the sheet, as the tabs of paper folders are'],
    ['title', 'In the title bar', 'a row in the title bar, as in Windows 11, over a row with the address: a toolbar at the top is in that too, unless it floats'],
  ]),
  choice('tabMarks', 'Mark on the open tab', 'What marks the open tab. Without it, the same as marks.', undefined, MARKS),
  choice(
    'sidebar',
    'Side of the sidebar',
    'The side of the window the sidebar is on. In a language read from the right, the other way round.',
    'start',
    [
      ['start', 'Left', 'on the left'],
      ['end', 'Right', 'on the right'],
    ],
  ),
  choice('bar', 'Toolbar position', 'The edge of the files the toolbar is at.', 'bottom', [
    ['top', 'Top', 'over the files'],
    ['bottom', 'Bottom', 'under the files'],
  ]),
  choice(
    'barAlign',
    'Toolbar alignment',
    'Where the toolbar is along that edge. In a language read from the right, the other way round.',
    'center',
    [
      ['start', 'Left', 'on the left'],
      ['center', 'Middle', 'in the middle'],
      ['end', 'Right', 'on the right'],
    ],
  ),
  choice('barWords', 'Toolbar words', "What the toolbar's buttons say.", 'auto', [
    ['auto', 'Icons and words', 'words while there is room'],
    ['icons', 'Icons only', 'signs alone'],
  ]),
  choice('barShape', 'Toolbar shape', 'What the toolbar looks like.', 'floating', [
    ['floating', 'Floating', 'an island that floats'],
    ['flat', 'Flat', 'a part of the window: no fill, no outline, no shadow'],
    ['strip', 'Full width', 'a strip from one side of the files to the other'],
  ]),
  choice('barFill', 'Toolbar color', 'What the toolbar is filled with, where the colors have none called toolbar.', 'panel', [
    ['panel', 'Like menus', 'the color of menus'],
    ['ink', 'The text color', 'the text color, with its words in the color of the file list'],
    ['accent', 'The accent color', 'the highlight color'],
  ]),
  list('barHides', 'Left out of the toolbar', "The parts the toolbar is without. They stay in the toolbar's menus, or have a key.", [
    ['new', 'New folder', 'New folder and the New menu'],
    ['paste', 'Paste', 'Paste'],
    ['tools', 'Tools', 'the Tools menu'],
    ['views', 'List and grid', 'list, grid and columns'],
    ['disk', 'Disk usage', 'Disk usage and Folder sizes'],
    ['palette', 'Command palette', 'the command palette'],
    ['switches', 'Switches', 'hidden items, the preview, two panes and the others'],
  ]),
  choice('address', 'Address field', 'What the address field looks like.', 'box', [
    ['box', 'Box', 'a box'],
    ['pill', 'Pill', 'a pill'],
    ['line', 'Line', 'words over a line'],
    ['plain', 'Plain', 'words on the window'],
  ]),
  motif('emblem', 'Sign of the window', "What is in the place of Glint's own mark in the title bar."),
  motif('folderSign', 'Sign on folders', 'What is on every folder that has no sign of its own, wherever folders are drawn large.'),
  choice(
    'mirrors',
    'Mirrored in Arabic',
    'What looks the other way in a language that is read from the right, where the window itself is mirrored. What has a place is on the other side there in any case.',
    'scenes',
    [
      ['scenes', 'Scenes', 'the scene, and what is behind the head'],
      ['all', 'Scenes and stickers', 'those, and the stickers'],
      ['none', 'Nothing', 'nothing: for drawings with words in them'],
    ],
  ),
  {
    key: 'stickers',
    type: 'stickers',
    title: 'Stickers',
    about: `What is stuck on the window, from the back to the front: ${LIMITS.stickers} at the most.`,
    usual: [],
  },
  {
    key: 'drawings',
    type: 'drawings',
    title: 'Drawings',
    about: `Drawings of the theme's own, each the text of an SVG under its name: ${LIMITS.drawings} at the most, each up to ${LIMITS.drawing / KB} KB.`,
    usual: {},
  },
  choice('cornerShape', 'Shape of corners', 'What corners are, beside how large `corners` has them. What is a circle or a pill stays one.', 'round', SHAPES_OF_CORNERS),
  ...[
    ['cornerShapeRows', 'Shape of the corners of rows', 'what is selected, in the list and in the grid'],
    ['cornerShapeTabs', 'Shape of the corners of tabs', 'tabs'],
    ['cornerShapeControls', "Shape of buttons' corners", 'buttons and fields'],
    ['cornerShapePanels', "Shape of menus' corners", 'menus, dialogs and cards'],
    ['cornerShapeSheet', "Shape of the file list's corners", 'the sheet under the files'],
    ['cornerShapeBar', "Shape of the toolbar's corners", 'the toolbar'],
  ].map(([key, title, whose]) => choice(key, title, `What the corners of ${whose} are. Without it, the same as cornerShape.`, undefined, SHAPES_OF_CORNERS)),
  choice('lineStyle', 'Kind of lines', 'What the lines round the sheet, the toolbar, menus and dialogs are drawn as.', 'solid', [
    ['solid', 'Continuous', 'one line'],
    ['double', 'Double', 'two lines, where "lineWidth" is "bold": narrower ones are one line on most screens'],
    ['dashed', 'Dashed', 'dashes'],
    ['dotted', 'Dotted', 'dots'],
    ['bevelRaised', 'Raised', 'light above and dark below, so that it stands out'],
    ['bevelSunken', 'Sunken', 'dark above and light below, so that it is pressed in'],
    ['ridge', 'Ridge', 'a ridge that goes round'],
    ['glow', 'Glowing', 'a line that glows in the highlight color'],
  ]),
  choice('lineWidth', 'Width of lines', 'How wide those lines are.', 'hairline', [
    ['hairline', 'Hairline', 'one pixel'],
    ['medium', 'Medium', 'one and a half pixels'],
    ['thick', 'Thick', 'two pixels'],
    ['bold', 'Very thick', 'three pixels'],
  ]),
  choice('cardGap', 'Room between cards', 'How much room there is round the sheet where that is a card, and between islands.', 'regular', [
    ['compact', 'Compact', 'half of what Glint has'],
    ['regular', 'Regular', 'as Glint has it'],
    ['wide', 'Wide', 'more'],
    ['airy', 'Airy', 'much more'],
  ]),
  choice('railStyle', 'Kind of sidebar', 'What the sidebar is, where the sheet isn\'t "islands".', 'flush', [
    ['flush', 'Part of the window', 'a part of the window'],
    ['floating', 'Floating', 'a card that floats'],
    ['ruled', 'Ruled', 'a part of the window, with a line beside it and one under each of its headings'],
  ]),
  choice('treeGuides', 'Lines of the folder tree', 'Whether lines in the sidebar show which folder is in which.', 'none', [
    ['none', 'None', 'no lines'],
    ['hairline', 'Lines', 'fine lines'],
    ['dotted', 'Dotted lines', 'dots'],
    ['curved', 'Curved lines', 'lines that bend into each folder'],
  ]),
  choice('tabShape', 'Shape of tabs', 'What tabs look like. Those of another shape than "plain" are no part of the sheet.', 'plain', [
    ['plain', 'Plain', 'as Glint has them'],
    ['pills', 'Pills', 'pills'],
    ['angled', 'Slanted', 'slanted at their sides'],
    ['ribbons', 'Ribbons', 'ribbons with a cut end'],
    ['editorial', 'Numbered', 'numbers and words with a line under the open one, as in print'],
  ]),
  choice('meterStyle', 'Drive bars', 'What the bars look like that show how full a drive is.', 'smooth', [
    ['smooth', 'Smooth', 'one bar'],
    ['segmented', 'Blocks', 'blocks'],
    ['striped', 'Striped', 'slanted stripes'],
    ['thin', 'Thin', 'a thin line'],
  ]),
  choice('crumbStyle', 'Parts of the address', 'What is between the folders of the address.', 'chevrons', [
    ['chevrons', 'Arrows', 'arrows'],
    ['slashes', 'Slashes', 'slashes'],
    ['pills', 'Pills', 'nothing: each folder is a pill'],
    ['ribbons', 'Tags', 'nothing: each folder is a tag that points to the next'],
  ]),
  choice('headTracking', 'Room between letters', "How far apart the letters of the folder's name are in the head. Writing whose letters are joined, such as Arabic, stays as it is.", 'normal', [
    ['tight', 'Tight', 'nearer to each other'],
    ['normal', 'Normal', 'as the font has them'],
    ['wide', 'Wide', 'farther apart'],
    ['editorial', 'Very wide', 'much farther apart, as in the title of a film'],
  ]),
  choice('headEffect', 'Effect of the name', "What is done to the folder's name in the head.", 'none', [
    ['none', 'None', 'nothing'],
    ['gradient', 'In two colors', 'it goes from the highlight color to the second one'],
    ['shadow', 'Shadow', 'a shadow'],
    ['glow', 'Glowing', 'a light round it'],
    ['outline', 'Outlined', 'only its outline'],
  ]),
  group('material', 'Material of the glass', "What everything is made of that `glass` has: its blur, its edge and its surface. What it doesn't say is as `glassKind` has it.", 'what the glass is made of', MATERIAL),
  group('materials', 'Materials of the parts', 'What the glass of some parts is made of, where that is something else.', 'the parts of the window', MATERIALS),
  { key: 'backdropFx', type: 'backdrop', title: 'Picture that moves', about: 'A picture behind the window that Glint works out and that moves: one of these by its name, or [more about it](#a-picture-that-moves) in { and }.', values: PRESETS, options: BACKDROP },
  group('postFx', 'Over the whole picture', 'What is done to the picture of the whole window: an old screen, print, few colors, light, grain, darker corners.', 'what is done to the picture', POST),
  records('emitters', 'Specks', `What falls, rises or drifts over the window: ${LIMITS.emitters} kinds at the most.`, 'a kind of specks', LIMITS.emitters, 'draw', EMITTER),
  { key: 'cycle', type: 'cycle', title: 'Times of day', about: `What the theme is at other [times of day](#times-of-day): two to ${LIMITS.stops} of them.`, get options() { return STOP; } },
  { key: 'moods', type: 'group', title: 'Kinds of places', about: 'What the theme is in [some kinds of places](#kinds-of-places), such as Music.', name: 'the kinds of places', get options() { return MOODS; } },
];

const styleOf = (key) => STYLE.find((is) => is.key === key);
/**
 * What else a mode can say for itself, among its colors: those of the options under "style" that are no place of something. Nothing
 * moves about when the light is switched.
 */
export const APART = OF_ONE_MODE.map((key) => {
  const { usual: _, ...is } = styleOf(key);
  return { ...is, about: `The same as \`${key}\` in "style", in this mode alone.`, isApart: true };
});
/** All that stands under "light" and under "dark". */
export const MODE = [...PALETTE, ...APART];

/** One time of day: what the colors are then, and how strong what is behind the window is. In between, they are on their way. */
export const STOP = [
  { key: 'hour', type: 'hour', title: 'Hour', about: 'The time, in hours after midnight: 6.5 is half past six in the morning.' },
  { key: 'light', type: 'colors', title: 'Colors in the light', about: "The colors the light has then. What isn't there is as the theme has it." },
  { key: 'dark', type: 'colors', title: 'Colors in the dark', about: "The colors the dark has then. What isn't there is as the theme has it." },
  ...['glowStrength', 'sceneStrength', 'patternStrength', 'weatherStrength', 'seeThrough'].map((key) => {
    const { usual: _, ...is } = styleOf(key);
    return { ...is, about: `What \`${key}\` is then.` };
  }),
];

/** What a theme says for one kind of place. */
export const MOOD = [
  { key: 'accent', type: 'anyFill', title: 'Highlight', about: 'What is selected or on there.' },
  { key: 'glow', type: 'anyFill', title: 'Light', about: 'The light behind the window there, whatever `glowFrom` says.' },
  { key: 'head', type: 'anyFill', title: 'Header', about: 'What is behind the head over the files there.' },
  { key: 'headDrawing', type: 'ownDrawing', title: 'Drawing behind the head', about: 'The drawing behind that head: one of the theme\'s own, as "own:moon".' },
  choice('scene', 'Scene', 'The scene there.', undefined, SCENES),
  choice('weather', 'Weather', 'The weather there.', undefined, WEATHERS),
  { ...styleOf('emitters'), about: 'What falls, rises or drifts there, in the place of what does everywhere.' },
  { ...styleOf('backdropFx'), about: 'The picture that moves behind the window there.' },
];
/** The kinds of places a theme can be another in. It is what a place is for, and never where it is. */
export const MOODS = [
  ['home', 'Home', 'Home'],
  ['desktop', 'Desktop', 'the desktop'],
  ['documents', 'Documents', 'Documents'],
  ['downloads', 'Downloads', 'Downloads'],
  ['pictures', 'Pictures', 'Pictures'],
  ['music', 'Music', 'Music'],
  ['videos', 'Videos', 'Videos'],
  ['gallery', 'Gallery', 'the gallery'],
  ['recent', 'Recent', 'Recent'],
  ['code', 'Code projects', 'a folder that somebody writes programs in'],
  ['archive', 'Archives', 'the inside of an archive'],
  ['recycle', 'Recycle Bin', 'the Recycle Bin'],
  ['search', 'Search results', 'what a search has found'],
].map(([key, title, where]) => group(key, title, `What the theme is in ${where}.`, 'what the theme is there', MOOD));

/** The colors of the window by what they are for. A sticker, and a drawing, has the color the theme has for that. */
export const ROLES = valuesOf([
  ['accent', 'The accent color', 'the highlight color'],
  ['second', 'The second color', "the color the highlight or the light goes to, or else the folders'"],
  ['text', 'The text color', 'the text'],
  ['quiet', 'Quiet text', 'the second text'],
  ['folder', 'Folders', 'folders'],
  ['window', 'The window', 'the window'],
  ['sheet', 'The files', 'the file list'],
  ['panel', 'Menus and dialogs', 'menus'],
  ['red', 'Red', "the theme's red"],
  ['orange', 'Orange', "the theme's orange"],
  ['yellow', 'Yellow', "the theme's yellow"],
  ['green', 'Green', "the theme's green"],
  ['teal', 'Teal', "the theme's teal"],
  ['blue', 'Blue', "the theme's blue"],
  ['purple', 'Purple', "the theme's purple"],
  ['pink', 'Pink', "the theme's pink"],
]);

/** The places in a window, and in what is stuck on it. */
const SPOTS = [
  ['top-start', 'Top left', 'the upper left corner'],
  ['top', 'Top', 'the middle of the top'],
  ['top-end', 'Top right', 'the upper right corner'],
  ['start', 'Left', 'the middle of the left side'],
  ['middle', 'Middle', 'the middle'],
  ['end', 'Right', 'the middle of the right side'],
  ['bottom-start', 'Bottom left', 'the lower left corner'],
  ['bottom', 'Bottom', 'the middle of the foot'],
  ['bottom-end', 'Bottom right', 'the lower right corner'],
];

/** What a sticker says. Only what it shows has to be there. */
export const STICKER = [
  motif('draw', 'What it shows', 'What the sticker shows.'),
  choice('at', 'Place', 'The place it keeps to when the window gets another size.', 'bottom-end', SPOTS),
  number('x', 'Across', 'How many pixels it is from there: into the window from a side, to the right from the middle. Less than 0 is over the edge.', 24, -4000, 4000),
  number('y', 'Down', 'How many pixels it is from there: into the window from the top or the foot, down from the middle.', 24, -4000, 4000),
  number('size', 'Height', 'How many pixels it is high.', 120, 8, 2400),
  choice('on', 'Layer', 'How far to the front it is.', 'files', LAYERS),
  { ...number('turn', 'Turn', 'How many degrees it is turned round the clock. Emoji and words are not turned.', 0, -360, 360), goesRound: true },
  onOff('flip', 'Flip', 'Whether it looks the other way than it was drawn. Emoji and words do not.', false),
  { key: 'color', type: 'ink', title: 'Color', about: 'What a sign or words are drawn in, and what a drawing calls "@color": a color of the window by what it is for, or one of its own.', usual: 'accent', values: ROLES },
  percent('strength', 'Strength', 'How plain it is. 0 is nothing, 100 is all of it.', 100),
  choice('moves', 'Motion', 'How it moves: slowly, from the place it has, and only while the window is in front.', 'still', [
    ['still', 'Stays still', 'it stays where it is'],
    ['floats', 'Floats', 'up and down, as a balloon'],
    ['drifts', 'Drifts', 'to one side and back, farther than it floats: a leaf on water'],
    ['glows', 'Glows', 'it turns pale and comes back, as embers do'],
    ['passes', 'Passes by', 'across all of what it is on, to the right or, with "flip", to the left, and in again at the other side: a cloud, a train'],
    ['swings', 'Swings', 'to one side and back round the point that "pivot" says: a lantern'],
    ['breathes', 'Breathes', 'it grows a little and comes back, as something asleep'],
    ['orbits', 'Circles', 'round and round, as a moon'],
    ['bobs', 'Bobs', 'up and down while it tilts, as a boat'],
  ]),
  onOff('mirrors', 'Mirrors', 'Whether it can look the other way where "mirrors" is "all" and the window is read from the right. false is for what has letters in it.', true),
  number('room', 'Room', 'How many pixels wide what it is on has to be for it to be there: the window, the files, the head, the sidebar. It is there everywhere without it.', 0, 0, 4000),
  onOff(
    'keepsClear',
    'Nothing lies over it',
    'At the top or the foot of the sidebar: the rows begin under it, or end over it, and none of them lies on it. Where it would take more than a third of a low sidebar, it is not there.',
    false,
  ),
  { key: 'frames', type: 'motifs', title: 'Pictures after it', about: `What it shows after \`draw\`, one after another: ${LIMITS.frames} at the most. It needs \`fps\`.`, most: LIMITS.frames },
  number('fps', 'Pictures a second', 'How many of those it shows in a second.', 0, 0, 24),
  onOff('pingPong', 'To and fro', 'Whether it goes back through them from the last, and not on from the first again.', false),
  choice('pivot', 'Hangs from', 'The point of it that stays where it is while it swings.', 'top', SPOTS),
  share('speed', 'Speed', 'How fast it moves. 50 is as it comes.'),
  share('reach', 'How far', 'How far it moves. 50 is as it comes.'),
  group('parallax', 'Goes along', 'How far it goes along with the files as they are scrolled, and with the pointer.', 'how far it goes along', [
    number('scrollX', 'With the files, across', 'How much of their way it goes with the files, across, of 100. Less than 0 is the other way.', 0, -100, 100),
    number('scrollY', 'With the files, down', 'How much of their way it goes with the files, down, of 100. Less than 0 is the other way.', 0, -100, 100),
    number('pointerX', 'With the pointer, across', 'How far it goes with the pointer, across, of 100. Less than 0 is the other way.', 0, -100, 100),
    number('pointerY', 'With the pointer, down', 'How far it goes with the pointer, down, of 100. Less than 0 is the other way.', 0, -100, 100),
  ]),
  choice('mode', 'Mode', 'The mode it is there in.', 'both', MODES),
];

/** The folders of a person that Glint knows. */
const KNOWN = ['home', 'desktop', 'documents', 'downloads', 'pictures', 'music', 'videos'];
/**
 * The drawings Glint has a use for by their names: `folder` is for every folder, and `folder-music` for the one of music alone.
 * Those with any other name are there for stickers and signs, as "own:moon". Each of them can be there for one mode alone, as
 * `folder-dark` and `moon-light`, and comes before the one for both then.
 */
export const DRAWN = [
  { name: 'scene', does: 'the scene behind the window, where scene is "own"', of: ['dark', 'light'] },
  { name: 'head', does: 'what is behind the head, where headCover is "scene": about 20 times as wide as it is high', of: ['dark', 'light'] },
  { name: 'pattern', does: 'the tile of the pattern, where pattern is "own"', of: ['dark', 'light'] },
  { name: 'folder', does: 'folders', of: KNOWN },
  { name: 'folder-back', does: 'the half of an open folder that is behind what is in it, in large tiles', of: [] },
  { name: 'folder-front', does: 'the half that is in front of it', of: [] },
  ...KNOWN.flatMap((place) => [
    { name: `folder-${place}-back`, does: `the half behind of the open folder of ${place}`, of: [], isPart: true },
    { name: `folder-${place}-front`, does: 'the half in front of it', of: [], isPart: true },
  ]),
  {
    name: 'file',
    does: 'files',
    of: 'image video audio text sheet slides book archive code data script settings font database disc key link app'.split(' '),
  },
  {
    name: 'place',
    does: 'the signs of places, in the sidebar and on tabs',
    of: 'home pc desktop documents downloads pictures music videos recent gallery search workspaces drive usb network disc cloud linux bin plugins themes settings'.split(' '),
  },
  ...[
    ['sheet', 'the files, round the sheet that they lie on'],
    ['card', 'cards: tiles, and the parts of a window of islands'],
    ['panel', 'menus and dialogs'],
    ['head', 'the head over the files'],
    ['bar', 'the toolbar'],
    ['selected', 'what is selected, where marks is "frame"'],
    ['field', 'the address and other fields'],
    ['button', 'buttons'],
  ].map(([part, round]) => ({ name: `frame-${part}`, does: `the frame round ${round}`, of: [] })),
  { name: 'btn-min', does: 'the button that minimizes the window, where buttons is "own"', of: [] },
  { name: 'btn-max', does: 'the one that maximizes it', of: [] },
  { name: 'btn-close', does: 'the one that closes it', of: [] },
];
/** Every one of those names. */
export const USES = DRAWN.flatMap(({ name, of }) => [name, ...of.map((part) => `${name}-${part}`)]);

/** What the drawing `name` is called without the mode it is for. */
export const bothOf = (name) => name.replace(/-(?:dark|light)$/, '');
/** Whether `name` is that of a drawing for the files whose names end in something: `ext-rs`. */
export const isOfEnding = (name) => new RegExp(`^ext-[a-z0-9]{1,${LIMITS.ending}}$`).test(bothOf(name));
/** Whether Glint has a use for a drawing by its `name`, in either mode or in both. */
export const hasUse = (name) => USES.includes(name) || USES.includes(bothOf(name)) || isOfEnding(name);

/** What stands at the top of the file, beside "glint" and "version". */
export const ROOT = [
  text('name', 'Name', 'What the theme is called. Its file is called the same: "Paper & Ink" is paper-ink.json.', LIMITS.name),
  text('author', 'Author', 'Who made it. Any name you like, or leave it out.', LIMITS.author),
  text('about', 'About', 'A line about it.', LIMITS.about),
  {
    key: 'tags',
    type: 'tags',
    title: 'Tags',
    about: `Words the theme is found by, in small letters: ${LIMITS.tags} at the most, each up to ${LIMITS.tag} characters.`,
  },
  choice('mode', 'Mode', 'The mode the theme is made for. Glint goes into it, and back once the theme comes off. Without it, the theme is made for both.', undefined, [
    ['dark', 'Dark', 'always dark'],
    ['light', 'Light', 'always light'],
    ['system', 'System', 'both: Glint stays in the mode it is in'],
  ]),
  choice('backdrop', 'Backdrop', "The window's material. Without it, Glint keeps the one it has.", undefined, [
    ['mica', 'Mica', "Windows 11's Mica, which lets a little of the desktop through"],
    ['solid', 'Solid', 'one even color'],
  ]),
  text('font', 'Font', "The font of everything but code. Where it isn't installed, Glint's own is used.", LIMITS.font),
  text('headFont', 'Header font', "The font of the folder's name over its files. Without it, the same as everything else.", LIMITS.font),
  text('codeFont', 'Code font', 'The font of code.', LIMITS.font),
  text('numberFont', 'Number font', 'The font of sizes, dates and counts. Without it, the same as everything else.', LIMITS.font),
  choice('textWeight', 'Text weight', 'How heavy text is.', 'regular', [
    ['regular', 'Regular', 'as it is meant'],
    ['semibold', 'Semibold', 'heavier, and what stands out is bold'],
    ['bold', 'Bold', 'all of it bold'],
  ]),
  onOff('stripes', 'Stripes', 'Whether every other row of files has a ground.', false),
  { key: 'style', type: 'style', title: 'Style', about: 'Everything else: colors, shapes, and where the parts of the window are.' },
];

/** What says how a theme is called and whose it is, and nothing of how Glint looks. */
export const LABEL = ['name', 'author', 'about', 'tags'];

/** The names this repository keeps to itself: Glint's own look is called Glint. */
export const TAKEN = ['glint'];

/** File names Windows gives to devices: a folder with such a file in it can't be copied to a PC. */
const DEVICES = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/;

const byKey = (options) => new Map(options.map((option) => [option.key, option]));
const [roots, styles, colors, stickers] = [ROOT, STYLE, MODE, STICKER].map(byKey);

/** The option called `key` at the top of the file, in its style, among its colors, or of a sticker. */
export const option = {
  root: (key) => roots.get(key),
  style: (key) => styles.get(key),
  color: (key) => colors.get(key),
  sticker: (key) => stickers.get(key),
};

// ------------------------------------------------------------------------------------------------------------------- Texts

/** Whether `code` draws nothing, or turns the text around it: Glint leaves such characters out of names. */
const isHidden = (code) =>
  (code >= 0x200b && code <= 0x200f) ||
  (code >= 0x2028 && code <= 0x202e) ||
  (code >= 0x2060 && code <= 0x2069) ||
  code === 0xfeff;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isControl = (code) => code < 0x20 || (code >= 0x7f && code < 0xa0);

/** Whether `text` has a character that can't be seen. */
export const hasHidden = (text) => [...text].some((letter) => isHidden(letter.codePointAt(0)) || isControl(letter.codePointAt(0)));

/** `text` as Glint shows it: on one line, without what can't be seen, and no longer than `longest`. */
export function oneLine(text, longest = Infinity) {
  const shown = [...text]
    .filter((letter) => !isHidden(letter.codePointAt(0)))
    .map((letter) => (isControl(letter.codePointAt(0)) ? ' ' : letter));
  const words = shown.join('').split(/\s+/u).filter(Boolean).join(' ');
  return [...words].slice(0, longest).join('').trimEnd();
}

/** How many characters `text` has, as Glint counts them. */
export const lengthOf = (text) => [...text].length;
/** How many bytes it has in a file. */
export const bytesOf = (text) => new TextEncoder().encode(text).length;
/** How many of the bytes of `theme` are its drawings. */
export const weightOf = ({ style }) => (Object.keys(style?.drawings ?? {}).length > 0 ? bytesOf(JSON.stringify(style.drawings)) : 0);

/** The name of the file of a theme called `name`, as Glint makes it. None where the name has no letter a file's name can have. */
export function fileName(name) {
  const words = name.split(/[^A-Za-z0-9]+/).filter(Boolean);
  return words.length > 0 ? `${words.join('-').toLowerCase()}.json` : undefined;
}

/** Whether `file` is a name that a theme's file can have here. */
export const isFileName = (file) => /^[a-z0-9]+(-[a-z0-9]+)*\.json$/.test(file) && !DEVICES.test(file.slice(0, -5));

/** Whether Windows keeps `file`'s name for a device. */
export const isDevice = (file) => DEVICES.test(file.replace(/\.json$/, ''));

/** Two names that are the same to Glint. */
export const isSameName = (a, b) => oneLine(a, LIMITS.name).toLowerCase() === oneLine(b, LIMITS.name).toLowerCase();

// ------------------------------------------------------------------------------------------------------------------ Motifs

/** Whether `name` can be the name of a sign or of a drawing. */
export const isDrawingName = (name) => name.length <= LIMITS.drawingName && /^[a-z][a-z0-9-]*$/.test(name);

/** What joins several emoji into one, and what asks for the picture of a sign. */
const JOINS = [0x200d, 0xfe0f, 0x20e3];

/** Whether `text` is an emoji and nothing else: no letter of any language, and nothing that turns the text around it. */
function isEmoji(text) {
  const codes = [...text].map((letter) => letter.codePointAt(0));
  const isDigit = (code) => code >= 0x30 && code <= 0x39;
  const isDrawn = (code) =>
    (code >= 0x2190 && code <= 0x2bff) ||
    (code >= 0x1f000 && code <= 0x1faff) ||
    (code >= 0xe0020 && code <= 0xe007f) ||
    [0x3030, 0x303d, 0x3297, 0x3299, 0xa9, 0xae].includes(code);
  const isPart = (code) => JOINS.includes(code) || isDigit(code) || isDrawn(code);
  return codes.length <= LIMITS.emoji && codes.every(isPart) && (codes.includes(0x20e3) || codes.some(isDrawn));
}

/**
 * Something small to be drawn: on a sticker, in the place of Glint's mark, or on folders. `{ kind, name }`: a `sign` by its
 * name, an `emoji`, `words`, a drawing that comes with Glint (`art`), or one of the theme's own (`own`). None where `text`
 * names nothing.
 */
export function motifOf(text) {
  if (typeof text !== 'string') return undefined;
  const said = text.trim();
  const kind = ['own', 'art'].find((one) => said.startsWith(`${one}:`));
  if (kind) return isDrawingName(said.slice(4)) ? { kind, name: said.slice(4) } : undefined;
  if (said.startsWith('words:')) {
    const words = oneLine(said.slice(6), LIMITS.words);
    return words ? { kind: 'words', name: words } : undefined;
  }
  if (isDrawingName(said)) return { kind: 'sign', name: said };
  return isEmoji(said) ? { kind: 'emoji', name: said } : undefined;
}

/** A motif as it is written. */
export const motifText = ({ kind, name }) => (['sign', 'emoji'].includes(kind) ? name : `${kind}:${name}`);

/** Every motif of a theme's `style`, with what has it. */
export function motifsOf(style) {
  const listOf = (value) => (Array.isArray(value) ? value : []);
  const namedIn = (from) => ['emblem', 'folderSign'].map((key) => [key, from?.[key]]);
  const specksIn = (from) => listOf(from?.emitters).map((emitter) => ['emitters', emitter?.draw]);
  const stuck = listOf(style?.stickers).flatMap((sticker) => [sticker?.draw, ...listOf(sticker?.frames)].map((text) => ['stickers', text]));
  const moods = Object.values(isObject(style?.moods) ? style.moods : {}).flatMap((mood) => [...specksIn(mood), ['headDrawing', drawnBy(mood?.headDrawing)]]);
  return [...namedIn(style), ...namedIn(style?.dark), ...namedIn(style?.light), ...stuck, ...specksIn(style), ...moods].flatMap(([key, text]) => {
    const read = motifOf(text);
    return read ? [{ key, ...read }] : [];
  });
}

/** What the drawing is as a motif that a place has behind its head: `own:moon`, or the name alone. */
export const drawnBy = (text) => (typeof text === 'string' && text.trim() !== '' && !text.trim().startsWith('own:') ? `own:${text.trim()}` : text);

// ---------------------------------------------------------------------------------------------------------- As Glint reads it

const within = (value, least, most) => Math.min(most, Math.max(least, value));

/** What the options that say what they have without being told are. */
const usualsOf = (options) => Object.fromEntries(options.filter(({ usual }) => usual !== undefined).map(({ key, usual }) => [key, usual]));
const isMany = (value, most) => Array.isArray(value) && value.length >= 1 && value.length <= most;

/** Whether `said` is a value that a step of a picture can take. */
export const isGiven = (said) =>
  typeof said === 'number'
    ? Math.abs(said) <= FAR_NUMBER
    : Array.isArray(said)
      ? isMany(said, 4) && said.every((one) => typeof one === 'number' && Math.abs(one) <= FAR_NUMBER)
      : typeof said === 'string' && (GIVEN.includes(said.trim()) || isRegister(said) || (said.trim().startsWith('#') && parse(said) !== undefined));
/** Whether `said` names one of the registers. */
export const isRegister = (said) => typeof said === 'string' && /^r[0-7]$/.test(said.trim());
/** The numbers that `said` is to what works a picture out, as a text: one is the same four times. None where it is no number and no color. */
function numbersIn(said) {
  if (typeof said === 'number') return JSON.stringify(Array(4).fill(Math.round(said * 1000)));
  if (Array.isArray(said)) return JSON.stringify([0, 1, 2, 3].map((at) => Math.round((said[at] ?? 0) * 1000)));
  return said.trim().startsWith('#') ? hex(parse(said)) : undefined;
}
/** How many different numbers and colors are in the `ops` of a picture. */
export const numbersOf = (ops) => new Set(ops.flatMap((step) => step.slice(2)).map(numbersIn).filter(Boolean)).size;
/** Whether `step` is one that Glint can take. */
export const isStep = (step) =>
  Array.isArray(step) && Object.hasOwn(OPS, step[0]) && isRegister(step[1]) && step.length === 2 + OPS[step[0]] && step.slice(2).every(isGiven);

/** What each kind of option is to Glint where `value` is written. None where it can't be read. */
const READ = {
  text: (value, { longest }) => (typeof value === 'string' && oneLine(value, longest)) || undefined,
  tags: (value) => {
    if (!Array.isArray(value)) return undefined;
    const tags = value.filter((tag) => typeof tag === 'string').map((tag) => oneLine(tag, LIMITS.tag).toLowerCase());
    return [...new Set(tags.filter(Boolean))].slice(0, LIMITS.tags);
  },
  choice: (value, is) => (is.values.some((one) => one.value === value) ? value : undefined),
  list: (value, is) => (Array.isArray(value) ? is.values.map((one) => one.value).filter((one) => value.includes(one)) : undefined),
  color: (value) => parse(value) && hex(parse(value)),
  fill: (value) => parseFill(value) && fillText(parseFill(value)),
  ink(value, is) {
    const said = typeof value === 'string' ? value.trim() : '';
    return said.startsWith('#') ? READ.color(said) : READ.choice(said, is);
  },
  percent: (value) => (Number.isInteger(value) && value >= 0 && value <= 255 ? Math.min(value, 100) : undefined),
  number(value, { least, most, goesRound }) {
    if (!Number.isInteger(value) || Math.abs(value) > 32767) return undefined;
    return goesRound ? (value % 360) + 0 : within(value, least, most);
  },
  switch: (value) => (typeof value === 'boolean' ? value : undefined),
  motif: (value) => motifOf(value) && motifText(motifOf(value)),
  /** Those that show something. */
  stickers: (value) => READ.records(value, { options: STICKER, needs: 'draw', most: LIMITS.stickers }),
  /** Those that have what each of them needs. */
  records(value, { options, needs, most }) {
    if (!Array.isArray(value)) return undefined;
    const read = value.filter(isObject).map((one) => readAll(options, one));
    return read.filter((one) => one[needs] !== undefined).slice(0, most);
  },
  /** What says something. One that can be `true` is there as it comes where it is. */
  group(value, { options, canBeTrue }) {
    if (canBeTrue) return value === true || isObject(value) ? { ...usualsOf(options), ...(value !== true && readAll(options, value)) } : undefined;
    const read = readAll(options, value);
    return read && Object.keys(read).length > 0 ? read : undefined;
  },
  blend: (value) => READ.fill(value),
  anyFill: (value) => READ.fill(value),
  /** Two numbers. One alone is both. */
  pair(value, { key, ends }) {
    const both = key === 'size' && Number.isInteger(value) ? [value, value] : value;
    if (!Array.isArray(both) || both.length !== 2 || !both.every((one) => Number.isInteger(one) && Math.abs(one) <= 32767)) return undefined;
    const kept = both.map((one, at) => within(one, ends[at][1], ends[at][2]));
    return key === 'size' ? kept.sort((a, b) => a - b) : kept;
  },
  mote: (value) => (SPECKS.some((speck) => speck.value === String(value).trim()) ? String(value).trim() : READ.motif(value)),
  motifs: (value, { most }) => (Array.isArray(value) ? value.map((one) => READ.motif(one)).filter(Boolean).slice(0, most) : undefined),
  inks: (value, is) => (Array.isArray(value) ? value.map((one) => READ.ink(one, is)).filter(Boolean).slice(0, LIMITS.inks) : undefined),
  ownDrawing(value) {
    const { kind, name } = motifOf(drawnBy(value)) ?? {};
    return kind === 'own' ? `own:${name}` : undefined;
  },
  preset: (value) => (value === 'custom' || PRESETS.some((preset) => preset.value === value) ? value : undefined),
  ops: (value) => (isMany(value, LIMITS.ops) && value.every(isStep) && numbersOf(value) <= LIMITS.opNumbers ? value : undefined),
  /** A picture by its name, or with what else is said of it. One of its own is none without its steps. */
  backdrop(value) {
    if (typeof value === 'string') return value !== 'custom' ? READ.preset(value) : undefined;
    const { kind, ops, ...more } = readAll(BACKDROP, value) ?? {};
    if (kind === undefined || (kind === 'custom' && !ops)) return undefined;
    return { kind, ...more, ...(kind === 'custom' && { ops }) };
  },
  hour: (value) => (typeof value === 'number' && Number.isFinite(value) ? (Math.round((((value % 24) + 24) % 24) * 60) % 1440) / 60 : undefined),
  colors: (value) => readAll(PALETTE, value),
  /** Those that are at a time of their own, the earliest first: two at the least. */
  cycle(value) {
    const read = READ.records(value?.stops, { options: STOP, needs: 'hour', most: Infinity }) ?? [];
    const own = read.filter(({ hour }, at) => read.findIndex((other) => other.hour === hour) === at).slice(0, LIMITS.stops);
    return own.length >= 2 ? { stops: own.sort((a, b) => a.hour - b.hour) } : undefined;
  },
  /** Those that can be drawings, by their names. scripts/drawings.mjs reads what is in them. */
  drawings(value) {
    if (!isObject(value)) return undefined;
    const isDrawing = ([name, svg]) => isDrawingName(name) && typeof svg === 'string' && svg.includes('<svg') && bytesOf(svg) <= LIMITS.drawing;
    const read = Object.entries(value).filter(isDrawing).sort(([a], [b]) => (a < b ? -1 : 1));
    return Object.fromEntries(read.slice(0, LIMITS.drawings));
  },
  palette: (value) => readAll(MODE, value),
  style: (value) => readAll(STYLE, value),
};

function readAll(options, from) {
  if (!isObject(from)) return undefined;
  const read = options.map((is) => [is.key, Object.hasOwn(from, is.key) ? READ[is.type](from[is.key], is) : undefined]);
  return Object.fromEntries(read.filter(([, value]) => value !== undefined));
}

/** `theme` as Glint reads it: what it doesn't know or can't read is left out, and the others are taken. */
export const asGlintReads = (theme) => ({ glint: 'theme', version: VERSION, ...readAll(ROOT, theme) });

/**
 * What `key` of a theme's style is, with Glint's own where the theme says nothing. What a mode can have for itself is asked for
 * in the `dark` or in the light: that mode's own, or the one of both.
 */
export function chosen(theme, key, dark) {
  // A color can be called as an option is that a mode has none of its own of: "head" is both.
  const { type, isApart } = colors.get(key) ?? {};
  const own = dark !== undefined && (type === 'choice' || isApart) ? theme.style?.[dark ? 'dark' : 'light']?.[key] : undefined;
  return own ?? theme.style?.[key] ?? styles.get(key).usual;
}

/** The theme's own drawing for the first of `names` it has one for. */
export const drawingOf = (theme, ...names) => {
  const name = names.find((one) => Object.hasOwn(theme.style?.drawings ?? {}, one));
  return name && theme.style.drawings[name];
};

/** The modes a theme is made for: `[true]` the dark, `[false]` the light, or both, the dark first. */
export function modesOf(theme) {
  if (theme.mode === 'dark') return [true];
  if (theme.mode === 'light') return [false];
  return [true, false];
}
