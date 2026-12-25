// What is published: the list Glint reads, and the gallery. And all of it at once, with the scripts run as a workflow runs
// them, against a GitHub on this computer.

import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';
import { readArt } from '../scripts/art.mjs';
import { FOR_THE_SHELF, IN_BROWSER, build, bundle, lightened, listOf, pageOf, written } from '../scripts/build.mjs';
import { HERE, themesIn } from '../scripts/files.mjs';
import { LIMITS, MUCH, ROOT, bytesOf, isFileName, modesOf, weightOf } from '../scripts/format.mjs';
import { banner, poster } from '../scripts/poster.mjs';
import { preview } from '../scripts/preview.mjs';
import { look } from '../scripts/rules.mjs';
import { ANY, ORDERS, found, offers, ofTheDay } from '../scripts/shelf.mjs';
import { GitHub, REPOSITORY } from './github.mjs';
import { Repository, themeOf } from './repository.mjs';
import { isSound } from './svg.mjs';

const NOW = Date.UTC(2026, 11, 22, 9);
const read = (...path) => readFileSync(join(...path), 'utf8');
const sample = JSON.parse(read(HERE, 'site', 'sample.json'));
const plain = (value) => JSON.parse(JSON.stringify(value));

const entry = (more) => ({ base: 0, asset: 1, seen: 0, added: '2026-12-01', by: 'mina', days: [], ...more });
const file = (name, more) => ({ file: `${name.toLowerCase()}.json`, text: JSON.stringify(themeOf(name, more)) });

/** A folder that is gone after the test. */
function folder(t) {
  const path = mkdtempSync(join(tmpdir(), 'glint-themes-'));
  t.after(() => rmSync(path, { recursive: true, force: true, maxRetries: 5 }));
  return path;
}

// ------------------------------------------------------------------------------------------------------------------- The list

test('a theme in the list is its whole file, with what is known of it beside that', () => {
  const [{ text }] = [file('Harbor', { font: 'Georgia', hello: 'nothing Glint knows' })];
  const counts = { themes: { 'harbor.json': entry({ base: 1200, seen: 4, days: [['2026-12-15', 1167], ['2026-12-22', 1204]] }) } };
  const list = listOf([{ file: 'harbor.json', text }], counts, NOW);
  assert.deepEqual({ ...list, themes: [] }, { glint: 'themes', version: 1, made: '2026-12-22T09:00:00.000Z', themes: [] });
  const { hello, ...theme } = JSON.parse(text);
  assert.deepEqual(list.themes, [{ ...theme, font: 'Georgia', file: 'harbor.json', downloads: 1204, week: 37, added: '2026-12-01' }]);
  assert.deepEqual(JSON.parse(written(list)), list);
  assert.equal(written(list).split('\n').length, 4, 'a theme in each line');
});

test('the most downloaded this week are first, then the most downloaded, then the newest', () => {
  const days = (week, total) => ({ seen: total, days: [['2026-12-15', total - week], ['2026-12-22', total]] });
  const counts = {
    themes: {
      'a.json': entry(days(5, 900)),
      'b.json': entry(days(40, 60)),
      'c.json': entry(days(5, 1000)),
      'd.json': entry({ added: '2026-12-20' }),
      'e.json': entry({ added: '2026-12-21' }),
      'f.json': entry({ added: '2026-12-20' }),
    },
  };
  const list = listOf(['F', 'E', 'D', 'C', 'B', 'A'].map((name) => file(name)), counts, NOW);
  assert.deepEqual(list.themes.map(({ name, week }) => [name, week]), [['B', 40], ['C', 5], ['A', 5], ['E', 0], ['D', 0], ['F', 0]]);
});

test('a theme that cannot be had yet is not in the list', () => {
  const counts = { themes: { 'a.json': entry(), 'b.json': entry({ asset: null }) } };
  assert.deepEqual(listOf(['A', 'B', 'C'].map((name) => file(name)), counts, NOW).themes.map(({ name }) => name), ['A']);
});

/** A theme with drawings that have `bytes` in the list. */
const drawn = (name, bytes) => {
  const moon = '<svg viewBox="0 0 9 9"/>';
  const more = bytes - weightOf({ style: { drawings: { moon } } });
  return { name, style: { corners: 'round', drawings: { moon: moon + ' '.repeat(more) } }, file: `${name.toLowerCase()}.json`, downloads: 5 };
};
/** The names of the `themes` that are listed without their drawings. */
const partial = (themes) => lightened(themes).flatMap(({ partial: is, name }) => (is ? [name] : []));

