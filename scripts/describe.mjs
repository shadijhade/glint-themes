// Writes what scripts/format.mjs says of the options to where people read it: schema/theme.schema.json, which an editor
// completes and explains them with, and the tables in OPTIONS.md. Run it after changing an option, and after
// scripts/sync-art.mjs: node scripts/describe.mjs

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { namesIn } from './art.mjs';
import { HERE, write } from './files.mjs';
import { APART, BACKDROP, DRAWN, EMITTER, FAR_NUMBER, GIVEN, LIMITS, MATERIAL, MATERIALS, MODE, MOOD, MOODS, OPS, PALETTE } from './format.mjs';
import { POST, PRESETS, REGISTERS, ROLES, ROOT, STEPS, STICKER, STOP, STYLE, SYNTAX, USES, VERSION, WRITTEN } from './format.mjs';

/** Where the schema is on the web. */
const HOME = 'https://shadijhade.github.io/glint-themes/theme.schema.json';

const KB = 1024;
const sentence = (text) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

// ------------------------------------------------------------------------------------------------------------------ Schema

const values = (is) => ({ enum: is.values.map(({ value }) => value), enumDescriptions: is.values.map(({ name, does }) => `${name}: ${does}`) });
/** What an option has where it says nothing, if that is known. */
const usually = ({ usual }) => (usual === undefined ? {} : { default: usual });
const propertiesOf = (options) => Object.fromEntries(options.map((is) => [is.key, { title: is.title, description: is.about, ...SHAPES[is.type](is) }]));
const object = (options, more) => ({ type: 'object', additionalProperties: false, properties: propertiesOf(options), ...more });
/** What is described once under `definitions`. In a list of its own, so that what stands beside it counts too. */
const defined = (name) => ({ allOf: [{ $ref: `#/definitions/${name}` }] });

/** Each kind of option in the words of JSON Schema. */
const SHAPES = {
  text: ({ longest }) => ({ type: 'string', minLength: 1, maxLength: longest }),
  tags: () => ({
    type: 'array',
    maxItems: LIMITS.tags,
    uniqueItems: true,
    items: { type: 'string', minLength: 1, maxLength: LIMITS.tag, pattern: '^[^A-Z.,;:/#@]+$' },
  }),
  choice: (is) => ({ type: 'string', ...values(is), ...usually(is) }),
  list: (is) => ({ type: 'array', uniqueItems: true, items: { type: 'string', ...values(is) }, default: is.usual }),
  color: () => defined('color'),
  fill: () => defined('fill'),
  ink: (is) => ({ anyOf: [{ type: 'string', ...values(is) }, { $ref: '#/definitions/color' }], ...usually(is) }),
  percent: (is) => ({ type: 'integer', minimum: 0, maximum: 100, ...usually(is) }),
  number: (is) => ({ type: 'integer', minimum: is.least, maximum: is.most, ...usually(is) }),
  switch: ({ usual }) => ({ type: 'boolean', default: usual }),
  motif: () => defined('motif'),
  stickers: ({ usual }) => ({ type: 'array', maxItems: LIMITS.stickers, items: { $ref: '#/definitions/sticker' }, default: usual }),
  drawings: ({ usual }) => ({
    type: 'object',
    maxProperties: LIMITS.drawings,
    propertyNames: { pattern: '^[a-z][a-z0-9-]*$', maxLength: LIMITS.drawingName },
    properties: Object.fromEntries(USES.map((name) => [name, { description: useOf(name), ...defined('drawing') }])),
    additionalProperties: { $ref: '#/definitions/drawing' },
    default: usual,
  }),
  palette: () => defined('palette'),
  style: () => object(STYLE),
  blend: ({ canBeTwo }) => defined(canBeTwo ? 'blendOfTwo' : 'blend'),
  anyFill: () => defined('anyFill'),
  group: ({ options, canBeTrue }) => (canBeTrue ? { anyOf: [{ const: true, description: 'As it comes.' }, object(options)] } : options === MATERIAL ? defined('material') : options === MOOD ? defined('mood') : object(options)),
  records: ({ options, needs, most }) => ({ type: 'array', maxItems: most, items: options === EMITTER ? { $ref: '#/definitions/emitter' } : object(options, { required: [needs] }) }),
  pair: ({ usual, ends }) => ({ type: 'array', minItems: 2, maxItems: 2, items: ends.map(([, least, most]) => ({ type: 'integer', minimum: least, maximum: most })), ...usually({ usual }) }),
  mote: (is) => ({ anyOf: [{ type: 'string', ...values(is) }, { $ref: '#/definitions/motif' }] }),
  motifs: ({ most }) => ({ type: 'array', maxItems: most, items: { $ref: '#/definitions/motif' } }),
  inks: (is) => ({ type: 'array', maxItems: LIMITS.inks, items: { anyOf: [{ type: 'string', ...values(is) }, { $ref: '#/definitions/color' }] } }),
  ownDrawing: () => ({ type: 'string', pattern: `^own:[a-z][a-z0-9-]{0,${LIMITS.drawingName - 1}}$` }),
  preset: (is) => ({ anyOf: [{ type: 'string', ...values(is) }, { const: 'custom', description: 'One of your own, which "ops" works out.' }] }),
  backdrop: () => defined('backdrop'),
  ops: () => ({ type: 'array', minItems: 1, maxItems: LIMITS.ops, items: { anyOf: WAYS } }),
  hour: () => ({ type: 'number', minimum: 0, exclusiveMaximum: 24 }),
  colors: () => object(PALETTE),
  cycle: () => ({
    type: 'object',
    additionalProperties: false,
    required: ['stops'],
    properties: { stops: { type: 'array', minItems: 2, maxItems: LIMITS.stops, items: object(STOP, { required: ['hour'] }) } },
  }),
};

