// Writes dist/, which GitHub Pages publishes: the list Glint reads, the counts, the schema and the gallery.
//
//   node scripts/build.mjs --counts out/counts.json   as it is published, with the counts scripts/release.mjs wrote
//   node scripts/build.mjs --local                    with the themes in themes/, as if they had come in today
//   node scripts/build.mjs --sample                   with the made-up themes of site/sample.json, to work on the gallery
//
// What it wrote can be opened from the disk: dist/index.html.

import { cpSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { readArt } from './art.mjs';
import { check, errorsIn, told } from './check.mjs';
import { dayOf, many, totalOf, weekOf, whyNot } from './counts.mjs';
import { HERE, themesIn, write } from './files.mjs';
import { LABEL, LIMITS, MUCH, asGlintReads, bytesOf, modesOf, weightOf } from './format.mjs';
import { hueIn, likest, movesIn, shadesIn, wordsIn } from './facts.mjs';
import { banner, poster } from './poster.mjs';
import { cornerOf, preview } from './preview.mjs';
import { changesOf, swatchesOf, wornOf } from './words.mjs';

/** The modules that check a theme and draw it, for the page that does both in a browser: each after those it needs. */
export const IN_BROWSER = [
  ...['colors', 'format', 'json', 'drawings', 'rules', 'pictures', 'weather', 'cuts', 'blends', 'backdrops', 'specks'],
  ...['preview', 'focus', 'poster'],
];
/** And those that find a theme among the others, which the gallery begins with. */
export const FOR_THE_SHELF = ['shelf'];

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
/** The most downloaded this week first, then the most downloaded, then the newest. */
const byUse = (a, b) =>
  b.week - a.week || b.downloads - a.downloads || byText(b.added, a.added) || byText(a.name.toLowerCase(), b.name.toLowerCase());

/**
 * The list Glint reads. `themes` are `{ file, text }`, and `counts` are what is known of each. A theme that isn't in the
 * release yet can't be had, so it isn't in the list either.
 */
export function listOf(themes, counts, now) {
  const today = dayOf(now);
  const listed = themes.flatMap(({ file, text }) => {
    const entry = counts.themes[file];
    if (!entry || entry.asset === null) return [];
    const theme = asGlintReads(JSON.parse(text.replace(/^\ufeff/, '')));
    return [{ ...theme, file, downloads: totalOf(entry), week: weekOf(entry, today), added: entry.added }];
  });
  return { glint: 'themes', version: 1, made: new Date(now).toISOString(), themes: listed.sort(byUse) };
}

/** With more bytes than this the list leaves out more drawings. Glint reads a third more of it. */
const LIGHT = LIMITS.list * 0.75;

/** `theme` without its drawings, and the word that says so. */
const bare = ({ style: { drawings, ...style }, ...theme }) => ({ ...theme, style, partial: true });

/**
 * The themes as the list has them. Everyone loads it, so a theme with heavy drawings is in it without them, and Glint gets the
 * theme's own file as soon as somebody presses it. Where the list is too large all the same, the next heaviest go without theirs.
 */
export function lightened(themes) {
  const heavy = themes.map((theme) => [theme, weightOf(theme)]).filter(([, weight]) => weight > 0).sort((a, b) => b[1] - a[1]);
  const without = new Set();
  let size = bytesOf(JSON.stringify(themes));
  for (const [theme, weight] of heavy) {
    if (weight <= MUCH && size <= LIGHT) break;
    without.add(theme);
    size -= weight;
  }
  return themes.map((theme) => (without.has(theme) ? bare(theme) : theme));
}

/** `list` as text, with a theme in each line. */
export function written({ themes, ...rest }) {
  const head = JSON.stringify(rest).slice(0, -1);
  return `${head},"themes":[\n${themes.map((theme) => JSON.stringify(theme)).join(',\n')}\n]}\n`;
}

/** What the name of a picture's file ends in. */
const nameOf = (dark) => (dark ? 'dark' : 'light');
/** What a theme's files are called, without the ending. */
const keyOf = ({ file }) => basename(file, '.json');
/** What is drawn of each theme, in each mode it is made for, and the folder that is in. */
const PICTURES = { previews: preview, covers: poster, banners: banner };

/** How many themes a theme's page shows that are like it. */
const ALIKE = 6;

/** The file of a theme in the list, without what the list says of it beside. */
const fileOf = ({ file, downloads, week, added, ...theme }) => `${JSON.stringify(theme, null, 2)}\n`;

/** The places of `themes` among each other when they stand by color. */
function placesOf(themes) {
  const hues = new Map(themes.map((theme) => [theme, hueIn(theme)]));
  const sorted = [...themes].sort((one, other) => hues.get(one)[0] - hues.get(other)[0] || hues.get(one)[1] - hues.get(other)[1]);
  return new Map(sorted.map((theme, place) => [theme, place]));
}

/**
 * What the gallery has of each of `themes`: what is written of it, what it is found by and where it stands among the others, and
 * what its look comes to in words and in colors.
 */
function shown(themes) {
  const places = placesOf(themes);
  return themes.map((theme) => ({
    ...Object.fromEntries([...LABEL, 'file', 'downloads', 'week', 'added'].map((key) => [key, theme[key]])),
    modes: modesOf(theme).map(nameOf),
    moves: modesOf(theme).filter((dark) => movesIn(theme, dark)).map(nameOf),
    shades: shadesIn(theme),
    words: wordsIn(theme),
    place: places.get(theme),
    like: likest(theme, themes, ALIKE).map(keyOf),
    corner: cornerOf(theme),
    swatches: swatchesOf(theme),
    changes: changesOf(theme),
    worn: Object.fromEntries(modesOf(theme).map((dark) => [nameOf(dark), wornOf(theme, dark)])),
  }));
}

/**
 * The modules called `names` as one script a page can have from anywhere, even from the disk: each in a function of its own,
 * for names are used again from one to the next. It leaves what they give in the window, `as` something.
 */
export function bundle(names, root = HERE, as = 'glint') {
  const given = new Map();
  const parts = names.map((name) => {
    const source = readFileSync(join(root, 'scripts', `${name}.mjs`), 'utf8');
    const gives = [...source.matchAll(/^export (?:const|function|class) (\w+)/gm)].map(([, own]) => own);
    for (const own of gives) {
      if (given.has(own)) throw new Error(`${given.get(own)}.mjs and ${name}.mjs both have something called ${own}, and a page would have only one of them`);
      given.set(own, name);
    }
    const body = source
      .replace(/^\/\/.*\n/gm, '')
      .replace(/^import \{([^}]*)\} from '\.\/(\w+)\.mjs';$/gm, (_, list, from) => {
        if (!names.slice(0, names.indexOf(name)).includes(from)) throw new Error(`${name}.mjs needs ${from}.mjs, which isn't there before it`);
        return `const {${list.replace(/ as /g, ': ')}} = ${from}Module;`;
      })
      .replace(/^export (?=const|function|class)/gm, '');
    if (/^(import|export)\b/m.test(body)) throw new Error(`${name}.mjs has an import or an export that isn't written as the others are`);
    return `const ${name}Module = (() => {\n${body.trim()}\nreturn { ${gives.join(', ')} };\n})();`;
  });
  return `(() => {\n'use strict';\n${parts.join('\n\n')}\nwindow.${as} = { ${names.map((name) => `...${name}Module`).join(', ')} };\n})();\n`;
}

