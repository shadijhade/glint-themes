// Puts every theme's file into the release "themes", where Glint gets it when someone adds it, and works out the counts.
//
//   node scripts/release.mjs --out out/counts.json [--fresh]
//
// It needs GITHUB_REPOSITORY and GITHUB_TOKEN, as a workflow has them. The last counts come from the published
// counts.json. Where that can't be had this stops, before anything is changed: counts are never begun anew by accident.
// --fresh begins them anew on purpose, with what GitHub has counted of the files that are there.

import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { NOTHING, closed, counted, dayOf, follow, lost, many, totalOf, whyNot } from './counts.mjs';
import { HERE, addedOn, git, hasCommit, hashOf, renames, themesIn, write } from './files.mjs';

/** The release's tag. Glint has it in the address it gets a theme from. */
export const TAG = 'themes';
/** What GitHub lets a release have, and from where on to say that there isn't much room left. */
const MOST_FILES = 1000;
const NEARLY = 900;
/** How often to try, and the longest to wait before trying again, in seconds. */
const TRIES = 5;
const LONGEST_WAIT = 120;

/** Where the repository is on the web. */
const HOME = 'https://github.com/shadijhade/glint-themes';
/** What the release says once the counts were read back from where they are published. From then on they must be there. */
const MARK = '<!-- counts are kept -->';
const ABOUT = `Every theme's file. Glint gets a theme from here when someone adds it, which is how downloads are counted.

A workflow keeps these files the same as those in [\`themes/\`](${HOME}/tree/master/themes). How to make a theme and share it is in the [guide](${HOME}/blob/master/GUIDE.md).`;

const sleep = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

/** Why a request came to nothing, and whether it is worth another try. */
class Refused extends Error {
  constructor(what, { status, message, wait, again }) {
    super(`${what}: ${message}`);
    Object.assign(this, { status, wait, again });
  }
}

/** How many seconds `answer` asks to wait. None where it doesn't. */
function asked(answer) {
  const after = Number(answer.headers.get('retry-after') ?? Number.NaN);
  if (Number.isFinite(after)) return after;
  if (answer.headers.get('x-ratelimit-remaining') !== '0') return undefined;
  const reset = Number(answer.headers.get('x-ratelimit-reset') ?? Number.NaN);
  return Number.isFinite(reset) ? Math.max(1, Math.ceil(reset - Date.now() / 1000)) : undefined;
}

/** Does `once` until it succeeds, or it is of no use to go on. It is told which try it is. */
async function persist(once, wait) {
  for (let turn = 1; ; turn += 1) {
    try {
      return await once(turn);
    } catch (error) {
      const pause = error.wait ?? 2 ** turn;
      if (!(error instanceof Refused) || !error.again || turn === TRIES || pause > LONGEST_WAIT) throw error;
      await wait(pause);
    }
  }
}

/** Gets `url`, once. An answer that isn't a good one is thrown, as is none at all. */
async function get(fetch, url, options, what) {
  let answer;
  try {
    answer = await fetch(url, { ...options, signal: AbortSignal.timeout(60_000) });
  } catch (error) {
    throw new Refused(what, { message: `no answer (${error.cause?.code ?? error.message})`, again: true });
  }
  const body = await answer.text().catch(() => undefined);
  const { status } = answer;
  if (answer.ok && body !== undefined) return { status, body };
  let message = `${status}`;
  try {
    message += ` ${JSON.parse(body).message}`;
  } catch {
    // The status says enough.
  }
  // GitHub slows down who asks too much, and doesn't always say for how long.
  const wait = asked(answer) ?? (/rate limit/i.test(message) ? 60 : undefined);
  const again = body === undefined || status >= 500 || status === 429 || (status === 403 && wait !== undefined);
  throw new Refused(what, { status, message, wait, again });
}

/** The release's files at GitHub. */
export class Release {
  constructor({ repository, token, api = 'https://api.github.com', fetch = globalThis.fetch, wait = sleep }) {
    Object.assign(this, { repository, token, fetch, wait, root: `${api}/repos/${repository}` });
  }

