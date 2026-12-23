// The drawings in art/, read from disk for scripts/preview.mjs and for the checks.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { HERE } from './files.mjs';
import { pixelSigns } from './pictures.mjs';

/** Where in art/ the signs are: every one of Lucide's, with what is in its file. */
export const SIGNS_FILE = join('signs', 'signs.json');

/** The SVG files in `folder`, by their names without the ending. */
function drawings(folder) {
  const names = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.svg')).sort() : [];
  return Object.fromEntries(names.map((name) => [name.slice(0, -4), readFileSync(join(folder, name), 'utf8')]));
}

const signsIn = (root) => {
  const file = join(root, 'art', SIGNS_FILE);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
};

/** The names of the signs, and of the drawings to be stuck on a window, that come with Glint. */
export const namesIn = (root = HERE) => ({ signs: Object.keys(signsIn(root)), stickers: Object.keys(drawings(join(root, 'art', 'stickers'))) });

/** All of the art of the repository at `root`: `{ patterns, scenes, looks, stickers, signs }`. */
export function readArt(root = HERE) {
  const at = (...parts) => join(root, 'art', ...parts);
  const looks = existsSync(at('looks')) ? readdirSync(at('looks')).sort() : [];
  const read = looks.map((look) => {
    const signs = at('looks', look, 'signs.txt');
    return [look, { ...drawings(at('looks', look)), ...(existsSync(signs) && { signs: pixelSigns(readFileSync(signs, 'utf8')) }) }];
  });
  return {
    patterns: drawings(at('patterns')),
    scenes: drawings(at('scenes')),
    looks: Object.fromEntries(read.filter(([, files]) => Object.keys(files).length > 0)),
    stickers: drawings(at('stickers')),
    signs: signsIn(root),
  };
}
