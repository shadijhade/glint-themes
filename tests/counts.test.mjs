// The counts on their own: what is carried over, what a week is, and what is remembered.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOTHING, closed, counted, dayOf, follow, fresh, lost, marked, totalOf, weekOf, whyNot } from '../scripts/counts.mjs';

const day = (nth) => dayOf(Date.UTC(2026, 0, 1) + nth * 86_400_000);
const theme = (file, by = 'someone', added = day(0)) => ({ file, by, added });
const entry = (more) => ({ ...fresh(theme('harbor.json')), ...more });

/** The counts after a run on the day `nth`, in which GitHub says what `assets` counted. */
function run(last, nth, themes, assets, renames) {
  const counts = follow(last, { themes, renames, today: day(nth) });
  for (const [file, [id, downloads]] of Object.entries(assets)) {
    counts.themes[file] = counted(counts.themes[file], { id, downloads });
  }
  return closed(counts, day(nth));
}

test('the same file goes on counting, and another begins on top of it', () => {
  const first = counted(entry(), { id: 1, downloads: 40 });
  assert.equal(totalOf(first), 40);
  assert.equal(totalOf(counted(first, { id: 1, downloads: 55 })), 55);
  const replaced = counted(counted(first, { id: 1, downloads: 55 }), { id: 2, downloads: 0 });
  assert.deepEqual([replaced.base, replaced.asset, replaced.seen], [55, 2, 0]);
  assert.equal(totalOf(counted(replaced, { id: 2, downloads: 7 })), 62);
});

test('a count that goes down is not believed', () => {
  const first = counted(entry(), { id: 1, downloads: 40 });
  assert.equal(totalOf(counted(first, { id: 1, downloads: 3 })), 40);
});

test('a second run on a day takes the place of the first', () => {
  let counts = run(NOTHING, 10, [theme('harbor.json')], { 'harbor.json': [1, 5] });
  counts = run(counts, 10, [theme('harbor.json')], { 'harbor.json': [1, 9] });
  counts = run(counts, 10, [theme('harbor.json')], { 'harbor.json': [1, 9] });
  const { days } = counts.themes['harbor.json'];
  assert.deepEqual(days, [[day(9), 5], [day(10), 9]]);
});

test('no more than eight days are kept, and the week is what came in the last seven of them', () => {
  let counts = NOTHING;
  for (let nth = 0; nth <= 30; nth += 1) {
    counts = run(counts, nth, [theme('harbor.json')], { 'harbor.json': [1, nth * 10] });
    const { days } = counts.themes['harbor.json'];
    assert.ok(days.length <= 8, `${days.length} days`);
    assert.equal(weekOf(counts.themes['harbor.json'], day(nth)), Math.min(nth, 7) * 10, `on day ${nth}`);
  }
  assert.equal(totalOf(counts.themes['harbor.json']), 300);
});

test('days without a run are taken to have been even', () => {
  // Nothing ran for 20 days in which 200 were downloaded, 10 a day.
  let it = marked(entry({ asset: 1, seen: 100, days: [] }), day(0));
  it = marked({ ...it, seen: 300 }, day(20));
  assert.equal(weekOf(it, day(20)), 70);
  it = marked({ ...it, seen: 310 }, day(21));
  assert.equal(weekOf(it, day(21)), 70, 'six of those days, and the last');
});

test('the week of a theme that is a few days old is all it has', () => {
  let counts = run(NOTHING, 20, [theme('new.json', 'someone', day(19))], { 'new.json': [1, 12] });
  assert.equal(weekOf(counts.themes['new.json'], day(20)), 12);
  counts = run(counts, 22, [theme('new.json', 'someone', day(19))], { 'new.json': [1, 30] });
  assert.equal(weekOf(counts.themes['new.json'], day(22)), 30);
});

test('what an old theme had when it was first counted is of no week', () => {
  const counts = run(NOTHING, 100, [theme('old.json')], { 'old.json': [1, 900] });
  assert.equal(totalOf(counts.themes['old.json']), 900);
  assert.equal(weekOf(counts.themes['old.json'], day(100)), 0);
});

test('a theme nobody has counted for a week has no downloads in it', () => {
  const it = marked(entry({ asset: 1, seen: 100, days: [] }), day(0));
  assert.equal(weekOf(it, day(7)), 0);
  assert.equal(weekOf(it, day(30)), 0);
});

