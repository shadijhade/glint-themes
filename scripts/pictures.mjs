// The small pictures in a preview: folders, files and places in each of Glint's looks or in a theme's own drawings, and the
// signs on buttons. Glint's own look is drawn here as crates/glint-kit/src/art.rs and art/emblem.rs draw it, the others come
// from the files in art/looks.

import { BLACK, WHITE, fromHsl, hex, readableOn, toHsl, toward } from './colors.mjs';
import { filled, hasOwnColor, shadesOf } from './drawings.mjs';

/** The sign on each kind of file, by its name in Lucide. A folder has none, and neither has a file of no known kind. */
export const SIGNS = {
  image: 'image',
  video: 'play',
  audio: 'music',
  archive: 'package',
  pdf: 'text-align-start',
  document: 'text-align-start',
  text: 'text-align-start',
  sheet: 'sheet',
  code: 'code-xml',
  json: 'braces',
  font: 'type',
  program: 'settings',
};

/** What a theme's own drawing for each kind of file is called, after "file-". */
const DRAWN_AS = {
  image: 'image',
  video: 'video',
  audio: 'audio',
  archive: 'archive',
  pdf: 'text',
  document: 'text',
  text: 'text',
  sheet: 'sheet',
  code: 'code',
  json: 'data',
  font: 'font',
  program: 'app',
};

/** The sign of each place, for the looks that have one frame for all of them. */
export const PLACE_SIGNS = {
  home: 'house',
  recent: 'clock',
  gallery: 'images',
  desktop: 'monitor',
  documents: 'file-text',
  downloads: 'download',
  pictures: 'image',
  music: 'music',
  videos: 'film',
  drive: 'hard-drive',
  bin: 'trash',
  plugins: 'blocks',
  themes: 'palette',
  settings: 'settings',
};

/** The sign that goes into the drawing a theme has called `name`, where it is shown by itself. */
export function signFor(name) {
  const which = name.replace(/^(?:file|place)-/, '');
  const kind = Object.keys(DRAWN_AS).find((one) => DRAWN_AS[one] === which);
  return PLACE_SIGNS[which] ?? SIGNS[kind] ?? SIGNS.image;
}

/** The signs on buttons. */
const BUTTONS =
  'arrow-left arrow-right arrow-up chevron-down chevron-right chevron-up clipboard-paste columns-3 command copy folder-plus hard-drive layout-dashboard ' +
  'layout-grid list monitor pen-line plus rotate-cw scissors search sliders-horizontal trash wrench x zap';

/** Every sign of Lucide's that the window has of itself. */
export const ICONS = [...new Set([...Object.values(SIGNS), ...Object.values(PLACE_SIGNS), ...BUTTONS.split(' ')])].sort();

/** Under this many pixels a picture is drawn from its small file. */
const SMALL = 28;
/** The looks in which a white sign is on the color, which can't be white itself then. */
const SOLID = new Set(['flat', 'glass', 'block', 'pixel']);

const clamp = (value, least, most) => Math.min(most, Math.max(least, value));

/** `[across, content]` of an SVG file: how wide its grid is, and what is in it. */
export function opened(svg) {
  const [, attributes, inside] = /<svg\b([^>]*)>([\s\S]*)<\/svg>/.exec(svg);
  const [, box] = /viewBox="([^"]+)"/.exec(attributes);
  return [Number(box.split(/\s+/)[2]), inside.replace(/<!--[\s\S]*?-->/g, '').trim()];
}

