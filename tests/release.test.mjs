// The release and its counts, against a GitHub in memory: what is uploaded, what is carried over, and what happens when it
// goes wrong half way.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayOf, totalOf, weekOf } from '../scripts/counts.mjs';
import { Release, run } from '../scripts/release.mjs';
import { GitHub, REPOSITORY } from './github.mjs';

const DAY = 86_400_000;
const START = Date.UTC(2026, 11, 22, 9);

/** A repository with themes in it, the GitHub it is at, and what runs over them. */
class Place {
  constructor(themes = {}) {
    this.github = new GitHub();
    this.themes = new Map(Object.entries(themes));
    this.now = START;
    this.waited = [];
    /** The day git says a theme came in. Nothing where it doesn't know. */
    this.added = dayOf(START);
  }

  /** One run, as a workflow does it. `publishes`: whether its pages come out. */
  async run({ fresh = false, renamed = [], publishes = true } = {}) {
    const { fetch, root } = this.github;
    const wait = async (seconds) => this.waited.push(seconds);
    this.github.log = [];
    const { counts, failed } = await run({
      release: new Release({ repository: REPOSITORY, token: 'a token', api: root, fetch, wait }),
      countsUrl: `${root}/pages/counts.json`,
      themes: [...this.themes].map(([file, text]) => ({ file, bytes: Buffer.from(text), by: 'someone' })),
      history: { commit: 'abc', renames: () => renamed, addedOn: () => this.added },
      now: this.now,
      fresh,
      fetch,
      wait,
      say: () => {},
    });
    if (publishes) this.github.pages.set('counts.json', JSON.stringify(counts));
    this.failed = failed;
    return counts;
  }

  /** Whether the release has what it should: every theme once, as it is, and nothing else. */
  isRight() {
    const there = this.github.assets.map(({ name, bytes }) => [name, bytes.toString()]).sort();
    assert.deepEqual(there, [...this.themes].sort());
  }
}

const total = (counts, file) => totalOf(counts.themes[file]);

test('the first run makes the release and puts every theme there, with no downloads', async () => {
  const place = new Place({ 'a.json': 'A', 'b.json': 'B' });
  const counts = await place.run();
  place.isRight();
  assert.equal(place.github.release.tag_name, 'themes');
  assert.equal(place.github.release.make_latest, 'false');
  assert.deepEqual([total(counts, 'a.json'), total(counts, 'b.json')], [0, 0]);
});

test('a run in which nothing is new changes nothing at GitHub but the note that counts are kept', async () => {
  const place = new Place({ 'a.json': 'A' });
  await place.run();
  await place.run();
  assert.deepEqual(place.github.changes, ['PATCH'], 'the release says from now on that there are counts');
  await place.run();
  assert.deepEqual(place.github.changes, []);
});

test('downloads are counted, and stay when a theme changes', async () => {
  const place = new Place({ 'a.json': 'A', 'b.json': 'B' });
  await place.run();
  place.github.download('a.json', 30);
  place.github.download('b.json', 4);
  await place.run();
  place.themes.set('a.json', 'A, in blue');
  place.github.download('a.json', 5);
  let counts = await place.run();
  place.isRight();
  assert.ok(!place.github.changes.some((change) => change.includes('b.json')), 'only what changed is uploaded again');
  assert.equal(total(counts, 'a.json'), 35, 'with those from just before it was replaced');
  place.github.download('a.json', 2);
  counts = await place.run();
  assert.deepEqual([total(counts, 'a.json'), total(counts, 'b.json')], [37, 4]);
});

test('a theme is there to be had while it is replaced, but for one moment', async () => {
  const place = new Place({ 'a.json': 'A' });
  await place.run();
  place.themes.set('a.json', 'A, in blue');
  await place.run();
  assert.deepEqual(place.github.changes.slice(1), ['POST new.a.json', 'PATCH a.json', 'PATCH new.a.json', 'DELETE old.a.json']);
});

test('what is downloaded while its new file is on the way counts too', async () => {
  const place = new Place({ 'a.json': 'A' });
  await place.run();
  place.github.download('a.json', 10);
  place.themes.set('a.json', 'A, but better');
  // After the run has looked how often the old one was downloaded, and before the new one is in its place.
  const isUpload = ({ method, about }) => method === 'POST' && about === 'new.a.json';
  place.github.fail(isUpload, () => void place.github.download('a.json', 3), 1);
  const counts = await place.run();
  place.isRight();
  assert.equal(total(counts, 'a.json'), 13);
});

