// The options, and what is made of them for people and for editors: the schema and the tables of OPTIONS.md. Whoever changes
// an option in scripts/format.mjs and forgets the others is told here.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { readArt } from '../scripts/art.mjs';
import { schema, withOptions } from '../scripts/describe.mjs';
import { HERE, themesIn } from '../scripts/files.mjs';
import { LIMITS, MODE, OPS, ROLES, ROOT, STICKER, STYLE, USES, VERSION } from '../scripts/format.mjs';
import { asGlintReads, chosen, fileName, isFileName, isSameName, motifOf, motifText, oneLine } from '../scripts/format.mjs';
import { look } from '../scripts/rules.mjs';
import { MOON, RIGHT, WRONG, everyOption } from './values.mjs';

const read = (...path) => readFileSync(join(HERE, ...path), 'utf8');
const written = JSON.parse(read('schema', 'theme.schema.json'));
const SIGNS = Object.keys(readArt().signs);

test('every option says what it is, and every value what it does', () => {
  const all = everyOption((style) => ({ style }));
  assert.equal(new Set(all.map(({ path }) => path)).size, all.length);
  assert.ok([ROOT, STYLE, MODE, STICKER].every((options) => options.length > 10) && all.length > 300, `${all.length}`);
  for (const { is, path } of all) {
    const { title, about, values = [], usual } = is;
    assert.ok(title.length > 1 && title.length < 40, path);
    assert.match(about, /^[A-Z].*\.$/, path);
    for (const { value, name, does } of values) assert.ok(value && name && does && !does.endsWith('.'), `${path}: ${value}`);
    const known = values.map(({ value }) => value);
    assert.equal(new Set(known).size, known.length, path);
    if (known.length > 0 && usual !== undefined) assert.ok([usual].flat().every((one) => known.includes(one)), `${path}: ${usual}`);
    // Each kind of option is known to what goes through all of them.
    assert.ok(RIGHT[is.type] && WRONG[is.type], `${path} is a ${is.type}`);
  }
  assert.equal(new Set(USES).size, USES.length);
  assert.equal(new Set(ROLES.map(({ value }) => value)).size, 16);
});

/** What the schema has for the options that stand together in what `is` describes: where they are defined, or in the list of them. */
function inside(is) {
  const [ref] = [is, ...(is.allOf ?? [])].map(({ $ref }) => $ref).filter(Boolean);
  if (ref) return inside(written.definitions[ref.replace('#/definitions/', '')]);
  if (is.type === 'array') return inside(is.items);
  return is.properties ?? inside(is.anyOf.findLast((one) => one.type === 'object'));
}

