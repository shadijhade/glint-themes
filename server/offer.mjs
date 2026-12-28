// One theme that came from Glint: what is wrong with it, or the pull request that it is in from now on.
//
// Who sent what is written down nowhere. A theme comes on a branch that is named after its file and after a key which only the
// sender's Glint has, and the key can't be told from the branch. So whoever has the key can send the theme again, in a better
// version, and nobody else can.

import { asGlintReads, fileName, oneLine } from '../scripts/format.mjs';
import { look } from '../scripts/rules.mjs';

/** How many themes can wait here at once. */
export const MOST_WAITING = 50;
/** The branches that themes come on. A name begins with what the theme's file is called. */
const BRANCH = /^theme\/(.+)-[0-9a-f]{20}$/;
/** What a pull request says. Nothing in it is from the theme: a name could call somebody, or close an issue. */
const SAYS = `Sent from Glint, by somebody who says that they made this theme, or that whoever made it is fine with it being here, and that it may be shared under the [MIT license](https://github.com/shadijhade/glint-themes/blob/master/LICENSE).

No account at GitHub is needed for that, so an answer here may never be read. As long as this is open, a better version of the theme can come from the same Glint.

The check says within a minute or two whether something has to be changed. Its summary has a link to pictures of the theme.`;

/** The first `digits` of the SHA-256 of `text`. */
export async function hashed(text, digits) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, digits);
}

/** That a theme isn't taken. `why` is what Glint goes by, `said` is for people. */
export const refusal = (status, why, said, more) => ({ status, why, said, ...more });

/** `name` for the title of a pull request, which is what the commit in `master` is called too: nobody and nothing can be meant by it. */
const titled = (name) => oneLine(name.replace(/[^\p{L}\p{M}\p{N}'’&,.!]+/gu, ' '));

/**
 * Offers the theme whose file says `text` to the repository of `github`, for whoever has the `key`. `mayOpen` is asked before
 * there is one more pull request. Gives the pull request, as `{ status, number, page }`, or a refusal.
 */
export async function offer(text, key, github, mayOpen) {
  let name;
  try {
    ({ name } = asGlintReads(JSON.parse(text)));
  } catch {
    // The rules say what is wrong with it.
  }
  // Where a name has no letter for the name of a file, the same name still gives the same file.
  const called = name && (fileName(name)?.slice(0, -5) ?? `theme-${await hashed(name.toLowerCase(), 8)}`);
  const { theme, problems } = look(text, { file: called && `${called}.json` });
  if (!theme) {
    const wrong = problems.filter(({ level }) => level === 'error');
    return refusal(422, 'rules', 'Something has to be changed in this theme.', { problems: wrong });
  }

  const path = `themes/${called}.json`;
  const content = `${JSON.stringify(theme, null, 2)}\n`;
  const branch = `theme/${called}-${await hashed(`${key} ${called}`, 20)}`;
  const title = titled(name) || called;
  /** The commit after `parent` in which the theme is as it was sent. None where it is so already. */
  const commit = async (parent, message) => {
    const { tree: was } = await github.here('GET', `/git/commits/${parent}`);
    const file = { path, mode: '100644', type: 'blob', content };
    const { sha: tree } = await github.here('POST', '/git/trees', { body: { base_tree: was.sha, tree: [file] } });
    if (tree === was.sha) return undefined;
    return (await github.here('POST', '/git/commits', { body: { message, tree, parents: [parent] } })).sha;
  };

  await github.open();
  const head = encodeURIComponent(`${github.repository.split('/')[0]}:${branch}`);
  const [open, own] = await Promise.all([
    github.here('GET', '/pulls?state=open&per_page=100'),
    github.here('GET', `/pulls?state=all&per_page=100&head=${head}`),
  ]);
  const there = own.find(({ state }) => state === 'open');
  if (there) {
    const sha = await commit(there.head.sha, `Change the theme ${title}`);
    if (sha) await github.here('PATCH', `/git/refs/heads/${branch}`, { body: { sha } });
    return { status: 200, number: there.number, page: there.html_url };
  }

  const waiting = open.filter(({ head: { repo } }) => repo?.full_name === github.repository).flatMap(({ head: { ref } }) => BRANCH.exec(ref)?.[1] ?? []);
  if (waiting.includes(called)) return refusal(409, 'waits', 'A theme with this name was sent already, and waits to be looked at.');
  const isIn = await github.here('HEAD', `/contents/${path}?ref=master`, { fine: [404] });
  if (isIn && !own.some(({ merged_at }) => merged_at)) return refusal(409, 'taken', 'The gallery has a theme with this name.');
  if (waiting.length >= MOST_WAITING) return refusal(503, 'full', 'So many themes wait to be looked at that there is no room for another.');

  const { object: master } = await github.here('GET', '/git/ref/heads/master');
  const sha = await commit(master.sha, `${isIn ? 'Change' : 'Add'} the theme ${title}`);
  if (!sha) return refusal(409, 'same', 'The gallery has this theme already, just as it is.');
  if (!(await mayOpen())) return refusal(429, 'often', 'No more new themes can come from here today.');
  // A pull request that was closed leaves its branch behind.
  await github.here('DELETE', `/git/refs/heads/${branch}`, { fine: [404, 422] });
  await github.here('POST', '/git/refs', { body: { ref: `refs/heads/${branch}`, sha } });
  const asks = { title: `${isIn ? 'Change' : 'Add'} the theme ${title}`, body: SAYS, head: branch, base: 'master' };
  const made = await github.here('POST', '/pulls', { body: asks });
  return { status: 201, number: made.number, page: made.html_url };
}