/** `svg` with names of its own for what is referred to in it, so that two pictures on a page don't mix. */
export const renamed = (svg, own) =>
  svg
    .replace(/\bid="([^"]+)"/g, `id="$1${own}"`)
    .replace(/url\(#([^)]+)\)/g, `url(#$1${own})`)
    .replace(/href="#([^"]+)"/g, `href="#$1${own}"`);

/** `color` lighter by `much`, with its hue turned by `turn` degrees. */
function shade(color, much, turn) {
  const [h, s, l] = toHsl(color);
  return hex(fromHsl([h + turn / 360, s, clamp(l + much, 0, 1)]));
}

const gradient = (id, lean, from, to) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${lean}" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;

const sign = (inside, x, y, across, width, opacity = 1) =>
  inside
    ? `<g transform="translate(${x} ${y}) scale(${across / 24})" fill="none" stroke="#fff" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${inside}</g>`
    : '';

// -------------------------------------------------------------------------------------------------------- Glint's own look

const FOLDER_BACK =
  'M4 12.5a4 4 0 0 1 4-4h9.1a4 4 0 0 1 3.1 1.5l2 2.5a2 2 0 0 0 1.6.8H40a4 4 0 0 1 4 4V36a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z';
const PAGE = 'M13 3h15.5a3 3 0 0 1 2.1.9l8.5 8.5a3 3 0 0 1 .9 2.1V40a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Z';
const PAGE_FOLD = 'M29.5 3.3v7.2a4 4 0 0 0 4 4h6.2a3 3 0 0 0-.7-1.1l-8.4-8.4a3 3 0 0 0-1.1-.7Z';

const glintFolder = (color, mark) =>
  `<defs>${gradient('b', 0, shade(color, -0.05, 4), shade(color, -0.13, 8))}${gradient('f', 0.35, shade(color, 0.17, -6), shade(color, 0, 2))}</defs>` +
  `<path d="${FOLDER_BACK}" fill="url(#b)"/><rect x="4" y="17" width="40" height="23.5" rx="4.5" fill="url(#f)"/>` +
  `<path d="M8.5 17.7H39.5" stroke="#fff" stroke-opacity=".55" stroke-width="1.1" stroke-linecap="round"/>${sign(mark, 16.5, 20.5, 15, 2.3, 0.92)}`;

function glintPage(color, inside) {
  const [h, s, l] = toHsl(color);
  const fill = s < 0.18 ? [h, Math.min(s, 0.14), 0.5] : [h, clamp(s, 0.62, 0.92), clamp(l, 0.46, h >= 0.1 && h <= 0.2 ? 0.47 : 0.56)];
  const body = fromHsl(fill);
  return (
    `<defs>${gradient('g', 0.6, shade(body, 0.1, -8), shade(body, -0.05, 8))}</defs><path d="${PAGE}" fill="url(#g)"/>` +
    `<path d="${PAGE_FOLD}" fill="#fff" fill-opacity=".42"/>${sign(inside, 14.5, 19.5, 19, 2.4)}`
  );
}

/** The colors of a place's picture: `[top, bottom, back, rim, detail, cutout, bright, jewel]`. */
function jewels(color, dark, isOn) {
  const [h, s] = toHsl(color);
  const gray = s < 0.18;
  const light = (l) => (h >= 0.11 && h < 0.52 ? (dark ? 0.65 : 0.41) : h >= 0.56 && h < 0.78 ? (dark ? 0.72 : 0.5) : l);
  const jewel = gray
    ? hex(fromHsl([h, Math.min(s, 0.14), dark ? 0.72 : 0.44]))
    : hex(fromHsl([h, dark ? clamp(s, 0.6, 0.86) : clamp(s, 0.62, 0.88), light(dark ? 0.68 : 0.46)]));
  const cutout = dark ? '#17151c' : '#f3f3f6';
  if (isOn) {
    const much = dark ? (gray ? 0.1 : 0.36) : gray ? 0.12 : 0.42;
    const at = (part, l) => hex(fromHsl([h, much * part, l]));
    return dark
      ? [at(1, 0.31), at(0.85, 0.2), at(0.72, 0.15), jewel, at(0.55, 0.74), cutout, '#f8f7fc', jewel]
      : [at(1, 0.91), at(0.88, 0.82), at(0.75, 0.74), jewel, at(0.65, 0.36), cutout, '#18181f', jewel];
  }
  return dark
    ? ['#464351', '#2e2c36', '#24222b', '#686478', '#9692a6', cutout, '#eceaf3', jewel]
    : ['#dbdde8', '#c0c4d4', '#a9aec2', '#777c91', '#52566a', cutout, '#20212b', jewel];
}

const LETTERS = {
  C: 'M4.5 1.2A2.4 2.4 0 0 0 2.5 0C1.1 0 0.2 1.2 0.2 3.1s0.9 3.1 2.3 3.1a2.4 2.4 0 0 0 2-1.2',
  D: 'M0.4 0v6.2h1.8c1.5 0 2.4-1.2 2.4-3.1S3.7 0 2.2 0Z',
};

const EMBLEMS = {
  recent: ({ rim, jewel, bright }) =>
    `<circle cx="12" cy="12" r="8.8" fill="url(#b)" stroke="${rim}" stroke-width="1.25"/><path d="M12 12V4.7A7.3 7.3 0 0 1 18.8 14.8Z" fill="${jewel}" fill-opacity=".26"/>` +
    `<path d="M12 5.4A6.6 6.6 0 0 1 18.1 14.5" stroke="${jewel}" stroke-width="1.7" stroke-linecap="round"/><path d="M12 7.4V12l3.1 1.8" stroke="${bright}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.4" fill="${jewel}"/>`,
  gallery: ({ back, rim, cutout, jewel }) =>
    `<rect x="2.8" y="6.2" width="12.4" height="12.6" rx="2.5" transform="rotate(-7 2.8 6.2)" fill="${back}" stroke="${rim}" stroke-opacity=".8" stroke-width="1.15"/><rect x="7.6" y="4.4" width="13.2" height="14" rx="2.8" fill="${cutout}"/>` +
    `<rect x="7.6" y="4.4" width="13.2" height="14" rx="2.8" fill="url(#b)" stroke="${rim}" stroke-width="1.25"/><path d="M14.2 7.6 17.5 11.4 14.2 15.2 10.9 11.4Z" fill="${jewel}"/>`,
  home: ({ rim, jewel }) =>
    `<path d="M3.4 10.6 12 3.4l8.6 7.2v8.2a2 2 0 0 1-2 2H5.4a2 2 0 0 1-2-2Z" fill="url(#b)" stroke="${rim}" stroke-width="1.25" stroke-linejoin="round"/><path d="M9.5 20.8v-5.6a2.5 2.5 0 0 1 5 0v5.6Z" fill="${jewel}"/>`,
  desktop: ({ rim, jewel }) =>
    `<path d="M9 20h6M12 16.6V20" stroke="${rim}" stroke-width="1.55" stroke-linecap="round"/><rect x="2.4" y="3.8" width="19.2" height="12.8" rx="2.6" fill="url(#b)" stroke="${rim}" stroke-width="1.25"/><rect x="6.4" y="12.6" width="11.2" height="2.1" rx="1.05" fill="${jewel}"/>`,
  documents: ({ rim, jewel, detail }) =>
    `<path d="M5.4 3h8.3L19 8.3v11.1a2 2 0 0 1-2 2H7.4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" fill="url(#b)" stroke="${rim}" stroke-width="1.25" stroke-linejoin="round"/><path d="M13.6 3v4.2a1.2 1.2 0 0 0 1.2 1.2H19Z" fill="${jewel}"/>` +
    `<path d="M8.5 13h7M8.5 16.4h4.5" stroke="${detail}" stroke-width="1.45" stroke-linecap="round"/>`,
  downloads: ({ rim, jewel }) =>
    `<path d="M3.4 14.4v3.4a2.7 2.7 0 0 0 2.7 2.7h11.8a2.7 2.7 0 0 0 2.7-2.7v-3.4h-3v2.5a1 1 0 0 1-1 1H7.4a1 1 0 0 1-1-1v-2.5Z" fill="url(#b)" stroke="${rim}" stroke-width="1.25" stroke-linejoin="round"/>` +
    `<path d="M12 3.6v9.8m0 0-3.8-3.7m3.8 3.7 3.8-3.7" stroke="${jewel}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  pictures: ({ rim, back, detail, jewel }) =>
    `<rect x="2.6" y="4" width="18.8" height="16" rx="2.8" fill="url(#b)" stroke="${rim}" stroke-width="1.25"/><path d="M4 18.6 9.4 12.6l3.4 3.4 2.7-2.7 4.5 5.3Z" fill="${back}" stroke="${detail}" stroke-width="1.05" stroke-linejoin="round"/><circle cx="15.6" cy="8.6" r="2.1" fill="${jewel}"/>`,
  music: ({ detail, jewel }, isOn) =>
    `<path d="M9.6 16.2V6.2a1.2 1.2 0 0 1 .95-1.17l8.2-1.7a1 1 0 0 1 1.25.97V14.4" stroke="${isOn ? jewel : detail}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.6 8.8 20 6.6" stroke="${isOn ? jewel : detail}" stroke-width="1.6"/>` +
    `<ellipse cx="7.4" cy="17.2" rx="3" ry="2.35" fill="${jewel}"/><ellipse cx="17.8" cy="15.2" rx="3" ry="2.35" fill="${jewel}"/>`,
  videos: ({ rim, detail, jewel }) =>
    `<rect x="2.6" y="4" width="18.8" height="16" rx="2.8" fill="url(#b)" stroke="${rim}" stroke-width="1.25"/><path d="M6.2 6.8h1.8M11.1 6.8h1.8M16 6.8h1.8" stroke="${detail}" stroke-width="1.35" stroke-linecap="round"/>` +
    `<path d="M10.1 10.1 15.7 13.1 10.1 16.1Z" fill="${jewel}" stroke="${jewel}" stroke-width=".8" stroke-linejoin="round"/>`,
  drive: ({ back, rim, detail, bright }, isOn, letter) =>
    `<rect x="2.6" y="2.6" width="18.8" height="18.8" rx="3.4" fill="url(#b)"/><path d="M2.6 15h18.8v3a3.4 3.4 0 0 1-3.4 3.4H6a3.4 3.4 0 0 1-3.4-3.4Z" fill="${back}"/><path d="M3.2 15h17.6" stroke="${rim}" stroke-opacity=".7" stroke-width="1.1"/>` +
    `<rect x="2.6" y="2.6" width="18.8" height="18.8" rx="3.4" stroke="${rim}" stroke-width="1.25"/><g transform="translate(5.6 5.4) scale(1.12)" stroke="${bright}" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="${LETTERS[letter] ?? LETTERS.D}"/></g>` +
    `<path d="M14.6 7.4h3.6M14.6 10.2h2.3" stroke="${detail}" stroke-opacity=".65" stroke-width="1.25" stroke-linecap="round"/><path d="M5.6 18.2h6.8" stroke="${detail}" stroke-opacity=".72" stroke-width="1.35" stroke-linecap="round"/><circle cx="17.4" cy="18.2" r="1.45" fill="${bright === '#eceaf3' ? '#9ca3b8' : '#6e7588'}"/>`,
  bin: ({ rim, cutout }) =>
    `<path d="M9 6.6V5a1.4 1.4 0 0 1 1.4-1.4h3.2A1.4 1.4 0 0 1 15 5v1.6" stroke="${rim}" stroke-width="1.45" stroke-linecap="round"/><path d="M5.2 7.6h13.6l-1.3 11.4a2 2 0 0 1-2 1.8H8.5a2 2 0 0 1-2-1.8Z" fill="url(#b)" stroke="${rim}" stroke-width="1.25" stroke-linejoin="round"/>` +
    `<path d="M3.8 7.6h16.4" stroke="${rim}" stroke-width="1.6" stroke-linecap="round"/><path d="M9.8 11.2v6M14.2 11.2v6" stroke="${cutout}" stroke-width="1.55" stroke-linecap="round"/>`,
  plugins: ({ rim, jewel }) =>
    `<rect x="3.2" y="4.2" width="7.2" height="7.2" rx="1.7" fill="url(#b)" stroke="${rim}" stroke-width="1.25"/>` +
    `<rect x="3.2" y="13.2" width="7.2" height="7.2" rx="1.7" fill="url(#b)" stroke="${rim}" stroke-width="1.25"/>` +
    `<rect x="12.2" y="13.2" width="7.2" height="7.2" rx="1.7" fill="url(#b)" stroke="${rim}" stroke-width="1.25"/>` +
    `<rect x="13.6" y="2.8" width="7.2" height="7.2" rx="1.7" fill="${jewel}" stroke="${rim}" stroke-width="1.25"/>`,
  themes: ({ rim, jewel, bright, detail, cutout }) =>
    `<path d="M12 2.9a9.1 9.1 0 0 0-9.1 9.1 9.1 9.1 0 0 0 9.1 9.1c1.1 0 1.9-.8 1.9-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8h2.2a4.2 4.2 0 0 0 4.2-4.2C21.1 6.2 17 2.9 12 2.9Z" fill="url(#b)" stroke="${rim}" stroke-width="1.25" stroke-linejoin="round"/>` +
    `<circle cx="8.1" cy="11.2" r="1.45" fill="${jewel}"/><circle cx="10.9" cy="7.3" r="1.45" fill="${bright}"/><circle cx="15.7" cy="8.1" r="1.45" fill="${detail}"/><circle cx="8.9" cy="16.2" r="1.55" fill="${cutout}" stroke="${rim}" stroke-width="1.1"/>`,
  settings: ({ rim, jewel }) =>
    `<path d="M10.23 4.92 10.57 2.41 13.43 2.41 13.77 4.92A7.3 7.3 0 0 1 15.76 5.74L17.77 4.2 19.8 6.23 18.26 8.24A7.3 7.3 0 0 1 19.08 10.23L21.59 10.57 21.59 13.43 19.08 13.77A7.3 7.3 0 0 1 18.26 15.76L19.8 17.77 17.77 19.8 15.76 18.26` +
    `A7.3 7.3 0 0 1 13.77 19.08L13.43 21.59 10.57 21.59 10.23 19.08A7.3 7.3 0 0 1 8.24 18.26L6.23 19.8 4.2 17.77 5.74 15.76A7.3 7.3 0 0 1 4.92 13.77L2.41 13.43 2.41 10.57 4.92 10.23A7.3 7.3 0 0 1 5.74 8.24L4.2 6.23 6.23 4.2 8.24 5.74Z" fill="url(#b)" stroke="${rim}" stroke-width="1.25" stroke-linejoin="round"/>` +
    `<circle cx="12" cy="12" r="2.9" fill="${jewel}"/>`,
};

function glintEmblem(place, color, dark, isOn, letter) {
  const [top, bottom, back, rim, detail, cutout, bright, jewel] = jewels(color, dark, isOn);
  const drawn = EMBLEMS[place]({ back, rim, detail, cutout, bright, jewel }, isOn, letter);
  return `<defs>${gradient('b', 0, top, bottom)}</defs><g fill="none">${drawn}</g>`;
}

// --------------------------------------------------------------------------------------------------------- The other looks

/** What a look is drawn from while it has no file here: outlines or plain shapes, with the names a file has. */
function plain(look, shape) {
  const isOutline = ['line', 'sketch', 'neon'].includes(look);
  const paint = isOutline
    ? 'fill="@COLOR" fill-opacity=".1" stroke="@COLOR" stroke-linejoin="round" stroke-width="'
    : look === 'block'
      ? 'fill="@COLOR" stroke="@INK" stroke-linejoin="round" stroke-width="'
      : 'fill="@COLOR" stroke-width="';
  const ink = isOutline ? '@COLOR' : '#fff';
  const mark = (x, y, scale, width) =>
    `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="${ink}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">@MARK</g>`;
  if (shape.startsWith('folder')) {
    const front = isOutline ? '' : `<rect x="5" y="17" width="38" height="22.5" rx="4" ${paint}2.5"/><rect x="5" y="17" width="38" height="22.5" rx="4" fill="#fff" fill-opacity=".18"/>`;
    return `<svg viewBox="0 0 48 48"><path d="${FOLDER_BACK}" transform="translate(1.2 1.2) scale(.95)" ${paint}2.8"/>${front}${mark(16.5, 20.5, 0.625, 2.5)}</svg>`;
  }
  if (shape.startsWith('page')) {
    return `<svg viewBox="0 0 48 48"><path d="${PAGE}" transform="translate(1.2 1.2) scale(.95)" ${paint}2.8"/>${mark(14.5, 19.5, 0.79, 2.6)}</svg>`;
  }
  return `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" ${paint}1.4"/>${mark(6, 6, 0.5, 3)}</svg>`;
}

/**
 * Draws the pictures of one preview. `art` has the files of art/ as text: `{ looks, signs }`, where a look also has the
 * `signs` that are drawn in pixels, and `drawings` are the theme's own, read, by their names. `t` are the colors of the part
 * of the window the picture is in, with the `inks` that drawings name.
 */
export class Pictures {
  constructor(look, art, drawings = new Map()) {
    Object.assign(this, { look, art, drawings, files: art.looks?.[look], made: new Map() });
  }

  /** What was drawn, to stand before all of it. */
  get defs() {
    return [...this.made.values()].map(({ drawn }) => drawn).join('');
  }

  /**
   * `drawing`, one that is read, as large as fits into the box. `key` tells it from every other one, in other colors too, and
   * `more` is what else there is to say of how it is filled: the sign on it.
   */
  drawing(key, drawing, inks, [x, y, wide, high], more) {
    if (!this.made.has(key)) {
      const id = `p${this.made.size}`;
      this.made.set(key, { id, drawn: `<symbol id="${id}" viewBox="${drawing.box.join(' ')}">${filled(drawing, inks, `${id}-`, more)}</symbol>` });
    }
    const [at, sides] = [[x, y], [wide, high]].map((pair) => pair.map((side) => Math.round(side * 100) / 100));
    return `<use href="#${this.made.get(key).id}" x="${at[0]}" y="${at[1]}" width="${sides[0]}" height="${sides[1]}"/>`;
  }

  /**
   * The theme's own drawing for the first of `names` it has one for, in `color` and with the sign `mark`. None where it has none.
   * It can be large, so it is there anew only where it is another picture: not every drawing has that color in it, or that sign.
   */
  own(names, x, y, size, color, t, mark) {
    const name = names.find((one) => this.drawings.has(one));
    if (!name) return undefined;
    const drawing = this.drawings.get(name);
    const inks = { ...t.inks, ...shadesOf(color) };
    const sign = mark && this.icon(mark);
    const seen = [hasOwnColor(drawing.inside) && color, drawing.inside.includes('~mark') && mark];
    return this.drawing([name, ...seen, t.chrome, t.background].join(' '), drawing, inks, [x, y, size, size], { sign });
  }

  /** The picture `key` at (x, y), `size` large. The same one twice is drawn once. */
  place(key, make, x, y, size) {
    if (!this.made.has(key)) {
      const id = `p${this.made.size}`;
      const [across, inside] = opened(make());
      this.made.set(key, { id, across, drawn: `<g id="${id}">${renamed(inside, id)}</g>` });
    }
    const { id, across } = this.made.get(key);
    const scale = Math.round((size / across) * 10000) / 10000;
    return `<use href="#${id}" transform="translate(${x} ${y}) scale(${scale})"/>`;
  }

  /** The strokes of a sign. Nothing where there is none of that name. */
  icon(name) {
    return (Object.hasOwn(this.art.signs ?? {}, name) && this.art.signs[name]) || '';
  }

  /** The file `shape` of this look, filled in for `color` on a part of the window with the colors `t`. */
  filled(shape, color, signName, t) {
    const file = this.files?.[shape] ?? plain(this.look, shape);
    const body = SOLID.has(this.look) ? readableOn(color, WHITE, 1.7) : color;
    const mark = !signName ? '' : this.look === 'pixel' && this.files ? (this.files.signs?.[signName] ?? '') : this.icon(signName);
    const names = [
      ['@PALE', toward(body, WHITE, 0.72)],
      ['@LIGHT', toward(body, WHITE, 0.35)],
      ['@COLOR', body],
      ['@DEEP', toward(body, BLACK, 0.22)],
      ['@DARK', toward(body, BLACK, 0.5)],
      ['@INK', t.foreground],
      ['@PAPER', t.background],
    ];
    return names.reduce((svg, [name, of]) => svg.replaceAll(name, hex(of)), file).replaceAll('@MARK', mark);
  }

  /** A folder in `color`. `mark` is the name of the sign that is pressed into it, where it is large enough to be seen. */
  folder(x, y, size, color, t, mark) {
    const shape = size < SMALL ? 'folder-small' : 'folder';
    const seen = size < SMALL ? undefined : mark;
    const own = () => `<svg viewBox="0 0 48 48">${glintFolder(color, seen && this.icon(seen))}</svg>`;
    const make = this.look === 'glint' ? own : () => this.filled(shape, color, seen, t);
    return this.own(['folder'], x, y, size, color, t, seen) ?? this.place(`${shape} ${seen} ${color} ${t.background}`, make, x, y, size);
  }

  /** A file of `kind` in `color`, whose name ends in `ending`. */
  page(x, y, size, kind, color, t, ending) {
    const own = () => `<svg viewBox="0 0 48 48">${glintPage(color, this.icon(SIGNS[kind]))}</svg>`;
    const shape = size < SMALL ? 'page-small' : 'page';
    const make = this.look === 'glint' ? own : () => this.filled(shape, color, SIGNS[kind], t);
    const names = [`ext-${ending}`, `file-${DRAWN_AS[kind]}`, 'file'];
    return this.own(names, x, y, size, color, t, SIGNS[kind]) ?? this.place(`${shape} ${kind} ${color} ${t.background}`, make, x, y, size);
  }

  /** The place `place` in `color`. `isOn`: it is the one that is shown. */
  emblem(x, y, size, place, color, t, { isOn = false, letter } = {}) {
    const own = () => `<svg viewBox="0 0 24 24">${glintEmblem(place, color, t.dark, isOn, letter)}</svg>`;
    const shape = `${isOn ? 'emblem-on' : 'emblem'}${size < SMALL ? '-small' : ''}`;
    const make = this.look === 'glint' ? own : () => this.filled(shape, color, PLACE_SIGNS[place], t);
    const names = [`place-${place}`, 'place'];
    return this.own(names, x, y, size, color, t, PLACE_SIGNS[place]) ?? this.place(`${shape} ${place} ${letter} ${color} ${t.background}`, make, x, y, size);
  }
}

/** The signs that `text` draws in pixels: a line with a name in brackets, and twelve lines under it with a # for each. */
export function pixelSigns(text) {
  const signs = {};
  for (const drawing of text.split('[').slice(1)) {
    const [name, rows] = drawing.split(']');
    const runs = rows
      .trim()
      .split(/\r?\n/)
      .flatMap((row, y) => [...row.trim().matchAll(/#+/g)].map((run) => `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`));
    signs[name.trim()] = `<path d="${runs.join('')}"/>`;
  }
  return signs;
}

/** Glint's mark: the folder with the glint on its corner. */
export const LOGO = `<svg viewBox="0 0 1024 1024"><defs><linearGradient id="k" x1="0" y1="168" x2="0" y2="832" gradientUnits="userSpaceOnUse"><stop stop-color="#f4a62a"/><stop offset="1" stop-color="#e07f06"/></linearGradient><linearGradient id="l" x1="0" y1="344" x2="0" y2="856" gradientUnits="userSpaceOnUse"><stop stop-color="#ffd966"/><stop offset="1" stop-color="#ffb526"/></linearGradient><linearGradient id="s" x1="584" y1="76" x2="944" y2="476" gradientUnits="userSpaceOnUse"><stop stop-color="#ff8fd0"/><stop offset=".55" stop-color="#ec4899"/><stop offset="1" stop-color="#c026d3"/></linearGradient></defs><path d="M176 168H366C398 168 420 180 440 202L486 252H848Q928 252 928 332V776Q928 856 848 856H176Q96 856 96 776V248Q96 168 176 168Z" fill="url(#k)"/><rect x="96" y="344" width="832" height="512" rx="80" fill="url(#l)"/><path d="M764 76C790 215 839 264 976 290C839 316 790 365 764 504C738 365 689 316 552 290C689 264 738 215 764 76Z" fill="url(#s)"/><path d="M586 92C592 124.5 603.5 136 636 142C603.5 148 592 159.5 586 192C580 159.5 568.5 148 536 142C568.5 136 580 124.5 586 92Z" fill="#ff8fd0"/></svg>`;