/** What a step of a picture can take. */
const taken = () => ({ $ref: '#/definitions/given' });
/** The steps, by how many values they take: what each does, the register it is put in, and those. */
const WAYS = [...new Set(Object.values(OPS))].sort().map((many) => ({
  type: 'array',
  minItems: 2 + many,
  maxItems: 2 + many,
  items: [{ enum: Object.keys(OPS).filter((name) => OPS[name] === many) }, { $ref: '#/definitions/register' }, ...Array.from({ length: many }, taken)],
}));

/** What the drawing called `name` is for. */
function useOf(name) {
  const { does, name: whole } = DRAWN.find((one) => name === one.name || name.startsWith(`${one.name}-`));
  const part = name.slice(whole.length + 1);
  const alone = ['dark', 'light'].includes(part) ? `in the ${part}` : `${part} alone`;
  return `${sentence(does)}${part && `: ${alone}`}.`;
}

/** The drawings that come with Glint, by their names. While none are known, any name will do. */
const artIn = (stickers) => (stickers.length > 0 ? { enum: stickers.map((name) => `art:${name}`) } : { pattern: '^art:[a-z][a-z0-9-]*$' });

/** A picture behind the window of one of these `kinds`, with what else is said of it by these `options`. */
function pictured(kinds, options) {
  const { properties, ...is } = object(options, { required: options.map(({ key }) => key).filter((key) => ['kind', 'ops'].includes(key)) });
  const { title, description } = properties.kind;
  return { ...is, properties: { ...properties, kind: { title, description, enum: kinds } } };
}

