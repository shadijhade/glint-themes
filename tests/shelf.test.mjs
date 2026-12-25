// Finding a theme: the same as in Glint, whose tests of it these are (crates/glint-model/src/style/shelf.rs there).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hueIn, movesIn, shadesIn, wordsIn } from '../scripts/facts.mjs';
import { modesOf } from '../scripts/format.mjs';
import { ANY, ORDERS, SHADES, about, dayIn, folded, found, ofTheDay, offers, telling } from '../scripts/shelf.mjs';

/** A theme with one window, as the gallery has it. */
function listed(name, dark, window, tags, { style, ...more } = {}) {
  const palette = { window, sheet: window };
  const { light, dark: night, ...others } = style ?? {};
  const own = { light: { ...palette, ...light }, dark: { ...palette, ...night }, ...others };
  const theme = { name, author: 'Ada', mode: dark ? 'dark' : 'light', tags, ...more, style: own };
  const known = { file: `${name.toLowerCase()}.json`, downloads: 0, week: 0, added: '2026-11-01', ...more };
  return { theme, ...known };
}

/** `all` of them on one shelf: what the build writes of each, and its place among the colors. */
function shelf(all) {
  const hues = new Map(all.map((one) => [one, hueIn(one.theme)]));
  const sorted = [...all].sort((a, b) => hues.get(a)[0] - hues.get(b)[0] || hues.get(a)[1] - hues.get(b)[1]);
  const nameOf = (dark) => (dark ? 'dark' : 'light');
  return all.map((one) => {
    const { theme, ...known } = one;
    const { name, author, about: line, tags } = theme;
    const modes = modesOf(theme);
    return {
      ...known,
      ...{ name, author, about: line, tags },
      modes: modes.map(nameOf),
      moves: modes.filter((dark) => movesIn(theme, dark)).map(nameOf),
      shades: shadesIn(theme),
      words: wordsIn(theme),
      place: sorted.indexOf(one),
    };
  });
}

const some = () =>
  shelf([
    listed('Rainy Harbor', true, '#0b2a4a', ['sea', 'night'], { downloads: 40, week: 40, added: '2026-12-01', headFont: 'Bahnschrift', style: { weather: 'rain', weatherStrength: 50 } }),
    listed('Rose', false, '#ffb7d0', ['flowers', 'night'], { downloads: 90, week: 10, added: '2026-12-20' }),
    listed('Harbor of Sand', false, '#f1b877', ['desert'], { added: '2026-12-09', style: { scene: 'dunes', sceneStrength: 60 } }),
    listed('Ink', true, '#141416', ['night']),
  ]);

const names = (themes) => themes.map(({ name }) => name);
const typed = (themes, words) => names(found(themes, { typed: words }));

test('a theme is found by all there is to say of it', () => {
  const themes = some();
  assert.equal(typed(themes, '').length, 4);
  // What it is called says more than what else there is in it.
  assert.deepEqual(typed(themes, 'harbor'), ['Harbor of Sand', 'Rainy Harbor']);
  for (const words of ['RAIN', 'blue', 'bahn', 'night harbor', 'sea', 'dark harbor']) assert.deepEqual(typed(themes, words), ['Rainy Harbor'], words);
  assert.deepEqual(typed(themes, 'dunes'), ['Harbor of Sand']);
  assert.equal(typed(themes, 'ada').length, 4);
  for (const words of ['castle', 'harbor castle', 'nk']) assert.deepEqual(typed(themes, words), [], words);
});

test('a word is found where a word begins, and one of other letters anywhere', () => {
  const colored = shelf([listed('Ink', true, '#141416', [], { about: 'Every icon is colored.' })]);
  assert.deepEqual([typed(colored, 'red'), typed(colored, 'color')], [[], ['Ink']]);
  const sea = shelf([listed('海边小镇', false, '#a0c8e0', [], { about: '安静的蓝色窗口' })]);
  assert.deepEqual(['小镇', '蓝色', '红色'].map((words) => typed(sea, words).length), [1, 1, 0]);
});

test('a word is found however it is written, and beside words that only ask', () => {
  const themes = shelf([listed('Dämmerung', true, '#0b2a4a', ['Meer'], { author: 'Jörg Müller' }), listed('Rose', false, '#ffb7d0', ['flowers'])]);
  for (const words of ['muller', 'MÜLLER', 'dammerung', 'dämm', 'meer', 'a dark theme', 'a blue theme, please!', 'jorg, meer']) {
    assert.deepEqual(typed(themes, words), ['Dämmerung'], words);
  }
  assert.deepEqual(typed(themes, 'theme'), [], 'nothing says that, and nothing else was asked');
  assert.deepEqual([folded('Żółć Straße'), telling('The Themes of the Sea'), telling('of the')], ['zolc strasse', ['sea'], ['of', 'the']]);
});

test('a theme that is called what is typed is the first', () => {
  const themes = shelf([listed('Blueprint', true, '#0b2a4a', ['blue']), listed('Into the Blue', true, '#0b2a4a', []), listed('Blue', false, '#ffffff', [])]);
  assert.deepEqual(typed(themes, 'into the '), ['Into the Blue']);
  assert.equal(typed(themes, 'into the blue')[0], 'Into the Blue');
  assert.ok(typed(themes, 'blue').indexOf('Into the Blue') === 2, 'those that begin with it come before one that has it');
});

