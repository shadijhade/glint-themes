// Looks at one theme and says in plain sentences what is wrong with it, where, and what to write instead. It needs nothing
// but the text, so it runs in a browser as it does in Node. scripts/check.mjs runs it over the files.

import { PAPERS, colorsOf, contrast, endsOf, fillText, fromHsl, hex, inMode, middleOf, paletteOf, parse, parseFill, asBefore, readsOn, same, solid, writtenOn } from './colors.mjs';
import { hasOwnColor, readDrawing } from './drawings.mjs';
import { FAR_NUMBER, GIVEN, LABEL, LIMITS, MODE, MUCH, OPS, PRESETS, REGISTERS, ROOT, SPECKS, STICKER, STOP, STYLE, TAKEN, USES, VERSION, WRITTEN } from './format.mjs';
import { asGlintReads, bothOf, bytesOf, chosen, drawingOf, drawnBy, fileName, hasHidden, hasUse, isDevice, isDrawingName, isFileName, isGiven } from './format.mjs';
import { isRegister, isSameName, lengthOf, modesOf, motifOf, motifsOf, numbersOf, oneLine, option, weightOf } from './format.mjs';
import { placeOf, plain, quoted, read } from './json.mjs';

/** What people write for an option that is called something else here: one for each place that has such an option. */
const ALSO = {
  title: ['name'],
  by: ['author'],
  creator: ['author'],
  madeby: ['author'],
  description: ['about'],
  keywords: ['tags'],
  theme: ['mode'],
  colorscheme: ['mode'],
  fontfamily: ['font'],
  titlefont: ['headFont'],
  monofont: ['codeFont'],
  fontweight: ['textWeight'],
  titleweight: ['headWeight'],
  background: ['sheet'],
  paper: ['sheet'],
  titlebar: ['title'],
  chrome: ['window'],
  menu: ['panel'],
  foreground: ['text'],
  muted: ['quiet'],
  secondary: ['quiet'],
  primary: ['accent'],
  selected: ['selection', 'marks'],
  cyan: ['teal'],
  violet: ['purple'],
  border: ['line', 'lines'],
  borders: ['line', 'lines'],
  lines: ['line'],
  drives: ['driveBar'],
  drivebarcolor: ['driveBar'],
  progressbar: ['driveBar'],
  previewpane: ['preview'],
  glow: ['glowStrength'],
  glowcolor: ['glow'],
  glowthrough: ['seeThrough'],
  windowopacity: ['desktop'],
  mica: ['desktop'],
  radius: ['corners'],
  rounding: ['corners'],
  spacing: ['density'],
  texture: ['pattern'],
  backdropimage: ['scene'],
  picture: ['scene', 'draw'],
  particles: ['weather'],
  overlay: ['film'],
  shadows: ['depth'],
  acrylic: ['glass'],
  frosted: ['glass'],
  blur: ['glass', 'glassKind'],
  grid: ['tiles'],
  animations: ['motion'],
  iconset: ['icons'],
  iconcolors: ['tones'],
  toolbar: ['bar'],
  header: ['head'],
  addressbar: ['address'],
  logo: ['emblem'],
  foldericon: ['folderSign'],
  decorations: ['stickers'],
  svg: ['drawings'],
  images: ['drawings'],
  icon: ['draw'],
  image: ['draw'],
  position: ['at'],
  anchor: ['at'],
  layer: ['on'],
  height: ['size'],
  rotate: ['turn'],
  rotation: ['turn'],
  mirror: ['flip'],
  mirrored: ['flip'],
  opacity: ['strength'],
  fill: ['color'],
  animation: ['moves'],
  animate: ['moves'],
  movement: ['moves'],
  minwidth: ['room'],
  numbersfont: ['numberFont'],
  tabularfont: ['numberFont'],
  shader: ['backdropFx'],
  background3d: ['backdropFx'],
  aurora: ['backdropFx'],
  postprocessing: ['postFx'],
  effects: ['postFx'],
  particlesystem: ['emitters'],
  specks: ['emitters'],
  cornerstyle: ['cornerShape'],
  borderstyle: ['lineStyle'],
  borderwidth: ['lineWidth'],
  gap: ['cardGap'],
  gaps: ['cardGap'],
  indentguides: ['treeGuides'],
  breadcrumbs: ['crumbStyle'],
  letterspacing: ['headTracking'],
  daynight: ['cycle'],
  timeofday: ['cycle'],
  places: ['moods'],
  syntaxcolors: ['syntax'],
  heatmap: ['treemap'],
  spritesheet: ['frames'],
  framerate: ['fps'],
};

/** The names of colors people write, as `#rrggbb`. */
const NAMED = {
  black: '#000000',
  white: '#ffffff',
  gray: '#808080',
  grey: '#808080',
  silver: '#c0c0c0',
  red: '#ff0000',
  crimson: '#dc143c',
  orange: '#ffa500',
  gold: '#ffd700',
  yellow: '#ffff00',
  green: '#008000',
  lime: '#00ff00',
  teal: '#008080',
  cyan: '#00ffff',
  blue: '#0000ff',
  navy: '#000080',
  purple: '#800080',
  violet: '#ee82ee',
  magenta: '#ff00ff',
  pink: '#ffc0cb',
  brown: '#a52a2a',
  beige: '#f5f5dc',
};

/** The most problems to name. Whoever has mended these has another look. */
const MOST = 50;

const ADDRESS = /\b(?:[a-z][a-z0-9+.-]*:\/\/|www\.|mailto:)\S+/iu;
/** What an address without anything before it ends in. */
const ENDINGS = 'com|net|org|io|dev|app|gg|ly|be|me|co|xyz|site|online|shop|store|link|info|biz|tv|to|sh|ai|us|uk|de|fr|es|it|nl|ru|cn|jp|br|in|eu';
// In small letters or in capitals: "the sea.It is calm" only wants a space.
const BARE = new RegExp(`\\b[\\p{L}\\p{N}-]+(?:\\.[\\p{L}\\p{N}-]+)*\\.(?:${ENDINGS}|${ENDINGS.toUpperCase()})(?:/\\S*)?(?![\\p{L}\\p{N}])`, 'u');

/** The first link in `text`, as far as any text in a theme goes. None where there is none. */
function linkIn(text) {
  const start = text.slice(0, 1000);
  return (ADDRESS.exec(start) ?? BARE.exec(start))?.[0];
}

const bare = (word) => word.toLowerCase().replace(/[\s_'\u2019-]+/g, '');

/** How many letters have to be put in, left out, changed or swapped to make `a` of `b`. */
export function distance(a, b) {
  let [before, last] = [[], Array.from({ length: b.length + 1 }, (_, at) => at)];
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const other = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + other);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    [before, last] = [last, row];
  }
  return last[b.length];
}

/** Of `names`, pairs of a spelling and what it stands for, what `word` was most likely meant to be. None where none is near. */
export function nearest(word, names) {
  const typed = bare(word);
  if (typed === '' || typed.length > 40) return undefined;
  let [best, off] = [undefined, Math.max(1, Math.floor(typed.length / 3)) + 1];
  for (const [spelling, means] of names) {
    const much = distance(typed, bare(spelling));
    if (much < off) [best, off] = [means, much];
  }
  return best;
}

/** `"a"`, `"a" or "b"`, `"a", "b" or "c"`. */
function either(words) {
  const said = words.map((word) => `"${word}"`);
  return said.length < 2 ? said.join('') : `${said.slice(0, -1).join(', ')} or ${said.at(-1)}`;
}