/** What more than one option can be. `signs` and `stickers` are the names of those there are. */
const definitions = ({ signs, stickers }) => ({
  // An editor shows the color, and lets one choose another.
  color: { type: 'string', format: 'color-hex', pattern: `^${WRITTEN.color}$` },
  fill: {
    anyOf: [
      { $ref: '#/definitions/color' },
      {
        type: 'string',
        pattern: `^(?:${WRITTEN.two})$`,
        description: 'A color that goes to another. The number is the way it goes, round the clock: 0 is up, 90 to the right, 180 down.',
        examples: ['#1b1030 to #ff4d8d', '#1b1030 to #ff4d8d at 90'],
      },
    ],
  },
  blend: { type: 'string', pattern: `^(?:${WRITTEN.blend})$`, examples: BLENDS },
  blendOfTwo: { type: 'string', pattern: `^(?:${WRITTEN.two}|${WRITTEN.blend})$`, examples: BLENDS },
  anyFill: { anyOf: [{ $ref: '#/definitions/fill' }, { $ref: '#/definitions/blend' }] },
  motif: {
    anyOf: [
      { type: 'string', enum: signs, description: 'A sign by its name: https://lucide.dev/icons shows them all.' },
      { type: 'string', pattern: `^words:.{1,${LIMITS.words}}$`, description: 'Words, after "words:".', examples: ['words:Hello'] },
      {
        type: 'string',
        pattern: `^own:[a-z][a-z0-9-]{0,${LIMITS.drawingName - 1}}$`,
        description: 'A drawing of the theme\'s own, after "own:": it is under "drawings".',
        examples: ['own:moon'],
      },
      { type: 'string', ...artIn(stickers), description: 'A drawing that comes with Glint.' },
      { type: 'string', pattern: '^[^A-Za-z:\\s]+$', description: 'One emoji.' },
    ],
  },
  sticker: object(STICKER, { required: ['draw'] }),
  drawing: { type: 'string', pattern: '<svg[\\s\\S]*</svg>', maxLength: LIMITS.drawing },
  palette: object(MODE),
  material: object(MATERIAL),
  emitter: object(EMITTER, { required: ['draw'] }),
  mood: object(MOOD),
  backdrop: {
    anyOf: [
      { type: 'string', ...values({ values: PRESETS }) },
      pictured(PRESETS.map(({ value }) => value), BACKDROP.filter(({ key }) => key !== 'ops')),
      pictured(['custom'], BACKDROP),
    ],
  },
  register: { type: 'string', pattern: `^r[0-${REGISTERS - 1}]$` },
  given: {
    anyOf: [
      { $ref: '#/definitions/register' },
      { enum: GIVEN },
      { $ref: '#/definitions/color' },
      { type: 'number', minimum: -FAR_NUMBER, maximum: FAR_NUMBER },
      { type: 'array', minItems: 1, maxItems: 4, items: { type: 'number', minimum: -FAR_NUMBER, maximum: FAR_NUMBER } },
    ],
  },
});

/** Some blends, for an editor to show. */
const BLENDS = ['oklch(#1b1030, #7a2060 45%, #ff4d8d) at 135', 'radial(#ff4d8d, #1b1030 at 50% 0% in oklab)', 'mesh(2x2: #1b1030, #7a2060, #102040, #ff4d8d)'];

/** The schema of a theme's file. */
export const schema = (names = namesIn()) => ({
  $schema: 'http://json-schema.org/draft-07/schema#',
  $id: HOME,
  title: 'A theme for Glint',
  description: 'How Glint looks: its colors, its shapes, and where the parts of its window are.',
  type: 'object',
  additionalProperties: false,
  required: ['glint', 'version', 'name'],
  properties: {
    $schema: { type: 'string', description: 'The address of this description, for editors.' },
    glint: { const: 'theme', title: 'What this is', description: 'Glint knows a theme by this line.' },
    version: { const: VERSION, title: 'Version of the format', description: `The way this file is written: ${VERSION}.` },
    ...propertiesOf(ROOT),
  },
  definitions: definitions(names),
});

// -------------------------------------------------------------------------------------------------------------- OPTIONS.md

const cell = (text) => text.replaceAll('|', '\\|');

