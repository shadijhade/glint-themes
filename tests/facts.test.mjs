// What a theme is found by: the colors it is of, where it stands among them, what moves in it, and which others are like it.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from '../scripts/colors.mjs';
import { ENDS, hueIn, likest, movesIn, seenAs, shadesIn, wordsIn } from '../scripts/facts.mjs';
import { themesIn } from '../scripts/files.mjs';
import { SHADES } from '../scripts/shelf.mjs';

/** A theme for one `mode` with a window, files, an accent and folders of these colors. */
const colored = (mode, window, sheet, accent, folder) => ({ name: 'x', mode, style: { [mode]: { window, sheet, accent, folder } } });

test('a color is seen as the eye has it', () => {
  const near = (color, light, chroma, hue) => {
    const seen = seenAs(parse(color));
    assert.ok(Math.abs(seen.light - light) < 0.001 && Math.abs(seen.chroma - chroma) < 0.001, `${color}: ${JSON.stringify(seen)}`);
    if (hue !== undefined) assert.ok(Math.abs(seen.hue - hue) < 0.1, `${color}: ${seen.hue}`);
  };
  near('#ffffff', 1, 0);
  near('#000000', 0, 0);
  near('#ff0000', 0.628, 0.2577, 29.23);
  near('#0000ff', 0.452, 0.3132, 264.05);
  near('#00ff00', 0.8664, 0.2948, 142.5);
});

test('a theme is of the colors one sees', () => {
  // White lines on a blue print, with a red pencil: the pencil doesn't make it a red one.
  assert.deepEqual(shadesIn(colored('dark', '#173a63', '#173a63', '#ff8a6b', '#e6f0ff')), ['blue']);
  // Pink walls round yellow paper, with blue folders.
  assert.deepEqual(shadesIn(colored('light', '#ff8fc4', '#ffe500', '#3b28ff', '#2b6cff')).sort(), ['blue', 'pink', 'yellow']);
  // Cream is paper, and not yellow.
  assert.deepEqual(shadesIn(colored('light', '#ece4d2', '#f6f0e0', '#b3261e', '#22201c')), ['red', 'plain']);
  assert.deepEqual(shadesIn(colored('dark', '#18181b', '#1c1c1f', '#d4d4d8', '#a1a1aa')), ['plain']);
  assert.deepEqual(shadesIn({ name: 'x' }), ['plain']);
  assert.deepEqual([...new Set(ENDS.map(([, shade]) => shade))].sort(), Object.keys(SHADES).filter((shade) => shade !== 'plain').sort());
});

test('by color paper is first, then the wheel from red on, and ink is last', () => {
  const [paper, red, orange, blue, pink, ink] = [
    colored('light', '#f6f4ee', '#ffffff'),
    colored('dark', '#7a1420', '#7a1420'),
    colored('light', '#f1b877', '#f1b877'),
    colored('dark', '#0b2a4a', '#0b2a4a'),
    colored('light', '#ffb7d0', '#ffb7d0'),
    colored('dark', '#141416', '#18181b'),
  ];
  const sorted = [ink, blue, pink, paper, orange, red].map((theme) => [theme, hueIn(theme)]).sort(([, a], [, b]) => a[0] - b[0] || a[1] - b[1]);
  assert.deepEqual(sorted.map(([theme]) => theme), [paper, red, orange, blue, pink, ink]);
  // Where the grounds have no color, that of its signs is what one knows it by.
  assert.equal(hueIn(colored('dark', '#141416', '#18181b', '#ff8a00'))[0], 1);
});

