// The server that takes themes from Glint, with a made-up GitHub behind it.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { HERE } from '../scripts/files.mjs';
import { LIMITS } from '../scripts/format.mjs';
import { MOST_WAITING } from '../server/offer.mjs';
import worker, { Door, MOST, whence } from '../server/worker.mjs';
import { APP, KEY, NEWER_KEY, Pulls } from './pulls.mjs';

const [MIKA, LENA] = ['a1'.repeat(32), 'b2'.repeat(32)];

/** What Cloudflare keeps for a Durable Object. */
class Storage extends Map {
  async put(name, value) {
    this.set(name, value);
  }
  async setAlarm(at) {
    this.alarm = at;
  }
  async deleteAll() {
    this.clear();
  }
}

/** The text of a theme's file as Glint writes it. */
const themed = (name, more = {}) => {
  const style = { dark: { window: '#1c1a2b', sheet: '#232136', accent: '#f6a878' }, corners: 'round' };
  return `${JSON.stringify({ glint: 'theme', version: 1, name, author: 'Mika', mode: 'dark', ...more, style }, null, 2)}\n`;
};

/** The server, with a GitHub that has these `themes`. */
function serverWith(themes, key = KEY) {
  const github = new Pulls(themes);
  mock.method(globalThis, 'fetch', github.fetch);
  const door = new Door({ storage: new Storage() }, { GITHUB_APP: APP, GITHUB_APP_KEY: key });
  const env = { DOOR: { idFromName: (name) => name, get: () => ({ fetch: (address, asked) => door.fetch(new Request(address, asked)) }) } };
  /** Sends a theme, for somebody with this `key` and at this `address`. */
  const send = async (text, { key: own = MIKA, address = '192.0.2.7' } = {}) => {
    const headers = { 'glint-key': own, 'cf-connecting-ip': address };
    const answer = await worker.fetch(new Request('https://themes.test/themes', { method: 'POST', headers, body: text }), env);
    return { status: answer.status, ...(await answer.json()) };
  };
  return { github, door, env, send };
}

const faults = [];
beforeEach(() => mock.method(console, 'error', (said) => faults.push(said)));
afterEach(() => {
  mock.restoreAll();
  faults.length = 0;
});

test('a theme that is sent becomes a pull request', async () => {
  for (const key of [KEY, NEWER_KEY]) {
    const { github, send } = serverWith({ 'metro.json': themed('Metro') }, key);
    const text = themed('Harbor at Night', { about: 'The last ferry.', tags: ['night', 'calm'] });
    assert.deepEqual(await send(text), { status: 201, number: 1, page: 'https://github.com/shadijhade/glint-themes/pull/1' });
    // The app asks for no more than it needs.
    assert.deepEqual(github.asked, { repositories: ['glint-themes'], permissions: { contents: 'write', pull_requests: 'write' } });
    const [{ title, body, branch }] = github.all;
    assert.equal(title, 'Add the theme Harbor at Night');
    assert.match(body, /MIT license/);
    assert.match(branch, /^theme\/harbor-at-night-[0-9a-f]{20}$/);
    assert.ok(!branch.includes(MIKA.slice(0, 8)));
    // One commit after master, and all that is other in it is the file, as Glint has written it.
    assert.deepEqual(github.messagesOn(branch), ['Add the theme Harbor at Night', 'The themes']);
    assert.deepEqual([...github.filesOn(branch)], [['themes/harbor-at-night.json', text], ['themes/metro.json', themed('Metro')]]);
    assert.deepEqual([...github.filesOn('master').keys()], ['themes/metro.json']);
  }
});

test('every theme that is here could have been sent', async () => {
  for (const file of ['sky-whale', 'less', 'inkstrike']) {
    const text = readFileSync(join(HERE, 'themes', `${file}.json`), 'utf8');
    const { github, send } = serverWith();
    assert.equal((await send(text)).status, 201, file);
    assert.deepEqual(JSON.parse(github.filesOn(github.all[0].branch).get(`themes/${file}.json`)), JSON.parse(text));
  }
});

test('what has to be changed is said, and GitHub has none of it', async () => {
  const { github, send } = serverWith();
  const wrong = await send(themed('Harbor').replace('"round"', '"rund"'));
  assert.deepEqual([wrong.status, wrong.why, wrong.problems.length], [422, 'rules', 1]);
  assert.match(wrong.problems[0].said, /"rund".*"round"/);
  assert.equal(wrong.problems[0].line, 13);
  for (const text of ['', 'null', '[]', '"theme"', '{"glint":', themed('')]) {
    const { status, problems } = await send(text);
    assert.deepEqual([status, problems.length > 0], [422, true], text);
  }
  assert.deepEqual(github.log, []);
});

test('who sent a theme can send it again, and nobody else', async () => {
  const { github, send } = serverWith();
  const { page } = await send(themed('Harbor'));
  // The same once more, as after an answer that never came.
  assert.deepEqual(await send(themed('Harbor')), { status: 200, number: 1, page });
  const [{ branch }] = github.all;
  assert.equal(github.messagesOn(branch).length, 2);
  const better = themed('Harbor', { author: 'Mika K.' });
  assert.deepEqual(await send(better), { status: 200, number: 1, page });
  assert.equal(github.filesOn(branch).get('themes/harbor.json'), better);
  assert.deepEqual(github.messagesOn(branch), ['Change the theme Harbor', 'Add the theme Harbor', 'The themes']);

  const other = await send(themed('Harbor'), { key: LENA });
  assert.deepEqual([other.status, other.why], [409, 'waits']);
  assert.equal(github.all.length, 1);
  assert.equal(github.filesOn(branch).get('themes/harbor.json'), better);
});

