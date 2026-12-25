// What the gallery says of a theme in words, and the colors it shows for it.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contrast, parse } from '../scripts/colors.mjs';
import { STYLE } from '../scripts/format.mjs';
import { changesOf, swatchesOf, wornOf } from '../scripts/words.mjs';

const said = (style, more) => Object.fromEntries(changesOf({ name: 'x', style, ...more }).map(({ title, said: words }) => [title, words]));

test('it says what a theme changes, as Glint calls it', () => {
  const style = { corners: 'round', cornerTabs: 'full', glowStrength: 80, headChips: false, barHides: ['paste', 'disk'], emblem: 'flame', dark: { accent: '#ff8800' } };
  assert.deepEqual(said(style, { mode: 'dark', stripes: true, font: 'Georgia' }), {
    Corners: 'Rounder',
    'Corners of tabs': 'Twice as round as usual',
    'Strength of the light': '80 of 100, where Glint has 50',
    'Folder facts': 'Off',
    'Left out of the toolbar': 'Paste, Disk usage',
    'Sign of the window': 'The sign "flame"',
    Mode: 'Always dark',
    Font: 'Georgia',
    Stripes: 'On',
  });
});

test('it says nothing of what is as Glint has it, or does nothing', () => {
  const usual = Object.fromEntries(STYLE.filter(({ usual: own }) => own !== undefined).map(({ key, usual: own }) => [key, own]));
  assert.deepEqual(said(usual, { textWeight: 'regular', stripes: false }), {});
  assert.deepEqual(said({ glowStrength: 0, glowFrom: 'own', glowShape: 'lamp' }), { 'Strength of the light': 'None' });
  assert.deepEqual(said({ patternStrength: 90, sceneStrength: 10, weatherStrength: 10 }), {});
  assert.deepEqual(said({ corners: 'round', cornerRows: 'round' }), { Corners: 'Rounder' });
  assert.deepEqual(said({ sheet: 'open', seeThrough: 90 }), said({ sheet: 'open' }));
  assert.deepEqual(said({ glassKind: 'acrylic', glassTint: 80 }), {}, 'nothing is of glass');
  assert.deepEqual(said({ barFill: 'ink', dark: { toolbar: '#ff0000' }, light: { toolbar: '#ff0000' } }), {});
  const head = { headAlign: 'center', headCase: 'upper', headWeight: 'heavy', headCover: 'block', headPicture: false, headChips: false, headBand: false };
  assert.deepEqual(said({ head: 'hidden', ...head }), { 'Header size': 'No head' });
  assert.equal(Object.keys(said({ head: 'poster', ...head })).length, 8);
  // There is nothing in the window that a mirror could make another.
  assert.deepEqual(said({ mirrors: 'none', scene: 'sea' }), said({ scene: 'sea' }));
});

test('every value has something to be said of it', () => {
  for (const { key, title, type, values, usual } of STYLE.filter(({ type: kind }) => kind === 'choice')) {
    for (const { value } of values.filter((one) => one.value !== usual)) {
      // The corners of a part that are those of all the others are nothing to speak of, nor is a mirror where nothing is stuck on.
      const others = { ...(/^corner[A-Z]/.test(key) && { corners: value === 'square' ? 'full' : 'square' }), ...(key === 'mirrors' && { stickers: [{ draw: 'cat' }] }), ...(key === 'glassKind' && { glass: 'all' }), ...(key === 'tabMarks' && { marks: value === 'fill' ? 'line' : 'fill' }) };
      assert.match(said({ ...others, [key]: value })[title], /^[A-Z].{3,}/, `${type} ${key}: ${value}`);
    }
  }
});

test('what a mode has for itself is said of that mode, and what is the same in both is said once', () => {
  const style = { scene: 'sea', pattern: 'own', weather: 'snow', dark: { scene: 'none', weather: 'rain' }, light: { pattern: 'dots' } };
  const both = said(style);
  assert.deepEqual(Object.keys(both), ['Pattern in the dark', 'Pattern in the light', 'Scene in the light', 'Weather in the dark', 'Weather in the light']);
  assert.deepEqual([both['Weather in the dark'], both['Weather in the light']], ['Rain', 'Snow']);
  assert.deepEqual(Object.keys(said(style, { mode: 'dark' })), ['Pattern', 'Weather', 'Mode'], 'a theme for one mode has nothing to tell apart');
  // How strong it is counts where one of the modes has it.
  assert.equal(said({ sceneStrength: 10, dark: { scene: 'sea' } })['Strength of the scene'], '10 of 100, where Glint has 70');
  assert.equal(said({ sceneStrength: 10, dark: { scene: 'sea' } }, { mode: 'light' })['Strength of the scene'], undefined);
});

test('stickers and drawings are said by what they show', () => {
  const rocket = '\u{1f680}';
  const stuck = (...draw) => said({ stickers: draw.map((one) => ({ draw: one })) }).Stickers;
  assert.equal(stuck('cat'), 'The sign "cat"');
  assert.equal(stuck('own:moon'), 'A drawing of its own');
  assert.equal(stuck('cat', 'cat', rocket), `3: the sign "cat" and ${rocket}`);
  assert.equal(stuck('cat', rocket, 'words:ahoy', 'art:hot-air-balloon', 'dog'), `5: the sign "cat", ${rocket}, the words "ahoy", Glint's drawing "hot air balloon" and more`);
  assert.equal(stuck(), undefined);
  const drawn = (...names) => said({ drawings: Object.fromEntries(names.map((name) => [name, '<svg></svg>'])) }).Drawings;
  assert.equal(drawn('folder', 'folder-music', 'file-image', 'place'), 'Its own for folders, some files and places');
  assert.equal(drawn('moon', 'scene'), undefined, 'what a sticker or a scene shows is said there');
});