test('what moves counts where the theme is made for that mode', () => {
  const snow = (name, mode, side) => listed(name, side === 'dark', '#0b2a4a', [], { mode, style: { weatherStrength: 50, [side]: { weather: 'snow' } } });
  const themes = shelf([snow('Both', undefined, 'light'), snow('Unseen', 'dark', 'light'), snow('Night', 'dark', 'dark')]);
  assert.deepEqual(typed(themes, 'snow'), ['Both', 'Night']);
  const moving = (more) => names(found(themes, { moves: true, ...more }, 'name'));
  assert.deepEqual([moving(), moving({ mode: 'dark' }), moving({ mode: 'light' })], [['Both', 'Night'], ['Night'], ['Both']]);
  const { light, dark } = offers(themes, { moves: true });
  assert.deepEqual([offers(themes, ANY).moves, light, dark, offers(themes, { mode: 'dark' }).moves], [2, 1, 1, 1]);
});

test('a sticker moves in every mode the theme is made for', () => {
  const kites = (name, more) => listed(name, false, '#ffffff', [], { style: { stickers: [{ draw: 'wind', ...more }] } });
  const themes = shelf([kites('Kites', { moves: 'floats' }), kites('Still')]);
  for (const mode of ['', 'light']) assert.deepEqual(names(found(themes, { moves: true, mode })), ['Kites']);
  assert.equal(offers(themes, { moves: true, mode: 'dark' }).moves, 0);
});

test('what is asked for is asked for together', () => {
  const by = (sought) => names(found(some(), sought, 'name'));
  assert.deepEqual(by({ tag: 'night' }), ['Ink', 'Rainy Harbor', 'Rose']);
  assert.deepEqual(by({ tag: 'night', mode: 'dark' }), ['Ink', 'Rainy Harbor']);
  assert.deepEqual(by({ tag: 'night', mode: 'dark', shade: 'plain' }), ['Ink']);
  assert.deepEqual(by({ tag: 'night', mode: 'dark', moves: true }), ['Rainy Harbor']);
  assert.deepEqual(by({ typed: '  ' }).length, 4);
});

test('they stand in the order that is asked for', () => {
  const by = (order) => names(found(some(), ANY, order));
  assert.deepEqual(by('popular'), ['Rose', 'Rainy Harbor', 'Harbor of Sand', 'Ink']);
  assert.deepEqual(by('week'), ['Rainy Harbor', 'Rose', 'Harbor of Sand', 'Ink']);
  assert.deepEqual(by('new'), ['Rose', 'Harbor of Sand', 'Rainy Harbor', 'Ink']);
  assert.deepEqual(by('name'), ['Harbor of Sand', 'Ink', 'Rainy Harbor', 'Rose']);
  // Orange, blue, pink round the wheel, and ink after all of them.
  assert.deepEqual(by('color'), ['Harbor of Sand', 'Rainy Harbor', 'Rose', 'Ink']);
  assert.deepEqual(names(found(some(), ANY)), by('popular'));
  assert.ok(Object.values(ORDERS).every(({ name }) => name !== ''));
});

test('a few downloads more change nothing', () => {
  const themes = some().map((theme, nth) => ({ ...theme, downloads: [3, 0, 9, 1][nth], week: [3, 0, 9, 1][nth] }));
  const byColor = ['Harbor of Sand', 'Rainy Harbor', 'Rose', 'Ink'];
  for (const order of ['popular', 'week']) assert.deepEqual(names(found(themes, ANY, order)), byColor, order);
  assert.deepEqual([0, 9, 10, 19, 20, 5000].map(about), [0, 0, 1, 1, 2, 9]);
});

test('each choice says how many it would leave, beside the others that are made', () => {
  const themes = some();
  const { light, dark, moves, shades, tags } = offers(themes, ANY);
  assert.deepEqual([light, dark, moves], [2, 2, 1]);
  assert.deepEqual([...tags].sort(), [['desert', 1], ['flowers', 1], ['night', 3], ['sea', 1]]);
  assert.ok([...shades].every(([shade, many]) => shade in SHADES && many > 0));
  // Another tag would take the place of the one that is chosen, and not be asked for beside it.
  assert.equal(offers(themes, { tag: 'sea' }).tags.get('night'), 3);
  assert.equal(offers(themes, { tag: 'sea', mode: 'light' }).tags.get('night'), 1);
  assert.deepEqual([offers(themes, { tag: 'sea' }).dark, offers(themes, { tag: 'sea' }).light], [1, 0]);
});

test('each theme has its day, and other colors beside it', () => {
  const themes = some();
  const first = (day) => ofTheDay(themes, day)[0].name;
  assert.deepEqual([8, 9, 10, 11].map(first).sort(), names(themes).sort(), 'every one has a day in four');
  for (let day = -3; day < 12; day += 1) {
    const stage = ofTheDay(themes, day, 3);
    assert.equal(new Set(stage.map(({ shades }) => shades[0])).size, 3, String(day));
    assert.deepEqual(names(ofTheDay(themes, day, 3)), names(stage));
    assert.equal(ofTheDay(themes, day, 9).length, 4);
  }
  assert.deepEqual(ofTheDay([], 3, 5), []);
});

test('the theme of a day is the same one for everybody, and in Glint', () => {
  // Another one here would be another one than in every Glint there is.
  const themes = ['tidepool', 'harbor', 'slate', 'lantern', 'plum'].map((key) => ({ name: key, file: `${key}.json`, shades: ['plain'] }));
  const days = [-1, 20_810, 20_811, 20_812, 20_813, 20_814, 20_815].map((day) => ofTheDay(themes, day)[0].name);
  assert.deepEqual(days, ['plum', 'lantern', 'slate', 'tidepool', 'harbor', 'plum', 'tidepool']);
  // It is the day on the clock of whoever looks, from midnight to midnight.
  assert.deepEqual([dayIn(new Date(2026, 11, 25, 0, 1)), dayIn(new Date(2026, 11, 25, 23, 59))], [20_812, 20_812]);
  assert.equal(dayIn(new Date(1970, 0, 1, 12)), 0);
});