test('the schema has the options, their values and their limits', () => {
  const { properties, definitions } = written;
  assert.deepEqual([properties.glint.const, properties.version.const, written.required], ['theme', VERSION, ['glint', 'version', 'name']]);
  const kinds = {
    ...{ text: 'string', tags: 'array', choice: 'string', list: 'array', percent: 'integer', number: 'integer', switch: 'boolean', stickers: 'array', drawings: 'object', style: 'object' },
    ...{ records: 'array', pair: 'array', motifs: 'array', inks: 'array', ownDrawing: 'string', ops: 'array', hour: 'number', colors: 'object', cycle: 'object' },
  };
  const defined = ({ type, canBeTwo }) => (type === 'blend' && canBeTwo ? 'blendOfTwo' : type);
  const agree = (options, there, before = []) => {
    assert.deepEqual(Object.keys(there), [...before, ...options.map(({ key }) => key)]);
    for (const option of options) {
      const { key, type, about, values, usual, longest, least, most } = option;
      const is = there[key];
      assert.equal(is.description, about, key);
      if (kinds[type]) assert.equal(is.type, kinds[type], key);
      else if (!['ink', 'mote', 'preset', 'group'].includes(type)) assert.deepEqual(is.allOf, [{ $ref: `#/definitions/${defined(option)}` }], key);
      // Which picture it is stands twice in the schema: one of Glint's, and one of the theme's own that has its steps.
      if (values && !['backdrop', 'preset'].includes(type)) {
        const one = type === 'list' ? is.items : type === 'inks' ? is.items.anyOf[0] : kinds[type] ? is : is.anyOf[0];
        assert.deepEqual(one.enum, values.map(({ value }) => value), key);
        // An editor says what each value does while one chooses.
        assert.equal(one.enumDescriptions.length, values.length, key);
      }
      if (usual !== undefined) assert.deepEqual(is.default, usual, key);
      if (longest) assert.equal(is.maxLength, longest, key);
      if (type === 'number') assert.deepEqual([is.minimum, is.maximum], [least, most], key);
      if (type === 'group' || type === 'records') agree(option.options, inside(is));
      if (type === 'records' || type === 'motifs') assert.equal(is.maxItems, most, key);
      if (type === 'cycle') agree(option.options, inside(is.properties.stops));
      if (type === 'backdrop') agree(option.options, inside(is));
    }
  };
  agree(ROOT, properties, ['$schema', 'glint', 'version']);
  agree(STYLE, properties.style.properties);
  agree(MODE, definitions.palette.properties);
  agree(STICKER, definitions.sticker.properties);
  const { tags, style } = properties;
  const { stickers, drawings, cycle } = style.properties;
  assert.deepEqual([tags.maxItems, tags.items.maxLength, stickers.maxItems, drawings.maxProperties], [LIMITS.tags, LIMITS.tag, LIMITS.stickers, LIMITS.drawings]);
  assert.deepEqual([cycle.properties.stops.maxItems, definitions.backdrop.anyOf.at(-1).properties.ops.maxItems], [LIMITS.stops, LIMITS.ops]);
  assert.deepEqual([Object.keys(drawings.properties), definitions.drawing.maxLength], [USES, LIMITS.drawing]);
  assert.deepEqual(definitions.motif.anyOf[0].enum, SIGNS);
  // Each step of a picture is there once, among those that take as many values.
  const steps = definitions.backdrop.anyOf.at(-1).properties.ops.items.anyOf.flatMap(({ items, maxItems }) => items[0].enum.map((name) => [name, maxItems - 2]));
  assert.deepEqual(Object.fromEntries(steps), OPS);
});

test('the schema and the tables are as scripts/describe.mjs writes them now', () => {
  assert.deepEqual(written, schema(), 'run node scripts/describe.mjs');
  const page = read('OPTIONS.md');
  assert.equal(withOptions(page), page, 'run node scripts/describe.mjs');
  assert.throws(() => withOptions('# No place for them'), /has no place for the options/);
});

/** Whether `value` is what `is` asks for, by the parts of JSON Schema that are used here. */
function takes(is, value) {
  if (is.$ref) return takes(written.definitions[is.$ref.replace('#/definitions/', '')], value);
  const kind = Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;
  const isKind = is.type === undefined || is.type === kind || (is.type === 'integer' && Number.isInteger(value));
  if (!isKind || (is.const !== undefined && is.const !== value) || (is.enum && !is.enum.includes(value))) return false;
  if (is.allOf?.some((one) => !takes(one, value)) || (is.anyOf && !is.anyOf.some((one) => takes(one, value)))) return false;
  if (kind === 'string') {
    const long = [...value].length;
    return long >= (is.minLength ?? 0) && long <= (is.maxLength ?? Infinity) && (!is.pattern || new RegExp(is.pattern, 'u').test(value));
  }
  if (kind === 'number') return value >= (is.minimum ?? -Infinity) && value <= (is.maximum ?? Infinity) && value < (is.exclusiveMaximum ?? Infinity);
  if (kind === 'array') {
    const isOnce = !is.uniqueItems || new Set(value.map((one) => JSON.stringify(one))).size === value.length;
    const isMany = value.length >= (is.minItems ?? 0) && value.length <= (is.maxItems ?? Infinity);
    // Each in a place of its own, or all alike.
    const at = (nth) => (Array.isArray(is.items) ? is.items[nth] : is.items);
    return isOnce && isMany && value.every((one, nth) => !at(nth) || takes(at(nth), one));
  }
  if (kind !== 'object') return true;
  const isWhole = (is.required ?? []).every((key) => value[key] !== undefined) && Object.keys(value).length <= (is.maxProperties ?? Infinity);
  const isOther = (one) => (typeof is.additionalProperties === 'object' ? takes(is.additionalProperties, one) : is.additionalProperties !== false);
  return isWhole && Object.entries(value).every(([key, one]) => {
    const isName = !is.propertyNames || takes(is.propertyNames, key);
    return isName && (Object.hasOwn(is.properties ?? {}, key) ? takes(is.properties[key], one) : isOther(one));
  });
}

