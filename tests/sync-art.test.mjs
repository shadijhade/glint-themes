// Glint's drawings, copied from a checkout of it: here a made-up one.

import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { Repository } from './repository.mjs';

const ART = 'glint/crates/glint-kit/src/art';
const DOTS = '<svg viewBox="0 0 9 9"><circle cx="4" cy="4" r="1" fill="@T"/></svg>';
/** A sign as Lucide writes one. */
const lucide = (inside) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">\n  ${inside}\n</svg>\n`;

/** A repository with these scripts, and a checkout of Glint in it with the drawings `art`, each by its path. */
function withGlint(t, art) {
  const repository = new Repository(t, ['scripts']);
  for (const [path, drawing] of Object.entries(art)) repository.put(`${ART}/${path}`, drawing);
  const sync = (...args) => repository.run('sync-art.mjs', ['glint', ...args]);
  const drawings = () => (existsSync(join(repository.root, 'art')) ? readdirSync(join(repository.root, 'art'), { recursive: true, withFileTypes: true }) : [])
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(join(repository.root, 'art').length + 1).replaceAll('\\', '/'))
    .sort();
  return { repository, sync, drawings };
}

test('what is new or another in Glint comes over, and what is gone there goes', (t) => {
  const { repository, sync, drawings } = withGlint(t, {
    'patterns/dots.svg': DOTS,
    'scenes/sea.svg': DOTS,
    'looks/pixel/signs.txt': 'cat\n',
    'stickers/tape.svg': DOTS,
    'looks/README.md': 'no drawing',
    'pattern.rs': '// no drawing either',
  });
  const first = sync();
  assert.deepEqual([first.status, first.error], [0, '']);
  assert.match(first.said, /^4 added, 0 changed, 0 removed$/m);
  assert.deepEqual(drawings(), ['looks/pixel/signs.txt', 'patterns/dots.svg', 'scenes/sea.svg', 'stickers/tape.svg']);
  // What the format has and Glint has no drawing of yet is named.
  assert.match(first.said, /^Not there yet, and drawn plainly until then: patterns\/grid\.svg, .*scenes\/peaks\.svg, .*looks\/flat\/folder\.svg, .*the sign /m);
  assert.doesNotMatch(first.said, /patterns\/(?:dots|none|own)\.svg/);

  const other = DOTS.replace('r="1"', 'r="2"');
  repository.put(`${ART}/patterns/dots.svg`, other).remove(`${ART}/scenes/sea.svg`);
  assert.match(sync().said, /^0 added, 1 changed, 1 removed$/m);
  assert.deepEqual(drawings(), ['looks/pixel/signs.txt', 'patterns/dots.svg', 'stickers/tape.svg']);
  assert.equal(readFileSync(join(repository.root, 'art', 'patterns', 'dots.svg'), 'utf8'), other);
  assert.match(sync().said, /^0 added, 0 changed, 0 removed$/m);
  // The ends of its lines are no other drawing.
  repository.put(`${ART}/looks/pixel/signs.txt`, 'cat\r\n');
  assert.match(sync().said, /^0 added, 0 changed, 0 removed$/m);
});

test('a drawing with more in it than a picture needs stays where it is', (t) => {
  for (const drawing of [
    '<svg viewBox="0 0 9 9"><script>1</script></svg>',
    '<svg viewBox="0 0 9 9"><path d="M0 0h9" onclick="1"/></svg>',
    '<svg viewBox="0 0 9 9"><image href="https://example.com/x.png"/></svg>',
    '<svg viewBox="0 0 9 9"><path d="M0 0h9" fill="url(https://example.com/#x)"/></svg>',
  ]) {
    const { sync, drawings } = withGlint(t, { 'scenes/sea.svg': drawing });
    const { status, error } = sync();
    assert.equal(status, 1);
    assert.match(error, /^scenes\/sea\.svg has something in it that no drawing needs: /);
    assert.deepEqual(drawings(), []);
  }
});

test("the signs are Lucide's, and come over when their folder is named", (t) => {
  const { repository, sync, drawings } = withGlint(t, { 'patterns/dots.svg': DOTS });
  repository.put('icons/cat.svg', lucide('<path d="M1 2h3" />')).put('icons/anchor.svg', lucide('<circle cx="1" cy="2" r="3" />\n  <path d="M4 5v6" />'));
  repository.put('icons/logo.svg', '<svg viewBox="0 0 99 99"><path d="M1 2h3"/></svg>').put('icons/README.md', 'x');
  const { status, said } = sync('--signs', 'icons');
  assert.deepEqual([status, /^\d+ signs$/m.exec(said)[0]], [0, '2 signs']);
  assert.deepEqual(drawings(), ['patterns/dots.svg', 'signs/signs.json']);
  const signs = JSON.parse(readFileSync(join(repository.root, 'art', 'signs', 'signs.json'), 'utf8'));
  assert.deepEqual(signs, { anchor: '<circle cx="1" cy="2" r="3"/><path d="M4 5v6"/>', cat: '<path d="M1 2h3"/>' });
  // Without the folder they stay as they are.
  sync();
  assert.deepEqual(drawings(), ['patterns/dots.svg', 'signs/signs.json']);

  const none = sync('--signs', 'glint');
  assert.deepEqual([none.status, none.error], [1, "There are no signs of Lucide's in glint.\n"]);
});

test('without a checkout of Glint it says how it is called', (t) => {
  const repository = new Repository(t, ['scripts']);
  for (const args of [[], ['nowhere']]) {
    const { status, error } = repository.run('sync-art.mjs', args);
    assert.equal(status, 1);
    assert.match(error, /^Name a checkout of Glint: node scripts\/sync-art\.mjs \.\.\/glint\. There is no /);
  }
});