/** The color a person meant by `text`, which isn't written as Glint reads one. */
function meant(text) {
  const typed = text.trim().toLowerCase();
  if (Object.hasOwn(NAMED, typed)) return parse(NAMED[typed]);
  const inBrackets = /^(rgb|hsl)a?\(([^)]*)\)$/.exec(typed);
  if (inBrackets) {
    const parts = inBrackets[2].split(/[\s,/]+/).filter(Boolean);
    const numbers = parts.map((part) => Number.parseFloat(part));
    if (numbers.length < 3 || numbers.slice(0, 3).some((number) => !Number.isFinite(number))) return undefined;
    const [a, b, c] = numbers;
    if (inBrackets[1] === 'hsl') return fromHsl([a / 360, Math.min(b, 100) / 100, Math.min(c, 100) / 100]);
    return [a, b, c].map((part, at) => Math.min(255, Math.max(0, Math.round(parts[at].endsWith('%') ? part * 2.55 : part))));
  }
  const digits = typed.replace(/^(#|0x)/, '');
  // Digits for how see-through it is, which a theme's colors aren't.
  if (/^[0-9a-f]{8}$/.test(digits)) return parse(digits.slice(0, 6));
  if (/^[0-9a-f]{4}$/.test(digits)) return parse(digits.slice(0, 3));
  return parse(digits);
}

/** The way a gradient goes that says which side it goes to, as style sheets do. */
const WAYS = { top: 0, right: 90, bottom: 180, left: 270 };

/** The color, or the one that goes to another, that a person meant by `text`. */
function meantFill(text) {
  const [, gradient] = /^[a-z-]*gradient\((.*)\)$/i.exec(text.trim()) ?? [];
  const said = gradient ?? text;
  const [, side] = /^\s*to (top|right|bottom|left)\b/i.exec(said) ?? [];
  const [, turn] = /(\d{1,4})\s*(?:deg|\u00b0)/i.exec(said) ?? /\bat\s+(\d{1,4})/i.exec(said) ?? [];
  const parts = said.split(/\s*(?:,(?![^(]*\))|;|->|\u2192|\bto\b|\bat\b)\s*/i);
  const colors = parts.map((part) => meant(part.replace(/\s+\d+%$/, ''))).filter(Boolean);
  if (colors.length === 0) return undefined;
  const angle = side ? WAYS[side.toLowerCase()] : Number(turn ?? 180) % 360;
  return { ...solid(colors[0]), ...(colors.length > 1 && { second: colors.at(-1), angle }) };
}

/** `text` as the name of a drawing or a sign: "Crescent Moon" is crescent-moon. Nothing where no letter is left. */
const asName = (text) =>
  text
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^[^a-z]+|-+$/g, '')
    .slice(0, LIMITS.drawingName);

const COLOR = new RegExp(`^${WRITTEN.color}$`);
const TWO = new RegExp(`^(?:${WRITTEN.two})$`);
const FILL = new RegExp(`^(?:${WRITTEN.color}|${WRITTEN.two})$`);
const BLEND = new RegExp(`^(?:${WRITTEN.blend})$`);
/** A blend to show somebody how one is written. */
const SOME_BLEND = 'oklch(#1b1030, #7a2060 45%, #ff4d8d) at 135';