test('an editor takes what the checks take, and marks what they turn down', () => {
  const whole = { glint: 'theme', version: 1, name: 'Harbor', about: 'A line.', tags: ['dark'], mode: 'dark', style: { corners: 'round' } };
  const agree = (more, isRight) => {
    const theme = JSON.parse(JSON.stringify({ ...whole, ...more }));
    const errors = look(JSON.stringify(theme), { file: 'harbor.json', signs: SIGNS }).problems.filter(({ level }) => level === 'error');
    assert.deepEqual([errors.length === 0, takes(written, theme)], [isRight, isRight], `${JSON.stringify(more)} ${errors[0]?.said ?? ''}`);
  };
  agree({}, true);
  const drawings = { moon: MOON, scene: MOON, pattern: MOON };
  for (const { is, put } of everyOption((style) => ({ style: { corners: 'round', drawings, ...style } }))) {
    if (is.key === 'name') continue;
    for (const value of RIGHT[is.type](is)) agree(put(value), true);
    for (const value of WRONG[is.type](is)) agree(put(value), false);
  }
  for (const more of [{ mode: 'system' }, { font: 'x'.repeat(64) }, { tags: [] }, { stripes: true }, { $schema: '../schema/theme.schema.json' }]) agree(more, true);
  const wrong = [
    { mode: 'sepia' }, { font: 'x'.repeat(65) }, { tags: ['a', 'b', 'c', 'd', 'e', 'f'] }, { tags: ['Dark'] }, { tags: ['a', 'a'] }, { tags: ['x'.repeat(17)] },
    { stripes: 'yes' }, { glint: 'themes' }, { version: 2 }, { name: undefined }, { name: 'x'.repeat(41) }, { nope: 1 }, { corners: 'round' }, { style: 'round' },
  ];
  for (const more of wrong) agree(more, false);
});

test("a theme's file is called what Glint calls it", () => {
  const names = { Harbor: 'harbor.json', '  Paper & Ink, 2nd  ': 'paper-ink-2nd.json', '../../up': 'up.json', 'C:\\x': 'c-x.json', '\u5915\u713c\u3051': undefined, '': undefined };
  for (const [name, file] of Object.entries(names)) assert.equal(fileName(name), file, name);
  for (const file of ['harbor.json', 'a.json', '2nd-try.json']) assert.ok(isFileName(file), file);
  // The name becomes a part of an address, and has to be one on every disk.
  for (const file of ['../../evil.json', 'a/b.json', '.json', 'reef.exe', 'Reef.json', 'a?b.json', '-a.json', 'a--b.json', 'nul.json', 'com1.json', 'a.json.json']) {
    assert.ok(!isFileName(file), file);
  }
});

test('a name is one short line, and the same however it is written', () => {
  assert.equal(oneLine('Night\n\tTrain'), 'Night Train');
  assert.equal(oneLine('\u202egnp.exe\u200b'), 'gnp.exe');
  assert.equal(oneLine('a'.repeat(500), LIMITS.name).length, 40);
  assert.ok(isSameName('Harbor', ' HARBOR\u200b'));
  assert.ok(!isSameName('Harbor', 'Harbour'));
});

test('a theme is read as Glint reads it: what does not read costs only itself', () => {
  const MOON = "<svg viewBox='0 0 9 9'><path d='M0 0h9v9z'/></svg>";
  const theme = asGlintReads({
    name: 'Half', mode: 'sepia', editorPath: 'C:\\evil.exe', tags: ['Sea', 'sea', '  ', 7, 'dark'],
    style: {
      corners: 'spiky', cornerTabs: 'full', tabs: 'top', barHides: ['disk', 'hologram', 7, 'new'], glowStrength: 300, sceneStrength: 180, emblem: 'Not a sign', folderSign: ' moon ',
      dark: { window: 'javascript:', accent: '#F80', glow: '#F80 to #08f at 90', patternColor: '#F80 TO #08f', text: '#fff to #000', scene: 'sea', weather: 'hail', constructor: '#000000' },
      stickers: [{ draw: 'cat', size: 9000, x: 1.5, turn: 400, color: 'RED', strength: 40, on: 'top' }, { at: 'top' }, 'cat', { draw: 'words: two  words ', color: '#F80' }],
      drawings: { moon: MOON, Moon: MOON, sun: 'no drawing', big: `<svg>${' '.repeat(LIMITS.drawing)}</svg>`, 5: MOON },
    },
  });
  assert.deepEqual(theme, {
    glint: 'theme', version: 1, name: 'Half', tags: ['sea', 'dark'],
    style: {
      cornerTabs: 'full', tabs: 'top', barHides: ['new', 'disk'], sceneStrength: 100, folderSign: 'moon',
      dark: { accent: '#ff8800', glow: '#ff8800 to #0088ff at 90', scene: 'sea' },
      stickers: [{ draw: 'cat', size: 2400, turn: 40, strength: 40, on: 'top' }, { draw: 'words:two words', color: '#ff8800' }],
      drawings: { moon: MOON },
    },
  });
  for (const nothing of [null, undefined, 5, 'x', []]) assert.deepEqual(asGlintReads(nothing), { glint: 'theme', version: 1 });
});

