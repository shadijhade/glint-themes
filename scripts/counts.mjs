// How often each theme was downloaded, and how that is kept.
//
// GitHub counts the downloads of a release's files, and forgets the count when a file is replaced. So counts.json, which
// is published beside the list, remembers for each theme:
//
//   base    what the files counted that were there before the one there is now
//   asset   the id GitHub gives the file there is now
//   seen    what that one has counted
//   days    the total at the end of each of the last days, as ["2026-12-22", 1204]
//   added   the day the theme came in
//   by      who made it, to know a theme again that is renamed or comes back
//   hash    what is in the file
//
// The total is base + seen. All of this is numbers about files: nothing is known of who downloaded one.
//
// Everything here works on values and nothing else; scripts/release.mjs brings them from GitHub.

const DAY = 24 * 60 * 60 * 1000;
/** How many days the count of a theme that was taken out is kept, in case it comes back. */
const KEPT_GONE = 30;

export const NOTHING = { glint: 'theme-counts', version: 1, themes: {}, gone: {} };

/** The day it is at `time`, as 2026-12-22, wherever this runs. */
export const dayOf = (time) => new Date(time).toISOString().slice(0, 10);

const isDay = (text) => typeof text === 'string' && /^\d{4}-\d\d-\d\d$/.test(text) && !Number.isNaN(Date.parse(text));
const number = (day) => Math.round(Date.parse(day) / DAY);
const before = (day, days) => dayOf(Date.parse(day) - days * DAY);
const isCount = (value) => Number.isSafeInteger(value) && value >= 0;

export const totalOf = ({ base, seen }) => base + seen;

/** `count` of `what`, in words: "1 download", "2 downloads". */
export const many = (count, what) => `${count} ${what}${count === 1 ? '' : 's'}`;

/** Why `counts` can't be what this repository published. None where it can. */
export function whyNot(counts) {
  if (counts === null || typeof counts !== 'object') return 'it is no object';
  if (counts.glint !== 'theme-counts') return 'it is another file';
  if (counts.version !== 1) return `its version is ${JSON.stringify(counts.version)}, and this knows 1`;
  for (const part of ['themes', 'gone']) {
    if (counts[part] === null || typeof counts[part] !== 'object' || Array.isArray(counts[part])) return `it has no "${part}"`;
    for (const [file, entry] of Object.entries(counts[part])) {
      if (!isCount(entry?.base) || !isCount(entry.seen)) return `${file} has no counts`;
      if (entry.asset !== null && !isCount(entry.asset)) return `${file} has no asset`;
      if (!Array.isArray(entry.days) || !entry.days.every(([day, total]) => isDay(day) && isCount(total))) {
        return `the days of ${file} don't read`;
      }
    }
  }
  return undefined;
}

/** `entry` once the file `asset` has counted `downloads`. Another file than the last begins at nothing, on top of it. */
export function counted(entry, { id, downloads }) {
  // A count that went down is GitHub's to explain; a download stays one.
  if (entry.asset === id) return { ...entry, seen: Math.max(entry.seen, downloads) };
  return { ...entry, base: totalOf(entry), asset: id, seen: downloads };
}

/** `entry` with its total as the one of `today`: the last run of a day is the one that stays. */
export function marked(entry, today) {
  const weekAgo = before(today, 7);
  const days = entry.days.filter(([day]) => day < today);
  // Of what is a week old and older the newest is enough, to count the week from.
  const old = days.filter(([day]) => day <= weekAgo).slice(-1);
  return { ...entry, days: [...old, ...days.filter(([day]) => day > weekAgo), [today, totalOf(entry)]] };
}

/** How many of the downloads of `entry` were in the seven days before the end of `today`. */
export function weekOf(entry, today) {
  const [total, since] = [totalOf(entry), before(today, 7)];
  const next = entry.days.findIndex(([day]) => day > since);
  if (next < 0) return 0;
  const [last, then] = [entry.days[next - 1], entry.days[next]];
  if (!last) return Math.max(0, total - then[1]);
  // On days without a run the downloads are taken to have been even.
  const share = (number(since) - number(last[0])) / (number(then[0]) - number(last[0]));
  return Math.max(0, total - Math.round(last[1] + (then[1] - last[1]) * share));
}

/** A theme nobody has downloaded yet, as far as is known. */
export const fresh = ({ added, by }) => ({ base: 0, asset: null, seen: 0, added, by, days: [] });

/** Whoever made it, in a form in which the same is the same. */
const maker = (by) => (by ?? '').trim().toLowerCase();

/**
 * The counts for the themes there are now, from the `last` ones. Each of `themes` is `{ file, by, added }`. `renames` are
 * pairs of an old and a new name of a file. A theme that is renamed by its maker keeps its count, one that is taken out is
 * remembered for a while, and one that comes back goes on where it was.
 */
export function follow(last, { themes, renames = [], today }) {
  const old = { ...last.themes };
  const gone = { ...last.gone };
  const files = new Set(themes.map(({ file }) => file));
  const now = {};
  for (const theme of themes) {
    const { file, by } = theme;
    const isHis = (entry) => entry && maker(entry.by) === maker(by);
    const from = renames.find(([was, is]) => is === file && !files.has(was) && isHis(old[was]))?.[0];
    if (old[file]) {
      now[file] = { ...old[file], by };
    } else if (from) {
      now[file] = { ...old[from], by };
      delete old[from];
    } else if (isHis(gone[file])) {
      const { on, ...entry } = gone[file];
      now[file] = { ...entry, by };
    } else {
      now[file] = fresh(theme);
    }
    delete gone[file];
  }
  for (const [file, entry] of Object.entries(old)) {
    if (!files.has(file)) gone[file] = { ...entry, on: today };
  }
  const since = before(today, KEPT_GONE);
  const kept = Object.entries(gone).filter(([, { on }]) => on >= since);
  return { ...NOTHING, themes: now, gone: Object.fromEntries(kept) };
}

/** `counts` with the total of every theme as the one of `today`, and with it the days a week is counted from. */
export function closed(counts, today) {
  const themes = Object.entries(counts.themes).map(([file, entry]) => {
    if (entry.days.length > 0) return [file, marked(entry, today)];
    // The first day it is counted. What is new was downloaded in these days, and of what isn't that can't be said.
    const isNew = entry.added > before(today, 7);
    return [file, marked({ ...entry, days: [[before(today, 1), isNew ? 0 : totalOf(entry)]] }, today)];
  });
  return { ...counts, themes: Object.fromEntries(themes) };
}

/** The themes of `next` that have fewer downloads than in `last`. There must be none, or something went wrong on the way. */
export function lost(last, next) {
  const less = ([file, entry]) => next.themes[file] && totalOf(next.themes[file]) < totalOf(entry);
  return Object.entries(last.themes)
    .filter(less)
    .map(([file]) => file);
}
