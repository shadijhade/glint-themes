// What this repository knows of Glint, held against Glint's own source: GLINT_SOURCE=<a checkout of Glint> node --test.
// Without a checkout there is nothing to hold it against, and it is passed over.

import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { build, lightened, listOf } from '../scripts/build.mjs';
import { KINDS, PLACES, USUAL, fromHsl, hex, hueOf } from '../scripts/colors.mjs';
import { ROOM, SHADE, readDrawing } from '../scripts/drawings.mjs';
import { BESIDE, COLORED, CUT, ENDS, MUCH_OF } from '../scripts/facts.mjs';
import { HERE } from '../scripts/files.mjs';
import { LIMITS, MUCH, PALETTE, ROLES, ROOT, STICKER, STYLE, USES, VERSION, fileName } from '../scripts/format.mjs';
import { AIR, HEADS, HEARTS, HEFT, TILES, TIMES } from '../scripts/preview.mjs';
import { TAG } from '../scripts/release.mjs';
import { A_FEW, ORDERS, SHADES, SMALL } from '../scripts/shelf.mjs';

const source = process.env.GLINT_SOURCE;
const skip = source ? false : 'GLINT_SOURCE is not set';
const ART = join('crates', 'glint-kit', 'src', 'art');
const text = (...path) => readFileSync(join(source, ...path), 'utf8').replaceAll('\r\n', '\n');
const model = (...path) => text('crates', 'glint-model', 'src', ...path);
const kit = (...path) => text('crates', 'glint-kit', 'src', ...path);

/** What `rule` finds in `code`, which has to be there: where it isn't, this file reads Glint's source no more. */
function find(rule, code) {
  const found = rule.exec(code);
  assert.ok(found, `${rule} is nowhere in Glint's source: this test has to be written anew`);
  return found;
}

/** All that `rule` finds in `code`, which are at least `least`. */
function all(rule, code, least) {
  const found = [...code.matchAll(rule)];
  assert.ok(found.length >= least, `${rule} is ${found.length} times in Glint's source: this test has to be written anew`);
  return found;
}

/** Each `choice!` in `code`, which are at least `least`: its values, their names in Settings, and which is Glint's own. */
function choicesOf(code, least) {
  const each = all(/choice! \{\s*(?:\/\/\/[^\n]*\s*)*(\w+) \{([\s\S]*?)\n\s*\} default (\w+)/g, code, least);
  return new Map(
    each.map(([, name, body, usual]) => {
      const values = all(/^\s*(\w+) "([^"]+)" english!\("([^"]+)"\),/gm, body, 2);
      return [name, { values: values.map(([, , saved, shown]) => [saved, shown]), usual: values.find(([, own]) => own === usual)[2] }];
    }),
  );
}

/** The fields of the struct called `name`, and the type of each. */
function fieldsOf(code, name) {
  const [, body] = find(new RegExp(`pub struct ${name} \\{([\\s\\S]*?)\\n\\}`), code);
  return new Map([...body.matchAll(/pub (\w+): ([^\n]+),/g)].map(([, field, type]) => [field, type]));
}

/** The type of the field at `path` from the struct `root`, such as `glow.strength`, and the struct it is a field `of`. */
function typeAt(code, root, path) {
  let [type, of] = [root, undefined];
  for (const field of path.split('.')) [of, type] = [type, fieldsOf(code, type).get(field)];
  return { type, of };
}

/** What the constant `name` is in `code`, where it is written as a number, as `20_000.`, as `512 * 1024` or as `4 << 20`. */
function number(code, name) {
  const [, written] = find(new RegExp(`const ${name}: \\w+ = ([\\d_. *<]+);`), code);
  const shifted = (part) => part.split('<<').map(Number).reduce((value, by) => value * 2 ** by);
  return written.replaceAll('_', '').split('*').map(shifted).reduce((a, b) => a * b);
}

/** The kind of option each type is that isn't one of a few. */
const KINDS_OF = { Palette: 'palette', 'Option<Color>': 'color', 'Option<Fill>': 'fill', 'Option<Motif>': 'motif', Stickers: 'stickers', Drawings: 'drawings' };