test('a theme with heavy drawings is listed without them, and says so', () => {
  const [light, heavy] = [drawn('Light', MUCH), drawn('Heavy', MUCH + 1)];
  assert.deepEqual(lightened([heavy, light]), [
    { name: 'Heavy', style: { corners: 'round' }, file: 'heavy.json', downloads: 5, partial: true },
    light,
  ]);
  assert.ok(heavy.style.drawings, 'the theme itself still has them');
  const without = [{ name: 'Plain', style: {} }, { name: 'None' }, { name: 'Empty', style: { drawings: {} } }];
  assert.deepEqual(lightened(without), without);
});

test('where the list gets large, the heaviest drawings are left out first, and no more than need be', () => {
  // A hundred themes with 30 KB each and ten with a little more, the last the most. The list is to have 3 MB at the most.
  const all = Array.from({ length: 110 }, (_, nth) => drawn(`T${nth}`, 30_000 + (nth % 11 === 0 ? nth : 0)));
  assert.deepEqual(partial(all), ['T44', 'T55', 'T66', 'T77', 'T88', 'T99']);
  assert.ok(bytesOf(written({ themes: lightened(all) })) <= 3 * 2 ** 20);
  assert.deepEqual(lightened(all).map(({ name }) => name), all.map(({ name }) => name), 'and all are in the order they were in');
  assert.deepEqual(partial(all.slice(0, 100)), []);
});

// ---------------------------------------------------------------------------------------------------------------- The gallery

