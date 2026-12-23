// A repository to test with, in a folder that is gone afterwards: the scripts are those of this one, the themes the test's own.

import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { HERE } from '../scripts/files.mjs';

/** A dark color of its own for every `name`. */
const colorOf = (name) => {
  const sum = [...name].reduce((all, letter) => (all * 31 + letter.codePointAt(0)) % 0x7fffffff, 7);
  return `#${[sum, sum >> 6, sum >> 12].map((part) => (part % 0x30).toString(16).padStart(2, '0')).join('')}`;
};

/** A theme that is right, called `name`, with `more` in it. Each looks another way. */
export const themeOf = (name, more = {}) => ({
  glint: 'theme',
  version: 1,
  name,
  author: 'Mina',
  about: 'A line about it.',
  tags: ['dark'],
  mode: 'dark',
  style: { dark: { window: colorOf(name) } },
  ...more,
});

export class Repository {
  /** One for the test `t`, with `parts` of this repository in it. */
  constructor(t, parts = ['scripts', 'schema']) {
    this.root = mkdtempSync(join(tmpdir(), 'glint-themes-'));
    t.after(() => rmSync(this.root, { recursive: true, force: true, maxRetries: 5 }));
    for (const part of parts) cpSync(join(HERE, part), join(this.root, part), { recursive: true });
    this.git('init', '-q', '-b', 'master');
    this.put('.gitignore', '/dist/\n/out/\n');
  }

  git(...args) {
    const own = {
      'user.name': 'someone',
      'user.email': 'someone@example.com',
      'commit.gpgsign': 'false',
      'core.autocrlf': 'false',
      'core.safecrlf': 'false',
      // Git tidies up after a commit, in a process that goes on by itself. What is gone in a moment needs none of that.
      'maintenance.auto': 'false',
    };
    const settings = Object.entries(own).flatMap(([name, value]) => ['-c', `${name}=${value}`]);
    return execFileSync('git', [...settings, ...args], { cwd: this.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  }

  /** Writes a file. Anything but a text or bytes is written as JSON. */
  put(path, what) {
    const full = join(this.root, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, typeof what === 'string' || Buffer.isBuffer(what) ? what : `${JSON.stringify(what, null, 2)}\n`);
    return this;
  }

  remove(path) {
    rmSync(join(this.root, path));
    return this;
  }

  /** Puts all there is into a commit, which was made on `day` if that is said. */
  commit(message, day) {
    this.git('add', '-A');
    const at = day && `${day}T12:00:00Z`;
    if (at) process.env.GIT_COMMITTER_DATE = at;
    try {
      this.git('commit', '-q', '--allow-empty', '-m', message);
    } finally {
      delete process.env.GIT_COMMITTER_DATE;
    }
    return this;
  }

  /** What `make` does to it, as a pull request that was merged: the state before that is HEAD^1. */
  merge(make) {
    this.git('switch', '-q', '-c', 'theirs');
    make(this);
    this.commit('A theme');
    this.git('switch', '-q', 'master');
    this.commit('Something else meanwhile');
    this.git('merge', '-q', '--no-ff', '-m', 'Merge', 'theirs');
    this.git('branch', '-q', '-D', 'theirs');
    return this;
  }

  /** Runs one of the scripts, as a workflow does. Gives its `status`, and what it `said`. */
  run(script, args = [], env = {}) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [join('scripts', script), ...args], this.with(env));
    return { status, said: stdout, error: stderr };
  }

  /** The same while something else goes on here, such as a server that answers it. */
  runBeside(script, args = [], env = {}) {
    return new Promise((done) => {
      execFile(process.execPath, [join('scripts', script), ...args], this.with(env), (error, said, wrong) => done({ status: error ? error.code : 0, said, error: wrong }));
    });
  }

  /** How a script is run here: with `env`, and without what the tests have from a workflow they are in. */
  with(env) {
    const own = Object.entries(process.env).filter(([name]) => !name.startsWith('GITHUB_'));
    return { cwd: this.root, encoding: 'utf8', env: { ...Object.fromEntries(own), ...env } };
  }
}