test('a renamed theme keeps its count under the new name', async () => {
  const place = new Place({ 'a.json': 'A' });
  await place.run();
  place.github.download('a.json', 30);
  await place.run();
  place.github.download('a.json', 3);
  place.themes = new Map([['z.json', 'A, called Z']]);
  const counts = await place.run({ renamed: [['a.json', 'z.json']] });
  place.isRight();
  assert.equal(total(counts, 'z.json'), 33, 'with those since the run before');
  place.github.download('z.json');
  assert.equal(total(await place.run(), 'z.json'), 34);
});

test('a theme that is taken out leaves the release, and goes on where it was when it comes back', async () => {
  const place = new Place({ 'a.json': 'A', 'b.json': 'B' });
  await place.run();
  place.github.download('a.json', 30);
  place.themes.delete('a.json');
  let counts = await place.run();
  place.isRight();
  assert.deepEqual(Object.keys(counts.themes), ['b.json']);
  place.now += 5 * DAY;
  place.themes.set('a.json', 'A again');
  counts = await place.run();
  assert.equal(total(counts, 'a.json'), 30);
});

test('nothing is touched while the last counts cannot be read', async () => {
  const wrong = [
    ['an error', 503],
    ['no answer', () => { throw new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } }); }],
    ['half a file', () => ({ status: 200, headers: {}, body: '{"glint":"theme-counts","vers' })],
    ['another page', () => ({ status: 200, headers: {}, body: '<h1>Sign in to the network</h1>' })],
    ['another file', () => ({ status: 200, headers: {}, body: '{"glint":"themes","version":1,"themes":[]}' })],
  ];
  for (const [what, how] of wrong) {
    const place = new Place({ 'a.json': 'A' });
    await place.run();
    place.github.download('a.json', 30);
    await place.run();
    const before = place.github.pages.get('counts.json');
    place.themes.set('a.json', 'A, in blue');
    place.github.fail(({ path }) => path.startsWith('/pages/'), how);
    await assert.rejects(place.run(), /can't be read, so nothing was changed/, what);
    assert.deepEqual(place.github.changes, [], what);
    assert.equal(place.github.pages.get('counts.json'), before, what);
    place.github.mend();
    assert.equal(total(await place.run(), 'a.json'), 30, `${what}: the next run goes on`);
  }
});

test('a page that hesitates is asked again', async () => {
  const place = new Place({ 'a.json': 'A' });
  await place.run();
  place.github.download('a.json', 30);
  place.github.fail(({ path }) => path.startsWith('/pages/'), 502, 3);
  assert.equal(total(await place.run(), 'a.json'), 30);
  assert.deepEqual(place.waited, [2, 4, 8]);
});