test('nothing moves in a mode that a theme is not made for, or where there is none of it', () => {
  const both = (theme) => [movesIn(theme, true), movesIn(theme, false)];
  assert.deepEqual(both({ style: { weather: 'rain' } }), [true, true]);
  assert.deepEqual(both({ mode: 'dark', style: { weather: 'rain' } }), [true, false]);
  assert.deepEqual(both({ style: { weather: 'rain', weatherStrength: 0 } }), [false, false]);
  assert.deepEqual(both({ style: { light: { weather: 'snow' } } }), [false, true]);
  assert.deepEqual(both({ style: { weather: 'rain', light: { weather: 'none' } } }), [true, false]);
  assert.deepEqual(both({ mode: 'light', style: { stickers: [{ draw: 'wind' }, { draw: 'cat', moves: 'drifts' }] } }), [false, true]);
  assert.deepEqual(both({}), [false, false]);
  assert.deepEqual(both({ style: { weather: 'rain', dark: { weatherStrength: 0 } } }), [false, true]);
  // A picture that is worked out moves where one of its steps goes by the time, the scrolling or the pointer.
  const own = (...given) => ({ kind: 'custom', ops: [['set', 'r0', ...given]] });
  assert.deepEqual(both({ style: { backdropFx: 'aurora' } }), [true, true]);
  assert.deepEqual(both({ style: { light: { backdropFx: { kind: 'nebula' } } } }), [false, true]);
  for (const backdropFx of [own('@accent'), { kind: 'aurora', strength: 0 }, { kind: 'aurora', speed: 0 }, { ...own('time'), speed: 0 }]) assert.deepEqual(both({ style: { backdropFx } }), [false, false]);
  for (const source of ['time', 'scroll', 'pointer']) assert.deepEqual(both({ style: { backdropFx: own(source) } }), [true, true], source);
  // Specks do, and stickers that show one picture after another.
  assert.deepEqual(both({ style: { emitters: [{ draw: 'disk', mode: 'light' }, { draw: 'disk', amount: 0 }] } }), [false, true]);
  const cat = (more) => both({ style: { stickers: [{ draw: 'cat', ...more }] } });
  assert.deepEqual([cat({ frames: ['dog'] }), cat({ frames: ['dog'], fps: 4 }), cat({ moves: 'swings', mode: 'dark' })], [[false, false], [true, true], [true, false]]);
});

test('a theme is found by what falls and stands in it, by its modes and its fonts', () => {
  assert.equal(wordsIn({}), 'Dark Light');
  assert.equal(wordsIn({ mode: 'dark', headFont: 'Bahnschrift', font: 'Georgia', style: { weather: 'rain', scene: 'dunes' } }), 'Dark Rain Dunes Georgia Bahnschrift');
  assert.equal(wordsIn({ mode: 'dark', style: { weather: 'rain', weatherStrength: 0, scene: 'own', light: { weather: 'snow' } } }), 'Dark');
  assert.equal(wordsIn({ numberFont: 'Consolas', style: { backdropFx: { kind: 'silkWaves' }, dark: { backdropFx: 'aurora' } } }), 'Dark Northern lights Light Silk Consolas');
});

test('the likest theme comes first, and never the theme itself', () => {
  const blue = { name: 'Blue', tags: ['sea', 'night'], ...{ mode: 'dark', style: { dark: { window: '#0b2a4a' } } } };
  const deep = { ...blue, name: 'Deep', tags: ['night'] };
  const pale = { name: 'Pale', tags: ['sea'], mode: 'light', style: { light: { window: '#ffb7d0' } } };
  const other = { name: 'Other', mode: 'light', style: { corners: 'square', sheet: 'islands', light: { window: '#d8e8c0' } } };
  const themes = [other, pale, blue, deep];
  assert.deepEqual(likest(blue, themes, 9), [deep, pale, other]);
  assert.deepEqual(likest(blue, themes, 1), [deep]);
  assert.deepEqual(likest(blue, [blue], 6), []);
});

test('every theme here has colors to be found by, and somewhere to stand', () => {
  for (const { file, text } of themesIn().themes) {
    const theme = JSON.parse(text.replace(/^\ufeff/, ''));
    const shades = shadesIn(theme);
    assert.ok(shades.length > 0 && shades.every((shade) => shade in SHADES), file);
    assert.ok(hueIn(theme).every(Number.isFinite), file);
  }
});
