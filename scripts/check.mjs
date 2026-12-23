// Checks themes, and says of each what is wrong with it, in which line, and what to write instead.
//
//   node scripts/check.mjs                      every theme
//   node scripts/check.mjs themes/harbor.json   these
//   node scripts/check.mjs --changed HEAD^1     those that are other than at a commit, as for a pull request
//
// It ends with 1 where something has to be changed. What the rules are is in scripts/rules.mjs. On GitHub it also puts what
// it says on the lines of the files, and into the summary of the run.

import { isUtf8 } from 'node:buffer';
import { appendFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { namesIn } from './art.mjs';
import { HERE, brief, changes, git, themesIn } from './files.mjs';
import { LIMITS, asGlintReads } from './format.mjs';
import { quoted } from './json.mjs';
import { look } from './rules.mjs';

/** Where these are other, every theme is looked at again. */
const RULES = /^(scripts\/(check|rules|json|format|colors|drawings|files)\.mjs|schema\/|art\/(signs|stickers)\/)/;

/** From how much of the room there is for all themes on it is time to think of what comes next. */
const NEARLY = 0.75;
/** How many bytes the list has for a theme beside its file: the file's name, its downloads and its day. */
const BESIDE = 120;

/** The files in themes/ that are other than at the commit `base`, or weren't there. */
export const changedSince = (root, base) =>
  changes(root, base, 'HEAD', 'themes')
    .filter(({ status }) => status !== 'D')
    .map(({ path }) => path);

/** `path` in a sentence. */
const named = (path) => quoted(path, 80);

/** Whether the file at `path` outside of themes/ is a theme all the same. */
function isTheme(path) {
  if (!existsSync(path) || !statSync(path).isFile() || statSync(path).size > LIMITS.bytes) return false;
  return /"glint"\s*:\s*"theme"/.test(readFileSync(path, 'utf8'));
}

/**
 * What the pull request does that ends in the repository's present state and began at the commit `base`: the `paths` of the
 * themes it is about, whether it is about `every` other one too, and what there is to say of it as a whole.
 */
function asked(root, base) {
  const [paths, notes] = [new Set(), []];
  const note = (level, path, said) => notes.push({ level, path, said });
  const all = changes(root, base);
  const before = (path) => brief(git(root, 'show', `${base}:${path}`));
  const makerOf = (path) => {
    const { by } = before(path);
    return by ? `, which is by ${quoted(by)}` : '';
  };
  const others = [];
  for (const { status, path, was } of all) {
    if (!path.startsWith('themes/')) {
      if (status !== 'D' && isTheme(join(root, path))) {
        note('error', path, `${named(path)} is a theme and isn't in the folder themes: move it to themes/${basename(path)}.`);
      } else others.push(path);
      if (was?.startsWith('themes/')) note('warning', path, `This takes ${named(was)} out of themes${makerOf(was)}.`);
      continue;
    }
    if (status !== 'D') paths.add(path);
    if (status === 'M') note('warning', path, `This changes ${named(path)}${makerOf(path)}: only who made a theme changes it.`);
    if (status === 'D') note('warning', undefined, `This takes out ${named(path)}${makerOf(path)}: only who made a theme takes it out.`);
    if (status === 'R' && was.startsWith('themes/')) {
      note('warning', path, `This renames ${named(was)}${makerOf(was)}, to ${named(path)}: its downloads go with it.`);
    }
  }
  if (paths.size > 1) note('warning', undefined, `There are ${paths.size} themes in this: one at a time is easier to look at.`);
  if (paths.size > 0 && others.length > 0) {
    const some = others.slice(0, 3).map(named).join(', ');
    note('warning', undefined, `This changes ${others.length === 1 ? 'another file' : `${others.length} other files`} too: ${some}${others.length > 3 ? ' and more' : ''}.`);
  }
  return { paths, every: all.some(({ path }) => RULES.test(path)), notes };
}

/** What the rules say of `theme`, one of those there are, where Glint has signs and drawings of these `names`. */
function said(theme, themes, { signs, stickers }) {
  if (!isUtf8(theme.bytes)) {
    const how = 'the file is saved in another way than as UTF-8: save it again as UTF-8, or paste the theme into the page on GitHub.';
    return { values: {}, problems: [{ level: 'error', line: 1, column: 1, said: `This isn't text that can be read, or ${how}` }] };
  }
  return look(theme.text, { file: theme.file, others: themes, signs: signs.length > 0 ? signs : undefined, stickers });
}

/** Whether the list has room for all `themes`, even without their drawings: Glint reads no more of it than so much. */
export function room(themes) {
  const [size, most] = [themes.reduce((sum, theme) => sum + theme.size + BESIDE, 0), LIMITS.list];
  const [has, can] = [size, most].map((bytes) => `${(bytes / 2 ** 20).toFixed(1)} MB`);
  if (size > most) return [{ level: 'error', said: `The list of all themes has ${has} by now, and Glint reads ${can} of it. It isn't your theme: there is room again once Glint reads more.` }];
  return size > most * NEARLY ? [{ level: 'warning', said: `The list of all themes has ${has} by now, and Glint reads ${can} of it at the most.` }] : [];
}

/**
 * Looks at the themes of the repository at `root`: at all of them, at those in `paths`, or at what is other than at the
 * commit `base`. Gives `{ reports, notes }`: of each theme `{ path, isAsked, name, by, theme, values, problems }`, where
 * `isAsked` is whether it was asked for by itself, and what there is to say of no theme alone, each `{ level, path, said }`.
 */
export function check(root = HERE, { paths, base } = {}) {
  const { themes, strays } = themesIn(root);
  const of = base === undefined ? { paths: new Set(paths), every: paths === undefined, notes: [] } : asked(root, base);
  const isMeant = ({ path }) => of.every || of.paths.has(path);
  // The names are always those here: a repository that is looked at has its themes to say, and not what Glint has.
  const names = namesIn();
  const reports = themes.filter(isMeant).map((theme) => {
    const found = said(theme, themes, names);
    const { name = '', author: by = '' } = asGlintReads(found.values);
    return { path: theme.path, isAsked: of.paths.has(theme.path), name, by, ...found };
  });
  const missing = [...(paths ?? [])].filter((path) => !themes.some((theme) => theme.path === path));
  const notes = [
    ...of.notes,
    ...strays.filter(isMeant).map((stray) => ({ level: 'error', ...stray })),
    ...missing.map((path) => ({ level: 'error', path, said: `There is no theme ${named(path)}.` })),
    ...room(themes),
  ];
  return { reports, notes };
}

const isError = ({ level }) => level === 'error';

/** How many things have to be changed. */
export const errorsIn = ({ reports, notes }) => [...notes, ...reports.flatMap(({ problems }) => problems)].filter(isError).length;

/** The reports GitHub is to show: of the themes that were asked for, and of others only where something has to be changed. */
const toShow = ({ reports }) => reports.filter(({ isAsked, problems }) => isAsked || problems.some(isError));

const things = (count) => (count === 1 ? 'One thing' : `${count} things`);
/** What there is to say at the end of it. */
function verdict(found) {
  const errors = errorsIn(found);
  if (errors > 0) return `${things(errors)} to change.`;
  if (found.reports.length === 0) return 'There is no theme here to look at.';
  return `Nothing to change in ${found.reports.length === 1 ? 'the theme' : `${found.reports.length} themes`}.`;
}

/** What it found, for a person at a terminal. */
export function told(found) {
  const line = ({ level, line: at, said: what }) => `  ${at === undefined ? '' : `line ${at}`.padEnd(9)}${level === 'warning' ? 'Note: ' : ''}${what}`;
  const reports = found.reports.filter(({ problems }) => problems.length > 0);
  const parts = reports.map(({ path, problems }) => [path, ...problems.map(line)].join('\n'));
  if (found.notes.length > 0) parts.push(found.notes.map(line).join('\n'));
  return [...parts, verdict(found)].join('\n\n');
}

/** Everything in `text` that would end a line, or a part of one, in what GitHub reads as commands. */
const onOneLine = (text) => text.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
const inside = (text) => onOneLine(text).replaceAll(':', '%3A').replaceAll(',', '%2C');

/** What it found as GitHub's commands, which put it on the lines of the files. */
export function commands(found) {
  const all = [...toShow(found).flatMap(({ path, problems }) => problems.map((problem) => ({ path, ...problem }))), ...found.notes];
  return all.map(({ level, path, line, column, said: what }) => {
    const at = [path && `file=${inside(path)}`, line && `line=${line}`, column && `col=${column}`];
    const title = level === 'error' ? 'To change' : 'Good to know';
    return `::${level} ${[...at, `title=${title}`].filter(Boolean).join(',')}::${onOneLine(what)}`;
  });
}

/** `text` in Markdown with nothing in it that Markdown knows: no link, no mark, nobody named. */
const plainly = (text) => text.replace(/[^\p{L}\p{M}\p{N} ]/gu, (letter) => `&#${letter.codePointAt(0)};`);

/** What it found, as the summary of a run on GitHub. */
export function summary(found) {
  const lines = [`## ${verdict(found)}`, ''];
  for (const { path, name, by, problems } of toShow(found)) {
    lines.push(`### ${plainly(name || basename(path))}`, '', `${plainly(path)}${by ? `, by ${plainly(by)}` : ''}`, '');
    if (problems.length === 0) lines.push('Nothing to change.', '');
    else {
      lines.push('| Line | |', '| ---: | --- |');
      for (const { level, line, said: what } of problems) {
        lines.push(`| ${line} | ${level === 'error' ? '**To change:**' : 'Good to know:'} ${plainly(what)} |`);
      }
      lines.push('');
    }
  }
  for (const { level, said: what } of found.notes) lines.push(`- ${level === 'error' ? '**To change:** ' : ''}${plainly(what)}`);
  return `${lines.join('\n').trimEnd()}\n`;
}

function main() {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: { changed: { type: 'string' } } });
  const paths = positionals.map((path) => path.replaceAll('\\', '/').replace(/^(\.\/|.*\/(?=themes\/))/, ''));
  const found = check(HERE, { paths: paths.length > 0 ? paths : undefined, base: values.changed });
  if (process.env.GITHUB_ACTIONS === 'true') for (const command of commands(found)) console.log(command);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary(found));
  console.log(told(found));
  process.exitCode = errorsIn(found) > 0 ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
