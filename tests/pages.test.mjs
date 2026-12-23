// The pages people read: what they link to in this repository is there.

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { HERE } from '../scripts/files.mjs';

const PAGES = ['README.md', 'GUIDE.md', 'OPTIONS.md', '.github/CONTRIBUTING.md', '.github/MAINTAINING.md', '.github/pull_request_template.md'];
const HOME = 'https://github.com/shadijhade/glint-themes/';

const read = (page) => readFileSync(join(HERE, page), 'utf8');

/** The names GitHub gives the headings of `page`, to link to them. */
const headings = (page) =>
  [...read(page).matchAll(/^#+ (.+)$/gm)].map(([, text]) =>
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N} _-]/gu, '')
      .replaceAll(' ', '-'),
  );

/** What `page` links to in this repository, as a path from its top and the heading there. */
function linksOf(page) {
  const all = [...read(page).matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)].map(([, written, tag]) => written ?? tag);
  return all.flatMap((link) => {
    const own = link.startsWith(HOME) ? /^(?:blob|tree)\/master\/(.*)$/.exec(link.slice(HOME.length))?.[1] : undefined;
    if (own === undefined && /^[a-z]+:/.test(link)) return [];
    const [path, heading] = (own ?? link).split('#');
    if (path === '') return [{ link, path: page, heading }];
    return [{ link, path: own === undefined ? join(dirname(page), path) : path, heading }];
  });
}

test('what the pages link to is there', () => {
  for (const page of PAGES) {
    const links = linksOf(page);
    assert.ok(links.length > 0, page);
    for (const { link, path, heading } of links) {
      assert.ok(existsSync(join(HERE, path)), `${page}: ${link}`);
      if (heading) assert.ok(headings(path).includes(heading), `${page}: ${link}`);
    }
  }
});

test('the pages are where Glint and the gallery send people', () => {
  assert.ok(headings('GUIDE.md').includes('5-see-how-many-have-it'));
  for (const page of ['site/index.html', 'site/site.js', 'scripts/release.mjs']) assert.match(read(page), /blob\/master\/GUIDE\.md/, page);
});
