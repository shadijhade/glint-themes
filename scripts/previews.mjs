// Themes as pictures: one as an SVG file, or those a pull request changes as a page to look at.
//
//   node scripts/previews.mjs themes/harbor.json --out harbor.svg [--dark or --light]
//   node scripts/previews.mjs --changed HEAD^1 --out out/previews.html
//
// A theme with mistakes in it is drawn all the same, with what can be read of it. Where no theme is changed, no page is made.

import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { readArt } from './art.mjs';
import { changedSince, check } from './check.mjs';
import { dress, inksOf } from './colors.mjs';
import { filled, readDrawing, shadesOf } from './drawings.mjs';
import { HERE, write } from './files.mjs';
import { asGlintReads, chosen, modesOf } from './format.mjs';
import { signFor } from './pictures.mjs';
import { COVER, poster } from './poster.mjs';
import { preview } from './preview.mjs';
import { look } from './rules.mjs';
import { changesOf } from './words.mjs';

const escaped = (text) => String(text).replace(/[&<>"']/g, (letter) => `&#${letter.codePointAt(0)};`);
// As a picture of its own each keeps its names and its styles to itself, and nothing in it can run.
const picture = (svg, said, wide = 840, high = 525) =>
  `<img width="${wide}" height="${high}" alt="${escaped(said)}" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`;

/**
 * The drawings `theme` has of its own, each by itself and with its name. In a picture of the window most of them are small, or
 * aren't there at all: a folder for music is only seen where there is one. Who takes a theme in has to have seen them all.
 */
function drawingsOf(theme, art) {
  const read = asGlintReads(theme);
  const [dark] = modesOf(read);
  const { sheet, palette } = dress(read, dark);
  const inks = { ...inksOf(sheet, palette, chosen(read, 'tones')), ...shadesOf(sheet.folder) };
  return Object.entries(read.style?.drawings ?? {}).flatMap(([name, svg]) => {
    const { drawing } = readDrawing(svg);
    if (!drawing) return [];
    const whole = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${drawing.box.join(' ')}">${filled(drawing, inks, 'd', { sign: art.signs?.[signFor(name)] })}</svg>`;
    // One for the head is so wide that it would be hardly more than a line in a square.
    const [wide, high] = drawing.box.slice(2);
    const isWide = wide > high * 4;
    const shown = isWide ? picture(whole, name, 840, Math.ceil((840 * high) / wide)) : picture(whole, name, 160, 160);
    return [`<figure${isWide ? ' class="wide"' : ''}>${shown}<figcaption>${escaped(name)}</figcaption></figure>`];
  });
}

function section({ path, values, problems }, art) {
  const name = values.name || path;
  const pictures = modesOf(values).map((dark) => {
    const mode = dark ? 'dark' : 'light';
    return `<figure>${picture(preview(values, { dark, art }), `${name} in the ${mode}`)}<figcaption>In the ${mode}</figcaption></figure>`;
  });
  // As it hangs in the gallery.
  const posters = modesOf(values).map((dark) => picture(poster(values, { dark, art }), `The poster of ${name} in the ${dark ? 'dark' : 'light'}`, ...COVER));
  const said = problems.map(({ level, line, said: what }) => `<li>${level === 'error' ? '<b>To change</b>' : 'Good to know'}, line ${line}: ${escaped(what)}</li>`);
  const drawings = drawingsOf(values, art);
  const changes = changesOf(values).map(({ title, said: what }) => `<div><dt>${escaped(title)}</dt><dd>${escaped(what)}</dd></div>`);
  return `<section>
<h2>${escaped(name)}</h2>
<p>${escaped([values.author && `by ${values.author}`, path].filter(Boolean).join(', '))}</p>
${values.about ? `<p>${escaped(values.about)}</p>\n` : ''}${said.length > 0 ? `<ul>${said.join('')}</ul>\n` : ''}${pictures.join('\n')}
<h3>Its poster in the gallery</h3>
<div class="posters">${posters.join('')}</div>
${drawings.length > 0 ? `<h3>Its drawings</h3>\n<div class="drawings">${drawings.join('')}</div>\n` : ''}<dl>${changes.join('')}</dl>
</section>`;
}

/** A page with the themes in `reports`, as scripts/check.mjs gives them. It stands alone, and asks for nothing. */
export function pageOf(reports, art) {
  const sections = reports.map((report) => section(report, art));
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Previews</title>
<style>
:root { color-scheme: light dark; }
body { max-width: 840px; margin: 2rem auto; padding: 0 1rem; font: 15px/1.5 'Segoe UI', system-ui, sans-serif; overflow-wrap: anywhere; }
h2, h3, p, ul, figure, dl { margin: 0 0 .75rem; }
section + section { margin-top: 4rem; }
ul { padding-left: 1.25rem; }
img { display: block; width: 100%; height: auto; }
.drawings, .posters { display: flex; flex-wrap: wrap; gap: .75rem; margin: 0 0 .75rem; }
.posters img { width: 356px; max-width: 100%; border-radius: 8px; }
.drawings figure { width: 160px; }
.drawings img { box-sizing: border-box; height: 160px; padding: 12px; background: #808080; border-radius: 4px; }
.drawings .wide { width: 100%; }
.drawings .wide img { height: auto; }
figcaption, dt { opacity: .7; }
dl div { display: grid; grid-template-columns: 2fr 3fr; gap: 1rem; }
dd { margin: 0; }
</style>
${sections.join('\n')}
</html>
`;
}

function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { changed: { type: 'string' }, light: { type: 'boolean' }, dark: { type: 'boolean' }, out: { type: 'string' } },
  });
  const art = readArt();
  if (values.changed) {
    const { reports } = check(HERE, { paths: changedSince(HERE, values.changed) });
    if (reports.length > 0) write(values.out ?? 'out/previews.html', pageOf(reports, art));
    console.log(`Drew ${reports.map(({ path }) => path).join(', ') || 'nothing, as no theme is changed'}`);
    return;
  }
  const [path] = positionals;
  if (!path) throw new Error('Say which theme, or --changed and a commit.');
  if (!existsSync(path)) throw new Error(`There is no file ${path}.`);
  const theme = look(readFileSync(path, 'utf8')).values;
  const dark = values.light ? false : values.dark ? true : modesOf(theme)[0];
  write(values.out ?? path.replace(/^.*[\\/]|\.json$/g, '').concat('.svg'), preview(theme, { dark, art }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
