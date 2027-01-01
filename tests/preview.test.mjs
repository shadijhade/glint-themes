// The pictures of the window. Whether one looks right has to be looked at; what can be said without looking is said here: each
// is a whole picture that asks for nothing from anywhere, every option is seen in it, and what a stranger wrote stays text.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { readArt } from '../scripts/art.mjs';
import { HERE, themesIn } from '../scripts/files.mjs';
import { luminance, parse } from '../scripts/colors.mjs';
import { hasOwnColor, readDrawing } from '../scripts/drawings.mjs';
import { APART, EMITTER, MODE, PALETTE, POST, ROLES, ROOT, STICKER, STOP, STYLE, USES, motifOf } from '../scripts/format.mjs';
import { ICONS, opened } from '../scripts/pictures.mjs';
import { HIGH, WIDE, cornerOf, preview } from '../scripts/preview.mjs';
import { isSound, readSvg } from './svg.mjs';
import { BLENDS, RIGHT } from './values.mjs';

const art = readArt();
const sample = JSON.parse(readFileSync(join(HERE, 'site', 'sample.json'), 'utf8')).themes;
const themed = (style, more = {}) => ({ name: 'A theme', ...more, style });

const MOON = '<svg viewBox="0 0 24 24"><path d="M9 3a9 9 0 1 0 12 12A9 9 0 0 1 9 3z" fill="@accent"/></svg>';
const HILLS =
  '<svg viewBox="0 0 160 100"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="@accent-40"/><stop offset="1" stop-color="@window"/></linearGradient>' +
  '<clipPath id="b"><rect width="160" height="90"/></clipPath></defs><path d="M0 60L80 20L160 70V100H0z" fill="url(#a)" clip-path="url(#b)"/><circle cx="130" cy="20" r="9" fill="@light"/></svg>';
/** A frame, and what it goes round is in the middle of it. */
const FRAME = '<svg viewBox="0 0 24 24"><rect id="slice" x="8" y="8" width="8" height="8"/><path d="M0 0h24v24H0z" fill="@accent"/></svg>';
const ROCKET = '\u{1f680}';

const unescaped = (words) => words.replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(code));