test('behind the head there is the scene, or a drawing of its own', () => {
  const behind = (names, mode) => said({ headCover: 'scene', scene: 'sea', drawings: Object.fromEntries(names.map((name) => [name, '<svg></svg>'])) }, { mode })['Behind the head'];
  assert.equal(behind([]), 'The scene, and not behind the window');
  for (const name of ['head', 'head-dark', 'head-light']) assert.equal(behind([name]), 'A drawing of its own', name);
  assert.equal(behind(['head-light'], 'dark'), 'The scene, and not behind the window');
});

test('what is no other in a mirror is said where there is something of its own', () => {
  const mirrored = (style) => said({ mirrors: 'none', ...style })['Mirrored in Arabic'];
  assert.equal(mirrored({}), undefined);
  assert.equal(mirrored({ stickers: [{ draw: 'cat' }] }), 'Nothing');
  for (const name of ['scene', 'scene-light', 'head']) assert.equal(mirrored({ drawings: { [name]: '<svg></svg>' } }), 'Nothing', name);
  assert.equal(said({ mirrors: 'all', stickers: [{ draw: 'cat' }] })['Mirrored in Arabic'], 'Scenes and stickers');
});

test('the colors are those a theme names, as Glint shows them, in the modes it is for', () => {
  const both = { dark: { window: '#101418', text: '#101418' }, light: { accent: '#0b6b53' } };
  const [dark, light] = swatchesOf({ style: both });
  assert.deepEqual([dark.dark, dark.colors.map(({ title }) => title)], [true, ['Window', 'Text']]);
  assert.equal(dark.colors[0].color, '#101418');
  assert.ok(contrast(parse(dark.colors[1].color), parse('#101418')) >= 4.5, 'text that could not be read is shown as it will be');
  assert.deepEqual([light.dark, light.colors], [false, [{ title: 'Highlight', color: '#0b6b53' }]]);
  assert.equal(swatchesOf({ mode: 'light', style: both }).length, 1);
  assert.deepEqual(swatchesOf({ style: {} }), []);
});

test('a color that goes to another is shown with both, and with the way it goes', () => {
  const dark = { window: '#12121f to #2a1440', sidebar: '#101820 to #182028 at 0', toolbar: '#203040', accent: '#ffcf5c to #ff8800 at 90' };
  const [{ colors }] = swatchesOf({ mode: 'dark', style: { dark } });
  assert.deepEqual(colors, [
    { title: 'Window', color: '#12121f', to: '#2a1440', angle: 180, text: '#12121f to #2a1440' },
    { title: 'Sidebar', color: '#101820', to: '#182028', angle: 0, text: '#101820 to #182028 at 0' },
    { title: 'Toolbar', color: '#203040' },
    { title: 'Highlight', color: '#ffcf5c', to: '#ff8800', angle: 90, text: '#ffcf5c to #ff8800 at 90' },
  ]);
});

test('a color that is seen nowhere is not shown', () => {
  const shown = (style, dark) => swatchesOf({ mode: 'dark', style: { ...style, dark } }).flatMap(({ colors }) => colors.map(({ title }) => title));
  assert.deepEqual(shown({}, { glow: '#ff0000', patternColor: '#ff0000' }), []);
  assert.deepEqual(shown({ glowFrom: 'own' }, { glow: '#ff0000' }), ['Light']);
  assert.deepEqual(shown({ glowFrom: 'own', glowStrength: 0 }, { glow: '#ff0000' }), []);
  assert.deepEqual(shown({}, { pattern: 'dots', patternColor: '#ff0000' }), ['Color of the pattern']);
  assert.deepEqual(shown({}, { weatherColor: '#ff0000', card: '#ff0000' }), []);
  assert.deepEqual(shown({ tiles: 'shelf' }, { weather: 'snow', weatherColor: '#ff0000', card: '#ff0000' }), ['Cards', 'Color of the weather']);
  assert.deepEqual(shown({ rows: 'cards' }, { card: '#ff0000' }), ['Cards']);
  assert.deepEqual(shown({ sheet: 'open' }, { window: '#101418', sheet: '#ff0000' }), ['Window']);
});

test('a page that wears a theme can be read', () => {
  const can = (words, ground, least, what) => assert.ok(contrast(parse(words), parse(ground)) >= least, `${what}: ${words} on ${ground}`);
  for (const color of ['#000000', '#ffffff', '#808080', '#ffff00', '#0000ff', '#f6a878']) {
    for (const dark of [true, false]) {
      for (const palette of [{ accent: color }, { window: color }, { window: `${color}-#404040` }]) {
        const { wall, ink, quiet, fill, words } = wornOf({ style: { dark: palette, light: palette } }, dark);
        can(ink, wall, 4.4, 'text');
        can(quiet, wall, 2.9, 'quiet text');
        can(words, fill, 4.4, 'a button');
      }
    }
  }
});

test('a page knows whether what it wears is dark, whatever mode that is for', () => {
  const paper = { style: { dark: { window: '#f4efe4', text: '#201c14' } } };
  assert.deepEqual([wornOf({}, true).dark, wornOf({}, false).dark, wornOf(paper, true).dark], [true, false, false]);
  assert.equal(wornOf(paper, true).wall, '#f4efe4');
});