test('a clock that was wrong leaves no day in the future', () => {
  const it = marked(entry({ asset: 1, seen: 5, days: [[day(3), 2], [day(900), 4]] }), day(4));
  assert.deepEqual(it.days, [[day(3), 2], [day(4), 5]]);
});

test('a theme its maker renames keeps its count, its days and the day it came in', () => {
  const last = run(NOTHING, 10, [theme('harbor.json', 'Someone')], { 'harbor.json': [1, 70] });
  const now = run(last, 11, [theme('port.json', 'someone ', day(11))], { 'port.json': [2, 0] }, [['harbor.json', 'port.json']]);
  assert.equal(totalOf(now.themes['port.json']), 70);
  assert.equal(now.themes['port.json'].added, day(0));
  assert.equal(now.themes['port.json'].days.at(-2)[0], day(10));
  assert.deepEqual(Object.keys(now.themes), ['port.json']);
  assert.deepEqual(now.gone, {}, 'it is not gone, it has another name');
});

test('a theme that only looks like another one that went does not get its count', () => {
  const last = run(NOTHING, 10, [theme('harbor.json', 'someone')], { 'harbor.json': [1, 70] });
  const now = run(last, 11, [theme('port.json', 'someone else', day(11))], { 'port.json': [2, 0] }, [['harbor.json', 'port.json']]);
  assert.equal(totalOf(now.themes['port.json']), 0);
  assert.equal(totalOf(now.gone['harbor.json']), 70);
});

test('a copy of a theme that is still there does not get its count', () => {
  const both = [theme('harbor.json'), theme('port.json')];
  const last = run(NOTHING, 10, [both[0]], { 'harbor.json': [1, 70] });
  const now = run(last, 11, both, { 'harbor.json': [1, 71], 'port.json': [2, 0] }, [['harbor.json', 'port.json']]);
  assert.deepEqual([totalOf(now.themes['harbor.json']), totalOf(now.themes['port.json'])], [71, 0]);
});

test('a theme that comes back within a month goes on where it was, if it is of the same maker', () => {
  const last = run(NOTHING, 10, [theme('harbor.json', 'someone')], { 'harbor.json': [1, 70] });
  const without = run(last, 11, [], {});
  assert.deepEqual(Object.keys(without.themes), []);
  // There are runs all the while, and thirty days after it went it is still known.
  const known = run(run(without, 20, [], {}), 41, [], {});
  assert.deepEqual(Object.keys(known.gone), ['harbor.json']);
  const again = run(known, 41, [theme('harbor.json', 'someone')], { 'harbor.json': [2, 3] });
  assert.equal(totalOf(again.themes['harbor.json']), 73);
  assert.equal(again.themes['harbor.json'].on, undefined);
  assert.deepEqual(again.gone, {});
  const another = run(known, 41, [theme('harbor.json', 'another')], { 'harbor.json': [2, 3] });
  assert.equal(totalOf(another.themes['harbor.json']), 3);
  const late = run(run(known, 42, [], {}), 43, [theme('harbor.json', 'someone')], { 'harbor.json': [2, 3] });
  assert.equal(totalOf(late.themes['harbor.json']), 3, 'after a month it is forgotten');
});

test('what lost downloads is found', () => {
  const last = run(NOTHING, 1, [theme('a.json'), theme('b.json')], { 'a.json': [1, 5], 'b.json': [2, 5] });
  const next = structuredClone(last);
  assert.deepEqual(lost(last, next), []);
  next.themes['b.json'].seen = 0;
  assert.deepEqual(lost(last, next), ['b.json']);
  delete next.themes['b.json'];
  assert.deepEqual(lost(last, next), [], 'a theme that was taken out lost nothing');
});

test('only what was published here is taken for the counts', () => {
  const good = run(NOTHING, 1, [theme('a.json')], { 'a.json': [1, 5] });
  assert.equal(whyNot(JSON.parse(JSON.stringify(good))), undefined);
  const wrong = [
    null,
    [],
    'x',
    {},
    { ...good, glint: 'themes' },
    { ...good, version: 2 },
    { ...good, gone: undefined },
    { ...good, themes: [] },
    { ...good, themes: { 'a.json': {} } },
    { ...good, themes: { 'a.json': { ...good.themes['a.json'], seen: -1 } } },
    { ...good, themes: { 'a.json': { ...good.themes['a.json'], base: '5' } } },
    { ...good, themes: { 'a.json': { ...good.themes['a.json'], days: [['yesterday', 1]] } } },
  ];
  for (const counts of wrong) assert.equal(typeof whyNot(counts), 'string', JSON.stringify(counts));
});