/** That the option `is` is what a field of the `type` can be, one of Glint's `choices` among them. */
function isOf(type, is, choices) {
  if (KINDS_OF[type]) return assert.equal(is.type, KINDS_OF[type], is.key);
  const [, optional, name] = /^(Option<)?(\w+)>?$/.exec(type);
  const isList = name === 'BarParts';
  const own = choices.get(isList ? 'BarPart' : name);
  assert.ok(own, `${is.key} is a ${type}, and nothing here knows what that is`);
  assert.equal(is.type, isList ? 'list' : 'choice', is.key);
  assert.deepEqual(is.values.map((one) => [one.value, one.name]), own.values, is.key);
  return assert.deepEqual(is.usual, isList ? [] : optional ? undefined : own.usual, is.key);
}

// ------------------------------------------------------------------------------------------------------------- The options

test('the options of a style are those of Glint', { skip }, () => {
  const code = model('style.rs');
  const choices = choicesOf(code, 20);
  const [, written] = find(/\bchosen! \{([\s\S]*?)\n\s*\}/, code);
  const options = all(/"(\w+)" => ([\w.]+),/g, written, 40);
  assert.deepEqual(STYLE.map(({ key }) => key), options.map(([, key]) => key));
  for (const [at, [, key, path]] of options.entries()) {
    const is = STYLE[at];
    const { type, of } = typeAt(code, 'Style', path);
    const begins = (as) => find(new RegExp(`impl Default for ${of} \\{[\\s\\S]*?\\b${path.split('.').at(-1)}: ${as},`), code)[1];
    if (type === 'Percent') {
      const [, usual] = find(new RegExp(`impl ${of} \\{[\\s\\S]*?const ${begins('Self::(\\w+)')}: Percent = Percent::new\\((\\d+)\\)`), code);
      assert.deepEqual([is.type, is.usual], ['percent', Number(usual)], key);
    } else if (type === 'bool') {
      assert.deepEqual([is.type, is.usual], ['switch', begins('(true|false)') === 'true'], key);
    } else {
      isOf(type, is, choices);
    }
  }
});

test('the colors a mode can name are those of Glint, and what else it has of its own', { skip }, () => {
  const code = model('style.rs');
  const [, read] = find(/lenient_deserialize!\(Palette \{([\s\S]*?)\n\}\)/, code);
  const options = all(/"(\w+)" => ([\w.]+),/g, read, 20);
  assert.deepEqual(PALETTE.map(({ key }) => key), options.map(([, key]) => key));
  for (const [at, [, , path]] of options.entries()) isOf(typeAt(code, 'Palette', path).type, PALETTE[at], choicesOf(code, 20));
});