  async ask(method, url, { body, type = 'application/json', tries } = {}) {
    const headers = {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${this.token}`,
      'user-agent': 'glint-themes',
      'x-github-api-version': '2022-11-28',
      ...(body && { 'content-type': type }),
    };
    const once = () => get(this.fetch, url, { method, headers, body }, `${method} ${new URL(url).pathname}`);
    const { body: text } = tries === 1 ? await once() : await persist(once, this.wait);
    return text ? JSON.parse(text) : undefined;
  }

  /** Finds the release, or makes it. */
  async open() {
    try {
      this.is = await this.ask('GET', `${this.root}/releases/tags/${TAG}`);
    } catch (error) {
      if (error.status !== 404) throw error;
      const body = JSON.stringify({ tag_name: TAG, name: 'Themes', body: ABOUT, make_latest: 'false' });
      this.is = await this.ask('POST', `${this.root}/releases`, { body });
    }
    return this;
  }

  get isMarked() {
    return (this.is.body ?? '').includes(MARK);
  }

  async mark() {
    const body = JSON.stringify({ body: `${this.is.body?.trimEnd() || ABOUT}\n\n${MARK}` });
    this.is = await this.ask('PATCH', `${this.root}/releases/${this.is.id}`, { body });
  }

  /** The files there are, as `{ id, name, whole, digest, downloads }`. */
  async files() {
    const files = [];
    for (let page = 1; ; page += 1) {
      const some = await this.ask('GET', `${this.root}/releases/${this.is.id}/assets?per_page=100&page=${page}`);
      files.push(...some.map(fileOf));
      if (some.length < 100) return files;
    }
  }

  async upload(name, bytes) {
    const url = `${this.is.upload_url.replace(/\{.*$/, '')}?name=${encodeURIComponent(name)}`;
    return persist(async (turn) => {
      // What broke off can have left a part of the file under that name.
      const left = turn > 1 && (await this.files()).find((file) => file.name === name);
      if (left && left.digest === `sha256:${hashOf(bytes)}`) return left;
      if (left) await this.remove(left);
      return fileOf(await this.ask('POST', url, { body: bytes, tries: 1 }));
    }, this.wait);
  }

  async rename({ id }, name) {
    return fileOf(await this.ask('PATCH', `${this.root}/releases/assets/${id}`, { body: JSON.stringify({ name }) }));
  }

  async remove({ id }) {
    try {
      await this.ask('DELETE', `${this.root}/releases/assets/${id}`);
    } catch (error) {
      if (error.status !== 404) throw error;
    }
  }
}

const fileOf = ({ id, name, state, digest, download_count: downloads }) => ({
  id,
  name,
  whole: state === 'uploaded',
  digest: digest ?? undefined,
  downloads: downloads ?? 0,
});

/** The counts published at `url`, or none where there is nothing. Whatever else comes back is thrown. */
export async function published(url, { fetch = globalThis.fetch, wait = sleep } = {}) {
  // Asked for as something new each time: what lies on the way may keep an older one for some minutes.
  const once = () => get(fetch, `${url}?at=${Date.now()}`, { headers: { 'cache-control': 'no-cache', 'user-agent': 'glint-themes' } }, url);
  let answer;
  try {
    answer = await persist(once, wait);
  } catch (error) {
    if (error.status === 404) return undefined;
    throw error;
  }
  let counts;
  try {
    counts = JSON.parse(answer.body);
  } catch {
    throw new Error(`${url} isn't JSON`);
  }
  const why = whyNot(counts);
  if (why) throw new Error(`${url} isn't what was published there: ${why}`);
  return counts;
}

/**
 * Makes the release have `themes`, each `{ file, bytes, by, added }`, and gives the counts after it. A file that is to take
 * another's place is there under a name of its own first, and the old one is only removed once the new one has its name: a
 * run that breaks off leaves a theme that can be had, and the next one goes on from there.
 */
export async function sync(release, last, { themes, renamed = [], today, say = () => {} }) {
  if (themes.length === 0) throw new Error('There are no themes in themes/. That is never right, so nothing was changed.');
  const [NEW, OLD] = ['new.', 'old.'];
  const warn = (said) => say(`::warning::${said.replace(/\s+/g, ' ')}`);
  const failed = [];
  let files = await release.files();
  const byName = new Map(files.map((file) => [file.name, file]));
  const byId = new Map(files.map((file) => [file.id, file]));

  // What the files have counted that this run may take away.
  const seen = Object.entries(last.themes).map(([name, entry]) => {
    const file = byId.get(entry.asset) ?? byName.get(name);
    return [name, file ? counted(entry, file) : entry];
  });
  let counts = follow({ ...last, themes: Object.fromEntries(seen) }, { themes, renames: renamed, today });

  for (const { file, bytes } of themes) {
    const entry = () => counts.themes[file];
    const hash = hashOf(bytes);
    const fits = (is) =>
      is?.whole && (is.digest ? is.digest === `sha256:${hash}` : is.id === entry().asset && entry().hash === hash);
    const [is, waiting] = [byName.get(file), byName.get(NEW + file)];
    let isAway = false;
    try {
      if (fits(is)) {
        counts.themes[file] = { ...counted(entry(), is), hash };
        continue;
      }
      let next;
      if (fits(waiting)) next = waiting;
      else {
        if (waiting) await release.remove(waiting);
        next = await release.upload(is ? NEW + file : file, bytes);
      }
      if (is) {
        if (byName.has(OLD + file)) await release.remove(byName.get(OLD + file));
        // The answer has what it counted up to now, and from now on nobody finds it.
        const was = await release.rename(is, OLD + file);
        isAway = true;
        counts.themes[file] = counted(entry(), was);
      }
      if (next.name !== file) next = await release.rename(next, file);
      isAway = false;
      if (is) await release.remove(is);
      counts.themes[file] = { ...counted(entry(), next), hash };
      say(`${is ? 'Changed' : 'Added'} ${file}`);
    } catch (error) {
      failed.push(file);
      warn(`${file} couldn't be put into the release, and is tried again with the next run. ${error.message}`);
      // Until then the old one is better than none.
      if (isAway) await release.rename(is, file).catch(() => {});
    }
  }

  // What is left of runs that broke off, and of themes that are no more. What someone else put there stays.
  const names = new Set(themes.map(({ file }) => file));
  files = await release.files();
  const there = new Set(files.map(({ name }) => name));
  for (const file of files) {
    const [, step, name] = /^(new\.|old\.)?([a-z0-9-]+\.json)$/.exec(file.name) ?? [];
    const isLeft = step ? there.has(name) || !names.has(name) : name && !names.has(name);
    if (!isLeft) continue;
    try {
      await release.remove(file);
      if (!step) say(`Removed ${name}`);
    } catch (error) {
      warn(`${file.name} couldn't be removed, and is tried again with the next run. ${error.message}`);
    }
  }

  const now = new Map(files.filter(({ whole }) => whole).map((file) => [file.name, file]));
  const entries = Object.entries(counts.themes).map(([name, entry]) => {
    const file = now.get(name);
    // A theme without a file can't be had. Its count waits for the next one.
    return [name, file ? counted(entry, file) : { ...entry, base: totalOf(entry), asset: null, seen: 0 }];
  });
  counts = closed({ ...counts, themes: Object.fromEntries(entries) }, today);
  const less = lost(last, counts);
  if (less.length > 0) throw new Error(`The counts of ${less.join(', ')} went down, so nothing is published`);
  if (names.size > NEARLY) {
    warn(`There are ${names.size} themes, and GitHub lets a release have ${MOST_FILES} files.`);
  }
  return { counts, failed };
}

/**
 * All of it: the last counts from `countsUrl`, the release, and the counts that are to be published. `themes` are those there
 * are now, each `{ file, bytes, by }`. `history` says what git knows: the `commit` that is published, the names that changed
 * since another one, and the day a file came in.
 */
export async function run({ release, countsUrl, themes, history, fresh = false, now = Date.now(), fetch, wait, say = console.log }) {
  let last;
  try {
    last = fresh ? undefined : await published(countsUrl, { fetch, wait });
  } catch (error) {
    throw new Error(`The last counts can't be read, so nothing was changed. The next run tries again. ${error.message}`);
  }
  await release.open();
  if (last && !release.isMarked) await release.mark();
  if (!last && !fresh && release.isMarked) {
    throw new Error(
      `There is nothing at ${countsUrl}, where the counts were before, so nothing was changed. If they are gone for good, run this once with "fresh".`,
    );
  }
  say(last ? `The last counts are of ${last.made}` : 'There are no counts yet: they begin with this run');
  last ??= NOTHING;
  const today = dayOf(now);
  const listed = themes.map((theme) => ({
    ...theme,
    added: last.themes[theme.file]?.added ?? history.addedOn(theme.file) ?? today,
  }));
  const { counts, failed } = await sync(release, last, { themes: listed, renamed: history.renames(last.commit), today, say });
  const { glint, version, ...rest } = counts;
  return { counts: { glint, version, made: new Date(now).toISOString(), commit: history.commit, ...rest }, failed };
}

/** What git knows of the themes in the repository at `root`. */
const historyOf = (root) => ({
  commit: headOf(root),
  renames: (since) => (hasCommit(root, since) ? renames(root, since) : []),
  addedOn: (file) => addedOn(root, file),
});

/** The commit the repository at `root` is at. None in a folder that is none. */
function headOf(root) {
  try {
    return git(root, 'rev-parse', 'HEAD').trim();
  } catch {
    return null;
  }
}

async function main() {
  const { values } = parseArgs({
    options: { out: { type: 'string', default: 'out/counts.json' }, fresh: { type: 'boolean', default: false } },
  });
  const { GITHUB_REPOSITORY: repository, GITHUB_TOKEN: token, GITHUB_API_URL: api, PAGES_URL } = process.env;
  if (!repository || !token) throw new Error('This needs GITHUB_REPOSITORY and GITHUB_TOKEN, as a workflow has them.');
  const [owner, name] = repository.split('/');
  const pages = (PAGES_URL ?? `https://${owner.toLowerCase()}.github.io/${name}`).replace(/\/$/, '');
  const { counts, failed } = await run({
    release: new Release({ repository, token, api }),
    countsUrl: `${pages}/counts.json`,
    themes: themesIn(HERE).themes,
    history: historyOf(HERE),
    fresh: values.fresh,
  });
  write(values.out, `${JSON.stringify(counts)}\n`);
  const total = Object.values(counts.themes).reduce((sum, entry) => sum + totalOf(entry), 0);
  console.log(`${many(Object.keys(counts.themes).length, 'theme')} with ${many(total, 'download')}`);
  if (failed.length > 0) console.log(`${failed.length} of them have to wait for the next run`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  });
}