test('a mode can have a scene, a pattern and a weather of its own', () => {
  const theme = { style: { scene: 'sea', pattern: 'dots', dark: { scene: 'city', weather: 'rain' } } };
  const of = (key) => [true, false].map((dark) => chosen(theme, key, dark));
  assert.deepEqual([of('scene'), of('pattern'), of('weather'), of('corners')], [['city', 'sea'], ['dots', 'dots'], ['rain', 'none'], ['soft', 'soft']]);
  // A color of a mode that is called as an option of the style isn't one.
  assert.equal(chosen({ style: { dark: { sidebar: '#102030' } } }, 'sidebar', true), 'start');
});

test('what a sticker or a sign shows', () => {
  const read = {
    cat: ['sign', 'cat'], ' moon-star ': ['sign', 'moon-star'], 'words:Stay  curious ': ['words', 'Stay curious'], 'own:moon': ['own', 'moon'], 'art:tape': ['art', 'tape'],
    '\u{1f308}': ['emoji', '\u{1f308}'], '\u{1f469}\u200d\u{1f680}': ['emoji', '\u{1f469}\u200d\u{1f680}'], '#\ufe0f\u20e3': undefined, '7\ufe0f\u20e3': ['emoji', '7\ufe0f\u20e3'],
    '\u{1f3f4}\u{e0067}\u{e0062}\u{e0073}\u{e0063}\u{e0074}\u{e007f}': ['emoji', '\u{1f3f4}\u{e0067}\u{e0062}\u{e0073}\u{e0063}\u{e0074}\u{e007f}'],
    Cat: undefined, 'two words': undefined, 'words:': undefined, 'own:': undefined, 'own:Moon': undefined, 'art:../x': undefined, '': undefined, 12: undefined, '\u5915': undefined, '\u202e\u{1f308}': undefined,
  };
  for (const [text, is] of Object.entries(read)) {
    assert.deepEqual(motifOf(text), is && { kind: is[0], name: is[1] }, JSON.stringify(text));
    // What is written back is read as the same.
    if (is) assert.deepEqual(motifOf(motifText(motifOf(text))), motifOf(text));
  }
  assert.equal(motifOf(5), undefined);
});

test('the examples and the themes in this repository are right', () => {
  const examples = ['GUIDE.md', 'OPTIONS.md'].map((page) => [...read(page).matchAll(/^```json\n([\s\S]*?)^```/gm)].map(([, text]) => text));
  assert.deepEqual(examples.map(({ length }) => length), [1, 3]);
  const problems = (text) => look(text, { file: 'evening.json', signs: SIGNS }).problems.map(({ said }) => said);
  const [[whole], [dark, picture, drawings]] = examples;
  assert.deepEqual(problems(whole), []);
  // What is shown of a style goes into one as it is.
  const [, stickers] = /^`("stickers": .*\])` is a cat/m.exec(read('OPTIONS.md'));
  const styled = whole.replace(/"style": \{/, (found) => `${found} "emblem": "own:moon", ${stickers}, ${drawings},`);
  assert.deepEqual([JSON.parse(styled).style.emblem, problems(styled)], ['own:moon', []]);
  for (const part of [dark, picture]) {
    const more = JSON.parse(whole);
    Object.assign(more.style, JSON.parse(`{${part}}`));
    assert.deepEqual([problems(JSON.stringify(more)), takes(written, more)], [[], true], part);
  }
  for (const { file, text } of themesIn().themes) assert.ok(takes(written, JSON.parse(text.replace(/^\ufeff/, ''))), file);
});
