// What the workflows may do. A pull request is a stranger's, and its scripts run in the first of them: that one must have
// nothing that is worth taking, and nothing a stranger wrote may become a command in any of them.

import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { HERE } from '../scripts/files.mjs';

const FOLDER = join(HERE, '.github', 'workflows');
const NAMES = readdirSync(FOLDER).sort();

/** The workflow called `name` without its notes: how it is on the whole, and each of its jobs. */
function read(name) {
  const text = readFileSync(join(FOLDER, name), 'utf8').replaceAll('\r\n', '\n').replace(/^\s*#.*\n/gm, '');
  const [head, jobs] = text.split(/^jobs:\n/m);
  const each = [...jobs.matchAll(/^ {2}([\w-]+):\n((?: {4}.*\n|\n)+)/gm)].map(([, job, body]) => [job, body]);
  return { text, head, jobs: Object.fromEntries(each) };
}

/** The permissions in `part`, whose lines are this far in. */
function permissions(part, indent) {
  const found = new RegExp(`^ {${indent}}permissions:(?: \\{\\}\\n|\\n((?: {${indent + 2}}.*\\n)+))`, 'm').exec(part);
  if (!found) return undefined;
  return Object.fromEntries([...(found[1] ?? '').matchAll(/([\w-]+): (\w+)/g)].map(([, what, much]) => [what, much]));
}

test('there are two of them', () => {
  assert.deepEqual(NAMES, ['check.yml', 'publish.yml']);
});

test('the one for pull requests has nothing that is worth taking', () => {
  const { text, head, jobs } = read('check.yml');
  assert.match(head, /^on:\n {2}pull_request:\n/m);
  assert.doesNotMatch(text, /pull_request_target|workflow_run|issue_comment|secrets|github\.token|GITHUB_TOKEN/);
  assert.deepEqual(permissions(head, 0), { contents: 'read' });
  for (const [name, job] of Object.entries(jobs)) assert.equal(permissions(job, 4), undefined, `${name} asks for more`);
});

test('each job that publishes has what it needs, and nothing else', () => {
  const { head, jobs } = read('publish.yml');
  assert.deepEqual(permissions(head, 0), {});
  assert.deepEqual(Object.fromEntries(Object.entries(jobs).map(([name, job]) => [name, permissions(job, 4)])), {
    check: { contents: 'read' },
    release: { contents: 'write' },
    build: { contents: 'read' },
    deploy: { pages: 'write', 'id-token': 'write' },
  });
  // One after the other, and only in master of this repository.
  assert.deepEqual(Object.values(jobs).map((job) => /^ {4}needs: (\w+)$/m.exec(job)?.[1]), [undefined, 'check', 'release', 'build']);
  assert.match(jobs.check, /^ {4}if: \$\{\{ github\.ref == 'refs\/heads\/master' && !github\.event\.repository\.fork \}\}$/m);
  assert.match(head, /^concurrency:\n {2}group: publish\n {2}cancel-in-progress: false\n/m);
  assert.match(head, /^on:\n {2}push:\n {4}branches: \[master\]\n {2}schedule:\n {4}- cron: '\d+ \*\/3 \* \* \*'\n {2}workflow_dispatch:\n/m);
});

test('nothing that is written elsewhere becomes a command', () => {
  for (const name of NAMES) {
    const { text } = read(name);
    const commands = [...text.matchAll(/^\s*(?:- )?run: (.+)$/gm)].map(([, command]) => command);
    assert.ok(commands.length >= 3, name);
    for (const command of commands) {
      assert.doesNotMatch(command, /\$\{\{|^[|>]/, `${name}: ${command}`);
      // The scripts it runs are there.
      for (const [, script] of command.matchAll(/(scripts\/[\w-]+\.mjs)/g)) assert.ok(existsSync(join(HERE, script)), script);
    }
    assert.doesNotMatch(text, /github\.head_ref|github\.event\.(?:pull_request\.(?!number\b)|issue|comment|review)/, name);
  }
});

test('no token is left behind for the scripts, and every job ends', () => {
  for (const name of NAMES) {
    const { text, jobs } = read(name);
    const checkouts = [...text.matchAll(/uses: actions\/checkout@.*\n((?: {8,}.*\n)*)/g)];
    assert.ok(checkouts.length > 0);
    for (const [, withs] of checkouts) assert.match(withs, /persist-credentials: false/, name);
    for (const [job, body] of Object.entries(jobs)) assert.match(body, /^ {4}timeout-minutes: \d+$/m, `${name}: ${job}`);
  }
});

test("only GitHub's own actions are used, each at one commit that is named with its version", () => {
  const versions = new Map();
  for (const name of NAMES) {
    for (const [, action, version] of read(name).text.matchAll(/uses: (\S+)@(.+)/g)) {
      assert.match(action, /^actions\/[\w-]+$/, `${name}: ${action}`);
      assert.match(version, /^[0-9a-f]{40} # v\d+\.\d+\.\d+$/, `${name}: ${action}@${version}`);
      versions.set(action, new Set([...(versions.get(action) ?? []), version]));
    }
  }
  for (const [action, used] of versions) assert.equal(used.size, 1, `${action} is used in ${[...used].join(' and ')}`);
});