test('a theme that was taken in is changed by a pull request of its own', async () => {
  const { github, send } = serverWith({ 'metro.json': themed('Metro') });
  assert.equal((await send(themed('Metro'))).why, 'taken', 'it is not from there');
  await send(themed('Harbor'));
  github.merge(1);
  assert.equal((await send(themed('Harbor'), { key: LENA })).why, 'taken');
  assert.equal((await send(themed('Harbor'))).why, 'same');
  const { status, number } = await send(themed('Harbor', { author: 'Mika K.' }));
  assert.deepEqual([status, number, github.all[1].title], [201, 2, 'Change the theme Harbor']);
  assert.equal(github.all.length, 2);
});

test('a name is free again once its pull request was closed', async () => {
  const { github, send } = serverWith();
  await send(themed('Harbor'));
  github.close(1);
  // The branch of the first one is there still.
  assert.deepEqual([(await send(themed('Harbor'))).number, (await send(themed('Harbor'))).number], [2, 2]);
  github.close(2);
  assert.equal((await send(themed('Harbor'), { key: LENA })).number, 3);
});

test('a name calls nobody, closes nothing, and always gives a file', async () => {
  const { github, send } = serverWith();
  const names = ['Fixes #1 @shadijhade', 'GH-1 a/b#2', "Rock 'n' Roll & Co.", '海辺の夜', '★★★'];
  for (const [nth, name] of names.entries()) assert.equal((await send(themed(name), { address: `192.0.2.${nth}` })).status, 201, name);
  assert.deepEqual(
    github.all.map(({ title }) => title.replace('Add the theme ', '')),
    ['Fixes 1 shadijhade', 'GH 1 a b 2', "Rock 'n' Roll & Co.", '海辺の夜', github.all[4].branch.slice('theme/'.length, -21)],
  );
  for (const { branch } of github.all.slice(3)) assert.match(branch, /^theme\/theme-[0-9a-f]{8}-[0-9a-f]{20}$/);
  assert.equal((await send(themed('海辺の夜'), { key: LENA, address: 'elsewhere' })).why, 'waits');
});

test('nobody can flood it', async () => {
  const { github, door, send } = serverWith();
  for (let nth = 0; nth < MOST.opened; nth += 1) assert.equal((await send(themed(`Theme ${nth}`))).status, 201);
  assert.deepEqual([(await send(themed('One more'))).why, github.all.length], ['often', MOST.opened]);
  assert.equal((await send(themed('Theme 0', { author: 'Mika K.' }))).status, 200, 'what is there can still be changed');
  assert.equal((await send(themed('One more'), { address: '192.0.2.8' })).status, 201);
  for (let nth = MOST.opened + 2; nth < MOST.tries; nth += 1) await send('{}');
  assert.equal((await send('{}')).why, 'often');

  // Nothing that is kept says who it was, and after a day nothing is kept.
  assert.ok(!JSON.stringify([...door.storage]).includes('192.0.2'));
  assert.ok(door.storage.alarm > Date.now());
  await door.alarm();
  assert.deepEqual([door.storage.size, (await send(themed('One more, tomorrow'))).status], [0, 201]);

  // However many addresses somebody has, no more than so many wait. Those of people don't count.
  const full = serverWith();
  for (let nth = 0; nth < MOST_WAITING; nth += 1) full.github.open(`theme/x${nth}-${'0'.repeat(20)}`);
  assert.equal((await full.send(themed('Harbor'))).why, 'full');
  for (const pull of full.github.all) pull.repository = 'somebody/glint-themes';
  assert.equal((await full.send(themed('Harbor'))).status, 201);
});

test('an address with colons counts by its first half', () => {
  const same = ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2::9', '2001:db8:1:2:ffff::'];
  assert.deepEqual(same.map(whence), Array(3).fill('2001:db8:1:2'));
  assert.deepEqual(['2001:db8::1', '::1', '192.0.2.7'].map(whence), ['2001:db8:0:0', '0:0:0:0', '192.0.2.7']);
});

test('what is no theme from Glint is turned away at the door', async () => {
  const { github, env, send } = serverWith();
  assert.equal((await send(themed('Harbor'), { key: 'mine' })).status, 400);
  assert.equal((await send(' '.repeat(LIMITS.bytes + 1))).status, 413);
  for (const [address, method] of [['/', 'GET'], ['/themes', 'GET'], ['/other', 'POST']]) {
    const answer = await worker.fetch(new Request(`https://themes.test${address}`, { method }), env);
    assert.deepEqual([answer.status, answer.headers.get('location')], [302, 'https://github.com/shadijhade/glint-themes/blob/master/GUIDE.md']);
  }
  assert.deepEqual(github.log, []);
});

test('where GitHub fails the next one is taken all the same', async () => {
  const { github, send } = serverWith();
  // It stops at the last step, with the branch there already.
  github.fault = (method, path) => method === 'POST' && path.endsWith('/pulls');
  const [failed] = await Promise.all([send(themed('Harbor')), send(themed('Metro'))]);
  assert.deepEqual([failed.status, failed.why], [502, 'github']);
  assert.deepEqual(faults, Array(2).fill('POST /repos/shadijhade/glint-themes/pulls: 503'));
  github.fault = undefined;
  assert.equal((await send(themed('Harbor'))).status, 201);

  const without = serverWith({}, 'no key at all');
  assert.equal((await without.send(themed('Harbor'))).why, 'github');
});

test('of two at once with one name the second is told', async () => {
  const { github, send } = serverWith();
  const both = await Promise.all([send(themed('Harbor')), send(themed('Harbor'), { key: LENA })]);
  assert.deepEqual([both.map(({ status }) => status).sort(), github.all.length], [[201, 409], 1]);
});
