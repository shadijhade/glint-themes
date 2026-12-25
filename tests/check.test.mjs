// The checks over the files of a repository, and over what a pull request changes in it: which themes are named, what is put on
// their lines, and what a stranger's file can't do to the page that shows it.

import assert from 'node:assert/strict';
import { readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { changedSince, check, commands, errorsIn, room, summary, told } from '../scripts/check.mjs';
import { themesIn } from '../scripts/files.mjs';
import { pageOf } from '../scripts/previews.mjs';
import { Repository, themeOf } from './repository.mjs';

/** A repository with two themes in it. */
const withTwo = (t, parts) =>
  new Repository(t, parts).put('themes/harbor.json', themeOf('Harbor')).put('themes/lantern.json', themeOf('Lantern', { author: 'Tobi' })).commit('Two themes');
const notesOf = ({ notes }) => notes.map(({ level, path, said }) => `${level} ${path ?? '-'}: ${said}`);

test('the themes that are here are right', () => {
  const found = check();
  assert.equal(errorsIn(found), 0, told(found));
  assert.ok(found.reports.length > 0);
});

test('all themes are looked at, and what is no theme is pointed out', (t) => {
  const { root } = withTwo(t, []).put('themes/notes.txt', 'x').put('themes/Paper.JSON', themeOf('Paper')).put('themes/more/deep.json', themeOf('Deep'));
  const found = check(root);
  assert.deepEqual(found.reports.map(({ path }) => path), ['themes/harbor.json', 'themes/lantern.json']);
  assert.deepEqual(notesOf(found), [
    'error themes/Paper.JSON: "themes/Paper.JSON" is no theme: the name of a theme\'s file ends in .json, in small letters.',
    'error themes/more: "themes/more" is a folder: put the theme\'s file into themes/ itself.',
    'error themes/notes.txt: "themes/notes.txt" is no theme: the name of a theme\'s file ends in .json, in small letters.',
  ]);
  assert.equal(errorsIn(found), 3);
});

test('a link in themes/ is not followed, wherever it leads', (t) => {
  const { root } = withTwo(t, []).put('secret.json', themeOf('Secret'));
  try {
    symlinkSync(join('..', 'secret.json'), join(root, 'themes', 'secret.json'));
  } catch (error) {
    t.skip(`no links can be made here: ${error.code}`);
    return;
  }
  const found = check(root);
  assert.deepEqual(found.reports.map(({ path }) => path), ['themes/harbor.json', 'themes/lantern.json']);
  assert.deepEqual(notesOf(found), ['error themes/secret.json: "themes/secret.json" is a link to another file: put the theme itself there.']);
});

test('a file that is saved in another way than as UTF-8 is told apart from a mistake', (t) => {
  const bytes = Buffer.from(JSON.stringify(themeOf('Harbor', { about: 'caf\u00e9' })), 'latin1');
  const { root } = new Repository(t, []).put('themes/harbor.json', bytes);
  assert.match(check(root).reports[0].problems[0].said, /^This isn't text that can be read, or the file is saved in another way than as UTF-8/);
});

test('of a pull request only its own theme is named, with what is wrong with it', (t) => {
  const repository = withTwo(t).merge((it) => it.put('themes/night-sea.json', themeOf('Night Sea', { style: { corners: 'rond' } })));
  assert.deepEqual(changedSince(repository.root, 'HEAD^1'), ['themes/night-sea.json']);
  const { status, said } = repository.run('check.mjs', ['--changed', 'HEAD^1'], { GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: join(repository.root, 'out.md') });
  assert.equal(status, 1);
  assert.equal(said, [
    '::error file=themes/night-sea.json,line=12,col=16,title=To change::"rond" is no value of "corners": write "round" instead.',
    'themes/night-sea.json',
    '  line 12  "rond" is no value of "corners": write "round" instead.',
    '',
    'One thing to change.',
    '',
  ].join('\n'));
  const page = readFileSync(join(repository.root, 'out.md'), 'utf8');
  assert.match(page, /^## One thing to change\.\n\n### Night Sea\n/);
  assert.doesNotMatch(page, /Harbor|Lantern/);
});

test('a pull request that is right says so, and nothing else', (t) => {
  const repository = withTwo(t).merge((it) => it.put('themes/night-sea.json', themeOf('Night Sea')));
  const { status, said } = repository.run('check.mjs', ['--changed', 'HEAD^1'], { GITHUB_ACTIONS: 'true' });
  assert.deepEqual([status, said], [0, 'Nothing to change in the theme.\n']);
});

test('a name that is taken is found in a pull request too', (t) => {
  const { root } = withTwo(t, []).merge((it) => it.put('themes/harbor-2.json', themeOf('HARBOR', { style: { corners: 'round' } })));
  const [{ problems }] = check(root, { base: 'HEAD^1' }).reports;
  assert.equal(problems[0].said, 'The name "HARBOR" is taken by themes/harbor.json: give yours another.');
});

test('whose theme is changed, renamed or taken out is said', (t) => {
  const { root } = new Repository(t, [])
    .put('themes/harbor.json', themeOf('Harbor'))
    .put('themes/lantern.json', themeOf('Lantern', { author: 'Tobi' }))
    .put('themes/plum.json', themeOf('Plum', { author: undefined }))
    .put('README.md', 'x')
    .commit('Three themes')
    .merge((it) =>
      it
        .put('themes/harbor.json', themeOf('Harbor', { about: 'Another line.' }))
        .remove('themes/lantern.json')
        .put('themes/lamp.json', themeOf('Lamp', { author: 'Tobi', style: themeOf('Lantern').style }))
        .remove('themes/plum.json')
        .put('README.md', 'y'),
    );
  assert.deepEqual(notesOf(check(root, { base: 'HEAD^1' })), [
    'warning themes/harbor.json: This changes "themes/harbor.json", which is by "Mina": only who made a theme changes it.',
    'warning themes/lamp.json: This renames "themes/lantern.json", which is by "Tobi", to "themes/lamp.json": its downloads go with it.',
    'warning -: This takes out "themes/plum.json": only who made a theme takes it out.',
    'warning -: There are 2 themes in this: one at a time is easier to look at.',
    'warning -: This changes another file too: "README.md".',
  ]);
});

test('a theme that was put somewhere else is told where it goes', (t) => {
  const { root } = withTwo(t, []).merge((it) => it.put('night-sea.json', themeOf('Night Sea')));
  const found = check(root, { base: 'HEAD^1' });
  assert.deepEqual(notesOf(found), ['error night-sea.json: "night-sea.json" is a theme and isn\'t in the folder themes: move it to themes/night-sea.json.']);
  assert.deepEqual([found.reports, errorsIn(found)], [[], 1]);
});

test('where the rules are changed every theme is looked at, and only those that are no longer right are named', (t) => {
  const { root } = new Repository(t)
    .put('themes/harbor.json', themeOf('Harbor'))
    .put('themes/lantern.json', themeOf('Lantern', { stripes: 'yes' }))
    .commit('Two themes')
    .merge((it) => it.put('scripts/rules.mjs', '// other rules\n'));
  const found = check(root, { base: 'HEAD^1' });
  assert.equal(found.reports.length, 2);
  assert.equal(commands(found).length, 1);
  assert.match(summary(found), /### Lantern/);
  assert.doesNotMatch(summary(found), /### Harbor/);
});

test('it is said in time when there is no more room for themes in the list', (t) => {
  const themes = (count, size) => Array(count).fill({ size });
  const said = (...some) => room(some.flat()).map((note) => `${note.level}: ${note.said}`);
  assert.deepEqual(said(themes(1000, 2000)), []);
  assert.deepEqual(said(themes(1000, 3500)), ['warning: The list of all themes has 3.5 MB by now, and Glint reads 4.0 MB of it at the most.']);
  assert.deepEqual(said(themes(1000, 4200)), ["error: The list of all themes has 4.1 MB by now, and Glint reads 4.0 MB of it. It isn't your theme: there is room again once Glint reads more."]);

  // Drawings take no room there, for the list can do without them.
  const drawings = { moon: `<svg viewBox="0 0 9 9"><path d="M0 0h9"/>${' '.repeat(60_000)}</svg>` };
  const repository = new Repository(t, []).put('themes/plain.json', themeOf('Plain')).put('themes/drawn.json', themeOf('Drawn', { style: { drawings } }));
  const [drawn, plain] = themesIn(repository.root).themes.map(({ size }) => size);
  assert.ok(plain > 50 && drawn < plain + 50, `${plain} and ${drawn}`);
});

test('what a stranger writes stays a text where it is shown', () => {
  const name = '</b><img src=x onerror=alert(1)> [a](https://example.com) @everyone | `x` ::error::';
  const path = 'themes/a%0A::set-output name=x,line=1.json';
  const reports = [{ path, isAsked: true, name, by: name, values: { ...themeOf('x'), name, about: name }, problems: [{ level: 'error', line: 3, column: 5, said: `100% ${name}\nnew line` }] }];
  const found = { reports, notes: [] };

  const [command, ...more] = commands(found);
  assert.equal(more.length, 0);
  assert.doesNotMatch(command, /[\r\n]/);
  assert.ok(command.startsWith('::error file=themes/a%250A%3A%3Aset-output name=x%2Cline=1.json,line=3,col=5,title=To change::100%25 '), command);

  const page = summary(found);
  assert.doesNotMatch(page, /<img|\]\(|@everyone|`x`/);
  assert.equal(page.split('\n').filter((line) => line.startsWith('| 3 |')).length, 1, 'and it stays in its row');

  const html = pageOf(reports, {});
  assert.doesNotMatch(html, /<img src=x|onerror=alert\(1\)>/);
  assert.match(html, /default-src 'none'; img-src data:; style-src 'unsafe-inline'/);
  assert.doesNotMatch(html, /<(?:script|link|iframe|object|base|a)\b|(?:src|href)="(?!data:image\/svg\+xml;base64,)|url\(/);
});

test('a theme can be named as it is typed on Windows, or as it is on the way to it', (t) => {
  const repository = withTwo(t);
  for (const path of ['themes/harbor.json', './themes/harbor.json', 'themes\\harbor.json', join(repository.root, 'themes', 'harbor.json')]) {
    assert.deepEqual(repository.run('check.mjs', [path]), { status: 0, said: 'Nothing to change in the theme.\n', error: '' }, path);
  }
  const { status, said } = repository.run('check.mjs', ['themes/harbour.json']);
  assert.equal(status, 1);
  assert.match(said, /There is no theme "themes\/harbour\.json"\./);
});

test('the page of a pull request has its theme and the poster of it in each mode, also where something is wrong', (t) => {
  const both = { mode: undefined, style: { corners: 'rond', dark: { accent: '#ff8800' }, light: { accent: '#aa4400' } } };
  const repository = withTwo(t, ['scripts', 'schema', 'art']).merge((it) => it.put('themes/night-sea.json', themeOf('Night Sea', both)));
  assert.deepEqual(repository.run('previews.mjs', ['--changed', 'HEAD^1', '--out', 'out/previews.html']), { status: 0, said: 'Drew themes/night-sea.json\n', error: '' });
  const page = readFileSync(join(repository.root, 'out', 'previews.html'), 'utf8');
  const shown = [...page.matchAll(/<img width="(\d+)" height="(\d+)" alt="([^"]*)"/g)].map(([, ...own]) => own.join(' '));
  assert.deepEqual(shown, ['840 525 Night Sea in the dark', '840 525 Night Sea in the light', '356 290 The poster of Night Sea in the dark', '356 290 The poster of Night Sea in the light']);
  assert.match(page, /<b>To change<\/b>, line 11: &#34;rond&#34; is no value/);
  assert.doesNotMatch(page, /Harbor|Lantern/);
});

test('the page has each drawing a theme brings along by itself, for most are nowhere in the picture of the window', () => {
  const moon = (color) => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="${color}"/></svg>`;
  const drawings = {
    'folder-music': moon('@accent'),
    moon: moon('#ff8800'),
    file: '<svg viewBox="0 0 9 9"><script>alert(1)</script><path d="M0 0h9"/></svg>',
    'a"><b>': moon('#112233'),
  };
  const values = themeOf('Night Sea', { style: { dark: { accent: '#66ccff' }, drawings } });
  const page = pageOf([{ path: 'themes/night-sea.json', values, problems: [] }], {});
  const shown = [...page.matchAll(/<img width="160"[^>]* alt="([^"]*)" src="data:image\/svg\+xml;base64,([^"]+)">/g)];
  assert.deepEqual(shown.map(([, name, data]) => [name, /fill="([^"]*)"/.exec(Buffer.from(data, 'base64').toString())[1]]), [['folder-music', '#66ccff'], ['moon', '#ff8800']]);
  assert.match(page, /<h3>Its drawings<\/h3>/);
  // Where a drawing has a place for a sign it is seen with one: the one of what it is for.
  const marked = '<svg viewBox="0 0 24 24"><path d="M2 3h20v18H2z"/><rect id="mark" width="24" height="24"/></svg>';
  const signs = { image: '<path d="M1 1"/>', house: '<path d="M2 2"/>', music: '<path d="M3 3"/>' };
  const names = { folder: 'image', file: 'image', 'file-audio': 'music', 'place-home': 'house', 'place-music': 'music' };
  const themed = themeOf('Night Sea', { style: { drawings: Object.fromEntries(Object.keys(names).map((name) => [name, marked])) } });
  const drawn = pageOf([{ path: 'themes/night-sea.json', values: themed, problems: [] }], { signs });
  for (const [, name, data] of drawn.matchAll(/<img width="160"[^>]* alt="([^"]*)" src="data:image\/svg\+xml;base64,([^"]+)">/g)) {
    assert.ok(Buffer.from(data, 'base64').toString().includes(`>${signs[names[name]]}</g>`), name);
    delete names[name];
  }
  assert.deepEqual(names, {}, 'and all of them are there');
  // What is behind the head would be a line in a square, so it is as wide as the page.
  const head = '<svg viewBox="0 0 2000 100"><path d="M0 0h2000v100z"/></svg>';
  const wide = pageOf([{ path: 'themes/plum.json', values: themeOf('Plum', { style: { drawings: { head } } }), problems: [] }], {});
  assert.match(wide, /<figure class="wide"><img width="840" height="42" alt="head" /);
  assert.doesNotMatch(pageOf([{ path: 'themes/plum.json', values: themeOf('Plum'), problems: [] }], {}), /Its drawings/);
});

test('without a theme in a pull request there is nothing to draw', (t) => {
  const repository = withTwo(t, ['scripts']).merge((it) => it.put('README.md', 'x'));
  assert.deepEqual(repository.run('previews.mjs', ['--changed', 'HEAD^1', '--out', 'out/previews.html']), { status: 0, said: 'Drew nothing, as no theme is changed\n', error: '' });
  assert.throws(() => readFileSync(join(repository.root, 'out', 'previews.html')), { code: 'ENOENT' });
  assert.deepEqual(repository.run('check.mjs', ['--changed', 'HEAD^1']), { status: 0, said: 'There is no theme here to look at.\n', error: '' });
});

test('one theme is drawn into a file', (t) => {
  const repository = withTwo(t, ['scripts', 'art']);
  assert.deepEqual(repository.run('previews.mjs', ['themes/harbor.json']), { status: 0, said: '', error: '' });
  assert.match(readFileSync(join(repository.root, 'harbor.svg'), 'utf8'), /^<svg [\s\S]*in the dark<\/title>/);
  assert.equal(repository.run('previews.mjs', ['themes/harbor.json', '--light', '--out', 'out/light.svg']).status, 0);
  assert.match(readFileSync(join(repository.root, 'out', 'light.svg'), 'utf8'), /in the light<\/title>/);
  assert.deepEqual(repository.run('previews.mjs', ['themes/none.json']), { status: 1, said: '', error: 'There is no file themes/none.json.\n' });
  assert.deepEqual(repository.run('previews.mjs'), { status: 1, said: '', error: 'Say which theme, or --changed and a commit.\n' });
});
