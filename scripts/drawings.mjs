// A theme's own drawings: SVG of shapes and nothing else.
//
// They are strangers' files, and previews of them are shown on a page. So none is passed on as it is: it is read here, and
// written anew from the shapes and the few attributes that are named in this file, each only where its value is of the kind it
// has to be. What isn't named here doesn't get through. This runs in a browser as it does in Node.
//
// Glint does the same when it reads a theme (crates/glint-model/src/style/drawing.rs), so a theme that is shared from there has
// its drawings as Glint wrote them, and all of what it writes is read here. Of what drawing programs write Glint reads more: where
// this doesn't, it says what to write instead.

import { WHITE, BLACK, hex, parse, toward } from './colors.mjs';
import { LIMITS, ROLES, bytesOf } from './format.mjs';
import { quoted } from './json.mjs';

/** What there is to see of a drawing. */
const SHAPES = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon']);
/** What is drawn where it stands. The others are there for what names them. */
const DRAWN = new Set([...SHAPES, 'g', 'use']);
const GRADIENTS = new Set(['linearGradient', 'radialGradient']);
const ELEMENTS = new Set([...DRAWN, ...GRADIENTS, 'defs', 'stop', 'clipPath', 'mask', 'symbol']);
/** What says something of a drawing and is nothing to see, or nothing Glint draws. It is left out, with what is in it. */
const NOTES = new Set('title desc metadata filter marker view cursor font font-face color-profile'.split(' '));

/** What to do about what people's drawing programs put into a drawing. For anything else: take it out. */
const INSTEAD = {
  text: 'has text in it: turn it into outlines in your drawing program first',
  image: 'has a picture in it: draw it in shapes instead',
  pattern: 'has a <pattern> in it: draw the shapes themselves, or make the drawing the pattern of the window',
  style: 'has a style sheet in it: write the colors at the shapes themselves, as fill="#ff8800", or choose the file in Glint\'s Theme Studio, which does it for you',
  svg: 'has an <svg> inside of it: write <g> in its place',
};

const DIGITS = '[-+]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][-+]?\\d{1,3})?';
const NUMBER = new RegExp(`^${DIGITS}(?:px|%)?$`);
const NUMBERS = new RegExp(`^${DIGITS}(?:[\\s,]+${DIGITS})*$`);
const MOVES = /^(?:(?:matrix|translate|scale|rotate|skewX|skewY)\s*\([-+\d\s.,eE]*\)[\s,]*)+$/;

const ofKind = (rule) => (value) => (rule.test(value) ? value.replace(/px$/, '') : undefined);
const oneOf = (words) => (value) => (words.split(' ').includes(value) ? value : undefined);
const each = (names, reads) => names.split(' ').map((name) => [name, reads]);

/** The four numbers a box is written in, `x y wide high`. None where there is no room in it. */
function boxIn(text) {
  const numbers = NUMBERS.test(text) ? text.split(/[\s,]+/).map(Number) : [];
  return numbers.length === 4 && numbers[2] > 0 && numbers[3] > 0 ? numbers : undefined;
}

/** The attributes that say how a shape looks, and how the value of each is read. */
const ATTRIBUTES = new Map([
  ...each('x y width height rx ry cx cy r x1 y1 x2 y2 fx fy fr offset opacity fill-opacity stroke-opacity stop-opacity', ofKind(NUMBER)),
  ...each('stroke-width stroke-miterlimit stroke-dashoffset', ofKind(NUMBER)),
  ...each('points', ofKind(NUMBERS)),
  ...each('stroke-dasharray', (value) => (value === 'none' ? value : ofKind(NUMBERS)(value))),
  ...each('d', ofKind(/^\s*[Mm][\sMmZzLlHhVvCcSsQqTtAa\d+.,eE-]*$/)),
  ...each('transform gradientTransform', ofKind(MOVES)),
  ...each('fill-rule clip-rule', oneOf('nonzero evenodd')),
  ...each('stroke-linecap', oneOf('butt round square')),
  ...each('stroke-linejoin', oneOf('miter round bevel')),
  ...each('gradientUnits clipPathUnits maskUnits maskContentUnits', oneOf('userSpaceOnUse objectBoundingBox')),
  ...each('spreadMethod', oneOf('pad reflect repeat')),
  ...each('mask-type', oneOf('luminance alpha')),
  ...each('shape-rendering', oneOf('auto crispEdges optimizeSpeed geometricPrecision')),
  ...each('viewBox', (value) => boxIn(value)?.join(' ')),
  ...each('preserveAspectRatio', ofKind(/^(?:none|x(?:Min|Mid|Max)Y(?:Min|Mid|Max))(?:\s+(?:meet|slice))?$/)),
  ...each('display', (value) => (value === 'none' ? value : 'inline')),
  ...each('visibility', oneOf('visible hidden collapse')),
  // Whether the sides of a frame are repeated, at the box that says what is its middle.
  ...each('data-repeat', oneOf('stretch tile')),
]);
const COLORS = new Set(['fill', 'stroke', 'stop-color']);
/** What says which part of a shape is seen, by the name of another element. */
const PARTS = new Set(['clip-path', 'mask']);
/** What <svg> says of itself alone. All else it says holds for what is in it. */
const OF_THE_WHOLE = new Set('id x y width height viewBox preserveAspectRatio transform'.split(' '));