/** Where it is said what is in the options that stand together. */
const SEEN_AT = {
  syntax: '[The colors of code](#colors-of-code)',
  material: '[What glass is made of](#glass)',
  materials: '[The parts of the window](#glass)',
  postFx: '[What is done to it](#over-the-whole-picture)',
  parallax: '[How far](#a-sticker-that-goes-along)',
  moods: '[Kinds of places](#kinds-of-places)',
};
/** Whether it is known what the option has where a theme says nothing. */
const isTold = ({ usual }) => usual !== undefined;
/** The options of an effect, in one cell. */
const withAll = (options) => `any of these in { and }:<br>${options.map((is) => `\`${is.key}\`: ${is.about.replace(/\.$/, '')}. ${can(is)}`).join('<br>')}`;

/** What an option can be, for a cell of the table. What Glint has where a theme says nothing is in bold. */
function can(is) {
  const mine = (value, said) => (value === is.usual ? `**${said}**` : said);
  switch (is.type) {
    case 'choice': {
      // Where another option has the same values, what each does is said there.
      const first = STYLE.find((other) => JSON.stringify(other.values) === JSON.stringify(is.values));
      if (first && first !== is) return `The same as \`${first.key}\`${PALETTE.includes(is) ? ' in `"style"`' : ''}`;
      return is.values.map(({ value, does }) => `${mine(value, `\`${value}\``)} ${does}`).join('<br>');
    }
    case 'list':
      return `A list of any of these:<br>${is.values.map(({ value, does }) => `\`${value}\` ${does}`).join('<br>')}`;
    case 'color':
      return 'A color';
    case 'fill':
      return 'A color, or one that goes to another';
    case 'ink':
      return `A name from [the colors by what they are for](#colors-by-what-they-are-for)${isTold(is) ? `, **\`${is.usual}\`**,` : ''} or a color`;
    case 'percent':
      return `0 to 100${isTold(is) ? `, **${is.usual}**` : ''}`;
    case 'number':
      return `${is.least} to ${is.most}${isTold(is) ? `, **${is.usual}**` : ''}`;
    case 'switch':
      return [true, false].map((value) => mine(value, `\`${value}\``)).join(' or ');
    case 'text':
      return `Up to ${is.longest} characters`;
    case 'tags':
      return 'A list of texts, `["dark", "calm"]`';
    case 'motif':
      return '[A sign, an emoji, words or a drawing](#signs-emoji-words-and-drawings)';
    case 'stickers':
      return 'A list of [stickers](#a-sticker)';
    case 'drawings':
      return '[Names, each with a drawing](#drawings-of-your-own)';
    case 'palette':
      return '[The colors](#colors-in-light-and-in-dark)';
    case 'anyFill':
      return 'A color, one that goes to another, or [a blend](#blends)';
    case 'group':
      return is.canBeTrue ? `\`true\`, or ${withAll(is.options)}` : (SEEN_AT[is.key] ?? '[What the theme is there](#kinds-of-places)');
    case 'records':
      return '[Kinds of specks](#specks)';
    case 'pair':
      return `Two numbers, **\`${JSON.stringify(is.usual).replace(',', ', ')}\`**: ${is.ends.map(([what, least, most]) => `${what}, ${least} to ${most}`).join(', and ')}`;
    case 'mote':
      return `${is.values.map(({ value, does }) => `\`${value}\` ${does}`).join('<br>')}<br>or anything that a sticker can show`;
    case 'motifs':
      return 'A list of texts, each as `draw` has it';
    case 'inks':
      return 'A list, `["accent", "#ffffff"]`';
    case 'ownDrawing':
      return '`"own:moon"`';
    case 'preset':
      return `${is.values.map(({ value, does }) => `\`${value}\` ${does}`).join('<br>')}<br>\`custom\` one of your own`;
    case 'backdrop':
      return `${is.values.map(({ value, does }) => `\`${value}\` ${does}`).join('<br>')}<br>or [more about it](#a-picture-that-moves)`;
    case 'ops':
      return '[Steps](#a-picture-of-your-own)';
    case 'hour':
      return '0 to less than 24';
    case 'colors':
      return '[Colors](#colors-in-light-and-in-dark)';
    case 'cycle':
      return '[Times of day](#times-of-day)';
    default:
      return '[The options in the next table](#in-style)';
  }
}

const row = (...cells) => `| ${cells.map(cell).join(' | ')} |`;
const head = (...cells) => [row(...cells), row(...cells.map(() => '---'))];
const table = (options) => [...head('Option', 'What it is', 'Values'), ...options.map((is) => row(`\`${is.key}\``, is.about, can(is)))];
const code = (words, before = '') => words.map((word) => `\`${before}${word}\``).join(', ');

/** What can be read of Glint's own drawings in the table of motifs. While there are none, there is no row. */
const artRow = (stickers) => (stickers.length > 0 ? [row('`"art:hot-air-balloon"`', `One of the drawings that come with Glint: ${code(stickers)}`)] : []);