test('counts that were there and are gone stop the run, until someone says to begin anew', async () => {
  const place = new Place({ 'a.json': 'A' });
  await place.run();
  place.github.download('a.json', 30);
  await place.run();
  place.github.pages.clear();
  await assert.rejects(place.run(), /where the counts were before, so nothing was changed/);
  assert.deepEqual(place.github.changes, []);
  // The same where something else is there that will never be counts again.
  place.github.pages.set('counts.json', '<h1>Moved</h1>');
  await assert.rejects(place.run(), /isn't JSON/);
  const counts = await place.run({ fresh: true });
  assert.equal(total(counts, 'a.json'), 30, 'with what GitHub has counted of the files there are');
});

test('a first run whose pages never came out is followed by another first run, and loses nothing', async () => {
  const place = new Place({ 'a.json': 'A' });
  await place.run({ publishes: false });
  place.github.download('a.json', 8);
  const counts = await place.run();
  assert.equal(total(counts, 'a.json'), 8);
  assert.deepEqual(place.github.changes, []);
});

test('a run whose pages never came out, after it replaced a file, loses no more than what came after the last ones', async () => {
  const place = new Place({ 'a.json': 'A' });
  await place.run();
  place.github.download('a.json', 30);
  await place.run();
  place.themes.set('a.json', 'A, in blue');
  await place.run({ publishes: false });
  place.github.download('a.json', 3);
  place.themes.set('a.json', 'A, in green');
  await place.run({ publishes: false });
  place.github.download('a.json', 2);
  assert.equal(total(await place.run(), 'a.json'), 32);
});

test('wherever a run breaks off, the next one puts it right and no count is lost', async () => {
  const begin = async () => {
    const place = new Place({ 'a.json': 'A', 'b.json': 'B', 'c.json': 'C', 'd.json': 'D' });
    await place.run();
    for (const [name, times] of [['a.json', 30], ['b.json', 20], ['c.json', 10], ['d.json', 5]]) place.github.download(name, times);
    await place.run();
    // One changes, one gets another name, one goes, one comes.
    place.themes = new Map([['a.json', 'A, in blue'], ['x.json', 'B, called X'], ['d.json', 'D'], ['e.json', 'E']]);
    return place;
  };
  const renamed = [['b.json', 'x.json']];
  const whole = await begin();
  await whole.run({ renamed });
  const steps = whole.github.changes.length;
  assert.ok(steps >= 8, `${steps} steps`);
  for (let after = 0; after < steps; after += 1) {
    for (const isDone of [false, true]) {
      const place = await begin();
      let left = after;
      const cut = { now: false };
      // From some change on there is no answer any more. Whether the last one was still done isn't known.
      place.github.fail(
        ({ method }) => cut.now || (method !== 'GET' && (left -= 1) < 0),
        (call) => {
          if (!cut.now && isDone) {
            cut.now = true;
            const faults = place.github.faults;
            place.github.faults = [];
            place.github.answer(call.method, `${place.github.root}${call.path}?name=${call.about}`, call.body);
            place.github.faults = faults;
          }
          cut.now = true;
          throw new TypeError('fetch failed');
        },
      );
      await place.run({ renamed, publishes: false }).catch(() => {});
      place.github.mend();
      const counts = await place.run({ renamed });
      const where = `after ${after} changes, the last ${isDone ? 'done' : 'not done'}`;
      place.isRight();
      assert.deepEqual(place.failed, [], where);
      const totals = Object.fromEntries(Object.entries(counts.themes).map(([file, entry]) => [file, totalOf(entry)]));
      assert.deepEqual(totals, { 'a.json': 30, 'x.json': 20, 'd.json': 5, 'e.json': 0 }, where);
    }
  }
});

test('what was downloaded before a run broke off is counted by the next one', async () => {
  const place = new Place({ 'a.json': 'A' });
  const { github } = place;
  await place.run();
  github.download('a.json', 10);
  await place.run();
  place.themes.set('a.json', 'A, in blue');
  github.fail(({ method, about }) => method === 'POST' && about === 'new.a.json', () => void github.download('a.json', 3), 1);
  // There is no answer any more once the old file is out of the way, and before the new one has its name.
  let isCut = false;
  const cut = () => {
    throw new TypeError('fetch failed');
  };
  github.fail(({ method, about }) => (isCut ||= method === 'PATCH' && about === 'new.a.json'), cut);
  await assert.rejects(place.run({ publishes: false }));
  assert.deepEqual(github.assets.map(({ name }) => name).sort(), ['new.a.json', 'old.a.json']);
  github.mend();
  const counts = await place.run();
  place.isRight();
  assert.equal(total(counts, 'a.json'), 13);
});

test('an upload that breaks off half way is made again, and one that came through is not', async () => {
  for (const isWhole of [false, true]) {
    const place = new Place({ 'a.json': 'A' });
    const { github } = place;
    const isUpload = ({ method, about }) => method === 'POST' && about === 'a.json';
    const breakOff = ({ about, body }) => {
      github.put(about, Buffer.from(isWhole ? body : ''), isWhole ? {} : { state: 'starter', digest: null });
      throw new TypeError('fetch failed');
    };
    github.fail(isUpload, breakOff, 1);
    await place.run();
    place.isRight();
    assert.deepEqual(place.failed, []);
    assert.equal(github.log.filter(isUpload).length, isWhole ? 1 : 2);
  }
});

test('a theme whose file somebody removed goes on from where it was once it has one again', async () => {
  const place = new Place({ 'a.json': 'A' });
  await place.run();
  place.github.download('a.json', 9);
  await place.run();
  place.github.assets = [];
  place.github.fail(({ method }) => method === 'POST', 422);
  const without = await place.run();
  assert.deepEqual([without.themes['a.json'].asset, total(without, 'a.json')], [null, 9], 'it is not listed, and not forgotten');
  place.github.mend();
  await place.run();
  place.isRight();
  place.github.download('a.json', 1);
  assert.equal(total(await place.run(), 'a.json'), 10);
});

test('the day a theme came in is asked for once, and stays', async () => {
  const place = new Place({ 'a.json': 'A' });
  place.added = '2026-11-02';
  assert.equal((await place.run()).themes['a.json'].added, '2026-11-02');
  place.added = undefined;
  place.now += 3 * DAY;
  place.themes.set('b.json', 'B');
  const { themes } = await place.run();
  assert.deepEqual([themes['a.json'].added, themes['b.json'].added], ['2026-11-02', dayOf(place.now)]);
});

test('one theme that GitHub refuses leaves the others be', async () => {
  const place = new Place({ 'a.json': 'A', 'b.json': 'B' });
  place.github.fail(({ method, about }) => method === 'POST' && about === 'a.json', 422);
  const counts = await place.run();
  assert.deepEqual(place.failed, ['a.json']);
  assert.equal(counts.themes['a.json'].asset, null, 'so that the list goes without it');
  assert.notEqual(counts.themes['b.json'].asset, null);
  place.github.mend();
  assert.notEqual((await place.run()).themes['a.json'].asset, null);
});

test('a theme whose new file cannot take its place is had as it was', async () => {
  const place = new Place({ 'a.json': 'A' });
  await place.run();
  place.github.download('a.json', 30);
  await place.run();
  place.themes.set('a.json', 'A, in blue');
  place.github.fail(({ method, about }) => method === 'PATCH' && about === 'new.a.json', 500);
  const counts = await place.run();
  assert.equal(place.github.download('a.json'), 'A');
  assert.equal(total(counts, 'a.json'), 30);
  place.github.mend();
  assert.equal(total(await place.run(), 'a.json'), 31);
  place.isRight();
});

test('it waits as long as GitHub asks', async () => {
  const place = new Place({ 'a.json': 'A' });
  const slow = () => ({ status: 403, headers: { 'retry-after': '37' }, body: '{"message":"You have exceeded a secondary rate limit"}' });
  place.github.fail(({ method, about }) => method === 'POST' && about === 'a.json', slow, 1);
  await place.run();
  assert.deepEqual(place.waited, [37]);
  place.isRight();
  const quiet = new Place({ 'a.json': 'A' });
  quiet.github.fail(({ about }) => about === 'a.json', () => ({ ...slow(), headers: {} }), 1);
  await quiet.run();
  assert.deepEqual(quiet.waited, [60]);
});

test('what is in the release and is no theme stays', async () => {
  const place = new Place({ 'a.json': 'A' });
  await place.run();
  place.github.put('Notes.txt', Buffer.from('by hand'));
  await place.run();
  assert.ok(place.github.assets.some(({ name }) => name === 'Notes.txt'));
});

test('a folder without themes is a mistake, and takes nothing out', async () => {
  const place = new Place({ 'a.json': 'A' });
  await place.run();
  place.themes.clear();
  await assert.rejects(place.run(), /no themes/);
  assert.equal(place.github.assets.length, 1);
});

test('more themes than a page of GitHub has are all found', async () => {
  const many = Object.fromEntries(Array.from({ length: 230 }, (_, nth) => [`theme-${nth}.json`, `${nth}`]));
  const place = new Place(many);
  await place.run();
  await place.run();
  await place.run();
  assert.deepEqual(place.github.changes, []);
  place.isRight();
});

test('half a year of downloads, changes, new names and broken runs adds up', async () => {
  let seed = 42;
  const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const pick = (list) => list[Math.floor(chance() * list.length)];
  const place = new Place({ 'a.json': 'A0', 'b.json': 'B0', 'c.json': 'C0' });
  // What was really downloaded, by the theme and by the day.
  const truth = new Map([...place.themes.keys()].map((file) => [file, []]));
  let counts = await place.run();
  for (let nth = 1; nth <= 180; nth += 1) {
    for (let hour = 0; hour < 24; hour += 3) {
      place.now = START + nth * DAY + hour * 3_600_000 - 9 * 3_600_000;
      const today = dayOf(place.now);
      for (const file of place.themes.keys()) {
        const times = Math.floor(chance() ** 3 * 9);
        place.github.download(file, times);
        truth.get(file).push([today, times]);
      }
      const renamed = [];
      if (chance() < 0.05) place.themes.set(pick([...place.themes.keys()]), `changed ${nth} ${hour}`);
      if (chance() < 0.02) {
        const [was, is] = [pick([...place.themes.keys()]), `t-${nth}-${hour}.json`];
        place.themes.set(is, `${place.themes.get(was)} as ${is}`);
        place.themes.delete(was);
        truth.set(is, truth.get(was));
        truth.delete(was);
        renamed.push([was, is]);
      }
      if (chance() < 0.02) {
        const file = `n-${nth}-${hour}.json`;
        place.themes.set(file, file);
        truth.set(file, []);
      }
      counts = await place.run({ renamed });
    }
  }
  place.isRight();
  const today = dayOf(place.now);
  const weekAgo = dayOf(place.now - 7 * DAY);
  for (const [file, downloads] of truth) {
    const sum = (list) => list.reduce((all, [, times]) => all + times, 0);
    assert.equal(total(counts, file), sum(downloads), file);
    assert.equal(weekOf(counts.themes[file], today), sum(downloads.filter(([day]) => day > weekAgo)), `the week of ${file}`);
  }
});