/** The names a color of the window, or of the kind of thing that is drawn, has in a drawing. */
export const DRAWN_IN = [...ROLES.map(({ value }) => value), 'color', 'light', 'dark'];
const NAMED = { white: '#ffffff', black: '#000000', transparent: 'none', none: 'none', currentcolor: '@color' };

/** What a drawing's `value` for a color is written as here. None where it isn't one that is read. */
function paintOf(value) {
  const said = value.toLowerCase();
  if (Object.hasOwn(NAMED, said)) return NAMED[said];
  if (said.startsWith('#')) return parse(said) && hex(parse(said));
  const [, name, much = 1] = /^@([a-z]+)(?:-(\d{1,2}))?$/.exec(said) ?? [];
  return DRAWN_IN.includes(name) && Number(much) > 0 ? said : undefined;
}

/** What a `style` at a shape says, the last first, for that is what counts: `fill:#ff8800;stroke:none`. */
const declared = (style) =>
  style
    .replace(/\/\*[\s\S]*?(?:\*\/|$)/g, ' ')
    .split(';')
    .filter((one) => one.includes(':'))
    .map((one) => [one.slice(0, one.indexOf(':')).trim(), one.slice(one.indexOf(':') + 1).trim().replace(/!\s*important$/i, '')])
    .reverse();

