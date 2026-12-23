// The themes on disk, and what git knows of them.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIMITS, asGlintReads, bytesOf, weightOf } from './format.mjs';
import { quoted } from './json.mjs';
import { lookOf } from './rules.mjs';

/** The folder of this repository. */
export const HERE = dirname(dirname(fileURLToPath(import.meta.url)));

export const hashOf = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** Writes `text` to `path`, whose folder is made if it isn't there. */
export function write(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

/**
 * A theme's text where it is only to be known again: its name, its maker, its look, and how many bytes the list of all needs
 * for it, which can do without its drawings. Nothing where it doesn't read.
 */
export function brief(text) {
  try {
    const theme = asGlintReads(JSON.parse(text.replace(/^\ufeff/, '')));
    return { name: theme.name ?? '', by: theme.author ?? '', look: lookOf(theme), size: bytesOf(JSON.stringify(theme)) - weightOf(theme) };
  } catch {
    return { name: '', by: '', look: undefined, size: 0 };
  }
}

/**
 * What is in `themes/` of the repository at `root`: the themes, each `{ file, bytes, text, name, by, look, size }` by the order of
 * their names, and what doesn't belong there, as `{ path, said }`.
 */
export function themesIn(root = HERE) {
  const folder = join(root, 'themes');
  const [themes, strays] = [[], []];
  const entries = existsSync(folder) ? readdirSync(folder, { withFileTypes: true }) : [];
  for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const path = `themes/${entry.name}`;
    const stray = (said) => strays.push({ path, said });
    if (entry.isDirectory()) stray(`${quoted(path, 80)} is a folder: put the theme's file into themes/ itself.`);
    // A link could lead anywhere on the machine that reads it.
    else if (!entry.isFile()) stray(`${quoted(path, 80)} is a link to another file: put the theme itself there.`);
    else if (!entry.name.endsWith('.json')) {
      stray(`${quoted(path, 80)} is no theme: the name of a theme's file ends in .json, in small letters.`);
    } else {
      // What is far too large is only read as far as is needed to say so.
      const large = statSync(join(folder, entry.name)).size > LIMITS.bytes * 64;
      const bytes = large ? Buffer.alloc(LIMITS.bytes * 64, 32) : readFileSync(join(folder, entry.name));
      const text = bytes.toString('utf8');
      themes.push({ file: entry.name, path, bytes, text, ...brief(text) });
    }
  }
  return { themes, strays };
}

/** What git answers to `args` in the repository at `root`. */
export const git = (root, ...args) =>
  execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, TZ: 'UTC', LC_ALL: 'C' },
  });

/** The files that are other at `to` than at `from`: `{ status, path, was }`, with a status of A, M, D, R or another of git's. */
export function changes(root, from, to = 'HEAD', ...paths) {
  const parts = git(root, 'diff', '--name-status', '-M', '-z', from, to, '--', ...paths).split('\0');
  const found = [];
  for (let at = 0; at + 1 < parts.length; ) {
    const status = parts[at][0];
    const isMoved = status === 'R' || status === 'C';
    found.push({ status, path: parts[at + (isMoved ? 2 : 1)], was: isMoved ? parts[at + 1] : undefined });
    at += isMoved ? 3 : 2;
  }
  return found;
}

/** The themes' files that got another name since the commit `from`, as pairs of the old name and the new one. */
export function renames(root, from) {
  const name = (path) => path.slice('themes/'.length);
  return changes(root, from, 'HEAD', 'themes')
    .filter(({ status }) => status === 'R')
    .map(({ was, path }) => [name(was), name(path)]);
}

/** Whether the repository at `root` has the commit `id`. */
export function hasCommit(root, id) {
  if (!/^[0-9a-f]{7,64}$/.test(id ?? '')) return false;
  try {
    git(root, 'cat-file', '-e', `${id}^{commit}`);
    return true;
  } catch {
    return false;
  }
}

/** The day `file` came into themes/ on this branch, as 2026-12-22. None where git doesn't say. */
export function addedOn(root, file) {
  try {
    const args = ['--first-parent', '-m', '--diff-filter=A', '--format=%cd', '--date=format-local:%Y-%m-%d', '-1'];
    return git(root, 'log', ...args, '--', `themes/${file}`).trim() || undefined;
  } catch {
    return undefined;
  }
}
