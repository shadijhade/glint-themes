// Copies the drawings of Glint's patterns, scenes, icon looks and stickers from its source into art/, so that previews show
// what Glint shows.
//
//   node scripts/sync-art.mjs <a checkout of Glint> [--signs <a folder with Lucide's icons as SVG files>]
//
// What is no longer there is removed here too. The signs are Lucide's, and Glint's source doesn't have them: they come with
// the crate gpui-kit-assets, in assets/icons, and are only copied anew when their folder is named.

import { existsSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { SIGNS_FILE } from './art.mjs';
import { readDrawing } from './drawings.mjs';
import { HERE, write } from './files.mjs';
import { isDrawingName, option } from './format.mjs';
import { ICONS } from './pictures.mjs';

const ART = 'crates/glint-kit/src/art';
const SHAPES = ['folder', 'folder-small', 'folder-back', 'folder-front', 'page', 'page-small', 'emblem', 'emblem-small', 'emblem-on', 'emblem-on-small'];

/** What a drawing that is shown on a web page must not have. */
const FOREIGN = /<\s*(script|style|image|foreignObject|iframe|a)\b|\bon[a-z]+\s*=|(href|src)\s*=\s*["'](?!#)|url\(\s*["']?(?!#)/i;

/** The files of the art under `folder`, by their paths in it. */
function filesIn(folder) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && (/^[a-z][a-z0-9-]*\.svg$/.test(entry.name) || entry.name === 'signs.txt'))
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .sort();
}

/** The signs in `folder`, by their names: what is in the file of each that is drawn as all of Lucide's are. */
function signsIn(folder) {
  const signs = {};
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.svg')).sort()) {
    const text = readFileSync(join(folder, file), 'utf8').replace(/\s+/g, ' ');
    const [, inside] = /^<svg [^>]*viewBox="0 0 24 24" fill="none" stroke="(?:currentColor|black)" stroke-width="2"[^>]*>(.*)<\/svg> ?$/.exec(text) ?? [];
    const name = file.slice(0, -4);
    if (!inside || !isDrawingName(name)) continue;
    if (FOREIGN.test(inside)) throw new Error(`${file} has something in it that no sign needs: ${FOREIGN.exec(inside)[0]}`);
    signs[name] = inside.replace(/ ?(\/?>) ?/g, '$1').trim();
  }
  return signs;
}

function main() {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: { signs: { type: 'string' } } });
  const from = positionals[0] && join(positionals[0], ART);
  if (!from || !existsSync(from)) {
    throw new Error(`Name a checkout of Glint: node scripts/sync-art.mjs ../glint. There is no ${from ?? ART}.`);
  }
  const to = join(HERE, 'art');
  const counts = { added: 0, changed: 0, removed: 0 };
  for (const part of ['patterns', 'scenes', 'looks', 'stickers']) {
    const files = filesIn(join(from, part));
    for (const file of files) {
      const target = join(to, part, file);
      // A checkout on Windows can have other ends of lines than these files have everywhere.
      const text = readFileSync(join(from, part, file), 'utf8').replaceAll('\r\n', '\n');
      if (FOREIGN.test(text)) throw new Error(`${part}/${file} has something in it that no drawing needs: ${FOREIGN.exec(text)[0]}`);
      const [problem] = part === 'stickers' ? readDrawing(text).problems : [];
      if (problem) console.log(`${part}/${file} can't be shown in previews: it ${problem}`);
      if (existsSync(target) && readFileSync(target, 'utf8') === text) continue;
      counts[existsSync(target) ? 'changed' : 'added'] += 1;
      write(target, text);
    }
    for (const file of filesIn(join(to, part)).filter((file) => !files.includes(file))) {
      rmSync(join(to, part, file));
      counts.removed += 1;
    }
  }
  if (values.signs) {
    const lines = Object.entries(signsIn(values.signs)).map(([name, inside]) => `${JSON.stringify(name)}: ${JSON.stringify(inside)}`);
    if (lines.length === 0) throw new Error(`There are no signs of Lucide's in ${values.signs}.`);
    write(join(to, SIGNS_FILE), `{\n${lines.join(',\n')}\n}\n`);
    console.log(`${lines.length} signs`);
  }
  console.log(`${counts.added} added, ${counts.changed} changed, ${counts.removed} removed`);

  // What the format has and Glint has no drawing of yet is drawn plainly in the previews.
  const has = (path) => existsSync(join(to, path)) && statSync(join(to, path)).size > 0;
  const drawn = (key) => option.style(key).values.map(({ value }) => value).filter((value) => !['none', 'own', 'glint'].includes(value));
  const signs = has(SIGNS_FILE) ? JSON.parse(readFileSync(join(to, SIGNS_FILE), 'utf8')) : {};
  const missing = [
    ...drawn('pattern').map((name) => `patterns/${name}.svg`),
    ...drawn('scene').map((name) => `scenes/${name}.svg`),
    ...drawn('icons').flatMap((look) => SHAPES.map((shape) => `looks/${look}/${shape}.svg`)),
  ].filter((path) => !has(path));
  missing.push(...ICONS.filter((name) => !signs[name]).map((name) => `the sign ${name}`));
  if (missing.length > 0) console.log(`Not there yet, and drawn plainly until then: ${missing.join(', ')}`);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