const ATTRIBUTE = /([A-Za-z_][\w.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const TAG = /<(\/?)([A-Za-z_][\w.:-]*)((?:\s+[A-Za-z_][\w.:-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/y;
/** What Figma writes for a shape made of glass: a page with nothing on it, which blurs what is behind. */
const PAGE = /\s*<div((?:\s+[\w:-]+="[^"<>]*")*)\s*>\s*<\/div>\s*<\/foreignObject\s*>/y;
/** All such a page says of itself. One that says more could be seen. */
const OF_GLASS = new Set(['backdrop-filter', '-webkit-backdrop-filter', 'clip-path', 'width', 'height']);
/** What stands between shapes and is none: notes, and the lines a file begins with. */
const BETWEEN = /(?:[^<]+|<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>[]*>)*/y;

/** How much a drawing has room for. These are the numbers Glint has. */
export const ROOM = {
  /** How many parts it has, and how many colors a gradient in it. */
  parts: 6000,
  stops: 100,
  /** How many elements are in each other in the file, and how many as it is drawn, with what is shown again in its place. */
  deep: 40,
  deepDrawn: 64,
  /** How much there is to draw, in shapes. So many bytes of a path take as long as one. */
  drawn: 20_000,
  bytes: 200,
  /** What is seen through, cut or masked is drawn on a sheet of its own first, which takes as long as so many shapes. */
  sheet: 10,
};
/** How much of the way to white `@light` is from `@color`, and to black `@dark`. */
export const SHADE = 0.35;
/** The square a sign is drawn on. */
const SIGN = 24;

/** A color in what is written here. */
const COLOR = /"(#[0-9a-f]{6}|@[a-z]+(?:-\d+)?)"/g;

/** Whether what is in the <foreignObject> that begins before `at` is such a page. */
function isGlass(svg, at) {
  PAGE.lastIndex = at;
  const [, said = ''] = PAGE.exec(svg) ?? [];
  const style = declared([...said.matchAll(ATTRIBUTE)].find(([, key]) => key === 'style')?.[2] ?? '');
  return style.some(([key]) => key === 'backdrop-filter') && style.every(([key]) => OF_GLASS.has(key));
}

const short = (number) => Math.round(number * 10000) / 10000;
/**
 * Whether an attribute gives a rectangle the name of the place for a sign, or of the middle of a frame. Inkscape writes its names
 * apart from the id.
 */
const isCalled = (name) => ([key, value]) => /^(?:id|inkscape:label)$/.test(key) && value.trim().toLowerCase() === name;

class Reading {
  constructor() {
    Object.assign(this, { problems: new Set(), out: [], open: [], ids: new Map(), parts: [], named: new Map(), box: undefined });
  }

  wrong(said) {
    this.problems.add(said);
  }

  /** The name that `id` has in what is written here. */
  id(id) {
    if (!this.ids.has(id)) this.ids.set(id, `~${this.ids.size}`);
    return this.ids.get(id);
  }

  /** `value` as the name of an element of the same drawing: `url(#a)`. */
  reference(value) {
    const [, id] = /^url\(\s*["']?#([^"')]+)["']?\s*\)$/.exec(value) ?? [];
    return id && this.id(id);
  }

  /**
   * One more part, in the one at `within`. `much` is how much there is to draw of it, `holds` the parts in it, and `links` are the
   * names of those it is drawn with: `{ to, as }`, as a `use`, as a `paint` or as a `cut`, which is a clip or a mask.
   */
  part(name, within) {
    this.parts.push({ name, much: name === 'symbol' ? 1 + ROOM.sheet : 1, holds: [], links: [] });
    this.parts[within]?.holds.push(this.parts.length - 1);
  }

  /** Writes `text` for the part that was read last. */
  write(text, isMark = false) {
    this.out.push({ part: this.parts.length - 1, text, isMark });
  }

  /** What `is` says of a `<name>`, each once, as it is written here. What a `style` says counts more than an attribute. */
  said(name, is) {
    const said = new Map();
    const [, style = ''] = is.find(([key]) => key === 'style') ?? [];
    for (const [key, value] of [...declared(style), ...is.filter(([own]) => own !== 'style')]) {
      const [own, written] = this.attribute(name, key, value.trim()) ?? [];
      if (own && !said.has(own)) said.set(own, written);
    }
    return said;
  }

  attributes(name, is) {
    return [...this.said(name, is)].map(([key, value]) => ` ${key}="${value}"`).join('');
  }

  /** What `<name key="said">` is written as: `[key, value]`. Nothing where it is left out. */
  attribute(name, key, said) {
    const part = this.parts.at(-1);
    if (key === 'id') {
      // Of two with one name the first is meant.
      if (this.named.has(this.id(said))) return undefined;
      this.named.set(this.id(said), this.parts.length - 1);
      return [key, this.id(said)];
    }
    if (/^on/i.test(key)) this.wrong(`has ${quoted(key)} in it, which does something: take it out, as a drawing has only shapes`);
    if (/(^|:)(href|src)$/.test(key)) {
      if ((name === 'use' || GRADIENTS.has(name)) && /^#./.test(said)) {
        const to = this.id(said.slice(1));
        part.links.push({ to, as: name === 'use' ? 'use' : 'paint' });
        return ['href', `#${to}`];
      }
      this.wrong(`has a link in it, ${quoted(said, 40)}: take it out, as a drawing has only shapes`);
    }
    if (PARTS.has(key) && said !== 'none') {
      const to = this.reference(said);
      if (!to) {
        this.wrong(`has ${key}=${quoted(said, 40)}, which isn't the name of a part of the same drawing: take it out`);
        return undefined;
      }
      part.much += ROOM.sheet;
      part.links.push({ to, as: 'cut' });
      return [key, `url(#${to})`];
    }
    if (COLORS.has(key)) return this.color(key, said);
    const read = ATTRIBUTES.get(key)?.(said);
    if (read !== undefined) {
      if (key === 'opacity' && Number.parseFloat(read) !== 1) part.much += ROOM.sheet;
      // The place for a sign says where it goes however faint it is.
      if ((key === 'display' && read === 'none') || (key === 'opacity' && Number.parseFloat(read) === 0 && part.name !== 'mark')) part.isHidden = true;
      if (key === 'd' || key === 'points') part.much += read.length / ROOM.bytes;
      return [key, read.replace(/\s+/g, ' ')];
    }
    if (ATTRIBUTES.has(key)) this.wrong(`has ${key}=${quoted(said, 40)}, which can't be read: write a number without a unit, or what SVG has there`);
    return undefined;
  }

  color(key, said) {
    const color = paintOf(said);
    if (key === 'stop-color' && color === 'none') {
      this.wrong('has no color at one end of a gradient: write the color it goes from there, and stop-opacity="0" beside it');
      return undefined;
    }
    if (color) return [key, color];
    const to = key === 'stop-color' ? undefined : this.reference(said);
    if (to) {
      this.parts.at(-1).links.push({ to, as: 'paint' });
      return [key, `url(#${to})`];
    }
    this.wrong(`has the color ${quoted(said, 40)}: write it as "#rrggbb", or by its name, as "@accent"`);
    return undefined;
  }

  /** The way through `svg`, from one tag to the next. */
  read(svg) {
    const { open } = this;
    let [at, left] = [0, undefined];
    while (at < svg.length) {
      BETWEEN.lastIndex = at;
      at += BETWEEN.exec(svg)[0].length;
      if (at >= svg.length) break;
      TAG.lastIndex = at;
      const found = TAG.exec(svg);
      if (!found) return this.wrong(`isn't an SVG that can be read from here on: ${quoted(svg.slice(at), 40)}`);
      const [whole, isEnd, name, attributes, isEmpty] = found;
      at += whole.length;
      if (isEnd) {
        if (open.pop()?.name !== name) return this.wrong(`isn't an SVG that can be read: </${name}> ends something that didn't begin`);
        if (left === open.length) left = undefined;
        else if (left === undefined && open.length > 0) this.write(`</${name}>`);
        continue;
      }
      const within = open.at(-1)?.part;
      if (within === undefined && (this.parts.length > 0 || name !== 'svg')) return this.wrong('isn\'t an SVG: it begins with <svg and ends with </svg>');
      if (open.length === ROOM.deep) return this.wrong('has too many groups in each other: take some of them apart');
      if (!isEmpty) open.push({ name, part: this.parts.length });
      if (left !== undefined) continue;
      const is = [...attributes.matchAll(ATTRIBUTE)].map(([, key, one, other]) => [key, one ?? other]);
      if (within === undefined) {
        this.whole(is);
        continue;
      }
      const isNote = NOTES.has(name) || name.includes(':') || (name === 'foreignObject' && !isEmpty && isGlass(svg, at));
      const isPlace = (called) => name === 'rect' && this.parts[within].name !== 'clipPath' && is.some(isCalled(called));
      const [isMark, isSlice] = ['mark', 'slice'].map(isPlace);
      if (isNote || isMark || isSlice || !ELEMENTS.has(name)) {
        if (isMark) this.mark(is, within);
        else if (isSlice) this.cut(is, within);
        else if (!isNote) this.wrong(INSTEAD[name] ?? `has <${name}> in it: take it out, as a drawing has only shapes`);
        // What is in it is left out too.
        if (!isEmpty) left = open.length - 1;
        continue;
      }
      this.part(name, within);
      this.write(`<${name}${this.attributes(name, is)}${isEmpty ? '/' : ''}>`);
    }
    if (open.length > 0) return this.wrong(`isn't an SVG that is whole: <${open.at(-1).name}> is never closed`);
    if (this.parts.length === 0) return this.wrong('isn\'t an SVG: it begins with <svg and ends with </svg>');
    return this.settle();
  }

  /** The first element. The colors and the lines it says hold for all that is in it, so they go on a group. */
  whole(is) {
    this.part('svg');
    const { viewBox, width, height } = Object.fromEntries(is);
    const [wide, high] = [width, height].map((side) => (/^[\d.]+(?:px)?$/.test(side?.trim()) ? Number.parseFloat(side) : 0));
    this.box = boxIn(viewBox?.trim() ?? `0 0 ${wide} ${high}`);
    if (!this.box) this.wrong('doesn\'t say how large it is: add viewBox="0 0 48 48" to <svg>, with its own width and height');
    if (is.some(([key]) => key === 'transform')) this.wrong('has a transform at <svg> itself: put all of it in a <g>, and write it there');
    this.painted = this.attributes('svg', is.filter(([key]) => !OF_THE_WHOLE.has(key)));
  }

  /**
   * The place for a sign: a rectangle called "mark" isn't drawn. The sign of the folder, of the place or of the kind of file goes
   * there, as large as fits in, in the color of the rectangle, or else in that of text.
   */
  mark(is, within) {
    this.part('mark', within);
    const said = this.said('rect', is.filter(([key]) => key !== 'id'));
    const long = (key, whole) => {
      const text = said.get(key) ?? '0';
      return text.endsWith('%') ? (Number.parseFloat(text) / 100) * whole : Number(text);
    };
    const [, , wide, high] = this.box ?? [0, 0, SIGN, SIGN];
    const [x, y, across, down] = [long('x', wide), long('y', high), long('width', wide), long('height', high)];
    const scale = Math.min(across, down) / SIGN;
    if (!(scale > 0)) return;
    const way = `translate(${short(x + (across - SIGN * scale) / 2)} ${short(y + (down - SIGN * scale) / 2)}) scale(${short(scale)})`;
    const [color, share = '1', opacity = '1'] = ['fill', 'fill-opacity', 'opacity'].map((key) => said.get(key));
    const isColored = /^[#@]/.test(color) && Number.parseFloat(share) > 0;
    const looks = {
      opacity: Number.parseFloat(opacity) > 0 ? opacity : '1',
      transform: [said.get('transform'), way].filter(Boolean).join(' '),
      fill: 'none',
      stroke: isColored ? color : '@text',
      'stroke-opacity': isColored ? share : '1',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'stroke-dasharray': 'none',
    };
    this.write(`<g${Object.entries(looks).map(([key, value]) => ` ${key}="${value}"`).join('')}>~mark</g>`, true);
  }

  /**
   * The middle of a frame: a rectangle called "slice" isn't drawn. The corners beside it keep their size when the frame goes round
   * something, and the sides between them are drawn out, or repeated where it says so.
   */
  cut(is, within) {
    this.part('slice', within);
    const said = this.said('rect', is.filter(([key]) => key !== 'id'));
    const [x, y, wide, high] = ['x', 'y', 'width', 'height'].map((key) => Number.parseFloat(said.get(key) ?? '0'));
    const [left, top, across, down] = this.box ?? [0, 0, 0, 0];
    const isIn = wide > 0 && high > 0 && x >= left && y >= top && x + wide <= left + across && y + high <= top + down;
    if (isIn) this.slice ??= { x, y, wide, high, isRepeated: said.get('data-repeat') === 'tile' };
    else this.wrong('has a "slice" that isn\'t inside of it: put the rectangle where the middle of the frame is');
  }

  /** What can only be told of a drawing once all of it is read, and nothing in it was wrong. */
  settle() {
    if (this.problems.size > 0) return undefined;
    if ([...this.ids.values()].some((id) => !this.named.has(id))) return this.wrong('names a part of itself that isn\'t there: draw it again, or copy all of it');
    const { much, deep, shapes } = this.measure(0, 1);
    if (this.problems.size > 0) return undefined;
    if (this.parts.some(({ name, holds }) => GRADIENTS.has(name) && holds.length > ROOM.stops)) this.wrong(`has a gradient of more than ${ROOM.stops} colors: take some of them out`);
    else if (deep > ROOM.deepDrawn) this.wrong('has too many groups in each other: take some of them apart');
    else if (much > ROOM.drawn || this.parts.length > ROOM.parts) this.wrong('has too much to draw in it: make it simpler. What is shown again counts each time, and a mask or a clip as ten shapes');
    else if (shapes === 0) this.wrong('has nothing in it to see: draw something, or take it out');
    return undefined;
  }

  /** What there is to draw for the part at `at`, which is `deep` in others: how much, how deep it goes, and how many shapes. */
  measure(at, deep) {
    const part = this.parts[at];
    if (part.size) return part.size;
    const none = { much: 0, deep: 1, shapes: 0 };
    // One that shows itself would go on for ever, and so many in each other are too many whatever is in them.
    if (part.isOpen) this.wrong('has a part that shows itself: take out its <use>, its mask or its clip');
    if (part.isOpen || deep > ROOM.deepDrawn) return { ...none, deep: ROOM.deepDrawn + 1 };
    part.isOpen = true;
    const inside = part.holds.filter((child) => DRAWN.has(this.parts[child].name)).map((child) => ({ child, isSeen: true }));
    const linked = part.links.filter(({ as }) => as !== 'paint').map(({ to, as }) => ({ child: this.named.get(to), isSeen: as === 'use' }));
    const size = { ...none, much: part.much, shapes: SHAPES.has(part.name) ? 1 : 0 };
    for (const { child, isSeen } of [...inside, ...linked]) {
      const its = this.measure(child, deep + 1);
      size.much += its.much;
      size.deep = Math.max(size.deep, its.deep + 1);
      if (isSeen) size.shapes += its.shapes;
    }
    if (part.isHidden) size.shapes = 0;
    part.isOpen = false;
    part.size = size;
    return size;
  }

  /** The parts that are drawn, and those that cut others to their shape. */
  drawn() {
    const [drawn, next] = [new Set(), [0]];
    while (next.length > 0) {
      const at = next.pop();
      const { holds, links, isHidden } = this.parts[at];
      if (drawn.has(at) || isHidden) continue;
      drawn.add(at);
      next.push(...holds.filter((child) => /^(?:stop|mark)$/.test(this.parts[child].name) || DRAWN.has(this.parts[child].name)));
      next.push(...links.map(({ to }) => this.named.get(to)));
    }
    return drawn;
  }

  /** All of it as it is written. */
  text() {
    const drawn = this.drawn();
    // There is one sign, and it goes to the first place for it that is drawn.
    const place = this.out.find(({ part, isMark }) => isMark && drawn.has(part));
    const inside = this.out
      .filter((one) => !one.isMark || one === place)
      .map(({ text }) => text)
      .join('');
    return this.painted ? `<g${this.painted}>${inside}</g>` : inside;
  }
}

/**
 * Reads the drawing `svg`. Gives what is wrong with it, each as the rest of a sentence that begins with its name, and where
 * nothing is, the `drawing`: how large it is, and what is `inside`, written anew.
 */
export function readDrawing(svg) {
  const size = bytesOf(svg);
  if (size > LIMITS.drawing) {
    return { problems: [`is ${Math.ceil(size / 1024)} KB and can be ${LIMITS.drawing / 1024} KB: make it simpler, with fewer points and shapes`] };
  }
  const it = new Reading();
  it.read(svg);
  const problems = [...it.problems];
  if (problems.length > 0) return { problems };
  return { problems, drawing: { box: it.box, inside: it.text(), ...(it.slice && { slice: it.slice }) } };
}

/** What a picture of a kind of thing in `color` has for the names `@color`, `@light` and `@dark`. */
export const shadesOf = (color) => ({ color, light: toward(color, WHITE, SHADE), dark: toward(color, BLACK, SHADE) });

/** Whether the drawing `svg` has the color of what it is a picture of anywhere, by one of those names. */
export const hasOwnColor = (svg) => /@(?:color|light|dark)\b|currentcolor/i.test(svg);

/**
 * What is inside a drawing in the colors `inks`, each by the name it has there, with `own` before the names of its parts, so
 * that two drawings on a page don't mix. `sign` are the lines of the sign that goes where the drawing has a place for one.
 */
export function filled({ inside }, inks, own, { sign } = {}) {
  const named = (name, much) => (much === undefined ? inks[name] : toward(inks.window, inks[name], much / 100));
  return inside
    .replace(/(<g [^>]*>)~mark<\/g>/, (_, group) => (sign ? `${group}${sign}</g>` : ''))
    .replace(COLOR, (_, said) => {
      const [, name, much] = /^@([a-z]+)(?:-(\d+))?$/.exec(said) ?? [];
      return `"${hex(name ? named(name, much) : parse(said))}"`;
    })
    .replaceAll('~', own);
}