/** The tables of OPTIONS.md, and what one has to know to read them. */
export const options = ({ signs, stickers } = namesIn()) =>
  [
    '## At the top of the file',
    '',
    '`"glint": "theme"` and `"version": 1` come first: Glint knows a theme by them. `"name"` is needed too. The rest is up to you.',
    '',
    ...table(ROOT),
    '',
    '## In `"style"`',
    '',
    ...table(STYLE),
    '',
    '## Colors, in `"light"` and in `"dark"`',
    '',
    'Two or three are enough: Glint works out the others from them. Where text could not be read on its ground, Glint changes one of',
    'the two until it can.',
    '',
    'A color is written `"#1b1030"`. One that goes to another is written `"#1b1030 to #ff4d8d"`: from the first at the top to the',
    'second at the foot. `"#1b1030 to #ff4d8d at 90"` goes to the right. The number is the way it goes, round the clock: 0 is up,',
    '90 to the right, 180 down and 270 to the left.',
    '',
    ...table(PALETTE.filter(({ type }) => type !== 'blend')),
    '',
    'A mode can also say some of what stands in `"style"` for itself, and then that counts there: `"dark": { "glass": "all" }`. These',
    `are ${code(APART.map(({ key }) => key))}. Where the parts of the window are is the same in both.`,
    '',
    '### Blends',
    '',
    'Glint 1.3 and later also draw colors that go through others, or another way than along a line:',
    '',
    ...head('Write', 'To have'),
    row('`"oklch(#1b1030, #7a2060 45%, #ff4d8d) at 135"`', 'Colors along a line, up to eight. One that says how far along it is comes there, and the others are evenly between. The angle is as above.'),
    row('`"radial(#ff4d8d, #1b1030 at 50% 0%)"`', 'Colors out of a point: half of the way across, and at the top. With `ellipse` after that they go as far to the sides as they go down.'),
    row('`"conic(#1b1030, #ff4d8d, #1b1030 at 50% 50% from 90)"`', 'Colors round a point, as the hand of a clock goes, from the right on.'),
    row('`"mesh(2x2: #1b1030, #7a2060 +10 -5, #102040, #ff4d8d)"`', 'Colors at the points of a grid, row by row, that run into each other: `2x2`, `2x3`, `3x2` or `3x3`. The two numbers move a point so many percent across and down.'),
    '',
    'What the first is called says how the colors between are mixed: `srgb` as screens do, `oklab` as the eye does, without a dull',
    'middle, and `oklch` through the hues. The others can end in ` in oklab` or ` in oklch`, and a mesh begins with `mesh(2x2 srgb: `.',
    '',
    `Such a blend has a name of its own beside the color it is for: ${code(PALETTE.filter(({ type }) => type === 'blend').map(({ key }) => key))}. A Glint`,
    'from before 1.3 reads the color without `Fill`, so write both, as Glint does:',
    '',
    '```json',
    '"dark": {',
    '  "window": "#1b1030 to #6b2045 at 135",',
    '  "windowFill": "oklch(#1b1030, #4a1c5c 45%, #6b2045) at 135",',
    '  "sheet": "#20142e",',
    '  "sheetFill": "#1b1030 to #251838"',
    '}',
    '```',
    '',
    `${code(PALETTE.filter(({ canBeTwo }) => canBeTwo).map(({ of }) => of))} are one color there, so they have theirs beside them too where they only go to another one.`,
    'Of a blend of `panel`, `card` or `line` Glint draws the one color half way through it: what has those is small, and there is much of it.',
    '',
    '### Colors of code',
    '',
    '`"syntax": { "keyword": "#ff4d8d", "string": "#a3e09f" }`, in `"light"` and in `"dark"`:',
    '',
    ...table(SYNTAX),
    '',
    '## Signs, emoji, words and drawings',
    '',
    'What a sticker shows is written in one of these ways, and so are `emblem` and `folderSign`:',
    '',
    ...head('Write', 'To have'),
    row('`"cat"`', `A sign by its name: [lucide.dev](https://lucide.dev/icons) shows them, and Glint has ${signs.length} of them`),
    row('An emoji, as it is', 'That emoji'),
    row('`"words:Stay curious"`', `These words, up to ${LIMITS.words} characters`),
    row('`"own:moon"`', 'The drawing called `moon` in `"drawings"`'),
    ...artRow(stickers),
    '',
    '## A sticker',
    '',
    '`"stickers": [{ "draw": "cat", "at": "bottom-end", "size": 160, "color": "second" }]` is a cat in the lower right corner. Only',
    '`draw` is needed. With `"on": "head"` it keeps to the corners of the head instead. A head that is `small` has no room for one.',
    '',
    ...table(STICKER),
    '',
    '### A sticker that goes along',
    '',
    '`"parallax": { "scrollY": 30, "pointerX": 60 }` has a sticker go a third of the way with the files as they are scrolled, and nod',
    'to the pointer. Whoever wants no motion on the PC sees none of it.',
    '',
    ...table(STICKER.find(({ key }) => key === 'parallax').options),
    '',
    '## Specks',
    '',
    '`"emitters": [{ "draw": "own:petal", "amount": 30, "size": [10, 22], "velocity": [20, 45], "tumble": true }]` lets petals fall. Only',
    `\`draw\` is needed. There can be ${LIMITS.emitters} kinds of them.`,
    '',
    ...table(EMITTER),
    '',
    '## A picture that moves',
    '',
    '`"backdropFx": "aurora"` has northern lights behind the window. `"backdropFx": { "kind": "aurora", "strength": 70 }` says more',
    'about them:',
    '',
    ...table(BACKDROP),
    '',
    '### A picture of your own',
    '',
    'The easiest way to one is the Theme Studio: **Living window** puts one together from blocks. By hand, `ops` are steps that Glint',
    `goes through for each dot of the window, one after the other, ${LIMITS.ops} at the most. A step is a list: what it does, the register it`,
    `puts that in, \`r0\` to \`r${REGISTERS - 1}\`, and what it takes. What is in \`r0\` after the last step is the color of the dot.`,
    '',
    '```json',
    '"backdropFx": {',
    '  "kind": "custom",',
    '  "ops": [',
    '    ["mul", "r1", "p", 3],',
    '    ["add", "r1", "r1", "time"],',
    '    ["fbm", "r1", "r1", 2, 4],',
    '    ["mix", "r0", "@window", "@accent", "r1"]',
    '  ]',
    '}',
    '```',
    '',
    'A value is a register, a color, a number, up to four numbers in [ and ], or one of these:',
    '',
    ...head('Value', 'What it is'),
    row('`uv`', 'Where the dot is: 0 at the left and the top, 1 at the right and the foot'),
    row('`p`', 'The same from the middle: 0 there, -1 at the top and 1 at the foot, and as far to the sides, so that a circle is round'),
    row('`time`', 'The seconds since it began. What takes it moves'),
    row('`scroll`', 'How far the files are scrolled'),
    row('`pointer`', 'Where the pointer is, as `uv` says it'),
    row(code(GIVEN.filter((name) => name.startsWith('@'))), 'Colors of the window'),
    '',
    `There can be ${LIMITS.opNumbers} different numbers and colors in the steps. These are the steps:`,
    '',
    ...head('Step', 'Takes', 'What it makes of that'),
    ...STEPS.map(({ name, takes, does }) => row(`\`${name}\``, String(takes), does)),
    '',
    '## Over the whole picture',
    '',
    '`"postFx": { "crt": true, "vignette": { "strength": 30 } }` shows the window on an old screen with darker corners:',
    '',
    ...table(POST),
    '',
    '## Glass',
    '',
    '`"glass"` says what is of glass and `"glassKind"` what kind. `"material": { "blur": 20, "finish": "linen" }` says more of it, and',
    `\`"materials": { "toolbar": { "finish": "brushedMetal" } }\` the same of one part: ${code(MATERIALS.map(({ key }) => key))}.`,
    '',
    ...table(MATERIAL),
    '',
    '## Times of day',
    '',
    '`"cycle": { "stops": [{ "hour": 6, "dark": { "window": "#2a1a2e" } }, { "hour": 20, "dark": { "window": "#0b1020" } }] }` has the',
    'window go from one color to the other and back, by the clock of the PC.',
    '',
    ...table(STOP),
    '',
    '## Kinds of places',
    '',
    `\`"moods": { "music": { "accent": "#ff4d8d" } }\` has another highlight color among the music. The kinds are ${code(MOODS.map(({ key }) => key))}. In each:`,
    '',
    ...table(MOOD),
    '',
    '## Colors by what they are for',
    '',
    'A sticker can have one of these colors by its name, and so can the shapes in a drawing. Whoever changes the colors of the theme',
    'changes them too.',
    '',
    ...head('Name', 'The color of'),
    ...ROLES.map(({ value, does }) => row(`\`${value}\``, does)),
    '',
    '## Drawings of your own',
    '',
    'The easiest way to one is the Theme Studio, a plugin for Glint. **Stickers** has a pad to draw on, and **Background** draws scenes',
    'and patterns in the colors of your theme. Or press **Choose a file** there: it takes the shapes out of any SVG file, and under',
    '**Colors of the drawing** you give its colors to the theme, so that they change with it.',
    '',
    `By hand, a drawing is the text of an SVG file, up to ${LIMITS.drawing / KB} KB, under a name in small letters. Write it with \`'\` in place of`,
    '`"`, or with `\\"`:',
    '',
    '```json',
    `"drawings": {`,
    `  "moon": "<svg viewBox='0 0 24 24'><path d='M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z' fill='@accent'/></svg>"`,
    '}',
    '```',
    '',
    '- `viewBox` says how large it is. It has to be there, or else `width` and `height`.',
    '- It is made of `path`, `rect`, `circle`, `ellipse`, `line`, `polyline` and `polygon`. There can be groups, gradients, clips and',
    '  masks, and `use` shows a part of it again. There is no text, no picture, no style sheet and no link in it: turn text into',
    '  outlines first.',
    '- A color in it is `#rrggbb`, or a name from the table above with `@` before it, as `@accent`. `@accent-40` is 40 of 100 parts of',
    "  it on the window's color.",
    '- `@color`, `@light` and `@dark` are the color of what is drawn, and a lighter and a darker one: of the folder, of the kind of',
    '  file, or of the sticker.',
    "- A `rect` with `id='mark'` isn't drawn. It is the place for a sign: the one on the folder, that of the kind of file, or that of",
    '  the place in the sidebar. The sign has the color of the `rect`, or else that of text.',
    "- Edges are drawn smooth. For pixel art, write `shape-rendering='crispEdges'` at `<svg>`: then squares are sharp, and there is no",
    '  seam where two of them meet.',
    '',
    'These names have a use of their own. Any other name is for stickers and signs, as `"own:moon"`. Every drawing can be there',
    'for one mode alone, with `-dark` or `-light` at the end of its name: `folder-dark`, `file-image-light`, `moon-dark`. It comes',
    'before the one for both then, and is called without that ending where a sticker shows it: `"own:moon"`.',
    '',
    ...head('Name', 'What it draws', 'For some alone'),
    ...DRAWN.filter(({ isPart }) => !isPart).map(({ name, does, of }) => row(`\`${name}\``, sentence(does), code(of, `${name}-`))),
    row('`ext-rs`', `Files whose names end in \`.rs\`, and so for any other ending of up to ${LIMITS.ending} letters and digits. It comes before the one for their kind`, ''),
    '',
    'A folder stands open in large tiles with what is in it between its two halves, `folder-back` and `folder-front`. It needs both, and',
    'a folder that Glint knows can have its own: `folder-music-back` and `folder-music-front`.',
    '',
    "A frame is drawn as large as what it is round: a `rect` with `id='slice'` says what is its middle, which stays empty. The corners",
    "beside that keep their size and the sides are stretched. With `data-repeat='tile'` at the `rect` they are repeated instead, as a rope is.",
    '',
    "`head` is drawn as high as the head, and ends where that ends. In a usual window there is room for its right half, and for less of",
    "it in a higher head, so put what matters at the right. Under the folder's name it is faint, so that the name can be read. The scene",
    'stays behind the window. In a language that is read from the right, both look the other way: if there are words in yours, write',
    '`"mirrors": "none"`, and they can be read there too.',
  ].join('\n');

const [FROM, TO] = ['<!-- options -->', '<!-- /options -->'];

/** `page` with the tables as they are now. */
export function withOptions(page) {
  const [from, to] = [page.indexOf(FROM), page.indexOf(TO)];
  if (from < 0 || to < from) throw new Error(`OPTIONS.md has no place for the options: put ${FROM} and ${TO} where they go.`);
  return `${page.slice(0, from + FROM.length)}\n\n${options()}\n\n${page.slice(to)}`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  write(join(HERE, 'schema', 'theme.schema.json'), `${JSON.stringify(schema(), null, 2)}\n`);
  const page = join(HERE, 'OPTIONS.md');
  write(page, withOptions(readFileSync(page, 'utf8')));
}
