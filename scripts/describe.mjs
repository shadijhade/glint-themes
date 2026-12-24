// Writes what scripts/format.mjs says of the options to where people read it: schema/theme.schema.json, which an editor
// completes and explains them with, and the tables in OPTIONS.md. Run it after changing an option, and after
// scripts/sync-art.mjs: node scripts/describe.mjs

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { namesIn } from './art.mjs';
import { HERE, write } from './files.mjs';
import { DRAWN, LIMITS, PALETTE, ROLES, ROOT, STICKER, STYLE, USES, VERSION } from './format.mjs';

/** Where the schema is on the web. */
const HOME = 'https://shadijhade.github.io/glint-themes/theme.schema.json';

const KB = 1024;
const sentence = (text) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

// ------------------------------------------------------------------------------------------------------------------ Schema

const values = (is) => ({ enum: is.values.map(({ value }) => value), enumDescriptions: is.values.map(({ name, does }) => `${name}: ${does}`) });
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
  choice: (is) => ({ type: 'string', ...values(is), ...(is.usual !== undefined && { default: is.usual }) }),
  list: (is) => ({ type: 'array', uniqueItems: true, items: { type: 'string', ...values(is) }, default: is.usual }),
  color: () => defined('color'),
  fill: () => defined('fill'),
  ink: (is) => ({ anyOf: [{ type: 'string', ...values(is) }, { $ref: '#/definitions/color' }], default: is.usual }),
  percent: ({ usual }) => ({ type: 'integer', minimum: 0, maximum: 100, default: usual }),
  number: ({ usual, least, most }) => ({ type: 'integer', minimum: least, maximum: most, default: usual }),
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
};

/** What the drawing called `name` is for. */
function useOf(name) {
  const { does, name: whole } = DRAWN.find((one) => name === one.name || name.startsWith(`${one.name}-`));
  const part = name.slice(whole.length + 1);
  const alone = ['dark', 'light'].includes(part) ? `in the ${part}` : `${part} alone`;
  return `${sentence(does)}${part && `: ${alone}`}.`;
}

const HEX = '#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})';

/** The drawings that come with Glint, by their names. While none are known, any name will do. */
const artIn = (stickers) => (stickers.length > 0 ? { enum: stickers.map((name) => `art:${name}`) } : { pattern: '^art:[a-z][a-z0-9-]*$' });

/** What more than one option can be. `signs` and `stickers` are the names of those there are. */
const definitions = ({ signs, stickers }) => ({
  // An editor shows the color, and lets one choose another.
  color: { type: 'string', format: 'color-hex', pattern: `^${HEX}$` },
  fill: {
    anyOf: [
      { $ref: '#/definitions/color' },
      {
        type: 'string',
        pattern: `^${HEX} to ${HEX}( at ([0-9]|[1-9][0-9]|[12][0-9]{2}|3[0-5][0-9]))?$`,
        description: 'A color that goes to another. The number is the way it goes, round the clock: 0 is up, 90 to the right, 180 down.',
        examples: ['#1b1030 to #ff4d8d', '#1b1030 to #ff4d8d at 90'],
      },
    ],
  },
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
  palette: object(PALETTE),
});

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
      return `A name from [the colors by what they are for](#colors-by-what-they-are-for), **\`${is.usual}\`**, or a color`;
    case 'percent':
      return `0 to 100, **${is.usual}**`;
    case 'number':
      return `${is.least} to ${is.most}, **${is.usual}**`;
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
    ...table(PALETTE),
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
    ...DRAWN.map(({ name, does, of }) => row(`\`${name}\``, sentence(does), code(of, `${name}-`))),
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