const isColor = (is) => ['color', 'fill', 'blend'].includes(is?.type);
/** Whether `node` is a color, however it is written. */
const isOne = ({ type, value }) => type === 'text' && /^(#|rgb|hsl|[a-z-]*gradient\()/i.test(value.trim()) && meantFill(value) !== undefined;

/** Where an option belongs that stands somewhere else. */
const HOMES = [
  ['root', 'to the top of the file, beside "glint"'],
  ['style', 'into "style"'],
  ['color', 'into "dark" or "light", which hold the colors'],
];
const PLACES = { root: ROOT, style: STYLE, color: MODE, sticker: STICKER };
const ALLOWED = { root: ['glint', 'version', '$schema'], style: [], color: [], sticker: [] };

/** The spellings an option of `place` can have: its key, its name in Settings and what else people call it. */
const spellings = Object.fromEntries(
  Object.entries(PLACES).map(([place, options]) => {
    const keys = new Set(options.map(({ key }) => key));
    const others = Object.entries(ALSO).flatMap(([word, meaning]) => meaning.filter((key) => keys.has(key)).map((key) => [word, key]));
    return [place, [...options.flatMap(({ key, title }) => [[key, key], [title, key]]), ...others]];
  }),
);

/** Options that stand together in { and }, by their names and by what else they can be spelled as. */
const groups = new Map();
function groupOf(options) {
  if (!groups.has(options)) groups.set(options, { all: new Map(options.map((is) => [is.key, is])), spellings: options.flatMap(({ key, title }) => [[key, key], [title, key]]) });
  return groups.get(options);
}

/** Whether one of `entries`, which stand in `place`, is the option `key`, or was meant to be. */
const isAmong = (entries, key, place) => entries.some((entry) => entry.key === key || nearest(entry.key, spellings[place]) === key);

/** The option of `place` that `key` names, or is another word for, where `node` can be what it holds. */
function meantIn(place, key, node) {
  const others = Object.hasOwn(ALSO, bare(key)) ? ALSO[bare(key)] : [];
  const also = others.find((other) => option[place](other));
  const is = option[place](key) ?? option[place](also);
  return is && isColor(is) === isOne(node) ? is : undefined;
}

/** What the drawings that are behind something are called, and what has to be chosen for each to be seen: the option, and its value. */
const BEHIND = { scene: ['scene', 'own'], pattern: ['pattern', 'own'], head: ['headCover', 'scene'] };
/** Which of those `name` is, and the mode it is for where it is for one. None where it is another drawing. */
const placeIn = (name) => /^(scene|pattern|head)(?:-(dark|light))?$/.exec(name)?.slice(1);

class Look {
  constructor(file, others, signs, stickers) {
    const names = (known) => known && new Map([...known].map((name) => [name, name]));
    Object.assign(this, { file, others, signs: names(signs), art: names(stickers), found: [] });
    /** The names of the theme's own drawings, and where each stands. */
    this.drawn = new Map();
    /** The modes it is made for. */
    this.modes = ['dark', 'light'];
  }

  say(level, at, said) {
    this.found.push({ level, at, said });
  }

  wrong(node, said) {
    this.say('error', node.at, said);
  }

  note(node, said) {
    this.say('warning', node.at, said);
  }

  /** `node` as an object. Says so where it is something else. */
  entries(node, key, what) {
    if (node.type === 'object') return node.entries;
    this.wrong(node, `${quoted(key)} holds ${what}: write { and } round them.`);
    return [];
  }

  /** Whether `key` is an option of `place`. Says what to do with it where it isn't. */
  isKnown({ key, at, node }, place) {
    if (option[place](key) || ALLOWED[place].includes(key)) return true;
    const near = nearest(key, spellings[place]);
    const isHere = meantIn(place, key, node) !== undefined;
    const homes = HOMES.map(([other, where]) => [other !== place && meantIn(other, key, node), where]);
    // What a mode can have of its own belongs into "style" first.
    const [is, where] = homes.find(([found]) => found && !found.isApart) ?? [];
    if (is && !isHere) {
      const from = { root: 'at the top of the file', style: 'in "style"', color: 'among the colors', sticker: 'in a sticker' }[place];
      const called = is.key === key ? '' : `, and call it "${is.key}"`;
      this.wrong({ at }, `${quoted(key)} stands ${from}: move it ${where}${called}.`);
    } else if (near) {
      this.wrong({ at }, `There is no option ${quoted(key)}: write "${near}" instead.`);
    } else {
      this.wrong({ at }, `There is no option ${quoted(key)}: take it out. If a newer Glint has it, say so in the pull request.`);
    }
    return false;
  }

  /** Looks at an option of `place`, whose names another place can have for something else. */
  one({ key, node }, is, place) {
    const value = quoted(node.value ?? '');
    if (place === 'style' && is.type === 'choice' && isOne(node) && isColor(option.color(key))) {
      this.wrong(node, `${value} is a color: move "${key}" into "dark" or "light", which hold the colors.`);
    } else if (place === 'color' && isColor(is) && option.style(key)?.values?.some((one) => one.value === node.value)) {
      this.wrong(node, `${value} is no color: move "${key}" out of the colors, into "style".`);
    } else this[is.type]?.(key, node, is);
  }

  text(key, node, { longest }) {
    if (node.type !== 'text') {
      const said = ['number', 'switch'].includes(node.type) ? `: write ${quoted(node.value)} instead of ${node.value}` : '';
      this.wrong(node, `"${key}" is a text in double quotes${said}.`);
      return;
    }
    // Of an empty name there is something else to say, once.
    if (key !== 'name' || oneLine(node.value) !== '') this.words(`"${key}"`, node, longest);
  }

  /** What any text in a theme has to be like. `name` is what the sentences call it. */
  words(name, node, longest) {
    const { value } = node;
    const link = linkIn(value);
    const long = lengthOf(value);
    if (hasHidden(value)) {
      this.wrong(node, `${name} has characters in it that can't be seen: type it again without them.`);
    } else if (value !== oneLine(value)) {
      this.wrong(node, `${name} has a space too many: write ${quoted(oneLine(value), 60)}.`);
    }
    if (link) this.wrong(node, `${name} has a link in it, ${quoted(link)}: take it out, as themes carry no links.`);
    if (long > longest) {
      const by = long - longest;
      this.wrong(node, `${name} has ${long} characters and can have ${longest}: make it ${by} shorter.`);
    }
  }

  tags(_, node) {
    if (node.type !== 'list') {
      const words = String(node.value ?? 'night').split(/[,;\s]+/).filter(Boolean).slice(0, LIMITS.tags);
      const list = words.map((word) => quoted(word.toLowerCase())).join(', ');
      this.wrong(node, `"tags" is a list of texts: write [${list}].`);
      return;
    }
    const seen = new Set();
    for (const tag of node.items) {
      if (tag.type !== 'text') {
        this.wrong(tag, 'Each tag is a text in double quotes, such as "night".');
        continue;
      }
      const cleaned = (word) => oneLine(word).toLowerCase().replace(/[^\p{L}\p{M}\p{N} -]+/gu, '').trim();
      const clean = cleaned(tag.value);
      const parts = tag.value.split(/[,;/]+/).map(cleaned).filter(Boolean);
      const long = lengthOf(tag.value);
      if (tag.value.trim() === '') this.wrong(tag, 'There is an empty tag: take it out.');
      else if (seen.has(clean)) this.wrong(tag, `The tag ${quoted(tag.value)} is there twice: keep one of them.`);
      else if (linkIn(tag.value)) this.wrong(tag, `The tag ${quoted(tag.value)} is a link: take it out, as themes carry no links.`);
      else if (parts.length > 1) {
        this.wrong(tag, `${quoted(tag.value)} is more than one tag: write ${parts.map((part) => quoted(part)).join(', ')} instead.`);
      } else if (long > LIMITS.tag) {
        this.wrong(tag, `The tag ${quoted(tag.value)} has ${long} characters and can have ${LIMITS.tag}: use a shorter word.`);
      } else if (clean !== tag.value) {
        const instead = clean === '' ? 'use a word' : `write ${quoted(clean)}`;
        this.wrong(tag, `A tag is in small letters, with nothing but letters, digits, spaces and "-": ${instead} instead of ${quoted(tag.value)}.`);
      }
      seen.add(clean);
    }
    if (node.items.length > LIMITS.tags) {
      this.wrong(node, `There are ${node.items.length} tags and there can be ${LIMITS.tags}: keep those that say most.`);
    }
  }

  choice(key, node, is) {
    this.oneOf(`of "${key}"`, node, is);
  }

  /** Whether `node` is one of the values `is` has. */
  oneOf(whose, node, { values }) {
    const known = values.map(({ value }) => value);
    if (node.type !== 'text') {
      this.wrong(node, `The value ${whose} is a word in double quotes: write ${either(known)}.`);
      return undefined;
    }
    if (known.includes(node.value)) return node.value;
    const near = nearest(node.value, values.flatMap(({ value, name }) => [[value, value], [name, value]]));
    this.wrong(node, `${quoted(node.value)} is no value ${whose}: write ${near ? `"${near}" instead` : either(known)}.`);
    return undefined;
  }

  list(key, node, is) {
    if (node.type !== 'list') {
      const known = is.values.some(({ value }) => value === node.value) ? node.value : is.values[0].value;
      this.wrong(node, `"${key}" is a list: write ["${known}"], for example.`);
      return;
    }
    const seen = new Set();
    for (const item of node.items) {
      const value = this.oneOf(`of "${key}"`, item, is);
      if (value && seen.has(value)) this.wrong(item, `"${value}" is there twice: keep one of them.`);
      seen.add(value);
    }
  }

  percent(key, node) {
    this.number(key, node, { least: 0, most: 100, usual: 50 });
  }

  number(key, node, { least, most, usual = Math.max(least, 0), goesRound, what }) {
    const called = what ? `In "${key}", ${what}` : `"${key}"`;
    const said = node.type === 'text' ? node.value : String(node.value ?? '');
    const number = Number.parseFloat(said.replace(',', '.'));
    if (node.type === 'number' && Number.isInteger(number) && number >= least && number <= most) return;
    const range = `a whole number from ${least} to ${most}`;
    if (!Number.isFinite(number)) {
      this.wrong(node, `${called} is ${range}: write ${usual}, for example.`);
      return;
    }
    // A share of one, as other programs write it.
    const isShare = most === 100 && number > 0 && number < 1;
    const whole = Math.round(isShare ? number * 100 : number);
    const instead = goesRound ? whole % 360 : Math.min(most, Math.max(least, whole));
    const written = node.type === 'text' ? quoted(said) : said;
    const quotes = node.type === 'text' ? ' without quotes' : '';
    this.wrong(node, `${called} is ${range}${quotes}: write ${instead} instead of ${written}.`);
  }

  switch(key, node) {
    if (node.type === 'switch') return;
    const said = String(node.value ?? '').toLowerCase();
    const means = ['true', 'yes', 'on', '1'].includes(said) ? true : ['false', 'no', 'off', '0'].includes(said) ? false : undefined;
    const instead = means === undefined ? 'write one of them, without quotes' : `write ${means}, without quotes`;
    this.wrong(node, `"${key}" is true or false: ${instead}.`);
  }

  color(key, node) {
    const { value } = node;
    if (typeof value === 'string' && COLOR.test(value)) return;
    const color = typeof value === 'string' ? meant(value) : undefined;
    const fill = typeof value === 'string' && !color ? meantFill(value) : undefined;
    if (color) {
      this.wrong(node, `"${key}" is a color as "#rrggbb": write "${hex(color)}" instead of ${quoted(value)}.`);
    } else if (fill?.second && PAPERS.includes(key)) {
      this.wrong(node, `"${key}" is one color, for a Glint from before 1.3: write "${hex(middleOf(fill))}" here, and "${key}Fill": "${fillText(fill)}" beside it.`);
    } else if (fill?.second) {
      this.wrong(node, `"${key}" is one color, which can't go to another: write "${hex(middleOf(fill))}", which is between the two.`);
    } else {
      this.wrong(node, `"${key}" is a color as "#rrggbb", a # and six of 0 to 9 and a to f: write "#4cc2a0", for example.`);
    }
  }

  /** A color, or one that goes to another. */
  fill(key, node) {
    const { value } = node;
    if (typeof value === 'string' && FILL.test(value)) return;
    const fill = typeof value === 'string' ? (parseFill(value) ?? meantFill(value)) : undefined;
    if (!fill?.second) this.color(key, node);
    else if (fill.spread) this.wrong(node, `"${key}" goes from one color to another, for a Glint from before 1.3: write "${fillText(asBefore(fill))}" here, and "${key}Fill": "${fillText(fill)}" beside it.`);
    else this.wrong(node, `"${key}" goes from one color to another: write "${fillText(fill)}" instead of ${quoted(value)}.`);
  }

  /** What a color is where it is a blend of more colors, or one that goes another way than along a line. */
  blend(key, node, { of, canBeTwo }) {
    const { value } = node;
    if (typeof value === 'string' && (BLEND.test(value) || (canBeTwo && TWO.test(value)))) return;
    const fill = typeof value === 'string' ? (parseFill(value) ?? meantFill(value)) : undefined;
    if (fill && (fill.spread || (canBeTwo && fill.second))) this.wrong(node, `"${key}" is a blend: write "${fillText(fill)}" instead of ${quoted(value)}.`);
    else if (fill) this.wrong(node, `"${key}" is for a blend of more colors: write "${of}": "${fillText(fill)}", and take "${key}" out.`);
    else this.wrong(node, `"${key}" is a blend: write "${SOME_BLEND}", for example.`);
  }

  /** A color, one that goes to another, or a blend. */
  anyFill(key, node) {
    const { value } = node;
    if (typeof value === 'string' && BLEND.test(value)) return;
    const fill = typeof value === 'string' ? parseFill(value) : undefined;
    if (fill?.spread) this.wrong(node, `"${key}" is a blend: write "${fillText(fill)}" instead of ${quoted(value)}.`);
    else this.fill(key, node);
  }

  /** Options that stand together in { and }. One that can be `true` has what it comes with then. */
  group(key, node, { name, options, canBeTrue }) {
    if (canBeTrue && node.value === true) return;
    if (canBeTrue && node.type !== 'object') {
      this.wrong(node, `"${key}" is true, or says more of ${name}: write true, without quotes, or { "${options[0].key}": ${JSON.stringify(options[0].usual)} }, for example.`);
      return;
    }
    for (const entry of this.entries(node, key, name)) this.oneOfGroup(entry, options, key);
  }

  /** Looks at one of the `options` that stand together, which are `whose`. */
  oneOfGroup({ key, at, node }, options, whose) {
    const { all, spellings: spelled } = groupOf(options);
    const is = all.get(key);
    const near = is ? undefined : nearest(key, spelled);
    if (is) this[is.type](key, node, is);
    else if (near) this.wrong({ at }, `There is no option ${quoted(key)} in "${whose}": write "${near}" instead.`);
    else this.wrong({ at }, `There is no option ${quoted(key)} in "${whose}": take it out. If a newer Glint has it, say so in the pull request.`);
  }

  /** A list of options that stand together, each of which needs one of them. */
  records(key, node, { name, options, needs, most }) {
    const such = { draw: '"draw": "disk"', hour: '"hour": 6' }[needs];
    const example = `{ ${such} }`;
    if (node.type !== 'list') {
      this.wrong(node, `"${key}" is a list: write [${example}], for example.`);
      return;
    }
    for (const item of node.items) {
      if (item.type !== 'object') {
        this.wrong(item, `Each in "${key}" is ${name} in { and }: write ${example}, for example.`);
        continue;
      }
      for (const entry of item.entries) this.oneOfGroup(entry, options, key);
      const { spellings: spelled } = groupOf(options);
      const hasIt = item.entries.some((entry) => entry.key === needs || nearest(entry.key, spelled) === needs);
      if (!hasIt) this.wrong(item, `This one in "${key}" has no "${needs}": add it, such as ${such}.`);
    }
    if (node.items.length > most) this.wrong(node, `There are ${node.items.length} in "${key}" and there can be ${most}: keep those that matter.`);
  }

  /** Two whole numbers. */
  pair(key, node, { usual, ends }) {
    const example = `[${usual.join(', ')}]`;
    if (node.type !== 'list' || node.items.length !== 2) {
      this.wrong(node, `"${key}" is two numbers, ${ends[0][0]} and ${ends[1][0]}: write ${example}, for example.`);
      return;
    }
    for (const [at, item] of node.items.entries()) {
      const [what, least, most] = ends[at];
      this.number(key, item, { least, most, usual: usual[at], what });
    }
  }

  /** What specks are: one of a few shapes, or anything that a sticker can show. */
  mote(key, node) {
    if (SPECKS.some(({ value }) => value === node.value)) return;
    const near = node.type === 'text' && nearest(node.value, SPECKS.flatMap(({ value, name }) => [[value, value], [name, value]]));
    const canBeSign = motifOf(node.value)?.kind === 'sign' && !(this.signs && !this.signs.has(node.value.trim()));
    if (near && !canBeSign) this.wrong(node, `${quoted(node.value)} is no value of "${key}": write "${near}" instead.`);
    else this.motif(key, node);
  }

  motifs(key, node, { most }) {
    if (node.type !== 'list') {
      this.wrong(node, `"${key}" is a list: write ["cat", "own:moon"], for example.`);
      return;
    }
    for (const item of node.items) this.motif(key, item);
    if (node.items.length > most) this.wrong(node, `There are ${node.items.length} in "${key}" and there can be ${most}: keep those that matter.`);
  }

  inks(key, node, is) {
    if (node.type !== 'list') {
      this.wrong(node, `"${key}" is a list: write ["accent", "#ffffff"], for example.`);
      return;
    }
    for (const item of node.items) this.ink(key, item, is);
    if (node.items.length > LIMITS.inks) this.wrong(node, `There are ${node.items.length} in "${key}" and there can be ${LIMITS.inks}: keep those that matter.`);
  }

  /** One of the theme's own drawings, by its name. */
  ownDrawing(key, node) {
    const { kind } = motifOf(drawnBy(node.value)) ?? {};
    if (kind === 'own' && node.value.trim().startsWith('own:')) this.motif(key, node);
    else if (kind === 'own') this.wrong(node, `"${key}" is one of the theme's own drawings: write "own:${node.value.trim()}".`);
    else this.wrong(node, `"${key}" is one of the theme's own drawings by its name: write "own:moon", for example.`);
  }

  preset(key, node) {
    if (node.value !== 'custom') this.oneOf(`of "${key}"`, node, { values: PRESETS });
  }

  /** A picture behind the window: one by its name, or with what else is said of it. */
  backdrop(key, node, { options }) {
    if (node.type !== 'object') {
      if (node.value === 'custom') this.wrong(node, `"${key}" of your own needs its steps: write { "kind": "custom", "ops": [["set", "r0", "@accent"]] }, for example.`);
      else this.preset(key, node);
      return;
    }
    for (const entry of node.entries) this.oneOfGroup(entry, options, key);
    const has = (name) => node.entries.find((entry) => entry.key === name)?.node;
    const [kind, ops] = [has('kind'), has('ops')];
    if (!kind) this.wrong(node, `"${key}" doesn't say which picture it is: add "kind", such as "kind": "aurora".`);
    else if (kind.value === 'custom' && !ops) this.wrong(node, `"${key}" of your own needs its steps: add "ops", such as "ops": [["set", "r0", "@accent"]].`);
    else if (kind.value !== 'custom' && ops) this.wrong(ops, '"ops" is for a picture whose "kind" is "custom": take it out, or write "kind": "custom".');
  }

  /** The steps that a picture is worked out in: what each does, where it puts that, and what it takes. */
  ops(key, node) {
    const example = '["set", "r0", "@accent"]';
    if (node.type !== 'list' || node.items.length === 0) {
      this.wrong(node, `"${key}" is a list of steps: write [${example}], for example.`);
      return;
    }
    if (node.items.length > LIMITS.ops) this.wrong(node, `There are ${node.items.length} steps and there can be ${LIMITS.ops}: do more with fewer.`);
    const before = this.found.length;
    for (const step of node.items) {
      if (step.type !== 'list' || step.items.length < 2) {
        this.wrong(step, `A step is a list: what it does, the register it is put in, and what it takes. Write ${example}, for example.`);
        continue;
      }
      const [does, out, ...given] = step.items;
      const takes = Object.hasOwn(OPS, does.value) ? OPS[does.value] : undefined;
      if (takes === undefined) {
        const near = nearest(String(does.value ?? ''), Object.keys(OPS).map((name) => [name, name]));
        this.wrong(does, `There is no step called ${quoted(String(does.value ?? ''))}: ${near ? `write "${near}" instead` : `the steps are ${either(Object.keys(OPS))}`}.`);
        continue;
      }
      if (!isRegister(out.value)) this.wrong(out, `A step is put in a register: write one from "r0" to "r${REGISTERS - 1}" here.`);
      if (given.length !== takes) this.wrong(step, `"${does.value}" takes ${takes === 1 ? 'one value' : `${takes} values`} after its register, and has ${given.length} here.`);
      for (const value of given) {
        if (!isGiven(plain(value))) this.wrong(value, `A value of a step is a register, a color, a number up to ${FAR_NUMBER}, up to four of those in [ and ], or one of ${either(GIVEN)}.`);
      }
    }
    if (this.found.length === before && numbersOf(plain(node)) > LIMITS.opNumbers) {
      this.wrong(node, `There are ${numbersOf(plain(node))} different numbers and colors in the steps and there can be ${LIMITS.opNumbers}: use some of them again.`);
    }
  }

  hour(key, node) {
    const said = node.type === 'text' ? node.value : String(node.value ?? '');
    const number = Number(said);
    if (node.type === 'number' && number >= 0 && number < 24) return;
    const [, hours, minutes] = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(said) ?? [];
    const meant = hours ? Math.round((Number(hours) + Number(minutes) / 60) * 100) / 100 : number;
    const instead = Number.isFinite(meant) && said.trim() !== '' ? ((meant % 24) + 24) % 24 : 6.5;
    const isText = node.type === 'text';
    const range = `hours after midnight, from 0 to less than 24${isText ? ', without quotes' : ''}`;
    this.wrong(node, `"${key}" is ${range}: write ${instead}${instead === 6.5 ? ', which is half past six,' : ''} instead of ${isText ? quoted(said) : said || 'this'}.`);
  }

  /** The colors of one time of day. */
  colors(key, node) {
    for (const entry of this.entries(node, key, 'the colors')) {
      const is = option.color(entry.key);
      if (is?.isApart) this.wrong({ at: entry.at }, `"${entry.key}" is the same at every time of day: move it out of "cycle", into "${key}" of the style.`);
      else if (this.isKnown(entry, 'color')) this.one(entry, is, 'color');
    }
  }

  /** The times of day. */
  cycle(key, node) {
    const stops = node.entries?.find((entry) => entry.key === 'stops')?.node;
    if (!stops) {
      this.wrong(node, `"${key}" holds the times of day in a list: write { "stops": [{ "hour": 6 }, { "hour": 20 }] }, for example.`);
      return;
    }
    for (const entry of node.entries) if (entry.key !== 'stops') this.wrong({ at: entry.at }, `There is no option ${quoted(entry.key)} in "${key}": it only has "stops".`);
    this.records('stops', stops, { name: 'a time of day', options: STOP, needs: 'hour', most: LIMITS.stops });
    if (stops.type !== 'list') return;
    const hours = stops.items.map((stop) => stop.entries?.find((entry) => entry.key === 'hour')?.node).filter((hour) => hour?.type === 'number');
    for (const [at, hour] of hours.entries()) {
      if (hours.findIndex((other) => Math.round(other.value * 60) === Math.round(hour.value * 60)) < at) this.wrong(hour, `There is a time at ${hour.value} already: keep one of them, or take another hour.`);
    }
    if (stops.items.length < 2) this.wrong(stops, 'A day has two times at the least: add another, or take "cycle" out.');
  }

  /** What a sign or words are drawn in: a color by what it is for, or one of their own. */
  ink(key, node, is) {
    const { value } = node;
    const isRole = is.values.some((one) => one.value === value);
    if (!isRole && typeof value === 'string' && meant(value)) this.color(key, node);
    else this.oneOf(`of "${key}"`, node, is);
  }

  palette(key, node) {
    for (const entry of this.entries(node, key, 'the colors')) {
      if (this.isKnown(entry, 'color')) this.one(entry, option.color(entry.key), 'color');
    }
  }

  style(key, node) {
    const entries = this.entries(node, key, 'the options of the look');
    // Which drawings there are has to be known before a sticker that shows one is looked at.
    const drawings = entries.find((entry) => entry.key === 'drawings')?.node.entries ?? [];
    this.drawn = new Map(drawings.map(({ key: name, at }) => [name, at]));
    for (const entry of entries) {
      if (this.isKnown(entry, 'style')) this.one(entry, option.style(entry.key), 'style');
    }
    for (const key of ['scene', 'pattern']) this.own(key, entries);
    for (const { node: mood } of entries.find((entry) => entry.key === 'moods')?.node.entries ?? []) {
      const scene = mood.entries?.find((entry) => entry.key === 'scene')?.node;
      if (scene?.value === 'own' && !['scene', ...this.modes.map((mode) => `scene-${mode}`)].some((name) => this.drawn.has(name))) {
        this.wrong(scene, '"scene" is "own", and there is no drawing called "scene": add it under "drawings", or choose another scene.');
      }
    }
  }

  /** Says so where the scene or the pattern is the theme's own in a mode it has no drawing for. */
  own(key, entries) {
    const said = (from, name) => from?.find((entry) => entry.key === name)?.node;
    for (const mode of this.modes) {
      const node = said(said(entries, mode)?.entries, key) ?? said(entries, key);
      if (node?.value !== 'own' || this.drawn.has(key) || this.drawn.has(`${key}-${mode}`)) continue;
      this.wrong(node, `"${key}" is "own", and there is no drawing called "${key}": add it under "drawings", or choose another ${key}.`);
      return;
    }
  }

  /** The text of a sign, an emoji, words or a drawing. */
  motif(key, node) {
    const { value } = node;
    const example = 'write a sign such as "cat", an emoji, "words:Hello" or "own:moon"';
    if (node.type !== 'text') {
      this.wrong(node, `"${key}" is a text: ${example}.`);
      return;
    }
    const read = motifOf(value);
    const { kind, name } = read ?? {};
    if (kind === 'words') this.words('The text after "words:"', { ...node, value: value.trim().slice(6) }, LIMITS.words);
    if (kind === 'own') this.hasIn(node, 'drawing', name, new Map([...this.drawn.keys()].flatMap((one) => [one, bothOf(one)]).map((one) => [one, one])), 'add it under "drawings"', 'own:');
    if (kind === 'sign' && this.signs) this.hasIn(node, 'sign', name, this.signs, 'take a name from https://lucide.dev/icons');
    if (kind === 'art' && this.art?.size > 0) this.hasIn(node, 'drawing that comes with Glint', name, this.art, 'draw it yourself, as "own:"', 'art:');
    else if (kind === 'art') this.note(node, `Whether Glint has a drawing called ${quoted(name)} isn't known here yet: say in the pull request that you saw it.`);
    if (read) return;
    const [, own, rest] = /^\s*(own|art):(.*)$/s.exec(value) ?? [];
    const near = asName(rest ?? value);
    if (/^\s*words:/.test(value)) this.wrong(node, 'There are no words after "words:": write some, or take it out.');
    else if (own) {
      this.wrong(node, `The name of a drawing has small letters, digits and "-": write "${own}:${near || 'moon'}" instead of ${quoted(value)}.`);
    } else if (this.signs?.has(near)) this.wrong(node, `The names of signs are in small letters: write "${near}" instead of ${quoted(value)}.`);
    else if (/^[\p{Extended_Pictographic}\p{Emoji_Component}\s]+$/u.test(value)) this.wrong(node, 'This is more than one emoji: keep one of them.');
    else if (/[\p{L}\p{N}]/u.test(value)) this.wrong(node, `${quoted(value)} is no sign and no emoji: write ${quoted(`words:${oneLine(value)}`)} for words.`);
    else this.wrong(node, `${quoted(value)} can't be drawn: ${example}.`);
  }

  /** Whether `known` has the `thing` called `name`, which is written after `before`. */
  hasIn(node, thing, name, known, otherwise, before = '') {
    if (known.has(name)) return;
    const near = nearest(name, known);
    this.wrong(node, `There is no ${thing} called ${quoted(name)}: ${near ? `write "${before}${near}" instead` : otherwise}.`);
  }

  stickers(key, node) {
    if (node.type !== 'list') {
      this.wrong(node, `"${key}" is a list: write [{ "draw": "cat" }], for example.`);
      return;
    }
    for (const item of node.items) {
      if (item.type !== 'object') {
        this.wrong(item, 'A sticker stands in { and }: write { "draw": "cat" }, for example.');
        continue;
      }
      for (const entry of item.entries) {
        if (this.isKnown(entry, 'sticker')) this.one(entry, option.sticker(entry.key), 'sticker');
      }
      if (!isAmong(item.entries, 'draw', 'sticker')) this.wrong(item, 'This sticker shows nothing: add what it shows, such as "draw": "cat".');
    }
    this.few(node, node.items.length, 'stickers');
  }

  drawings(key, node) {
    const entries = this.entries(node, key, 'drawings, each with its name before it');
    for (const { key: name, at, node: drawing } of entries) {
      if (!isDrawingName(name)) {
        this.wrong({ at }, `The name of a drawing has small letters, digits and "-": write "${asName(name) || 'moon'}" instead of ${quoted(name)}.`);
      }
      if (drawing.type !== 'text') this.wrong(drawing, `The drawing ${quoted(name)} is the text of an SVG in double quotes: write "<svg …</svg>".`);
      else for (const said of readDrawing(drawing.value).problems) this.wrong(drawing, `The drawing ${quoted(name)} ${said}.`);
    }
    this.few(node, entries.length, 'drawings');
  }

  /** Says so where there are more of `things` than a theme can have. */
  few(node, count, things) {
    if (count > LIMITS[things]) this.wrong(node, `There are ${count} ${things} and there can be ${LIMITS[things]}: keep those that matter.`);
  }

  /** The two lines that say the file is a theme. */
  head(root) {
    const [glint, version] = ['glint', 'version'].map((key) => root.entries.find((entry) => entry.key === key));
    if (!glint) {
      this.wrong(root, 'The line "glint": "theme" is missing: put it first, as Glint knows a theme by it.');
    } else if (glint.node.value === 'themes') {
      this.wrong(glint.node, 'This is the list of all themes, and no theme: add a file with yours alone.');
    } else if (glint.node.value !== 'theme') {
      this.wrong(glint.node, 'Glint knows a theme by the line "glint": "theme": write "theme" here.');
    }
    if (!version) {
      this.wrong(root, `The line "version": ${VERSION} is missing: put it under "glint".`);
    } else if (version.node.type !== 'number' || version.node.value !== VERSION) {
      const quotes = version.node.type === 'text' ? ', without quotes' : '';
      this.wrong(version.node, `The version of a theme's file is ${VERSION}: write ${VERSION} here${quotes}.`);
    }
  }

  /** The theme's name, and the file's. */
  name(root) {
    const entry = root.entries.find(({ key }) => key === 'name');
    if (!entry) {
      if (!isAmong(root.entries, 'name', 'root')) this.wrong(root, 'The theme has no name: add "name" and what it is called.');
      return;
    }
    const { node } = entry;
    if (node.type !== 'text') return;
    const name = oneLine(node.value, LIMITS.name);
    if (name === '') {
      this.wrong(node, 'The theme has no name: write what it is called.');
      return;
    }
    if (TAKEN.some((taken) => isSameName(taken, name))) {
      this.wrong(node, `${quoted(name)} is the name of Glint's own look: give yours another.`);
    }
    const other = this.others.find((theme) => theme.file !== this.file && isSameName(theme.name, name));
    if (other) this.wrong(node, `The name ${quoted(name)} is taken by themes/${other.file}: give yours another.`);
    if (this.file) this.fileOf(node, name);
  }

  fileOf(node, name) {
    const file = fileName(name);
    if (file && isDevice(file)) {
      this.wrong(node, `Windows has no files called ${quoted(file)}: give the theme another name.`);
    } else if (file && file !== this.file) {
      this.wrong(node, `The file of a theme called ${quoted(name)} is themes/${file}: rename themes/${oneLine(this.file, 80)} to that.`);
    } else if (!file && (!isFileName(this.file) || this.file === 'theme.json')) {
      this.wrong(
        node,
        `${quoted(name)} has no letter from a to z and no digit to name the file by: give the file a name of your own in them, such as themes/lantern.json.`,
      );
    }
  }

  /** What is allowed and does nothing, or not what was most likely meant. */
  sense(theme, root) {
    const style = root.entries.find(({ key }) => key === 'style')?.node;
    const inStyle = (key) => style?.entries?.find((entry) => entry.key === key);
    const looks = theme.style ?? {};
    const isOn = (key) => this.modes.some((mode) => chosen(theme, key, mode === 'dark') !== 'none');
    for (const key of ['pattern', 'scene', 'weather']) {
      const strength = inStyle(`${key}Strength`);
      if (strength && !isOn(key)) this.note(strength, `"${key}Strength" does nothing until there is a "${key}": choose one, or take it out.`);
    }
    for (const mode of this.modes) {
      const inMode = (key) => inStyle(mode)?.node.entries?.find((entry) => entry.key === key);
      const [glow, card, patternColor, weatherColor] = ['glow', 'card', 'patternColor', 'weatherColor'].map(inMode);
      const hasCards = chosen(theme, 'rows', mode === 'dark') === 'cards' || chosen(theme, 'tiles', mode === 'dark') !== 'plain';
      if (glow && chosen(theme, 'glowFrom', mode === 'dark') !== 'own') this.note(glow, '"glow" does nothing until "glowFrom" is "own": write that into "style" too, or take it out.');
      if (card && !hasCards) this.note(card, '"card" does nothing until rows or tiles are cards: write "rows": "cards" or "tiles": "card" into "style" too, or take it out.');
      if (weatherColor && chosen(theme, 'weather', mode === 'dark') === 'none') {
        this.note(weatherColor, '"weatherColor" does nothing until there is a "weather": choose one, or take it out.');
      }
      const pattern = chosen(theme, 'pattern', mode === 'dark');
      if (patternColor && pattern === 'none') {
        this.note(patternColor, '"patternColor" does nothing until there is a "pattern": choose one, or take it out.');
      } else if (patternColor && pattern === 'own' && !hasOwnColor(drawingOf(theme, `pattern-${mode}`, 'pattern'))) {
        this.note(patternColor, '"patternColor" is what your pattern calls "@color", and it calls nothing that: write fill="@color" in the drawing, or take "patternColor" out.');
      }
    }
    this.blends(theme, inStyle);
    this.idle(theme, inStyle);
    this.uses(theme);
    const weight = weightOf(theme);
    if (weight > MUCH) {
      const [has, much] = [Math.ceil(weight / 1024), MUCH / 1024];
      this.note(inStyle('drawings'), `The drawings have ${has} KB. With more than ${much} a theme is listed without them, and Glint shows them once somebody presses it: make them simpler, if you can.`);
    }
    for (const [at, sticker] of (looks.stickers ?? []).entries()) {
      const { kind, name } = motifOf(sticker.draw);
      const said = (key) => inStyle('stickers').node.items[at].entries.find((entry) => entry.key === key);
      const isText = ['emoji', 'words'].includes(kind);
      if (sticker.turn && isText) this.note(said('turn'), '"turn" does nothing here: emoji and words are not turned.');
      if (sticker.flip && isText) this.note(said('flip'), '"flip" does nothing here: emoji and words never look the other way.');
      if (sticker.mirrors === false && (isText || looks.mirrors !== 'all')) {
        this.note(said('mirrors'), `"mirrors" does nothing here: ${isText ? 'emoji and words never look the other way' : 'only where "mirrors" of the style is "all" does a sticker look the other way'}.`);
      }
      if (sticker.keepsClear && (sticker.on !== 'sidebar' || ['start', 'middle', 'end'].includes(sticker.at))) {
        this.note(said('keepsClear'), '"keepsClear" does nothing here: only at the top or the foot of the sidebar are rows kept away from a sticker.');
      }
      const [isStill, frames] = [(sticker.moves ?? 'still') === 'still', sticker.frames ?? []];
      if (frames.length > 0 && !sticker.fps) this.note(said('frames'), '"frames" does nothing until there is an "fps": write how many of them a second shows, such as "fps": 4.');
      for (const key of ['fps', 'pingPong']) if (sticker[key] && frames.length === 0) this.note(said(key), `"${key}" does nothing without "frames", which it shows one after another.`);
      if (sticker.pivot && sticker.moves !== 'swings') this.note(said('pivot'), '"pivot" does nothing here: only what "swings" hangs from a point.');
      for (const key of ['speed', 'reach']) if (sticker[key] !== undefined && isStill) this.note(said(key), `"${key}" does nothing here: this sticker stays still.`);
      if (sticker.color && kind === 'emoji') this.note(said('color'), '"color" does nothing here: an emoji has its own colors.');
      const drawings = kind === 'own' ? [name, `${name}-dark`, `${name}-light`].map((one) => drawingOf(theme, one)).filter(Boolean) : [];
      if (sticker.color && drawings.length > 0 && !drawings.some(hasOwnColor)) {
        this.note(said('color'), '"color" is what this drawing calls "@color", and it calls nothing that: write fill="@color" in the drawing, or take "color" out.');
      }
      if (sticker.on === 'head' && ['hidden', 'small'].includes(looks.head)) {
        this.note(said('on'), `This sticker is on the head, which has no room for one while "head" is "${looks.head}", so it is seen nowhere: make the head larger, or put the sticker on "files".`);
      }
    }
    const hasOwnHead = this.modes.some((mode) => drawingOf(theme, `head-${mode}`, 'head'));
    if (looks.headCover === 'scene' && !hasOwnHead && !isOn('scene')) {
      this.note(
        inStyle('headCover'),
        'There is no scene to have behind the head, so Glint will show a wash of color: choose a "scene", draw something called "head", or write "wash".',
      );
    } else if (looks.headCover === 'scene' && looks.head === 'hidden') {
      const [what, how] = hasOwnHead ? ['The drawing "head"', 'show the head, or take the drawing out'] : ['The scene', 'take out "headCover", or show the head'];
      this.note(inStyle('headCover'), `${what} is behind the head, and the head is hidden, so it is seen nowhere: ${how}.`);
    }
    const has = (key) => Object.keys(paletteOf(looks, key === 'dark')).length > 0;
    for (const [mode, other] of [['dark', 'light'], ['light', 'dark']]) {
      if (!has(mode) || has(other)) continue;
      if (theme.mode === other) {
        this.note(inStyle(mode), `The theme is made for the ${other} and has colors for the ${mode} only: put them under "${other}".`);
      } else if (theme.mode !== mode) {
        this.note(inStyle(mode), `In the ${other} this theme has Glint's own colors: add some under "${other}", or write "mode": "${mode}".`);
      }
    }
    if (!theme.about) this.note(root, 'The theme has no line about it: add "about", so that people know what to expect.');
    if (!(theme.tags?.length > 0)) this.note(root, 'The theme has no tags: add a few to be found by, such as "tags": ["dark", "calm"].');
    const says = ROOT.filter(({ key }) => ![...LABEL, 'mode', 'style'].includes(key));
    if (says.every(({ key }) => theme[key] === undefined) && Object.keys(looks).length === 0) {
      this.wrong(root, 'The theme changes nothing, and looks as Glint itself: put your look on in Glint and share that.');
    }
  }

  /** Colors that are said as a blend alone: a Glint from before 1.3 has nothing it can read there. */
  blends(theme, inStyle) {
    for (const mode of ['dark', 'light']) {
      const said = theme.style?.[mode] ?? {};
      for (const { key, type, of } of MODE) {
        if (type !== 'blend' || said[key] === undefined || said[of] !== undefined) continue;
        const fill = parseFill(said[key]);
        const plain = PAPERS.includes(of) ? hex(middleOf(fill)) : fillText(asBefore(fill));
        const node = inStyle(mode).node.entries.find((entry) => entry.key === key);
        this.note(node, `A Glint from before 1.3 doesn't know "${key}", and has its own color there: add "${of}": "${plain}".`);
      }
    }
  }

  /** What is chosen and does nothing where something else is as it is. */
  idle(theme, inStyle) {
    const is = (key) => this.modes.map((mode) => chosen(theme, key, mode === 'dark'));
    const never = (key, ...values) => is(key).every((value) => values.includes(value));
    const say = (key, isIdle, why) => {
      const said = inStyle(key) ?? this.modes.map((mode) => inStyle(mode)?.node.entries?.find((entry) => entry.key === key)).find(Boolean);
      if (said && isIdle) this.note({ at: said.at ?? said.node.at }, `"${key}" does nothing ${why}, or take it out.`);
    };
    const hasOwn = (name) => this.modes.some((mode) => drawingOf(theme, `${name}-${mode}`, name));
    for (const key of ['material', 'materials']) say(key, never('glass', 'none'), 'until something is of glass: write "glass": "floats", for example');
    for (const key of ['lineStyle', 'lineWidth']) say(key, never('lines', 'none') && theme.style?.[key] !== undefined, 'while there are no lines: write "lines": "soft", for example');
    say('railStyle', theme.style?.railStyle === 'floating' && theme.style.sheet === 'islands', 'here: with "sheet": "islands" the sidebar is a card already. Take one of the two');
    say('cardGap', !['card', 'islands'].includes(theme.style?.sheet) && theme.style?.railStyle !== 'floating', 'until there are cards with room between them: write "sheet": "card" or "sheet": "islands"');
    say('marks', theme.style?.marks === 'frame' && !hasOwn('frame-selected'), 'more than "outline" without a frame: add a drawing called "frame-selected", write "outline"');
    const buttons = ['btn-min', 'btn-max', 'btn-close'];
    say('buttons', theme.style?.buttons === 'own' && !buttons.some(hasOwn), `without drawings for them: add some called ${either(buttons).replace(' or ', ' and ')}`);
  }

  /**
   * The drawings nothing shows. Who puts on a theme that is made for one mode can still turn to the other, so what is there for
   * that one is never said to be too much.
   */
  uses(theme) {
    const shown = new Set(motifsOf(theme.style).filter(({ kind }) => kind === 'own').map(({ name }) => name));
    for (const [place, [key, value]] of Object.entries(BEHIND)) {
      for (const mode of ['dark', 'light']) {
        const own = `${place}-${mode}`;
        if (!this.modes.includes(mode)) shown.add(own);
        const isInMood = key === 'scene' && Object.values(theme.style?.moods ?? {}).some((mood) => mood?.scene === value);
        if (chosen(theme, key, mode === 'dark') === value || isInMood) shown.add(this.drawn.has(own) ? own : place);
      }
    }
    for (const [name, at] of this.drawn) {
      // What is shown is so in both modes, or in the one that it is drawn for.
      const isShown = shown.has(name) || (!placeIn(name) && shown.has(bothOf(name)));
      const isUsed = hasUse(name);
      if (!isShown && (placeIn(name) || !isUsed)) this.note({ at }, `Nothing shows the drawing ${quoted(name)}: ${this.unseen(theme, name)}.`);
    }
  }

  /** What to do about the drawing `name`, which nothing shows. */
  unseen(theme, name) {
    const [place, mode] = placeIn(name) ?? [];
    if (!place) {
      const near = nearest(name, USES.map((use) => [use, use]));
      return `${near ? `call it "${near}", or ` : ''}put it on a sticker as "own:${name}", or take it out`;
    }
    const [key, value] = BEHIND[place];
    if (chosen(theme, key) !== value) return `write "${key}": "${value}" to see it, or take it out`;
    return mode ? `take "${key}" out of "${mode}" to see it, or take the drawing out` : 'take it out, as the dark and the light each have their own';
  }

  /** Text that can't be read on its ground, and grounds no text could be read on: Glint changes both. */
  legibility(theme, root) {
    const style = root.entries.find(({ key }) => key === 'style')?.node;
    for (const dark of modesOf(theme)) {
      const looks = inMode(theme, dark).style ?? {};
      const mode = dark ? 'dark' : 'light';
      const named = style?.entries?.find(({ key }) => key === mode)?.node.entries ?? [];
      const palette = paletteOf(looks, dark);
      const colors = colorsOf(palette, dark, looks.sheet === 'open');
      const at = (key) => (named.find((entry) => entry.key === `${key}Fill`) ?? named.find((entry) => entry.key === key))?.node;
      // As fills, all of them: a color is one that goes nowhere.
      const asFill = (color) => (Array.isArray(color) ? solid(color) : color);
      const isShown = (key, color) => !palette[key] || endsOf(asFill(palette[key])).every((end, nth) => same(end, endsOf(asFill(color))[nth]));
      for (const key of ['window', 'sheet', 'panel']) {
        if ((key === 'sheet' && looks.sheet === 'open') || isShown(key, colors[key])) continue;
        const [is, shown] = [palette[`${key}Fill`] ?? palette[key], colors[`${key}Fill`] ?? colors[key]].map((color) => fillText(asFill(color)));
        const what = dark !== (key === 'window' && colors.turned) ? 'light for light text' : 'dark for dark text';
        this.note(at(key), `"${key}" ${is} is too ${what}: Glint will show ${shown}.`);
      }
      const hardest = ['sheet', 'panel', 'window'].find((key) => endsOf(asFill(colors[key])).some((end) => same(end, colors.hardest)));
      for (const key of ['text', 'quiet', 'accent', 'folder']) {
        const is = palette[key] && endsOf(asFill(palette[key]))[0];
        if (!is || same(is, colors.on[key])) continue;
        const [on, ground, least] = key === 'folder' ? ['sheet', colors.sheet, 1.5] : [hardest, colors.hardest, 4.5];
        const much = Math.floor(contrast(is, ground) * 10) / 10;
        const why = `can't be read in the ${mode} on "${on}" ${hex(ground)}, with a contrast of ${much} where ${least} is needed`;
        this.note(at(key), `"${key}" ${hex(is)} ${why}: Glint will show ${hex(colors.on[key])}.`);
      }
      const marks = looks.marks === 'solid' || looks.tabMarks === 'solid' ? [palette.selection ? 'selection' : 'accent'] : [];
      for (const key of ['title', 'sidebar', 'head', 'toolbar', 'preview', ...marks]) {
        const fill = palette[key];
        if (!fill || readsOn(fill, writtenOn(palette, fill, colors.on.accent).text) >= 4.5) continue;
        const what = fill.spread ? `goes through ${hex(fill.first)} and other colors, and no color is read on all of them: take some` : `goes from ${hex(fill.first)} to ${hex(fill.second)}, and no color is read on both: take two`;
        this.note(at(key), `"${key}" ${what} that are nearer to each other.`);
      }
    }
  }
}

/** What a theme looks like, whatever it is called and whoever made it. */
export function lookOf(theme) {
  const read = asGlintReads(theme);
  const isLook = ({ key }) => !LABEL.includes(key);
  const sorted = (from) => (from && typeof from === 'object' ? Object.keys(from).sort().map((key) => [key, sorted(from[key])]) : from);
  /** Those of `options` that are other than what Glint has where a theme says nothing. */
  const said = (options, from) =>
    options
      .filter(({ key, usual }) => from?.[key] !== undefined && JSON.stringify(from[key]) !== JSON.stringify(usual))
      .map(({ key, type }) => [key, type === 'style' ? said(STYLE, from[key]) : sorted(from[key])])
      .filter(([, value]) => !Array.isArray(value) || value.length > 0);
  return JSON.stringify(said(ROOT.filter(isLook), read));
}

/**
 * Looks at the `text` of a theme's file. `file` is its name in themes/, when it has one, and `others` are the themes there
 * are already, as `{ file, name, look }`. `signs` are the names of the signs Glint has and `stickers` those of its drawings, where
 * they are known. Gives `{ theme, values, problems }`: a problem is `{ level, line, column, said }`, an
 * error or a warning, there is a `theme` only where there is no error, and `values` are what could be read all the same.
 */
export function look(text, { file, others = [], signs, stickers } = {}) {
  const it = new Look(file, others, signs, stickers);
  const bytes = bytesOf(text);
  let [theme, values] = [undefined, {}];
  if (bytes > LIMITS.bytes) {
    const size = Math.ceil(bytes / 1024);
    it.wrong({ at: 0 }, `The file is ${size} KB and can be ${LIMITS.bytes / 1024} KB: make the drawings in it simpler, or take some out.`);
  } else {
    const { root, problems } = read(text);
    for (const { at, said } of problems) it.wrong({ at }, said);
    if (root && root.type !== 'object') {
      it.wrong(root, 'A theme begins with { and ends with }: copy all of it from Glint again.');
    } else if (root) {
      it.head(root);
      it.name(root);
      const { value: mode } = root.entries.find(({ key }) => key === 'mode')?.node ?? {};
      if (it.modes.includes(mode)) it.modes = [mode];
      for (const entry of root.entries) {
        if (it.isKnown(entry, 'root') && option.root(entry.key)) it.one(entry, option.root(entry.key));
      }
      values = plain(root);
      if (!it.found.some(({ level }) => level === 'error')) {
        it.sense(values, root);
        it.legibility(values, root);
        const twin = others.find((other) => other.file !== file && other.look === lookOf(values));
        if (twin) it.note(root, `The theme looks exactly as themes/${twin.file} does: say in the pull request why it is worth having twice.`);
      }
      if (!it.found.some(({ level }) => level === 'error')) theme = values;
    }
  }
  const found = it.found.sort((a, b) => a.at - b.at).slice(0, MOST);
  return { theme, values, problems: found.map(({ level, at, said }) => ({ level, ...placeOf(text, at), said })) };
}