test('what is written is all the gallery needs, and nothing else', (t) => {
  const out = join(folder(t), 'dist');
  const counts = { glint: 'theme-counts', version: 1, themes: {}, gone: {} };
  build(sample, { out, counts });
  const keys = sample.themes.map((theme) => theme.file.slice(0, -5));
  const pictures = sample.themes.flatMap((theme) => modesOf(theme).map((dark) => `${theme.file.slice(0, -5)}-${dark ? 'dark' : 'light'}.svg`));
  for (const folder of ['banners', 'covers', 'previews']) assert.deepEqual(readdirSync(join(out, folder)).sort(), pictures.sort(), folder);
  assert.deepEqual(readdirSync(join(out, 'texts')).sort(), keys.map((key) => `${key}.js`).sort());
  assert.deepEqual(readdirSync(join(out, 'whole')).sort(), sample.themes.map((theme) => theme.file).sort());
  const folders = ['badges', 'banners', 'covers', 'previews', 'texts', 'whole'];
  const files = ['art.js', 'card.jpg', 'counts.json', 'glint.js', 'icon.svg', 'index.html', 'index.json', 'shelf.js', 'site.js', 'style.css', 'theme.schema.json', 'themes.js'];
  assert.deepEqual(readdirSync(out).sort(), [...folders, ...files, ...keys].sort());
  for (const key of keys) assert.deepEqual(readdirSync(join(out, key)), ['index.html'], key);
  assert.deepEqual(JSON.parse(read(out, 'index.json')), sample);
  assert.deepEqual(JSON.parse(read(out, 'counts.json')), counts);
  const { themes, sample: isSample } = shownIn(read(out, 'themes.js'));
  assert.deepEqual([themes.length, isSample], [sample.themes.length, false]);
  for (const theme of themes) assert.ok(!('style' in theme), 'the page has what it says of a theme, and none of its drawings');
  // The files the page asks for are there, and those the page of a theme does, from its own folder.
  for (const page of [['index.html'], [keys[0], 'index.html']]) {
    const asked = [...read(out, ...page).matchAll(/(?:src|href)="(?!https:|#)([^"]+)"/g)].map(([, path]) => path);
    assert.ok(asked.length >= 5, String(page));
    for (const path of asked) assert.ok(existsSync(join(out, ...page.slice(0, -1), path.replace(/#.*$/, ''))), `${page}: ${path}`);
  }
  for (const [, path] of read(out, 'site.js').matchAll(/bring\('([^']+)'\)/g)) assert.ok(existsSync(join(out, path)), path);
});

test('the gallery knows what a theme is found by, where it stands, and which are like it', (t) => {
  const out = join(folder(t), 'dist');
  build(sample, { out, sample: true });
  const { themes } = shownIn(read(out, 'themes.js'));
  assert.deepEqual(themes.map(({ place }) => place).sort((a, b) => a - b), themes.map((_, nth) => nth), 'each has a place of its own among the colors');
  const keys = new Set(sample.themes.map(({ file: name }) => name.slice(0, -5)));
  for (const { file: name, modes, moves, shades, like, worn } of themes) {
    assert.ok(shades.length > 0 && modes.length > 0 && moves.every((mode) => modes.includes(mode)), name);
    assert.deepEqual(Object.keys(worn), [...modes], name);
    assert.ok(like.length === 6 && like.every((key) => keys.has(key)) && !like.includes(name.slice(0, -5)), name);
    assert.equal(new Set(like).size, 6, name);
  }
});

test('a theme has a page of its own, that says what it is called where somebody sends its address', () => {
  const page = read(HERE, 'site', 'index.html');
  const theme = { ...themeOf('Paper & "Ink"', { author: '<b>Mina</b>', about: 'A desk, by day.', mode: 'light' }), file: 'paper-ink.json' };
  const own = pageOf(theme, page);
  const meta = (key) => new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)">`).exec(own)?.[1];
  assert.match(own, /<html lang="en" data-theme="paper-ink">/);
  assert.match(own, /<title>Paper &#38; &#34;Ink&#34;, a theme for Glint<\/title>/);
  assert.equal(meta('og:title'), 'Paper &#38; &#34;Ink&#34;, a theme for Glint');
  assert.equal(meta('og:url'), 'https://shadijhade.github.io/glint-themes/paper-ink/');
  assert.equal(meta('og:image'), 'https://shadijhade.github.io/glint-themes/card.jpg');
  for (const key of ['description', 'og:description']) assert.equal(meta(key), 'A desk, by day. A theme for Glint, the file explorer for Windows, by &#60;b&#62;Mina&#60;/b&#62;.', key);
  // Without a script there is a picture of it, and its file.
  const [, plainly] = /<noscript>([\s\S]*?)<\/noscript>/.exec(own);
  assert.match(plainly, /<h1>Paper &#38; &#34;Ink&#34;<\/h1>.*src="\.\.\/previews\/paper-ink-light\.svg".*releases\/download\/themes\/paper-ink\.json/);
  assert.doesNotMatch(own, /<b>|\$&|"Ink"/);
  // What the gallery has beside it is one folder up, and nothing else of the page is another one.
  assert.doesNotMatch(own, /(?:src|href)="(?!https:|#|\.\.\/)/);
  assert.equal(/<meta http-equiv="Content-Security-Policy"[^>]*>/.exec(own)[0], /<meta http-equiv="Content-Security-Policy"[^>]*>/.exec(page)[0]);
  assert.throws(() => pageOf(theme, page.replace(/<title>.*<\/title>/, '')), /site\/index\.html has nothing any more/);
});

test('a theme that says little of itself has a page all the same', () => {
  const own = pageOf({ name: 'Plum', style: {}, file: 'plum.json' }, read(HERE, 'site', 'index.html'));
  assert.match(own, /<title>Plum, a theme for Glint<\/title>/);
  assert.match(own, /<meta name="description" content="A theme for Glint, the file explorer for Windows\.">/);
  assert.match(own, /previews\/plum-light\.svg/);
  assert.doesNotMatch(own, /undefined|null/);
});

test('the README has badges with how many themes and downloads there are', (t) => {
  const out = join(folder(t), 'dist');
  const [first, second] = sample.themes;
  build({ ...sample, themes: [{ ...first, downloads: 1200 }, { ...second, downloads: 34 }] }, { out, sample: true });
  const badge = (name) => JSON.parse(read(out, 'badges', `${name}.json`));
  assert.deepEqual(badge('themes'), { schemaVersion: 1, label: 'themes', message: '2', color: 'ffb900' });
  assert.deepEqual(badge('downloads'), { schemaVersion: 1, label: 'downloads', message: '1,234', color: 'e3008c' });
  const shown = [...read(HERE, 'README.md').matchAll(/img\.shields\.io\/endpoint\?url=([^)]+)\)/g)].map(([, address]) => decodeURIComponent(address));
  const home = 'https://shadijhade.github.io/glint-themes/';
  assert.deepEqual(shown.map((address) => address.replace(home, '')), readdirSync(join(out, 'badges')).map((name) => `badges/${name}`).reverse());
});

test('a theme is whole wherever it is copied, drawn and looked at, also where the list has it without its drawings', (t) => {
  const out = join(folder(t), 'dist');
  const scene = `<svg viewBox="0 0 90 60"><path d="M0 0h9" fill="#123456"/>${' '.repeat(MUCH / 2)}</svg>`;
  const theme = { ...sample.themes[0], mode: 'dark', style: { scene: 'own', drawings: { moon: scene, scene } } };
  build({ ...sample, themes: [theme] }, { out, sample: true });
  const [listed] = JSON.parse(read(out, 'index.json')).themes;
  assert.deepEqual(listed, { ...theme, style: { scene: 'own' }, partial: true });
  const { file: name, downloads, week, added, ...whole } = theme;
  const key = name.slice(0, -5);
  assert.deepEqual(JSON.parse(shownIn(read(out, 'texts', `${key}.js`))[key]), whole);
  assert.deepEqual(JSON.parse(read(out, 'whole', name)), whole);
  assert.match(read(out, 'previews', `${key}-dark.svg`), /fill="#123456"/);
});

test('what is copied of a theme is its file, as it can be put on', (t) => {
  const out = join(folder(t), 'dist');
  build(sample, { out, sample: true });
  for (const { file: name, downloads, week, added, ...theme } of sample.themes) {
    const key = name.slice(0, -5);
    const { [key]: text, ...others } = shownIn(read(out, 'texts', `${key}.js`));
    assert.deepEqual([JSON.parse(text), Object.keys(others)], [theme, []], name);
    assert.deepEqual(look(text, { file: name }).problems.filter(({ level }) => level === 'error'), [], name);
  }
});

test('a list that no Glint would read is not written', (t) => {
  const out = join(folder(t), 'dist');
  const themes = [{ ...sample.themes[0], about: ' '.repeat(LIMITS.list) }, ...sample.themes.slice(1)];
  assert.throws(() => build({ ...sample, themes }, { out }), /^Error: The list has \d+ bytes, and Glint reads 4194304\. No Glint could show it, so nothing was written/);
  assert.ok(!existsSync(out));
});

test('nothing is written where there is no theme, and no counts where there are none', (t) => {
  const out = join(folder(t), 'dist');
  assert.throws(() => build({ ...sample, themes: [] }, { out }), /There is no theme to list/);
  assert.ok(!existsSync(out));
  build(sample, { out, sample: true });
  assert.ok(!existsSync(join(out, 'counts.json')));
});

test('what is not for the public has the files of the themes beside the list, for a Glint that is told to get both there', (t) => {
  const out = join(folder(t), 'dist');
  const index = { ...sample.themes[0], name: 'Index', file: 'index.json' };
  build({ ...sample, themes: [...sample.themes, index] }, { out, sample: true });
  for (const { file: name, downloads, week, added, ...theme } of sample.themes) assert.deepEqual(JSON.parse(read(out, name)), theme, name);
  assert.equal(JSON.parse(read(out, 'index.json')).glint, 'themes', 'and the list is there, whatever a theme is called');
});

/** What `script` leaves in the window of a page. */
function shownIn(script, more = {}) {
  const window = {};
  runInContext(script, createContext({ window, TextEncoder, ...more }));
  return window.themes ?? window.glint ?? window.shelf ?? window.texts;
}

test('a page checks and draws a theme as the scripts do', () => {
  const page = shownIn(bundle(IN_BROWSER));
  const art = readArt();
  for (const theme of sample.themes) {
    for (const [name, draw] of Object.entries({ preview, poster, banner })) {
      for (const dark of [true, false]) assert.equal(page[name](theme, { dark, art }), draw(theme, { dark, art }), `${name} of ${theme.name}`);
    }
  }
  const texts = ['', '{"a": 1,}', '{"glint": "theme", "version": 1, "name": "Harbor", "style": {"cornrs": "rond", "dark": {"text": "#222", "sheet": "#202020"}}}', ...themesIn().themes.map(({ text }) => text)];
  const others = [{ file: 'harbor.json', name: 'Harbor' }];
  for (const text of texts) assert.deepEqual(plain(page.look(text, { others })), plain(look(text, { others })));
  assert.equal(page.fileName('Paper & Ink'), 'paper-ink.json');
});

test('a page finds and sorts the themes as the scripts do', (t) => {
  const out = join(folder(t), 'dist');
  build(sample, { out, sample: true });
  const page = shownIn(bundle(FOR_THE_SHELF, HERE, 'shelf'));
  const { themes } = shownIn(read(out, 'themes.js'));
  const names = (all) => Array.from(all, ({ name }) => name);
  for (const order of Object.keys(ORDERS)) {
    for (const sought of [ANY, { typed: 'dark blue' }, { mode: 'light', moves: true }]) {
      assert.deepEqual(names(page.found(themes, sought, order)), names(found(themes, sought, order)), order);
    }
  }
  assert.deepEqual(plain(page.offers(themes, ANY).tags.size), offers(themes, ANY).tags.size);
  for (const day of [0, 20_812, 20_813]) assert.deepEqual(names(page.ofTheDay(themes, day, 3)), names(ofTheDay(themes, day, 3)));
});

test('what would only be found out in somebody\'s browser is said when it is put together', (t) => {
  assert.throws(() => bundle(['format', 'colors']), /format\.mjs needs colors\.mjs, which isn't there before it/);
  const root = folder(t);
  mkdirSync(join(root, 'scripts'));
  const put = (name, text) => writeFileSync(join(root, 'scripts', `${name}.mjs`), text);
  put('one', "export const same = 1;\nexport const other = 'one';\n");
  put('two', "import { same as first } from './one.mjs';\n// A note.\nexport function same() {\n  return first;\n}\n");
  put('three', "import { same as first } from './one.mjs';\n// A note.\nexport const third = () => first + 2;\n");
  put('four', 'const four = 4;\nexport { four };\n');
  assert.throws(() => bundle(['one', 'two'], root), /one\.mjs and two\.mjs both have something called same/);
  assert.throws(() => bundle(['one', 'four'], root), /four\.mjs has an import or an export that isn't written as the others are/);
  const page = shownIn(bundle(['one', 'three'], root));
  assert.deepEqual([page.same, page.other, page.third()], [1, 'one', 3]);
});

test('the gallery asks for nothing from anywhere, and keeps nothing', () => {
  const [page, script, style] = ['index.html', 'site.js', 'style.css'].map((name) => read(HERE, 'site', name));
  const [, rule] = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(page);
  assert.equal(rule, "default-src 'none'; img-src 'self' data:; style-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'");
  assert.doesNotMatch(page, /<script(?![^>]*\bsrc="[\w.]+")|\son\w+=|\sstyle=/, 'nothing that the rule would stop');
  // What a chat or a social network shows of a link has to be said with the whole address. A browser doesn't ask for it.
  const own = 'https://shadijhade.github.io/glint-themes/';
  const said = [...page.matchAll(/<meta property="og:\w+" content="(https:[^"]+)">/g)].map(([, address]) => address);
  assert.deepEqual(said, [own, `${own}card.jpg`]);
  for (const [, address] of `${page.replace(/<meta property="og:.*/g, '')}${script}`.matchAll(/(https?:\/\/[^'"`\s]+)/g)) {
    assert.match(address, /^(https:\/\/github\.com\/shadijhade\/glint|http:\/\/www\.w3\.org\/2000\/svg$)/, address);
  }
  assert.doesNotMatch(style, /url\(|@import/);
  assert.doesNotMatch(script, /innerHTML|outerHTML|insertAdjacent|document\.write|\beval\b|new Function|cookie|localStorage|sessionStorage|indexedDB|\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket/);
  isSound(read(HERE, 'site', 'icon.svg'), 'icon.svg');
});

test('the made-up themes are ones that could be shared', () => {
  const own = new Set(ROOT.map(({ key }) => key));
  for (const { file: name, downloads, week, added, ...theme } of sample.themes) {
    assert.ok(isFileName(name) && Number.isInteger(downloads) && week <= downloads && /^\d{4}-\d\d-\d\d$/.test(added), name);
    assert.ok(Object.keys(theme).every((key) => own.has(key) || ['glint', 'version'].includes(key)), name);
    const wrong = look(JSON.stringify(theme), { file: name }).problems.filter(({ level }) => level === 'error');
    assert.deepEqual(wrong, [], name);
  }
});

// ---------------------------------------------------------------------------------------------------------------- All of it

test('from a theme in master to the list Glint reads, run after run', async (t) => {
  const repository = new Repository(t, ['scripts', 'schema', 'site', 'art']);
  repository.put('themes/harbor.json', themeOf('Harbor')).commit('Harbor', '2026-11-02');
  repository.put('themes/lantern.json', themeOf('Lantern', { author: 'Tobi' })).commit('Lantern', '2026-12-04');
  const github = new GitHub();
  t.after(await github.serve());
  const env = { GITHUB_REPOSITORY: REPOSITORY, GITHUB_TOKEN: 'a token', GITHUB_API_URL: github.root, PAGES_URL: `${github.root}/pages` };
  const there = (...path) => join(repository.root, ...path);
  /** A run of the workflow, up to the pages being out. Gives the list. */
  const publish = async () => {
    github.log = [];
    const released = await repository.runBeside('release.mjs', ['--out', 'out/counts.json'], env);
    assert.deepEqual([released.status, released.error], [0, '']);
    const built = await repository.runBeside('build.mjs', ['--counts', 'out/counts.json']);
    assert.deepEqual([built.status, built.error], [0, '']);
    github.pages.set('counts.json', read(there('dist', 'counts.json')));
    github.pages.set('index.json', read(there('dist', 'index.json')));
    return JSON.parse(github.pages.get('index.json')).themes.map(({ file: name, downloads, added }) => [name, downloads, added]);
  };

  assert.deepEqual(await publish(), [['lantern.json', 0, '2026-12-04'], ['harbor.json', 0, '2026-11-02']]);
  github.download('harbor.json', 30);
  github.download('lantern.json', 12);
  assert.deepEqual(await publish(), [['harbor.json', 30, '2026-11-02'], ['lantern.json', 12, '2026-12-04']]);

  // One is changed, the other gets another name, and a third comes in.
  repository.put('themes/harbor.json', themeOf('Harbor', { about: 'Another line.' })).commit('Harbor in other words');
  repository.git('mv', 'themes/lantern.json', 'themes/lamp.json');
  repository.put('themes/lamp.json', { ...themeOf('Lantern', { author: 'Tobi' }), name: 'Lamp' }).commit('Lantern is Lamp now');
  repository.put('themes/plum.json', themeOf('Plum')).commit('Plum', '2026-12-21');
  github.download('harbor.json', 1);
  assert.deepEqual(await publish(), [['harbor.json', 31, '2026-11-02'], ['lamp.json', 12, '2026-12-04'], ['plum.json', 0, '2026-12-21']]);
  assert.deepEqual(github.assets.map(({ name }) => name).sort(), ['harbor.json', 'lamp.json', 'plum.json']);
  assert.equal(JSON.parse(github.download('harbor.json')).about, 'Another line.');

  // Where the pages say something else than counts, nothing is touched and nothing is written.
  rmSync(there('out'), { recursive: true });
  github.log = [];
  github.fail(({ path }) => path.startsWith('/pages/'), () => ({ status: 200, headers: {}, body: '<h1>Sign in to the network</h1>' }));
  const stopped = await repository.runBeside('release.mjs', ['--out', 'out/counts.json'], env);
  assert.equal(stopped.status, 1);
  assert.match(stopped.error, /^::error::The last counts can't be read, so nothing was changed\. The next run tries again\./);
  assert.deepEqual(github.changes, []);
  assert.ok(!existsSync(there('out')));
  const unbuilt = await repository.runBeside('build.mjs', ['--counts', 'out/counts.json']);
  assert.deepEqual([unbuilt.status, unbuilt.error], [1, 'There is no out/counts.json: scripts/release.mjs writes it.\n']);

  github.mend();
  assert.deepEqual((await publish()).map(([, downloads]) => downloads), [32, 12, 0], 'the next run goes on, with the one from before');
  assert.deepEqual(github.changes, []);
});

test('nothing is published without counts, or with a theme that is not right', (t) => {
  const repository = new Repository(t, ['scripts', 'schema', 'site', 'art']).put('themes/harbor.json', themeOf('Harbor')).commit('Harbor');
  assert.deepEqual(repository.run('build.mjs'), { status: 1, said: '', error: 'Say one of --counts <file>, --local or --sample.\n' });
  repository.put('out/counts.json', { glint: 'themes', version: 1, themes: [] });
  const { status, error } = repository.run('build.mjs', ['--counts', 'out/counts.json']);
  assert.equal(status, 1);
  assert.match(error, /^out\/counts\.json isn't what scripts\/release\.mjs writes/);
  assert.deepEqual(repository.run('build.mjs', ['--local']), { status: 0, said: '1 theme with 0 downloads, in dist\n', error: '' });
  rmSync(join(repository.root, 'dist'), { recursive: true });
  repository.put('themes/harbor.json', themeOf('Harbor', { style: { corners: 'rond' } }));
  const refused = repository.run('build.mjs', ['--local']);
  assert.equal(refused.status, 1);
  assert.match(refused.error, /^Nothing was written, for there is something to change first\./);
  assert.ok(!existsSync(join(repository.root, 'dist')));
  assert.deepEqual(repository.run('release.mjs'), { status: 1, said: '', error: '::error::This needs GITHUB_REPOSITORY and GITHUB_TOKEN, as a workflow has them.\n' });
});