test('a sticker says what it says in Glint', { skip }, () => {
  const code = model('style', 'sticker.rs');
  const [, written] = find(/impl Serialize for Sticker \{([\s\S]*?)\n\}/, code);
  assert.deepEqual(STICKER.map(({ key }) => key), all(/serialize_entry\("(\w+)"/g, written, 5).map(([, key]) => key));
  const is = Object.fromEntries(STICKER.map((one) => [one.key, one]));
  const choices = choicesOf(code, 3);
  isOf(fieldsOf(code, 'Sticker').get('at'), is.at, choices);
  isOf(fieldsOf(code, 'Sticker').get('on'), is.on, choices);
  isOf(fieldsOf(code, 'Sticker').get('moves'), is.moves, choices);
  const [, usual] = find(/pub fn new\(draw: Motif\) -> Self \{([\s\S]*?)\n    \}/, code);
  const [, least, most] = find(/const SIZES: [^=]+ = (\d+)\.\.=(\d+);/, code);
  const far = number(code, 'FAR');
  const numbers = (key) => [is[key].usual, is[key].least, is[key].most];
  for (const key of ['x', 'y']) assert.deepEqual(numbers(key), [Number(find(new RegExp(`\\b${key}: (\\d+),`), usual)[1]), -far, far], key);
  assert.deepEqual(numbers('size'), [number(code, 'USUAL_SIZE'), Number(least), Number(most)]);
  assert.deepEqual([is.room.least, is.room.most], [0, number(code, 'ROOMIEST')]);
  assert.match(usual, /turn: 0,\s+flip: false,\s+ink: Ink::default\(\),\s+strength: Percent::ALL,\s+moves: Moves::default\(\),\s+mirrors: true,\s+room: 0,\s+keeps_clear: false,/);
  const said = ['turn', 'flip', 'strength', 'mirrors', 'room', 'keepsClear'].map((key) => is[key].usual);
  assert.deepEqual(said, [0, false, 100, true, 0, false]);
  assert.match(readFileSync(new URL('../scripts/preview.mjs', import.meta.url), 'utf8'), new RegExp(`MOST_CLEAR = ${find(/MOST_CLEAR: f32 = ([\d.]+);/, code)[1]};`));
});

test('a color can be named by what it is for as in Glint', { skip }, () => {
  const code = model('style', 'ink.rs');
  const roles = all(/^\s*\w+ "([a-z]+)" crate::english!\("([^"]+)"\),/gm, code, 10).map(([, value, name]) => [value, name]);
  assert.deepEqual(ROLES.map(({ value, name }) => [value, name]), roles);
  assert.match(code, /Self::Of\(Role::Accent\)/);
  assert.equal(STICKER.find(({ key }) => key === 'color').usual, 'accent');
});

test('a drawing has a use by the names it has one by in Glint', { skip }, () => {
  const code = model('style', 'drawings.rs');
  const named = (rule, least) => all(rule, code, least).map(([, name]) => name);
  const uses = [
    ...named(/const (?:SCENE|PATTERN|HEAD|FOLDER|FILE|PLACE): &'static str = "(\w+)";/g, 6),
    ...named(/"((?:scene|pattern|head)-(?:dark|light))",/g, 6),
    ...named(/KnownId::\w+ => "([a-z-]+)"/g, 7),
    ...named(/Icon::\w+ => "([a-z-]+)"/g, 10),
    ...named(/^    "(place-[a-z]+)",/gm, 10),
  ];
  assert.deepEqual(new Set(USES), new Set(uses));
});

/** A value of the attributes a drawing has that are no number. */
const SAID = {
  d: 'M0 0h1', points: '0 0 1 1', transform: 'rotate(9)', gradientTransform: 'rotate(9)', viewBox: '0 0 9 9', preserveAspectRatio: 'xMinYMin slice', 'mask-type': 'alpha',
  'fill-rule': 'evenodd', 'clip-rule': 'evenodd', 'stroke-linecap': 'round', 'stroke-linejoin': 'bevel', 'stroke-dasharray': '1 2', spreadMethod: 'reflect',
  gradientUnits: 'userSpaceOnUse', clipPathUnits: 'objectBoundingBox', maskUnits: 'userSpaceOnUse', maskContentUnits: 'objectBoundingBox',
  'shape-rendering': 'crispEdges',
};

test('a drawing can have here what it can have in Glint, and as much of it', { skip }, () => {
  const [kinds, links, measure, paint, parts] = ['kinds', 'links', 'measure', 'paint', 'parts'].map((name) => model('style', 'drawing', `${name}.rs`));
  assert.equal(SHADE, number(paint, 'SHADE'));
  assert.deepEqual(ROOM, {
    parts: number(parts, 'MOST_ELEMENTS'),
    stops: number(links, 'MOST_STOPS'),
    deep: number(parts, 'DEEPEST'),
    deepDrawn: number(measure, 'DEEPEST_DRAWN'),
    drawn: number(measure, 'MOST_DRAWN'),
    bytes: number(measure, 'BYTES_FOR_AN_ELEMENT'),
    sheet: number(measure, 'COST_OF_A_SHEET'),
  });
  const read = (inside) => readDrawing(`<svg viewBox="0 0 9 9">${inside}<path d="M0 0h1"/></svg>`);
  const namesIn = (rule, one, least) => all(one, find(rule, kinds)[1], least).map(([, name]) => name);
  const names = [...namesIn(/fn tag\(self\)([\s\S]*?)\n    \}\n/, /=> "(\w+)",/g, 15), ...namesIn(/("title"[\s\S]*?) => Self::LeftOut/, /"([\w-]+)"/g, 5)];
  // But for <svg> itself, a pattern, which Glint has a sentence for too, and a style sheet, which its Theme Studio takes apart.
  for (const name of names.filter((one) => !['svg', 'pattern', 'style'].includes(one))) assert.deepEqual(read(`<${name}/>`).problems, [], name);
  for (const [, name] of all(/\("([\w-]+)", /g, kinds, 40)) {
    const said = ` ${name}="${SAID[name] ?? 3}"`;
    assert.ok(read(`<g${said}/>`).drawing?.inside.includes(said), `${name} of a drawing is lost here`);
  }
});

test('what stands at the top of a file is what Glint reads there', { skip }, () => {
  const code = model('style', 'file.rs');
  const [, fields] = find(/fn from_fields\(root: &Map<String, Value>\) -> Self \{([\s\S]*?)\n    \}\n/, code);
  const reads = all(/(?:line\(|read\(root, )"(\w+)"/g, fields, 5).map(([, key]) => key);
  assert.deepEqual(new Set(ROOT.map(({ key }) => key)), new Set([...reads, 'tags']));
  assert.equal(VERSION, number(code, 'VERSION'));
  for (const [key, name] of [['mode', 'Theme'], ['backdrop', 'Backdrop'], ['textWeight', 'TextWeight']]) {
    const [, body] = find(new RegExp(`pub enum ${name} \\{([\\s\\S]*?)\\n\\}`), model('store', 'settings.rs'));
    const values = all(/^\s*([A-Z]\w+),/gm, body, 2).map(([, value]) => value.toLowerCase());
    assert.deepEqual(ROOT.find((is) => is.key === key).values.map(({ value }) => value), values, key);
  }
});

test('nothing here can be longer or more than Glint takes', { skip }, () => {
  const [file, sticker, drawings, drawing, list] = [
    ...['file.rs', 'sticker.rs', 'drawings.rs', 'drawing.rs'].map((name) => model('style', name)),
    text('crates', 'glint-core', 'src', 'themes.rs'),
  ];
  assert.deepEqual(LIMITS, {
    bytes: number(file, 'MOST_BYTES'),
    name: number(file, 'LONGEST_NAME'),
    author: number(file, 'LONGEST_NAME'),
    about: number(file, 'LONGEST_ABOUT'),
    font: number(file, 'LONGEST_FONT'),
    tags: number(file, 'MOST_TAGS'),
    tag: number(file, 'LONGEST_TAG'),
    words: number(sticker, 'LONGEST_WORDS'),
    emoji: number(sticker, 'LONGEST_EMOJI'),
    stickers: number(sticker, 'MOST'),
    drawings: number(drawings, 'MOST'),
    drawing: number(drawing, 'MOST_BYTES'),
    drawingName: number(sticker, 'LONGEST_NAME'),
    list: number(list, 'MOST_OF_A_LIST'),
  });
});

test('the list says of a theme what Glint reads there, and is where Glint asks for it', { skip }, (t) => {
  const [, reads] = find(/impl Listed \{([\s\S]*?)\n\}\n/, model('style', 'file.rs'));
  const keys = new Set(all(/(?:text\(|count\(|get\()"(\w+)"\)/g, reads, 4).map(([, key]) => key));
  const theme = { glint: 'theme', version: 1, name: 'Harbor', style: { drawings: { moon: `<svg>${' '.repeat(MUCH - 100)}</svg>`, sun: `<svg>${' '.repeat(200)}</svg>` } } };
  const counts = { themes: { 'harbor.json': { base: 0, asset: 1, seen: 3, added: '2026-12-01', days: [] } } };
  const [listed] = lightened(listOf([{ file: 'harbor.json', text: JSON.stringify(theme) }], counts, Date.UTC(2026, 11, 22)).themes);
  assert.deepEqual(new Set(Object.keys(listed).filter((key) => !(key in theme))), keys);

  const code = text('crates', 'glint-core', 'src', 'themes.rs');
  const address = (name) => find(new RegExp(`const ${name}: &str = "([^"]+)";`), code)[1];
  const site = readFileSync(join(import.meta.dirname, '..', 'site', 'site.js'), 'utf8');
  const [, repository] = find(/const REPOSITORY = '([^']+)';/, site);
  const [, owner, name] = find(/^https:\/\/github\.com\/([^/]+)\/([^/]+)$/, repository);
  const [, list] = find(/address\(LIST, "([^"]+)"\)/, code);
  assert.deepEqual(
    [`${address('LIST')}/${list}`, address('FILES'), address('NEW_FILE')],
    [`https://${owner}.github.io/${name}/index.json`, `${repository}/releases/download/${TAG}`, `${repository}/new/master/themes`],
  );
  assert.ok(site.includes(`/releases/download/${TAG}\``) && site.includes('/new/master/themes?filename='), 'and the gallery sends people to the same places');

  // The theme that is listed without its drawings is whole beside the list, and its page is where Glint links to.
  const out = mkdtempSync(join(tmpdir(), 'glint-themes-'));
  t.after(() => rmSync(out, { recursive: true, force: true, maxRetries: 5 }));
  build({ ...listOf([{ file: 'harbor.json', text: JSON.stringify(theme) }], counts, Date.UTC(2026, 11, 22)) }, { out });
  const [, whole] = find(/of_file\(LIST, &format!\("([^"]+)", listed\.file\), listed\)/, code);
  assert.deepEqual(JSON.parse(readFileSync(join(out, whole.replace('{}', 'harbor.json')), 'utf8')), theme);
  const [, page] = find(/format!\("\{LIST\}\/#\{\}", file\.strip_suffix\("([^"]+)"\)/, code);
  assert.equal(page, '.json', 'the page of a theme is called as its file without that');
});

test("a theme's file is called what Glint calls it", { skip }, () => {
  const [, pairs] = find(/fn a_themes_file_is_named_after_it\(\) \{\s*for \(name, file\) in \[([\s\S]*?)\n\s*\]/, model('style', 'tests.rs'));
  for (const [, name, file] of all(/\("([^"]*)", "([^"]*)"\)/g, pairs, 3)) {
    // A name without a letter of a file's name is theme.json in Glint. Here only one could be called that, so none is.
    assert.equal(fileName(name), file === 'theme.json' ? undefined : file, name);
  }
});

// -------------------------------------------------------------------------------------------------------------- The colors

/** A number as Rust writes it: `0x000e_a5e9` is #0ea5e9. */
const colorOf = (number) => `#${number.replaceAll('_', '').slice(-6)}`;

test('a window nobody chose a color for has the ones it has in Glint', { skip }, () => {
  const code = kit('theme.rs');
  for (const mode of ['dark', 'light']) {
    const [, body] = find(new RegExp(`pub fn ${mode}\\(\\) -> Self \\{([\\s\\S]*?)\\n    \\}`), code);
    const is = (name) => {
      const [, ...parts] = find(new RegExp(`\\b${name}(?:: | = )hsl\\(([\\d.]+), ([\\d.]+), ([\\d.]+)\\)`), body);
      const [h, s, l] = parts.map(Number);
      return hex(fromHsl([h / 360, s / 100, l / 100]));
    };
    const theirs = { window: is('chrome'), sheet: is('background'), panel: is('popover'), text: is('foreground'), accent: is('primary') };
    assert.deepEqual(Object.fromEntries(Object.entries(USUAL[mode]).map(([key, color]) => [key, hex(color)])), theirs, mode);
  }
});

test('each hue ends on the wheel where it does in Glint', { skip }, () => {
  const [, ends, hues] = find(/const ENDS: \[f64; \d+\] = \[([^\]]+)\];[\s\S]*?let hues = \[([^\]]+)\];/, model('style.rs'));
  const [numbers, names] = [ends.split(',').map(Number), all(/self\.(\w+)/g, hues, 8).map(([, name]) => name)];
  assert.equal(numbers.length, names.length);
  // Each hue has a color that tells it from the others.
  const palette = Object.fromEntries(names.map((name, at) => [name, [at, at, at]]));
  for (let turn = 0.5; turn < 360; turn += 1) {
    const at = numbers.findIndex((end) => turn < end);
    assert.deepEqual(hueOf(palette, fromHsl([turn / 360, 1, 0.5])), palette[names[Math.max(at, 0)]], `at ${turn} degrees`);
  }
  assert.equal(hueOf(palette, [128, 120, 124]), undefined, 'a gray has none');
});

test('each kind of file and each place has the color it has in Glint', { skip }, () => {
  const theme = kit('theme.rs');
  const shades = new Map(all(/^\s*\w+ "([a-z]+-\d+)" 0x([\da-f_]+),/gm, theme, 20).map(([, name, number]) => [name, colorOf(number)]));
  const files = model('file_types.rs');
  const words = new Map(all(/const (\w+): &str =\s*"([^"]+)"/g, files, 1).map(([, name, list]) => [name, list]));
  const tones = new Map();
  for (const [, list, name, tone] of all(/(?:"([a-z\d ]+)"|([A-Z_]+)),\s*kind\((?:(?!kind\()[\s\S])*?"([a-z][^"]*text-[^"]*|text-[^"]*)",\s*\)/g, files, 20)) {
    for (const ending of (list ?? words.get(name) ?? '').split(' ')) tones.set(ending, tone);
  }
  const endings = {
    image: 'png', video: 'mp4', audio: 'mp3', archive: 'zip', pdf: 'pdf', document: 'docx', sheet: 'xlsx', slides: 'pptx',
    json: 'json', code: 'ts', program: 'exe', font: 'ttf', database: 'db',
  };
  assert.deepEqual(Object.keys(KINDS).sort(), Object.keys(endings).sort());
  for (const [kind, [light, dark]] of Object.entries(KINDS)) {
    const tone = tones.get(endings[kind]);
    assert.ok(tone, `Glint has a kind for .${endings[kind]}`);
    const usual = /(?:^| )text-([a-z]+-\d+)/.exec(tone)[1];
    assert.deepEqual([light, dark], [shades.get(usual), shades.get(/dark:text-([a-z]+-\d+)/.exec(tone)?.[1] ?? usual)], kind);
  }

  const [, hues] = find(/fn place_hue\(place: Place\) -> Hsla \{([\s\S]*?)\n\}/, theme);
  const places = new Map(all(/([^\n]+) => 0x([\da-f_]+),/g, hues, 10).flatMap(([, who, number]) => all(/(\w+)(?=\)| \||$)/g, who, 1).map(([, name]) => [name.toLowerCase(), colorOf(number)])));
  for (const [place, color] of Object.entries(PLACES)) assert.equal(color, places.get(place === 'bin' ? 'recyclebin' : place), place);
});

// ------------------------------------------------------------------------------------------------------------ The drawings

test('corners are as round, and rows as high, as they are in Glint', { skip }, () => {
  const code = model('style.rs');
  const [, corners] = find(/pub const fn times\(self\) -> f32 \{\s*match self \{([\s\S]*?)\}/, code);
  assert.deepEqual(TIMES, Object.fromEntries(all(/Self::(\w+) => ([\d.]+),/g, corners, 3).map(([, name, times]) => [name.toLowerCase(), Number(times)])));
  const [, rows] = find(/pub const fn row\(self, usual: f32\) -> f32 \{\s*match self \{([\s\S]*?)\}/, code);
  const air = all(/Self::(\w+) => usual(?: ([+-]) ([\d.]+))?,/g, rows, 2).map(([, name, sign, rems]) => [name.toLowerCase(), Number(`${sign ?? ''}${rems ?? 0}`) * 16]);
  assert.deepEqual(AIR, Object.fromEntries(air));
});

test('a head is as large, and the name in it as heavy, as in Glint', { skip }, () => {
  const code = text('crates', 'glint-views', 'src', 'components', 'pane_head', 'draw.rs');
  const [, looks] = find(/fn of\(size: HeadSize, short: bool\) -> Self \{([\s\S]*?)\n    \}\n/, code);
  // What is measured in rem has 16 pixels in it, and what is air 4.
  const units = { picture: 16, title: 16, line: 16, over: 4, under: 4, gap: 4 };
  const measures = (body) => ({
    ...Object.fromEntries(all(/\b(picture|title|line|over|under|gap): ([\d.]+),/g, body, 6).map(([, name, size]) => [name, Number(size) * units[name]])),
    ...(body.includes('facts: ') && { facts: { XS: 12, SM: 14 }[find(/facts: theme::size::(\w+)/, body)[1]] }),
  });
  const usual = measures(find(/let regular = Self \{([\s\S]*?)\}/, looks)[1]);
  const others = all(/HeadSize::(\w+) => Self \{([\s\S]*?)\}/g, looks, 3).map(([, name, body]) => [name.toLowerCase(), { ...usual, ...measures(body) }]);
  const small = { ...usual, ...measures(find(/_ if short => Self \{([\s\S]*?)\}/, looks)[1]), isOneLine: true };
  assert.deepEqual(HEADS, { small, regular: usual, ...Object.fromEntries(others) });

  const [, weights] = find(/const fn heft\(weight: HeadWeight\) -> FontWeight \{([\s\S]*?)\n\}/, code);
  const heavy = { LIGHT: 300, NORMAL: 400, MEDIUM: 500, SEMIBOLD: 600, BOLD: 700, EXTRA_BOLD: 800, BLACK: 900 };
  assert.deepEqual(HEFT, Object.fromEntries(all(/HeadWeight::(\w+) => FontWeight::(\w+),/g, weights, 4).map(([, name, how]) => [name.toLowerCase(), heavy[how]])));
});

test('patterns are as large and as plain, and heads show as much of a scene, as in Glint', { skip }, () => {
  const tiles = all(/tile!\("(\w+)", (\d+) x (\d+), \d+, ([\d.]+)\)/g, kit('art', 'pattern.rs'), 10);
  assert.deepEqual(TILES, Object.fromEntries(tiles.map(([, name, wide, high, weight]) => [name, [Number(wide), Number(high), Number(weight)]])));
  const [, hearts] = find(/const fn heart\(scene: style::Scene\) -> f32 \{\s*match scene \{([\s\S]*?)\n    \}/, kit('art', 'scene.rs'));
  const at = Object.fromEntries(all(/([^=]+)=> ([\d.]+),/g, hearts, 2).flatMap(([, who, much]) => all(/Scene::(\w+)/g, who, 1).map(([, name]) => [name.toLowerCase(), Number(much)])));
  for (const { value } of STYLE.find(({ key }) => key === 'scene').values) assert.equal(HEARTS[value] ?? 0.68, at[value], value);
});

test('covers are laid out, and show the part of a long drawing, by the numbers Glint has', { skip }, () => {
  /** The number that `name` is in the module `file` here. */
  const own = (file, name) => Number(find(new RegExp(`^const ${name} = ([\\d.]+);`, 'm'), readFileSync(join(HERE, 'scripts', `${file}.mjs`), 'utf8'))[1]);
  const same = (code, file, names) => {
    for (const [glint, here] of Object.entries(names)) assert.equal(own(file, here), number(code, glint), `${here} in ${file}.mjs, ${glint} in Glint`);
  };
  const focus = kit('art', 'focus.rs');
  same(focus, 'focus', { FAR: 'FAR', HIGH: 'HIGH', WIDE: 'WIDE', MORE: 'MORE', AT_EDGE: 'AT_EDGE' });
  const cover = text('crates', 'glint-views', 'src', 'components', 'miniature', 'cover.rs');
  same(cover, 'poster', { SMALLEST: 'SMALLEST', LINE: 'LINE', WORTH: 'WORTH', WORDS: 'WORDS', ALONG: 'ALONG', NOTED: 'NOTED', NAMES: 'NAMES', UNDER: 'UNDER', PLAIN: 'PLAIN', LIES: 'LIES' });
  const [, pad, largest] = find(/const POSTER: Self = Self \{\s*pad: ([\d.]+),\s*largest: ([\d.]+),/, cover);
  assert.deepEqual([own('poster', 'PAD'), own('poster', 'LARGEST')], [Number(pad), Number(largest)]);
  const stuck = text('crates', 'glint-views', 'src', 'components', 'miniature', 'cover', 'stuck.rs');
  same(stuck, 'poster', { LARGEST: 'GROWS', BROAD: 'BROAD', TALL: 'MAIN', TO_THE_END: 'TO_THE_END' });
});

test('a theme is of the same colors, and stands and is found by the same rules, as in Glint', { skip }, () => {
  const shade = model('style', 'shade.rs');
  const names = choicesOf(shade, 1).get('Shade').values;
  assert.deepEqual(Object.entries(SHADES), names);
  const [, ends] = find(/const ENDS: \[\(f64, Shade\); \d+\] = \[([\s\S]*?)\n\];/, shade);
  assert.deepEqual(ENDS, all(/\(([\d.]+), Shade::(\w+)\)/g, ends, 8).map(([, end, name]) => [Number(end), name.toLowerCase()]));
  assert.deepEqual(MUCH_OF, { window: number(shade, 'WINDOW'), sheet: number(shade, 'SHEET'), bar: number(shade, 'BAR'), sign: number(shade, 'SIGN') });
  assert.equal(BESIDE, number(shade, 'BESIDE'));

  const shelf = model('style', 'shelf.rs');
  assert.deepEqual([COLORED, CUT, A_FEW], [number(shelf, 'COLORED'), number(shelf, 'CUT'), number(shelf, 'A_FEW')]);
  assert.deepEqual(Object.values(ORDERS).map(({ name }) => name), choicesOf(shelf, 1).get('Order').values.map(([, name]) => name));
  // What the day of each theme goes by.
  const [, first, times, by] = find(/bytes\.fold\(0x([\da-f_]+)_u64,[\s\S]*?wrapping_mul\(0x([\da-f_]+)\)[\s\S]*?mixed \^ \(mixed >> (\d+)\)/, shelf);
  const here = readFileSync(join(HERE, 'scripts', 'shelf.mjs'), 'utf8');
  for (const part of [`0x${first.replaceAll('_', '')}n`, `0x${times.replaceAll('_', '').replace(/^0+/, '')}n`, `mixed >> ${by}n`]) assert.ok(here.includes(part), part);

  // The words nothing is looked for by.
  const speech = model('style', 'make', 'speech.rs');
  const said = ['small', 'asking'].flatMap((which) => {
    const [, words] = find(new RegExp(`const fn ${which}\\(self\\)[\\s\\S]*?Self::English => \\{\\s*"([^"]+)"`), speech);
    return words.replace(/\\\s*/g, '').split(' ');
  });
  assert.deepEqual([...SMALL].sort(), said.sort());
});

test('the drawings here are the ones Glint has', { skip }, () => {
  /** The drawings in the folder `art`, by their paths in it. */
  const drawingsIn = (art) => {
    const parts = ['patterns', 'scenes', 'looks', 'stickers'].filter((part) => existsSync(join(art, part)));
    const paths = parts.flatMap((part) => readdirSync(join(art, part), { recursive: true }).map((path) => join(part, path)));
    const drawn = paths.filter((path) => /[\\/](?:[a-z][a-z0-9-]*\.svg|signs\.txt)$/.test(path)).sort();
    return new Map(drawn.map((path) => [path.replaceAll('\\', '/'), readFileSync(join(art, path), 'utf8').replaceAll('\r\n', '\n')]));
  };
  const [theirs, ours] = [join(source, ART), join(import.meta.dirname, '..', 'art')].map(drawingsIn);
  assert.ok(theirs.size > 20, 'Glint has them somewhere else now: this test has to be written anew');
  assert.deepEqual([...ours.keys()], [...theirs.keys()], 'run scripts/sync-art.mjs');
  for (const [path, drawing] of theirs) assert.ok(ours.get(path) === drawing, `art/${path} is another in Glint: run scripts/sync-art.mjs`);
});