const escaped = (said) => String(said).replace(/[&<>"']/g, (letter) => `&#${letter.codePointAt(0)};`);

/**
 * The page of a theme at an address of its own: `page` is that of the gallery. Where somebody sends its address, a chat shows
 * what the theme is called and what is said of it, and it can be read without a script. With one it is the gallery's own page.
 */
export function pageOf(theme, page) {
  const { name, author, about = '' } = theme;
  const key = keyOf(theme);
  const title = escaped(`${name}, a theme for Glint`);
  const line = escaped(`${about} A theme for Glint, the file explorer for Windows${author ? `, by ${author}` : ''}.`.trim());
  const mode = nameOf(modesOf(theme).at(-1));
  const put = (text, rule, into) => {
    if (!rule.test(text)) throw new Error(`site/index.html has nothing any more that ${rule} finds: the page of a theme is made of it`);
    return text.replace(rule, () => into);
  };
  const changed = [
    [/<html lang="en">/, `<html lang="en" data-theme="${key}">`],
    [/<title>[^<]*<\/title>/, `<title>${title}</title>`],
    [/<meta name="description" content="[^"]*">/, `<meta name="description" content="${line}">`],
    [/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${title}">`],
    [/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${line}">`],
    [/(?<=<meta property="og:url" content=")[^"]*/, `${/<meta property="og:url" content="([^"]*)">/.exec(page)?.[1]}${key}/`],
    [
      /<noscript>[\s\S]*?<\/noscript>/,
      `<noscript><h1>${escaped(name)}</h1><p>${line}</p><p><img src="previews/${key}-${mode}.svg" width="840" height="525" alt=""></p><p><a href="https://github.com/shadijhade/glint-themes/releases/download/themes/${escaped(theme.file)}">Download</a></p></noscript>`,
    ],
  ].reduce((text, [rule, into]) => put(text, rule, into), page);
  // Its files and the gallery are one folder up. What has a whole address stays as it is, and so does the way to what is here.
  return changed.replace(/(?<=\b(?:src|href)=")(?!https:|#\/main")/g, '../');
}

/** What shields.io makes a badge of: how many there are of what `label` says. */
const badgeOf = (label, count, color) => `${JSON.stringify({ schemaVersion: 1, label, message: count.toLocaleString('en'), color })}\n`;

/** Writes `dist/` for `list`, and beside it the `counts` where there are any. */
export function build(list, { root = HERE, out = join(root, 'dist'), counts, sample = false } = {}) {
  if (list.themes.length === 0) throw new Error('There is no theme to list. That is never right, so nothing was written.');
  const index = written({ ...list, themes: lightened(list.themes) });
  if (bytesOf(index) > LIMITS.list) {
    throw new Error(`The list has ${bytesOf(index)} bytes, and Glint reads ${LIMITS.list}. No Glint could show it, so nothing was written: Glint has to read more of it first.`);
  }
  const art = readArt(root);
  rmSync(out, { recursive: true, force: true });
  const site = join(root, 'site');
  cpSync(site, out, { recursive: true, filter: (path) => relative(site, path) !== 'sample.json' });
  const put = (path, text) => write(join(out, path), text);
  // Glint gets a theme's file from the release, where GitHub counts it. The files are here only where nothing is published: a
  // Glint that is being worked on can be told to get the list and the files from this folder.
  if (!counts) for (const theme of list.themes) put(theme.file, fileOf(theme));
  put('index.json', index);
  if (counts) put('counts.json', `${JSON.stringify(counts)}\n`);
  // The numbers at the top of the README.
  put('badges/themes.json', badgeOf('themes', list.themes.length, 'ffb900'));
  put('badges/downloads.json', badgeOf('downloads', list.themes.reduce((sum, { downloads }) => sum + downloads, 0), 'e3008c'));
  put('theme.schema.json', readFileSync(join(root, 'schema', 'theme.schema.json')));
  const page = readFileSync(join(site, 'index.html'), 'utf8');
  for (const theme of list.themes) {
    const key = keyOf(theme);
    for (const [folder, draw] of Object.entries(PICTURES)) {
      for (const dark of modesOf(theme)) put(`${folder}/${key}-${nameOf(dark)}.svg`, draw(theme, { dark, art }));
    }
    put(`${key}/index.html`, pageOf(theme, page));
    // For Copy. With drawings in it a file is long, so each comes when it is asked for: as a script, which a page from the disk can
    // have too.
    put(`texts/${key}.js`, `(window.texts ??= {})[${JSON.stringify(key)}] = ${JSON.stringify(fileOf(theme))};\n`);
    // For somebody who looks at it in Glint, where the list has it without its drawings. To look is no download, so it isn't had
    // from the release, where that would be counted.
    put(`whole/${theme.file}`, fileOf(theme));
  }
  put('themes.js', `window.themes = ${JSON.stringify({ made: list.made, sample, themes: shown(list.themes) })};\n`);
  put('shelf.js', bundle(FOR_THE_SHELF, root, 'shelf'));
  put('glint.js', bundle(IN_BROWSER, root));
  put('art.js', `window.art = ${JSON.stringify(art)};\n`);
  return out;
}

function main() {
  const { values } = parseArgs({
    options: { counts: { type: 'string' }, local: { type: 'boolean' }, sample: { type: 'boolean' }, out: { type: 'string', default: join(HERE, 'dist') } },
  });
  // Without counts every theme would be at nothing, and to publish that is the one thing that must not happen.
  if ([values.counts, values.local, values.sample].filter(Boolean).length !== 1) {
    throw new Error('Say one of --counts <file>, --local or --sample.');
  }
  const now = Date.now();
  let [list, counts] = [undefined, undefined];
  if (values.sample) {
    list = JSON.parse(readFileSync(join(HERE, 'site', 'sample.json'), 'utf8'));
    list.themes.sort(byUse);
  } else {
    const found = check();
    if (errorsIn(found) > 0) throw new Error(`Nothing was written, for there is something to change first.\n\n${told(found)}`);
    const { themes } = themesIn();
    if (values.local) {
      const entry = { base: 0, asset: 1, seen: 0, added: dayOf(now), days: [] };
      list = listOf(themes, { themes: Object.fromEntries(themes.map(({ file }) => [file, entry])) }, now);
    } else {
      if (!existsSync(values.counts)) throw new Error(`There is no ${values.counts}: scripts/release.mjs writes it.`);
      counts = JSON.parse(readFileSync(values.counts, 'utf8'));
      const why = whyNot(counts);
      if (why) throw new Error(`${values.counts} isn't what scripts/release.mjs writes: ${why}.`);
      list = listOf(themes, counts, now);
    }
  }
  const out = build(list, { out: values.out, counts, sample: values.sample });
  const total = list.themes.reduce((sum, { downloads }) => sum + downloads, 0);
  console.log(`${many(list.themes.length, 'theme')} with ${many(total, 'download')}, in ${out.split(sep).slice(-1)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