/** `theme` drawn, once it is seen to be sound. */
function drawn(theme, dark = true, from = art) {
  const svg = preview(theme, { dark, art: from });
  const elements = isSound(svg, JSON.stringify(theme.style)?.slice(0, 400));
  // But for what is written there: that can be any word.
  assert.doesNotMatch(svg.replace(/>[^<]+</g, '><'), /"@[a-z]|@[A-Z]|\b(ALPHA|INK|TINT|WARM)\b/, 'every placeholder is filled in');
  // What is stuck on a window can be anywhere, also out of it.
  const stuck = new Set([theme.style?.stickers ?? []].flat().map((sticker) => motifOf(sticker?.draw)?.name));
  for (const { is, words } of elements.filter(({ name }) => name === 'text')) {
    assert.ok(words.trim() !== '', 'no text is empty');
    const [across, down] = [is.x, is.y].map((all) => all.split(' ').map(Number));
    const isInside = across.every((x) => x >= 0 && x <= WIDE) && down.every((y) => y > 0);
    assert.ok(isInside || stuck.has(unescaped(words)), `"${words}" is at ${is.x}, ${is.y}`);
  }
  return svg;
}

test('the themes here, and those of the gallery to work on, are drawn whole in both modes', () => {
  // Those here can have as many drawings as they like, and their pictures are as large as these make them.
  for (const { text } of themesIn().themes) for (const dark of [true, false]) drawn(JSON.parse(text.replace(/^\ufeff/, '')), dark);
  for (const theme of sample) {
    for (const dark of [true, false]) {
      const svg = drawn(theme, dark);
      assert.ok(svg.length < 220_000, `${theme.name} has ${svg.length} bytes`);
    }
  }
});

// --------------------------------------------------------------------------------------------------------------- The options

/** What an option needs beside it to be seen. */
const BESIDE = {
  seeThrough: { scene: 'sea' },
  pattern: { drawings: { pattern: HILLS } },
  patternStrength: { pattern: 'dots' },
  scene: { drawings: { scene: HILLS } },
  sceneStrength: { scene: 'sea' },
  weatherStrength: { weather: 'snow' },
  depth: { sheet: 'card' },
  glass: { scene: 'sea', sheet: 'islands' },
  glassKind: { scene: 'sea', glass: 'all' },
  glassTint: { scene: 'sea', glass: 'all' },
  tones: { icons: 'flat' },
  headCover: { scene: 'sea' },
  // With words, or with the bar only over the files, there is no room for all of its parts to begin with.
  barHides: { barWords: 'icons', bar: 'top' },
  emblem: { drawings: { moon: MOON } },
  folderSign: { drawings: { moon: MOON } },
  stickers: { drawings: { moon: MOON } },
  emitters: { drawings: { moon: MOON } },
  marks: { drawings: { 'frame-selected': FRAME } },
  tabMarks: { drawings: { 'frame-selected': FRAME } },
  buttons: { drawings: { 'btn-close': MOON } },
  // Two lines are only told apart where they are wide enough.
  lineStyle: { sheet: 'card', lineWidth: 'bold' },
  lineWidth: { sheet: 'card' },
  cardGap: { sheet: 'islands' },
  tabShape: { tabs: 'top' },
  material: { scene: 'sea', glass: 'all' },
  materials: { scene: 'sea', glass: 'all', sheet: 'islands' },
  ...Object.fromEntries(['', 'Rows', 'Tabs', 'Controls', 'Sheet', 'Bar'].map((part) => [`cornerShape${part}`, { corners: 'full', tabs: 'top', sheet: 'card' }])),
};
const OTHERS = {
  percent: [0, 100],
  switch: [true, false],
  motif: ['cat', 'own:moon', 'words:Hi', ROCKET],
  stickers: ['cat', 'own:moon', 'words:Hi', ROCKET].map((draw) => [{ draw }]),
  drawings: [{ folder: MOON }, { file: MOON }, { folder: MOON, file: MOON }],
  records: ['disk', 'ring', 'streak', 'spark', 'cat', 'own:moon', 'words:Hi', ROCKET].map((draw) => [{ draw }]),
  cycle: [{ stops: [{ hour: 6, dark: { accent: '#ff8800' } }, { hour: 20 }] }],
  material: [{ blur: 48 }, { refraction: -40 }, { saturation: 0 }, { rimIntensity: 200 }, { finish: 'linen' }],
  materials: ['sheet', 'sidebar', 'toolbar', 'fields'].map((part) => ({ [part]: { finish: 'linen' } })),
  postFx: POST.map(({ key }) => ({ [key]: true })),
  moods: [{ documents: { accent: '#ff8800' } }],
};
/**
 * What the picture has no place for: nothing moves in it, its files are in a list, no menu and no folder of the tree is open, and it
 * reads from the left. Nor does it know what color somebody has chosen in Windows, what their desktop looks like and how late it is,
 * and its folder is of no kind.
 */
const UNSEEN = ['accentFrom', 'desktop', 'motion', 'tiles', 'cornerPanels', 'cornerShapePanels', 'mirrors', 'treeGuides', 'cycle', 'moods'];
/**
 * What looks the same in it as Glint's own: the light of a folder that is no place is the accent's, and so is one that is the
 * theme's own and names no color. A window this wide has its switches in the View menu. Corners are soft to begin with, and the
 * open tab is marked by a fill, as the rest is.
 */
const SAME = /^(glowFrom accent|barHides switches|corner[A-Z][a-z]+ soft|cornerShape[A-Z][a-z]+ round|tabMarks fill)$/;

test('every value of every option is seen', () => {
  for (const { key, type, values, usual } of STYLE) {
    if (type === 'palette') continue;
    const beside = BESIDE[key] ?? {};
    const others = type === 'list' ? values.map(({ value }) => [value]) : (values?.map(({ value }) => value) ?? OTHERS[key] ?? OTHERS[type]);
    const before = drawn(themed({ ...beside, ...(usual !== undefined && type !== 'drawings' && { [key]: usual }) }));
    const pictures = new Set([before]);
    for (const value of others.filter((one) => one !== usual)) {
      const svg = drawn(themed({ ...beside, [key]: value }));
      drawn(themed({ ...beside, [key]: value }), false);
      const said = `${key} ${JSON.stringify(value)}`;
      if (UNSEEN.includes(key) || SAME.test(`${key} ${value}`)) assert.equal(svg, before, `${said} is seen`);
      else assert.ok(!pictures.has(svg), `${said} looks as another does`);
      pictures.add(svg);
    }
  }
});

/** What nothing in the picture has: Shortcuts, programs' own files, the pane beside the files, code, and the map of a disk. */
const UNSEEN_COLORS = ['yellow', 'teal', 'preview', 'previewFill', 'syntax', 'treemap'];
/** What a color needs beside it to be seen, and one that goes to another: only a mark that is solid has both. */
const BESIDE_COLOR = {
  accent: { marks: 'solid' },
  selection: { marks: 'solid' },
  card: { rows: 'cards' },
  glow: { glowFrom: 'own' },
  patternColor: { pattern: 'dots' },
  weatherColor: { weather: 'snow' },
};

test('every color is seen in the mode it is for', () => {
  for (const { key, type, values, of } of PALETTE) {
    const beside = BESIDE_COLOR[of ?? key] ?? {};
    for (const [mode, dark] of [['dark', true], ['light', false]]) {
      const color = dark ? '#305a7c' : '#a5cbe6';
      const one = type === 'choice' ? values.at(-2).value : type === 'group' ? { keyword: color } : type === 'blend' ? `oklch(${color}, #7c5a30, ${color})` : color;
      const theme = (value) => themed({ ...beside, [mode]: { [key]: value } });
      const plain = (isDark) => drawn(themed(beside), isDark);
      assert.equal(drawn(theme(one), dark) !== plain(dark), !UNSEEN_COLORS.includes(key), `${key} in the ${mode}`);
      assert.equal(drawn(theme(one), !dark), plain(!dark), `${key} only in the ${mode}`);
      if (!['fill', 'blend'].includes(type) || UNSEEN_COLORS.includes(key)) continue;
      if (['panel', 'card', 'line'].includes(of)) {
        assert.equal(drawn(theme(one), dark), drawn(themed({ ...beside, [mode]: { [of]: '#7c5a30' } }), dark), `${key} is the color half way`);
        continue;
      }
      // One that goes to another is no plain one, and the way it goes is seen, but not of a light: that has its own way.
      const [other, along] = type === 'fill' ? [`${one} to #7c5a30`, `${one} to #7c5a30 at 90`] : [`srgb(${color}, #7c5a30, #203040)`, `srgb(${color}, #7c5a30, #203040) at 90`];
      const two = drawn(theme(other), dark);
      assert.notEqual(two, drawn(theme(one), dark), `${key} to another`);
      if ((of ?? key) === 'glow') continue;
      assert.notEqual(two, drawn(theme(along), dark), `the way ${key} goes`);
      assert.match(two, /<linearGradient id="fill/, `${key} is no plain color`);
    }
  }
});

test('what a mode has of its own beside its colors looks as if it were there for both', () => {
  const beside = { scene: 'sea', pattern: 'dots', weather: 'snow', glass: 'all', sheet: 'card', rows: 'cards', headCover: 'scene', drawings: { moon: MOON } };
  for (const is of APART) {
    const value = is.usual === undefined && is.values ? is.values.at(-2).value : RIGHT[is.type](is).at(-1);
    for (const [mode, dark] of [['dark', true], ['light', false]]) {
      const own = themed({ ...beside, [mode]: { [is.key]: value } });
      assert.equal(drawn(own, dark), drawn(themed({ ...beside, [is.key]: value }), dark), `${is.key} in the ${mode}`);
      assert.equal(drawn(own, !dark), drawn(themed(beside), !dark), `${is.key} only in the ${mode}`);
    }
  }
});

test('a blend is drawn the way it goes, and an older one stands for it nowhere', () => {
  const [along, , , out, round, mesh] = BLENDS;
  const sheet = (sheetFill) => drawn(themed({ dark: { sheet: '#101010', sheetFill } }));
  assert.match(sheet(along), /<linearGradient id="fill[^>]*>(<stop [^>]*>){3,}/, 'as many colors as it takes to be even to the eye');
  assert.match(sheet(out), /<radialGradient id="fill/);
  const pictures = [along, out, round, mesh, '#102030 to #304050'].map(sheet);
  assert.equal(new Set(pictures).size, pictures.length);
  for (const svg of pictures) assert.notEqual(svg, sheet(undefined));
});

test('a drive that is nearly full is red, whatever color the bars of the others have', () => {
  const fillsOf = (style) => [...drawn(themed(style)).matchAll(/fill="(#[0-9a-f]{6})"/g)].map(([, fill]) => fill);
  const [red, bar] = ['#e01b24', '#60a5fa'];
  const count = (fills, color) => fills.filter((fill) => fill === color).length;
  const [without, having] = [{ red }, { red, driveBar: bar }].map((dark) => fillsOf({ dark }));
  assert.ok(count(without, red) > 0, 'the red is seen');
  assert.equal(count(having, red), count(without, red));
  assert.deepEqual([count(without, bar), count(having, bar)], [0, 1], 'the bar of the other drive alone');
});

test('a scene, a pattern and a weather can be another one in each mode', () => {
  for (const key of ['scene', 'pattern', 'weather']) {
    const [, one, other] = STYLE.find((is) => is.key === key).values.map(({ value }) => value);
    const both = themed({ [key]: one, dark: { [key]: other } });
    assert.equal(drawn(both, true), drawn(themed({ [key]: other }), true), `the ${key} of the dark`);
    assert.equal(drawn(both, false), drawn(themed({ [key]: one }), false), `the ${key} of both`);
    assert.equal(drawn(themed({ [key]: one, light: { [key]: 'none' } }), false), drawn(themed({}), false), `no ${key} in the light`);
  }
});

test('what stands at the top of the file is seen too', () => {
  const look = (more, style = {}) => drawn(themed(style, more));
  // The window's material has nothing to be seen in here, and the font of code only what the weather writes.
  for (const [key, value] of [['font', 'Georgia'], ['headFont', 'Georgia'], ['textWeight', 'bold'], ['textWeight', 'semibold'], ['stripes', true]]) {
    assert.ok(ROOT.some((is) => is.key === key));
    assert.notEqual(look({ [key]: value }), look({}), key);
  }
  assert.notEqual(look({ codeFont: 'Fira Code' }, { weather: 'code' }), look({}, { weather: 'code' }));
});

test('as much of a pattern and of the weather is on the files as is seen through them', () => {
  const parts = (style) => {
    const svg = drawn(themed({ pattern: 'dots', patternStrength: 40, weather: 'snow', ...style }));
    const [, files] = [...svg.matchAll(/<use href="#air0"(?: opacity="([^"]*)")?\/>/g)];
    return [Number(/fill="url\(#tiles\)" opacity="([^"]*)"/.exec(svg)?.[1] ?? 0), files ? Number(files[1] ?? 1) : 0];
  };
  assert.deepEqual(parts({}), [0.22, 0.6], 'the usual share of each');
  assert.deepEqual(parts({ seeThrough: 25 }), [0.11, 0.3], 'half of that');
  assert.deepEqual(parts({ seeThrough: 100 }), [0.4, 1], 'all there is, and no more');
  assert.deepEqual(parts({ seeThrough: 0 }), [0, 0]);
});

test('glass shows what is behind the window, and as much of the window is of it as was asked for', () => {
  const style = { scene: 'sea', sheet: 'islands', tabs: 'folder', address: 'pill' };
  const panes = (glass, more) => {
    const svg = drawn(themed({ ...style, glass, ...more }));
    assert.equal(svg.includes('id="behind"'), glass !== 'none');
    return [...svg.matchAll(/<g clip-path="url\(#([a-z]+)\d*\)"><use href="#behind"/g)].map(([, name]) => name).sort();
  };
  assert.deepEqual(panes('none'), []);
  assert.deepEqual(panes('floats'), ['dock']);
  assert.deepEqual(panes('panels'), ['dock', 'field', 'pane']);
  // No tab goes on into a sheet of glass: it is a pane of its own over it.
  assert.deepEqual(panes('all'), ['dock', 'field', 'open', 'pane', 'pane']);
  // What isn't there is no pane: a flat toolbar, a sidebar that lies on the window, an address without a box.
  assert.deepEqual(panes('panels', { barShape: 'flat', sheet: 'card', address: 'plain' }), []);
  // Acrylic has no edge that bends what is behind it.
  const edges = (glassKind) => drawn(themed({ ...style, glass: 'all', glassKind })).includes('-edge');
  assert.deepEqual(['clear', 'soft', 'thick', 'acrylic'].map(edges), [true, true, true, false]);
});

test("the dots at the window's corner are round, whatever the corners are", () => {
  for (const { value } of STYLE.find(({ key }) => key === 'corners').values) {
    const dots = drawn(themed({ buttons: 'dots', corners: value })).match(/<rect [^>]*width="13" height="13" rx="6.5" [^>]*>/g);
    assert.equal(dots?.length, 3, value);
  }
});

test('a part with a color of its own has text that can be read on it, and the hues of its mode', () => {
  /** The first words in the picture that are these, and what color they have. */
  const written = (svg, text) => parse(readSvg(svg).find(({ name, words }) => name === 'text' && words === text).is.fill);
  const isLight = (color) => luminance(color) > 0.4;
  // Rows that are cards have the color of cards, and else the one of menus.
  const cards = (dark) => drawn(themed({ rows: 'cards', dark }));
  assert.ok(isLight(written(cards({ panel: '#203040' }), 'Brief.docx')));
  assert.ok(!isLight(written(cards({ card: '#f4efe6' }), 'Brief.docx')));
  assert.ok(isLight(written(cards({ card: '#f4efe6' }), 'Recent')), 'the others stay as they are');
  const [boxes, dates] = [/<rect [^>]*fill="#f4efe6"/g, />[A-Z][a-z][a-z] \d+, 2026/g].map((rule) => cards({ card: '#f4efe6' }).match(rule).length);
  assert.equal(boxes, dates, 'each row has it');
  // A sidebar has its own on an island too.
  for (const sheet of ['joined', 'islands']) {
    const svg = drawn(themed({ sheet, dark: { sidebar: '#f4efe6' } }));
    assert.ok(svg.includes('fill="#f4efe6"') && !isLight(written(svg, 'Recent')) && isLight(written(svg, 'Brief.docx')), sheet);
  }
  // A dark head in the light has the hues of the dark, where a theme names some.
  const headed = (light) => drawn(themed({ headCover: 'block', light: { red: '#aa0011', ...light }, dark: { red: '#ff5566' } }), false);
  assert.deepEqual(['#aa0011', '#ff5566'].map((red) => headed({ head: '#fff4e0' }).includes(red)), [true, false]);
  assert.ok(headed({ head: '#101010' }).includes('#ff5566'));
});

test("a tab that is a part of the sheet has the color at the sheet's head", () => {
  const tab = (style) => /<path d="M[^"]*Z" fill="(#[0-9a-f]{6})"[^>]*\/>(?=<path d="[^"]*" fill="none")/.exec(drawn(themed({ tabs: 'folder', ...style })))?.[1];
  const head = '#102030 to #506070 at 180';
  assert.equal(tab({ headCover: 'block', dark: { head } }), '#102030');
  assert.equal(tab({ headCover: 'block', dark: { head: head.replace('180', '0') } }), '#506070');
  assert.equal(tab({ headCover: 'scene', scene: 'peaks', dark: { head } }), '#102030', 'on a picture it is the color named for the head');
  assert.equal(tab({ bar: 'top', barShape: 'strip', dark: { toolbar: head } }), '#102030');
  assert.equal(tab({ tabs: 'title', bar: 'top', barShape: 'strip', dark: { toolbar: '#102030' } }), '#102030', 'or the one of the row under it');
});

test('under tabs in the title bar is the address, and with it a toolbar that is at the top and does not float', () => {
  /** Where the first of these words is: on the tab, in the address, on the toolbar, in the sidebar and at the foot of the files. */
  const rows = (style) => {
    const texts = readSvg(drawn(themed({ tabs: 'title', bar: 'top', barWords: 'auto', ...style }))).filter(({ name }) => name === 'text');
    const all = ['Studio', 'Search Studio', 'Tools', 'Quick access', '11 items'].map((said) => texts.find(({ words }) => words.startsWith(said)).is);
    return all.map(({ x, y }) => ({ x: Number(x), y: Number(y) }));
  };
  for (const sheet of ['joined', 'card', 'islands', 'open']) {
    for (const barShape of ['strip', 'flat']) {
      const [tab, address, bar, places, foot] = rows({ sheet, barShape });
      assert.ok(tab.y < address.y && address.y < bar.y && bar.y < places.y, `${sheet}, ${barShape}: over all of the window`);
      assert.ok(foot.x > 228 && foot.y > 500 - 20, `${sheet}, ${barShape}: what is there is said under the files`);
    }
    const [, address, bar, places] = rows({ sheet, barShape: 'floating' });
    assert.ok(address.y < places.y && bar.x > 228, `${sheet}: one that floats is over the files`);
  }
  // In a window of glass no tab is a part of the row, and the toolbar is on the files' own pane.
  const [tab, address, bar, places] = rows({ sheet: 'card', barShape: 'strip', glass: 'all' });
  assert.ok(tab.y < address.y && address.y < places.y && bar.x > 228);
});

test('the window is as round as Windows makes it: as the sheet is, and never rounder than its own', () => {
  const corners = (style) => cornerOf(themed(style));
  assert.deepEqual(['square', 'slight', 'soft', 'round', 'full'].map((one) => corners({ corners: one })), [0, 4, 8, 8, 8]);
  assert.equal(corners({ corners: 'square', cornerSheet: 'full' }), 8);
  assert.equal(corners({ cornerSheet: 'square' }), 0);
  assert.equal(corners({ corners: 'oval' }), 8, "what Glint doesn't know is as it is without");
});

// ------------------------------------------------------------------------------------------------------------------ The head

/** The name in the head of a theme with this `style`: the last there is of it, after those on the tab and in the address. */
const nameOn = (style, more) => {
  const elements = readSvg(drawn(themed(style, more)));
  const { is } = elements.filter(({ name, words }) => name === 'text' && /^studio$/i.test(words)).at(-1);
  return { size: Number(is['font-size']), weight: Number(is['font-weight'] ?? elements[0].is['font-weight']) };
};

test('the name in the head is as large and as heavy as was chosen', () => {
  assert.deepEqual(['small', 'regular', 'large', 'huge', 'poster'].map((head) => nameOn({ head }).size), [17, 22, 30, 44, 72]);
  // One there is no room for is smaller, but whole.
  const wide = { headAlign: 'center', headCase: 'upper', headWeight: 'heavy', headCover: 'scene', scene: 'sea' };
  const { size } = nameOn({ head: 'poster', ...wide });
  assert.ok(size > 60 && size < 72, `${size}`);
  assert.equal(nameOn({ head: 'huge', ...wide }).size, 44);
  const weights = (textWeight) => ['thin', 'regular', 'semibold', 'heavy'].map((headWeight) => nameOn({ headWeight }, { textWeight }).weight);
  assert.deepEqual(weights('regular'), [300, 400, 600, 900]);
  assert.deepEqual(weights('bold'), [600, 700, 700, 900], 'where all is heavier it is so too');
});

test('a drawing for the head ends where that ends, and gives way under its words', () => {
  const long = '<svg viewBox="0 0 2000 100"><path d="M0 0h2000v100H0z" fill="#ffffff"/></svg>';
  const sides = ({ is }) => ['x', 'y', 'width', 'height'].map((side) => Number(is[side]));
  for (const [headAlign, counts] of [['start', [true, false, false]], ['center', [false, true, false]]]) {
    const elements = readSvg(drawn(themed({ headAlign, headCover: 'scene', drawings: { head: long } })));
    const [left, top, across, down] = sides(elements.find(({ inside }) => inside?.is.id === 'band'));
    const behind = elements.find(({ is }) => is.filter === 'url(#head-veil)');
    const [x, y, wide, high] = sides(elements.find(({ name, inside }) => name === 'use' && inside === behind));
    assert.ok(Math.abs(x + wide - left - across) < 0.1 && Math.abs(wide - high * 20) < 0.5, `${x} and ${wide} to the right`);
    assert.deepEqual([y, high], [top, down], 'it is as high as the head');
    // The words count from the start of the head, or around its middle, and never as far as its end.
    const words = elements.find(({ name, is, inside }) => name === 'feFlood' && is.x && inside.is.id === 'head-veil').is;
    const [from, to] = [Number(words.x), Number(words.x) + Number(words.width)];
    assert.deepEqual([0, 0.5, 1].map((at) => from <= left + across * at && left + across * at <= to), counts, headAlign);
  }
  // It gives way as far as the words go, and they go further where they are larger.
  const far = (head) => Number(/<feFlood x="[^"]*" width="([^"]*)"/.exec(drawn(themed({ head, headCover: 'scene', drawings: { head: long } })))[1]);
  assert.ok(far('poster') > far('regular') + 40);
});

test('a drawing for one mode comes before the one for both, whatever shows it', () => {
  const [both, night] = ['#123123', '#321321'].map((color) => `<svg viewBox="0 0 10 10"><path d="M0 0h10v10z" fill="${color}"/></svg>`);
  for (const [name, style] of [
    ['folder', {}],
    ['file-image', {}],
    ['place-home', {}],
    ['moon', { stickers: [{ draw: 'own:moon' }] }],
    ['moon', { emblem: 'own:moon' }],
    ['scene', { scene: 'own' }],
  ]) {
    const seen = (dark) => ['#123123', '#321321'].map((color) => drawn(themed({ ...style, drawings: { [name]: both, [`${name}-dark`]: night } }), dark).includes(color));
    assert.deepEqual([seen(true), seen(false)], [[false, true], [true, false]], name);
  }
});

test('what is stuck on the sidebar is on its ground and under its words, and nowhere else', () => {
  for (const sheet of ['joined', 'islands']) {
    const svg = drawn(themed({ sheet, dark: { sidebar: '#203040' }, stickers: [{ draw: 'words:ahoy', on: 'sidebar' }] }));
    const [ground, ahoy, words] = ['fill="#203040"', '>ahoy<', '>Quick access<'].map((text) => svg.indexOf(text));
    assert.ok(ground > 0 && ground < ahoy && ahoy < words, `${sheet}: ${ground}, ${ahoy}, ${words}`);
    assert.match(svg, /<g clip-path="url\(#side\)">/);
  }
});

test('what goes out of the head is on it behind its words, and over the tabs beyond its top', () => {
  const stuck = (on, more) => drawn(themed({ head: 'poster', tabs: 'top', stickers: [{ draw: 'words:ahoy', on }], ...more }));
  const places = (svg) => ['>ahoy<', '>Studio<', '>Downloads<'].map((text) => [...svg.matchAll(new RegExp(text, 'g'))].map(({ index }) => index));
  const [ahoy, studio, tabs] = places(stuck('breakout'));
  assert.equal(ahoy.length, 2);
  assert.ok(ahoy[0] < studio.at(-1) && ahoy[1] > Math.max(...studio, ...tabs));
  // Over the head means as wide as it, from the window's top to its own.
  assert.match(stuck('breakout'), /<clipPath id="over"><rect x="\d+" width="\d+" height="\d+"\/><\/clipPath>/);
  assert.equal(places(stuck('head'))[0].length, 1);
  // One line has no room for it, and without a head there is nothing it could go out of.
  assert.deepEqual(['small', 'hidden'].map((head) => places(stuck('breakout', { head }))[0].length), [0, 0]);
});

test('what is its own behind words gives way to them on the ground they are on', () => {
  const style = { scene: 'own', pattern: 'own', sheet: 'floating', drawings: { scene: HILLS, pattern: MOON }, dark: { window: '#102030', sheet: '#302010' } };
  const elements = readSvg(drawn(themed(style)));
  const ground = (name) => elements.find(({ is, inside }) => is.result === 'ground' && inside.is.id === `${name}-veil`)?.is['flood-color'];
  assert.deepEqual(['scene', 'tile', 'tiles'].map(ground), ['#102030', '#102030', '#302010']);
  for (const name of ['scene', 'tile', 'tiles']) assert.equal(elements.filter(({ is }) => is.filter === `url(#${name}-veil)`).length, 1, name);
  // What Glint has of its own is in colors that words are read on, so it needs none.
  assert.doesNotMatch(drawn(themed({ scene: 'sea', pattern: 'dots', sheet: 'floating' })), /-veil/);
});

test('a scene is behind the head instead of the window, but not where the head has a drawing of its own', () => {
  const isBehindAll = (style) => {
    const svg = drawn(themed({ scene: 'sea', sceneStrength: 37, ...style }));
    const [scene, sidebar] = ['opacity="0.37"', '>Quick access<'].map((text) => svg.indexOf(text));
    return scene > 0 ? scene < sidebar : undefined;
  };
  assert.deepEqual([isBehindAll({}), isBehindAll({ headCover: 'scene' }), isBehindAll({ headCover: 'scene', head: 'hidden' })], [true, false, undefined]);
  assert.equal(isBehindAll({ headCover: 'scene', drawings: { head: HILLS } }), true);
});

test('what is stuck on the head is over what is behind it and under its words, where it has room for that', () => {
  const look = (style) => drawn(themed({ headCover: 'block', headCase: 'upper', dark: { head: '#123456' }, stickers: [{ draw: 'words:ahoy', on: 'head' }], ...style }));
  for (const head of ['regular', 'large', 'huge', 'poster']) {
    const svg = look({ head });
    const [cover, ahoy, name] = ['fill="#123456"', '>ahoy<', '>STUDIO<'].map((text) => svg.indexOf(text));
    assert.ok(cover > 0 && cover < ahoy && ahoy < name, `${head}: ${cover}, ${ahoy}, ${name}`);
  }
  for (const head of ['small', 'hidden']) assert.equal(look({ head }), look({ head, stickers: [] }), head);
});

// ------------------------------------------------------------------------------------------------------ What is brought along

test('everything a sticker says is seen', () => {
  const said = { draw: 'cat', on: 'top', turn: 10, x: 40, y: 40, strength: 90 };
  const look = (more) => drawn(themed({ stickers: [{ ...said, ...more }] }));
  const others = { draw: ['dog', ROCKET], x: [-30, 200], y: [-30, 200], size: [16, 600], turn: [0, -45], flip: [true], color: ['second', '#123456'], strength: [0, 100], room: [2000], mode: ['light'] };
  // How it moves, and whether it does so in a mirror, can't be seen in a picture, and nothing is kept clear over the window.
  const unseen = ['moves', 'mirrors', 'keepsClear', 'frames', 'fps', 'pingPong', 'pivot', 'speed', 'reach', 'parallax'];
  for (const { key, usual, values } of STICKER.filter((one) => !unseen.includes(one.key))) {
    const pictures = new Set([look({})]);
    for (const value of others[key] ?? values.map((one) => one.value).filter((one) => one !== (said[key] ?? usual))) {
      const svg = look({ [key]: value });
      assert.ok(!pictures.has(svg), `${key} ${value} looks as another does`);
      pictures.add(svg);
    }
  }
  assert.equal(look({ strength: 0 }), drawn(themed({})), 'one without any strength is not there');
  assert.equal(look({ room: 2000 }), drawn(themed({})), 'nor is one that has no room');
  assert.equal(look({ room: 800 }), look({}), 'the window here is wide enough for this one');
  assert.equal(look({ mode: 'light' }), drawn(themed({})), 'one for the light is not there in the dark');
  assert.equal(look({ mode: 'dark' }), look({}));
});

test('everything specks say is seen, but for how they go', () => {
  const said = { draw: 'disk', amount: 60, size: [6, 20] };
  const look = (more) => drawn(themed({ emitters: [{ ...said, ...more }] }));
  const others = { draw: ['ring', 'streak', 'spark', 'cat', ROCKET, 'words:z'], amount: [0, 20], size: [[2, 4]], planes: [1, 4], halo: [true], colors: [['red'], ['red', '#123456']], mode: ['light'] };
  const unseen = ['velocity', 'spread', 'sway', 'tumble', 'spin'];
  for (const { key, usual, values } of EMITTER.filter((one) => !unseen.includes(one.key))) {
    const pictures = new Set([look({})]);
    for (const value of others[key] ?? values.map((one) => one.value).filter((one) => ![said[key] ?? usual, 'breakout'].includes(one))) {
      const svg = look({ [key]: value });
      assert.ok(!pictures.has(svg), `${key} ${value} looks as another does`);
      pictures.add(svg);
    }
  }
  assert.equal(look({ on: 'breakout' }), look({ on: 'head' }), 'none of them goes out of the head');
  assert.equal(look({ mode: 'light' }), drawn(themed({})), 'those for the light are not there in the dark');
});

test('no row of the sidebar lies on a sticker that keeps its place clear', () => {
  const look = (at, more = {}) => {
    const stickers = [{ draw: ROCKET, on: 'sidebar', at, y: 0, size: 150, keepsClear: true, ...more }];
    const words = readSvg(drawn(themed({ stickers }))).filter(({ words }) => words);
    const placeOf = (said) => Number(words.find(({ words }) => words === said)?.is.y);
    return { quick: placeOf('Quick access'), rocket: placeOf(ROCKET), isWritten: (said) => words.some(({ words }) => words === said) };
  };
  const usual = look('bottom', { keepsClear: false });
  assert.ok(usual.isWritten('Tags') && usual.isWritten('Recycle Bin'));
  assert.ok(!look('bottom').isWritten('Tags') && look('bottom').quick === usual.quick, 'the rows end over it');
  assert.ok(Math.abs(look('top').quick - usual.quick - 150) < 0.02, 'or begin under it');
  assert.ok(!Number.isFinite(look('bottom', { size: 400 }).rocket), 'one that needs too much is not there');
  assert.equal(look('bottom', { size: 400 }).isWritten('Tags'), true, 'and keeps nothing');
});

test('a sticker is where its spot says, and so far in from there', () => {
  const stuck = (more) => {
    const elements = readSvg(drawn(themed({ stickers: [{ draw: ROCKET, on: 'top', size: 100, ...more }] })));
    const { is } = elements.find(({ words }) => words === ROCKET);
    // The line an emoji stands on is a little under its middle.
    return [Number(is.x), Number(is.y) - 78 * 0.36];
  };
  const isNear = (is, was, said) => assert.ok(is.every((one, at) => Math.abs(one - was[at]) < 0.02), `${said}: at ${is}, not ${was}`);
  const [across, down] = [{ start: 50, end: WIDE - 50 }, { top: 50, bottom: HIGH - 50 }];
  for (const { value } of STICKER.find(({ key }) => key === 'at').values) {
    const [first, second] = value.split('-');
    const spot = [across[second ?? first] ?? WIDE / 2, down[first] ?? HIGH / 2];
    isNear(stuck({ at: value, x: 0, y: 0 }), spot, value);
    // Off the middle it goes to the end and down, and off a side into the window.
    const moved = [spot[0] + (spot[0] > WIDE / 2 ? -30 : 30), spot[1] + (spot[1] > HIGH / 2 ? -7 : 7)];
    isNear(stuck({ at: value, x: 30, y: 7 }), moved, `30 and 7 from ${value}`);
  }
});

test('what is stuck on is behind everything, under the files, or over all of it', () => {
  const isOver = (on) => {
    const svg = drawn(themed({ film: 'grain', stickers: [{ draw: 'words:ahoy', on }] }));
    const [ahoy, ...others] = ['>ahoy<', '>Quick access<', '>Budget.xlsx<', 'filter="url(#grain)"'].map((text) => svg.indexOf(text));
    assert.ok(ahoy > 0 && others.every((one) => one > 0));
    return others.map((one) => ahoy > one);
  };
  assert.deepEqual(isOver('window'), [false, false, false]);
  assert.deepEqual(isOver('files'), [true, false, false]);
  assert.deepEqual(isOver('head'), [true, false, false]);
  assert.deepEqual(isOver('top'), [true, true, false]);
});

test('a drawing can be turned and look the other way, and words and emoji stand up as they are written', () => {
  const look = (more) => drawn(themed({ drawings: { moon: MOON }, stickers: [{ on: 'top', at: 'top-start', x: 100, y: 50, size: 60, ...more }] }));
  for (const [draw, isPosed] of [['cat', true], ['own:moon', true], ['art:fox', true], ['words:Hi', false], [ROCKET, false]]) {
    assert.equal(/rotate\(30[ )]/.test(look({ draw, turn: 30 })), isPosed, draw);
    assert.equal(/scale\(-/.test(look({ draw, flip: true })), isPosed, draw);
    assert.equal(look({ draw, flip: false }), look({ draw }), draw);
  }
  // First the other way, and then round: what is written last is done first. It keeps its middle, in the box that holds all of it.
  const way = (more) => /<g transform="([^"]*scale\(-[^"]*)"/.exec(look({ flip: true, turn: 30, ...more }))[1];
  const middle = (Math.cos(Math.PI / 6) + Math.sin(Math.PI / 6)) * 30;
  const [x, y] = [100 + middle, 50 + middle].map((at) => Number(at.toFixed(2)));
  assert.equal(way({ draw: 'cat' }), `translate(${x} ${y}) rotate(30) scale(-2.5 2.5) translate(-12 -12)`);
  assert.equal(way({ draw: 'own:moon' }), `rotate(30 ${x} ${y}) translate(${Number((x * 2).toFixed(2))} 0) scale(-1 1)`);
});

test('the names of colors on a sticker are those of the window it is on', () => {
  const colors = ROLES.map(({ value }) => {
    const svg = drawn(themed({ dark: { accent: '#ff8800' }, stickers: [{ draw: 'words:ahoy', color: value, on: 'window' }] }));
    return /fill="(#[0-9a-f]{6})">ahoy</.exec(svg)[1];
  });
  assert.equal(colors[ROLES.findIndex(({ value }) => value === 'accent')], '#ff8800');
  assert.ok(new Set(colors).size > 12, `${new Set(colors).size} colors`);
});

/** The drawings that are nowhere in the folder shown: they are for what isn't in it or has no room, or have to be asked for. */
const NOT_HERE =
  'scene scene-dark scene-light head head-dark head-light pattern pattern-dark pattern-light folder-home folder-desktop folder-documents folder-downloads ' +
  'folder-pictures folder-music folder-videos folder-back folder-front ' +
  ['home', 'desktop', 'documents', 'downloads', 'pictures', 'music', 'videos'].map((place) => `folder-${place}-back folder-${place}-front `).join('') +
  'file-slides file-book file-data file-script file-settings file-font file-database file-disc file-key file-link ' +
  'file-app place-pc place-videos place-search place-workspaces place-usb place-network place-disc place-cloud place-linux place-plugins place-themes place-settings ' +
  'frame-card frame-panel frame-selected frame-button btn-min btn-max btn-close';

test("a theme's own drawing is where its name says", () => {
  const plain = drawn(themed({}));
  const own = (use) => ({ drawings: { [use]: use.startsWith('frame-') ? FRAME : MOON } });
  const unseen = USES.filter((use) => drawn(themed(own(use))) === plain);
  assert.deepEqual(unseen, NOT_HERE.split(' '));
  // Some of those are there once they are asked for.
  for (const [use, style] of [['frame-selected', { marks: 'frame' }], ['frame-card', { sheet: 'islands' }], ['btn-min', { buttons: 'own' }], ['btn-max', { buttons: 'own' }], ['btn-close', { buttons: 'own' }]]) {
    assert.notEqual(drawn(themed({ ...own(use), ...style })), drawn(themed(style)), use);
  }
  // Files have one by what their names end in, before the one for their kind.
  const ending = drawn(themed({ drawings: { file: MOON, 'ext-docx': HILLS } }));
  assert.match(ending, /viewBox="0 0 160 100"/);
  // The one for a kind of thing goes before the one for all of them.
  const both = drawn(themed({ drawings: { file: MOON, 'file-image': HILLS } }));
  assert.match(both, /viewBox="0 0 160 100"/);
  assert.match(both, /viewBox="0 0 24 24"><path d="M9 3a9/);
  assert.notEqual(both, drawn(themed({ drawings: { file: MOON } })));
});

test('Plugins, Themes and Settings are at the foot of the sidebar, where the rest leaves room for them', () => {
  const has = (style, label = 'Settings') => drawn(themed(style)).includes(`>${label}<`);
  assert.ok(!has({}) && !has({}, 'Plugins') && !has({}, 'Themes'), 'with the tabs in the sidebar there is none');
  for (const label of ['Plugins', 'Themes', 'Settings']) assert.ok(has({ tabs: 'top' }, label), label);
  for (const use of ['place-plugins', 'place-themes', 'place-settings']) {
    assert.notEqual(drawn(themed({ tabs: 'top', drawings: { [use]: MOON } })), drawn(themed({ tabs: 'top' })), use);
  }
  // They are over a sticker that keeps its place clear: stacked rows when roomy, compact icons when tight, none when full.
  const under = (size) => ({ tabs: 'top', drawings: { moon: MOON }, stickers: [{ draw: 'own:moon', on: 'sidebar', at: 'bottom-start', y: 0, size, keepsClear: true }] });
  for (const label of ['Plugins', 'Themes', 'Settings']) assert.ok(has(under(10), label), label);
  const uses = (style) => (drawn(themed(style)).match(/<use href=/g) || []).length;
  assert.equal(uses(under(30)), uses(under(10)), 'compact row still draws all three emblems');
  assert.ok(!has(under(30), 'Settings'), 'compact row omits labels');
  assert.equal(uses(under(120)), uses(under(10)) - 3, 'no room drops all three emblems');
});

test('what is its own behind the window or the head can be one for each mode', () => {
  for (const [key, asked] of [['scene', { scene: 'own' }], ['pattern', { pattern: 'own' }], ['head', { headCover: 'scene' }]]) {
    const look = (drawings, dark) => drawn(themed({ ...asked, drawings }), dark);
    const none = (dark) => drawn(themed(key === 'head' ? asked : {}), dark);
    assert.equal(look({}, true), none(true), 'without a drawing there is none');
    assert.notEqual(look({ [key]: HILLS }, true), none(true));
    assert.equal(look({ [`${key}-light`]: HILLS }, true), none(true));
    assert.notEqual(look({ [`${key}-light`]: HILLS }, false), none(false));
    assert.notEqual(look({ [key]: HILLS, [`${key}-dark`]: MOON }, true), look({ [key]: HILLS }, true));
    assert.equal(look({ [key]: HILLS, [`${key}-dark`]: MOON }, false), look({ [key]: HILLS }, false));
  }
});

test('on a folder of its own there is no sign, and on a small one there is none either', () => {
  const drawings = { folder: MOON };
  assert.equal(drawn(themed({ drawings, folderSign: ROCKET })), drawn(themed({ drawings })));
  for (const folderSign of ['cat', ROCKET]) assert.equal(drawn(themed({ head: 'small', folderSign })), drawn(themed({ head: 'small' })), folderSign);
});

test('a drawing with a place for one has the sign of what it is for', () => {
  const marked = '<svg viewBox="0 0 24 24"><path d="M2 3h20v18H2z" fill="@color"/><rect id="mark" x="6" y="6" width="12" height="12"/></svg>';
  const signs = (drawings, more) => {
    const svg = drawn(themed({ drawings, ...more }));
    // All that Glint draws itself is in other groups than these.
    const shown = [...svg.matchAll(/<g opacity="1" transform="translate\(6 6\) scale\(0\.5\)"[^>]*>(.*?)<\/g>/g)].map(([, sign]) => sign);
    return Object.keys(art.signs).filter((name) => shown.includes(art.signs[name]));
  };
  assert.deepEqual(signs({ file: marked }), ['code-xml', 'image', 'music', 'package', 'play', 'sheet', 'text-align-start']);
  assert.deepEqual(signs({ 'file-audio': marked }), ['music']);
  assert.ok(signs({ place: marked }).includes('house'));
  assert.deepEqual(signs({ 'place-bin': marked }), ['trash']);
  // The one of the folder at the head is the one the theme has for it. Without one there is nothing in its place.
  assert.deepEqual(signs({ folder: marked }, { folderSign: 'cat' }), ['cat']);
  assert.deepEqual(signs({ folder: marked }), []);
  assert.deepEqual(signs({ scene: marked, moon: marked }, { scene: 'own', stickers: [{ draw: 'own:moon' }] }), []);
});

test('a drawing of its own is there once for each way it looks', () => {
  const marked = '<rect id="mark" x="6" y="6" width="12" height="12"/>';
  const count = (key, color, more = '') => {
    const drawing = `<svg viewBox="0 0 24 24"><path d="M2 3h20v18H2z" fill="${color}"/>${more}</svg>`;
    return drawn(themed({ drawings: { [key]: drawing } })).split('<symbol ').length - 1;
  };
  for (const key of ['place', 'file']) {
    assert.equal(count(key, '@accent'), 1, `${key} looks the same for all of them`);
    assert.ok(count(key, '@color') > 5, `${key} in the color of each`);
    assert.ok(count(key, '@accent', marked) > 5, `${key} with the sign of each`);
  }
});

test('what names a drawing that is not there leaves what Glint has', () => {
  const plain = drawn(themed({}));
  for (const none of ['own:moon', 'art:no-such-one', 'no-such-sign', 'constructor', 'words: ']) {
    assert.equal(drawn(themed({ emblem: none })), plain, none);
    assert.equal(drawn(themed({ folderSign: none })), plain, none);
    assert.equal(drawn(themed({ stickers: [{ draw: none }] })), plain, none);
  }
});

// ---------------------------------------------------------------------------------------------------------- Whatever is asked

/** Something of every kind an option can be, by chance: always the same ones. */
function chances(seed) {
  let now = seed;
  const chance = () => (now = (now * 48271) % 2147483647) / 2147483647;
  const pick = (list) => list[Math.floor(chance() * list.length)];
  const number = (least, most) => Math.floor(least + chance() * (most - least + 1));
  const color = () => `#${number(0, 0xffffff).toString(16).padStart(6, '0')}`;
  const some = (options, share) => Object.fromEntries(options.filter(() => chance() < share).map((is) => [is.key, any[is.type](is)]));
  const drawing = () => pick([MOON, HILLS]);
  const mix = () => pick([...BLENDS, `srgb(${color()}, ${color()}, ${color()}) at ${number(0, 359)}`, `radial(${color()}, ${color()})`]);
  const any = {
    choice: ({ values }) => pick(values).value,
    list: ({ values }) => values.filter(() => chance() < 0.4).map(({ value }) => value),
    color,
    fill: () => (chance() < 0.5 ? color() : `${color()} to ${color()}${chance() < 0.7 ? ` at ${number(0, 359)}` : ''}`),
    ink: () => (chance() < 0.5 ? color() : pick(ROLES).value),
    percent: () => number(0, 100),
    number: ({ least, most }) => number(least, most),
    switch: () => chance() < 0.5,
    motif: () => pick(['cat', 'anchor', 'own:moon', 'own:gone', 'art:gone', 'words:Ahoy & <hello>', ROCKET, 'no-such-sign']),
    stickers: () => Array.from({ length: number(0, 4) }, () => ({ draw: any.motif(), ...some(STICKER.slice(1), 0.6) })),
    drawings: () => ({ moon: drawing(), ...Object.fromEntries(USES.filter(() => chance() < 0.15).map((use) => [use, use.startsWith('frame-') ? FRAME : drawing()])) }),
    palette: () => some(MODE, 0.3),
    blend: mix,
    anyFill: mix,
    colors: () => some(PALETTE, 0.4),
    group: ({ options, canBeTrue }) => (canBeTrue && chance() < 0.5 ? true : some(options, 0.4)),
    records: ({ options, needs }) => Array.from({ length: number(0, 3) }, () => ({ [needs]: any.mote(), ...some(options.filter(({ key }) => key !== needs), 0.4) })),
    pair: ({ ends }) => ends.map(([, least, most]) => number(least, most)),
    mote: () => pick(['disk', 'ring', 'streak', 'spark', any.motif()]),
    motifs: () => [any.motif(), any.motif()],
    inks: () => [any.ink(), any.ink()],
    ownDrawing: () => 'own:moon',
    backdrop: (is) => pick(RIGHT.backdrop(is)),
    hour: () => number(0, 23),
    cycle: () => ({ stops: [{ hour: 6, ...some(STOP.slice(1), 0.4) }, { hour: 20 }] }),
  };
  return { chance, pick, some };
}

test('whatever is put together is drawn whole', () => {
  const { chance, pick, some } = chances(11);
  for (let nth = 0; nth < 500; nth += 1) {
    const more = { stripes: chance() < 0.5, textWeight: pick(['regular', 'semibold', 'bold']), ...(chance() < 0.4 && { font: pick(['Cascadia Mono', 'Georgia', 'Impact']) }) };
    drawn(themed(some(STYLE, 0.6), more), chance() < 0.5);
  }
});

test('where a drawing is missing something plain is drawn in its place', () => {
  const values = (name) => STYLE.find((is) => is.key === name).values.map(({ value }) => value);
  for (const from of [{}, { patterns: {}, scenes: {}, looks: {}, stickers: {}, signs: {} }, { ...art, looks: { flat: {} } }]) {
    for (const icons of values('icons')) drawn(themed({ icons, folderSign: 'cat', emblem: 'cat' }), true, from);
    for (const pattern of values('pattern')) drawn(themed({ pattern }), true, from);
    for (const scene of values('scene')) drawn(themed({ scene, headCover: 'scene' }), true, from);
  }
  assert.notEqual(drawn(themed({ scene: 'sea' }), true, {}), drawn(themed({}), true, {}), 'a scene is still a scene');
});

test('what a stranger wrote is text and nothing else', () => {
  const bad = `"/></title><script>alert(1)</script><image href="https://example.com/x.png"/> ' & \u0000 ]]> url(https://example.com)`;
  const short = `"/><script>x('&')</script>`;
  const palette = Object.fromEntries(PALETTE.map(({ key }) => [key, bad]));
  const style = {
    ...Object.fromEntries(STYLE.map(({ key }) => [key, bad])),
    dark: palette,
    light: palette,
    emblem: `words:${short}`,
    folderSign: `own:${short}`,
    barHides: [bad],
    stickers: [bad, null, { draw: `words:${short}`, color: bad, at: bad, size: bad }, { draw: short }, { draw: 'words:&lt;', turn: short }],
    drawings: { [bad]: bad, folder: `<svg viewBox="0 0 9 9">${bad}<path d="M0 0h9"/></svg>`, file: `<svg viewBox="0 0 9 9" ${bad}><path d="M0 0h9"/></svg>`, scene: 7 },
  };
  const theme = themed(style, { name: bad, author: bad, about: bad, font: bad, headFont: bad, codeFont: bad, textWeight: bad });
  for (const dark of [true, false]) {
    const elements = readSvg(drawn(theme, dark));
    assert.equal(elements.filter(({ name }) => name === 'title').length, 1);
    assert.ok(!elements.some(({ name }) => ['script', 'image'].includes(name)));
    const said = elements.filter(({ name }) => name === 'text').map(({ words }) => unescaped(words));
    assert.equal(said.filter((words) => words === short).length, 2, 'what it says is there, as words');
  }
  for (const odd of [{}, { style: null }, { style: [] }, { style: { dark: null, light: 7 } }, { name: 5 }, { style: { constructor: 1, toString: 2, drawings: [], stickers: {} } }]) {
    drawn({ name: 'x', ...odd });
  }
});

test('it is drawn in time', () => {
  const start = performance.now();
  for (const theme of sample) for (const dark of [true, false]) preview(theme, { dark, art });
  const each = (performance.now() - start) / (sample.length * 2);
  assert.ok(each < 100, `${each.toFixed(1)} ms for one`);
});

// -------------------------------------------------------------------------------------------------------------- The drawings

test('there is a drawing for every pattern, scene and look, and for every sign', () => {
  const missing = [];
  for (const [folder, key] of [['patterns', 'pattern'], ['scenes', 'scene'], ['looks', 'icons']]) {
    for (const { value } of STYLE.find((is) => is.key === key).values) {
      if (!['none', 'glint', 'own'].includes(value) && !art[folder][value]) missing.push(`${folder}/${value}`);
    }
  }
  missing.push(...ICONS.filter((name) => !art.signs[name]));
  assert.deepEqual(missing, [], 'run scripts/sync-art.mjs');
});

test('no drawing has anything in it but shapes', () => {
  const files = [
    ...['patterns', 'scenes', 'stickers'].flatMap((folder) => Object.entries(art[folder]).map(([name, text]) => [`${folder}/${name}`, text])),
    ...Object.entries(art.looks).flatMap(([look, shapes]) => Object.entries(shapes).filter(([name]) => name !== 'signs').map(([name, text]) => [`looks/${look}/${name}`, text])),
  ];
  assert.ok(files.length > 80, `${files.length} drawings`);
  for (const [name, text] of files) {
    // What is filled in later isn't there yet: a mark stands between two shapes as text.
    isSound(text.replaceAll('@MARK', ''), name);
    const [across] = opened(text);
    const wide = { patterns: [120, 238, 240, 360, 480], scenes: [1600], looks: [24, 48] }[name.split('/')[0]];
    assert.ok(!wide || wide.includes(across), `${name} is ${across} wide`);
  }
  // Those to be stuck on a window are read as a theme's own are, and have the color that is chosen for the sticker.
  for (const [name, text] of Object.entries(art.stickers)) assert.deepEqual([readDrawing(text).problems, hasOwnColor(text)], [[], true], name);
  const signs = Object.values(art.signs);
  assert.ok(signs.length > 1000, `${signs.length} signs`);
  isSound(`<svg>${signs.join('')}</svg>`, 'the signs');
});

test('the picture has the size of a window', () => {
  const [{ is }] = readSvg(drawn(themed({})));
  assert.deepEqual([is.viewBox, is.width, is.height], [`0 0 ${WIDE} ${HIGH}`, String(WIDE), String(HIGH)]);
});
