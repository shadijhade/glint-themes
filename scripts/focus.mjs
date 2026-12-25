// Which part of a long drawing a cover shows, which has room for a small one alone: the part that has the most in it. What a
// theme has behind a head is near the end of that, as a narrow head shows it, but seldom at the very end. Glint finds it in the
// same way (crates/glint-kit/src/art/focus.rs there).
//
// It is looked for in a small picture of the drawing, where the dots of a print and the grain of paper are gone, and what they
// make up is still there. Nothing here can draw one but this module, which needs no more than where the colors are: a gradient
// is the color in its middle, and a mask hides nothing.

import { parse } from './colors.mjs';
import { filled } from './drawings.mjs';

/** How much of a drawing is looked at, from its end, in heights of it: a little more than the narrowest head shows. */
const FAR = 4;
/** How many pixels high it is then, and how many of those wide a part of it is: about as wide for its height as a cover. */
const HIGH = 34;
const WIDE = 27;
/** How many times as much there has to be in a part as at the end, for that to be shown instead. */
const MORE = 1.2;
/** How much what is at the edges of a part counts, of what is in its middle. */
const AT_EDGE = 0.25;
/** In how many lines a row of pixels is drawn. */
const LINES = 3;

/**
 * How far from the end of a drawing the part of it ends that has the most in it, where a part is so `wide`: both in heights of
 * the drawing. `versions` are that for the light and that for the dark, or the only one, each a `[drawing, inks, ground]`: what
 * it is, the colors that can be named in it, and the one it is on. All of them are to show the same place.
 */
export function aside(versions, wide) {
  const middle = centerOf(versions);
  return middle === undefined ? 0 : Math.max(0, middle - wide / 2);
}

/** Where the middle of that part is, in heights of the drawing from its end. Nothing where the end is what there is to see. */
export function centerOf(versions) {
  const seen = versions.map((version) => detailOf(...version));
  const both = seen[0].map((_, at) => seen.reduce((sum, columns) => sum + (columns[at] ?? 0), 0));
  const begins = fullest(both);
  return begins === undefined ? undefined : (begins + WIDE / 2) / HIGH;
}

/** How much there is to see in each column of a drawing, from its end. */
function detailOf(own, inks, ground) {
  const [x, y, across, high] = own.box;
  const far = Math.min(high * FAR, across);
  const scale = HIGH / high;
  const columns = Math.max(1, Math.round(far * scale));
  const picture = new Picture(columns, HIGH, ground);
  const tree = read(filled(own, inks, ''));
  picture.draw(tree, { ...PLAIN, move: [scale, 0, 0, scale, -(x + across - far) * scale, -y * scale] });
  return picture.detail().reverse();
}

/** Which column the part of `columns` begins with that has the most in it. Nothing where the first part has nearly as much. */
export function fullest(columns) {
  const counts = Array.from({ length: WIDE }, (_, at) => 1 - (1 - AT_EDGE) * (((at + 0.5) / WIDE) * 2 - 1) ** 2);
  const sums = Array.from({ length: Math.max(0, columns.length - WIDE + 1) }, (_, from) => counts.reduce((sum, count, at) => sum + count * columns[from + at], 0));
  const most = sums.indexOf(Math.max(...sums));
  return sums.length > 0 && sums[most] > sums[0] * MORE ? most : undefined;
}

// ----------------------------------------------------------------------------------------------------------- What is drawn

const TAG = /<(\/?)([a-zA-Z]+)((?:\s+[\w:.-]+="[^"]*")*)\s*(\/?)>/g;

/** A drawing as a tree, with all that has a name in it by that. */
function read(text) {
  const root = { name: 'g', is: {}, inside: [] };
  const named = new Map();
  const open = [root];
  for (const [, ends, name, said, isEmpty] of text.matchAll(TAG)) {
    if (ends) {
      if (open.length > 1) open.pop();
      continue;
    }
    const element = { name, is: Object.fromEntries([...said.matchAll(/([\w:.-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value])), inside: [] };
    open.at(-1).inside.push(element);
    if (element.is.id) named.set(element.is.id, element);
    if (!isEmpty) open.push(element);
  }
  return { root, named };
}

/** How something is drawn that says nothing of it. */
const PLAIN = { move: [1, 0, 0, 1, 0, 0], fill: '#000000', stroke: 'none', width: 1, rule: 'nonzero', all: 1, inFill: 1, inStroke: 1 };
/** What isn't drawn where it stands. */
const KEPT = new Set(['defs', 'symbol', 'clipPath', 'mask', 'linearGradient', 'radialGradient']);

const number = (value, usual = 0) => {
  const read = Number.parseFloat(value);
  return Number.isNaN(read) ? usual : read;
};
const after = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
const at = ([a, b, c, d, e, f], [x, y]) => [a * x + c * y + e, b * x + d * y + f];

/** What a `transform` says, one after the other. */
function moved(from, said = '') {
  let move = from;
  for (const [, what, inside] of said.matchAll(/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g)) {
    const [a = 0, b, c = 0, ...more] = inside.trim().split(/[\s,]+/).map(Number);
    const turn = (a * Math.PI) / 180;
    if (what === 'matrix') move = after(move, [a, b, c, ...more]);
    else if (what === 'translate') move = after(move, [1, 0, 0, 1, a, b ?? 0]);
    else if (what === 'scale') move = after(move, [a, 0, 0, b ?? a, 0, 0]);
    else if (what === 'skewX') move = after(move, [1, 0, Math.tan(turn), 1, 0, 0]);
    else if (what === 'skewY') move = after(move, [1, Math.tan(turn), 0, 1, 0, 0]);
    else {
      const [sin, cos, x, y] = [Math.sin(turn), Math.cos(turn), b ?? 0, c];
      move = after(move, [cos, sin, -sin, cos, x - cos * x + sin * y, y - sin * x - cos * y]);
    }
  }
  return move;
}

/** The color of a fill or of a line, with how much of it there is: of a gradient, the one between its colors. */
function colorOf(said, named, deep = 0) {
  const gradient = named.get(/^url\(#([^)]+)\)$/.exec(said)?.[1]);
  if (!gradient) return said === 'none' ? undefined : [parse(said) ?? [0, 0, 0], 1];
  const stops = gradient.inside.filter(({ name }) => name === 'stop');
  if (stops.length === 0) return gradient.is.href && deep < 4 ? colorOf(`url(${gradient.is.href})`, named, deep + 1) : undefined;
  const colors = stops.map(({ is }) => [parse(is['stop-color']) ?? [0, 0, 0], number(is['stop-opacity'], 1)]);
  const much = colors.reduce((sum, [, share]) => sum + share, 0);
  if (much === 0) return undefined;
  return [[0, 1, 2].map((part) => colors.reduce((sum, [color, share]) => sum + color[part] * share, 0) / much), much / colors.length];
}

/** The outlines of a shape, each as its corners. A curve has some on its way. */
function outlinesOf({ name, is }) {
  const said = (...keys) => keys.map((key) => number(is[key]));
  if (name === 'path') return pathOf(is.d ?? '');
  if (name === 'rect') {
    const [x, y, wide, high] = said('x', 'y', 'width', 'height');
    return [[[x, y], [x + wide, y], [x + wide, y + high], [x, y + high], [x, y]]];
  }
  if (name === 'circle' || name === 'ellipse') {
    const [x, y, r] = said('cx', 'cy', 'r');
    const [wide, high] = name === 'circle' ? [r, r] : said('rx', 'ry');
    return [Array.from({ length: 25 }, (_, step) => [x + wide * Math.cos((step / 12) * Math.PI), y + high * Math.sin((step / 12) * Math.PI)])];
  }
  if (name === 'line') {
    const [x, y, right, bottom] = said('x1', 'y1', 'x2', 'y2');
    return [[[x, y], [right, bottom]]];
  }
  if (name === 'polyline' || name === 'polygon') {
    const all = (is.points ?? '').trim().split(/[\s,]+/).map(Number);
    const corners = Array.from({ length: all.length >> 1 }, (_, nth) => [all[nth * 2], all[nth * 2 + 1]]);
    return [name === 'polygon' ? [...corners, ...corners.slice(0, 1)] : corners];
  }
  return [];
}

/** How many numbers follow each letter of a path. */
const TAKES = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
const NEXT = /[\s,]*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/y;
/** Whether an arc is the large one, and which way it goes: a digit each, with nothing between them if one likes. */
const FLAG = /[\s,]*([01])/y;

/** The outlines a path draws. */
function pathOf(text) {
  const all = [];
  let [x, y, startX, startY, bentX, bentY, last] = [0, 0, 0, 0, 0, 0, ''];
  let outline = [];
  const begin = () => {
    if (outline.length > 1) all.push(outline);
    outline = [[x, y]];
  };
  const go = (toX, toY) => {
    [x, y] = [toX, toY];
    outline.push([x, y]);
  };
  const bend = (x1, y1, x2, y2, toX, toY) => {
    const [fromX, fromY] = [x, y];
    for (let step = 1; step <= 8; step += 1) {
      const [t, u] = [step / 8, 1 - step / 8];
      const on = (a, b, c, d) => u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
      go(on(fromX, x1, x2, toX), on(fromY, y1, y2, toY));
    }
    [bentX, bentY] = [x2, y2];
  };
  for (const [, letter, rest] of text.matchAll(/([a-zA-Z])([^a-zA-Z]*(?:[eE][-+]?\d[^a-zA-Z]*)*)/g)) {
    const kind = letter.toUpperCase();
    const isNear = letter !== kind;
    let from = 0;
    const take = (rule) => {
      rule.lastIndex = from;
      const found = rule.exec(rest);
      if (found) from = rule.lastIndex;
      return found ? Number(found[1]) : undefined;
    };
    if (kind === 'Z') {
      go(startX, startY);
      last = kind;
      continue;
    }
    for (let nth = 0; ; nth += 1) {
      const some = Array.from({ length: TAKES[kind] ?? 0 }, (_, which) => take(kind === 'A' && (which === 3 || which === 4) ? FLAG : NEXT));
      if (some.length === 0 || some.includes(undefined)) break;
      const [ox, oy] = isNear ? [x, y] : [0, 0];
      const isAfter = (kinds) => kinds.includes(last);
      if (kind === 'M' && nth === 0) {
        [x, y] = [ox + some[0], oy + some[1]];
        [startX, startY] = [x, y];
        begin();
      } else {
        if (outline.length === 0 || last === 'Z') begin();
        if (kind === 'M' || kind === 'L') go(ox + some[0], oy + some[1]);
        else if (kind === 'H') go(ox + some[0], y);
        else if (kind === 'V') go(x, oy + some[0]);
        else if (kind === 'C') bend(ox + some[0], oy + some[1], ox + some[2], oy + some[3], ox + some[4], oy + some[5]);
        else if (kind === 'S') {
          const [nearX, nearY] = isAfter('CS') ? [x * 2 - bentX, y * 2 - bentY] : [x, y];
          bend(nearX, nearY, ox + some[0], oy + some[1], ox + some[2], oy + some[3]);
        } else if (kind === 'Q' || kind === 'T') {
          const [midX, midY] = kind === 'Q' ? [ox + some[0], oy + some[1]] : isAfter('QT') ? [x * 2 - bentX, y * 2 - bentY] : [x, y];
          const [toX, toY] = [ox + some.at(-2), oy + some.at(-1)];
          const near = (a, b) => a + ((b - a) * 2) / 3;
          bend(near(x, midX), near(y, midY), near(toX, midX), near(toY, midY), toX, toY);
          [bentX, bentY] = [midX, midY];
        } else if (kind === 'A') for (const [toX, toY] of arcOf([x, y], some, [ox + some[5], oy + some[6]])) go(toX, toY);
      }
      last = kind;
    }
  }
  if (outline.length > 1) all.push(outline);
  return all;
}

/** Some places on the way of an arc from one place `to` another, the last of them there. */
function arcOf([fromX, fromY], [rx, ry, turned, isLarge, isSweeping], to) {
  const turn = (turned * Math.PI) / 180;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const [halfX, halfY] = [(fromX - to[0]) / 2, (fromY - to[1]) / 2];
  const [x, y] = [cos * halfX + sin * halfY, -sin * halfX + cos * halfY];
  let [wide, high] = [Math.abs(rx), Math.abs(ry)];
  if (wide === 0 || high === 0) return [to];
  const least = Math.sqrt((x / wide) ** 2 + (y / high) ** 2);
  if (least > 1) [wide, high] = [wide * least, high * least];
  const over = (wide * y) ** 2 + (high * x) ** 2;
  const much = Math.sqrt(Math.max(0, ((wide * high) ** 2 - over) / over)) * (isLarge === isSweeping ? -1 : 1);
  const [midX, midY] = [(much * wide * y) / high, (-much * high * x) / wide];
  const begins = Math.atan2((y - midY) / high, (x - midX) / wide);
  let far = Math.atan2((-y - midY) / high, (-x - midX) / wide) - begins;
  if (isSweeping && far < 0) far += Math.PI * 2;
  if (!isSweeping && far > 0) far -= Math.PI * 2;
  const [centerX, centerY] = [cos * midX - sin * midY + (fromX + to[0]) / 2, sin * midX + cos * midY + (fromY + to[1]) / 2];
  const steps = 12;
  return Array.from({ length: steps }, (_, step) => {
    if (step === steps - 1) return to;
    const angle = begins + (far * (step + 1)) / steps;
    const [onX, onY] = [wide * Math.cos(angle), high * Math.sin(angle)];
    return [cos * onX - sin * onY + centerX, sin * onX + cos * onY + centerY];
  });
}

// ------------------------------------------------------------------------------------------------------------- The picture

class Picture {
  constructor(wide, high, ground) {
    [this.wide, this.high] = [wide, high];
    this.pixels = Array.from({ length: wide * high }, () => [...ground]);
  }

  /** Draws `element` and all that is in it, as far as `how` says nothing else. */
  draw({ root, named }, how, element = root, deep = 0) {
    const { name, is } = element;
    if (KEPT.has(name) || deep > 24) return;
    const own = {
      move: moved(how.move, is.transform),
      fill: is.fill ?? how.fill,
      stroke: is.stroke ?? how.stroke,
      width: number(is['stroke-width'], how.width),
      rule: is['fill-rule'] ?? how.rule,
      all: how.all * number(is.opacity, 1),
      inFill: number(is['fill-opacity'], how.inFill),
      inStroke: number(is['stroke-opacity'], how.inStroke),
    };
    if (name === 'use') {
      const used = named.get((is.href ?? is['xlink:href'] ?? '').slice(1));
      if (!used) return;
      const there = { ...own, move: after(own.move, [1, 0, 0, 1, number(is.x), number(is.y)]) };
      if (used.name === 'symbol') for (const one of used.inside) this.draw({ root, named }, there, one, deep + 1);
      else this.draw({ root, named }, there, used, deep + 1);
      return;
    }
    if (name === 'g') {
      for (const one of element.inside) this.draw({ root, named }, own, one, deep + 1);
      return;
    }
    const outlines = outlinesOf(element);
    const [fill, line] = [colorOf(own.fill, named), colorOf(own.stroke, named)];
    if (fill && name !== 'line') this.fill(outlines.map((outline) => outline.map((corner) => at(own.move, corner))), own.rule, fill[0], fill[1] * own.all * own.inFill);
    if (line && own.width > 0) this.fill(outlines.flatMap((outline) => beside(outline, own.width / 2)).map((side) => side.map((corner) => at(own.move, corner))), 'nonzero', line[0], line[1] * own.all * own.inStroke);
  }

  /** Lays `much` of a `color` over what is inside of these `outlines`. */
  fill(outlines, rule, color, much) {
    if (!(much > 0)) return;
    const edges = outlines.flatMap((outline) =>
      outline.flatMap(([x, y], nth) => {
        const [toX, toY] = outline[(nth + 1) % outline.length];
        if (y === toY || !Number.isFinite(x + y + toX + toY)) return [];
        return [y < toY ? { x, y, toY, turn: 1, lean: (toX - x) / (toY - y) } : { x: toX, y: toY, toY: y, turn: -1, lean: (x - toX) / (y - toY) }];
      }),
    );
    if (edges.length === 0) return;
    const [top, foot] = [Math.max(0, Math.floor(Math.min(...edges.map(({ y }) => y)))), Math.min(this.high, Math.ceil(Math.max(...edges.map(({ toY }) => toY))))];
    for (let row = top; row < foot; row += 1) {
      const covered = new Float64Array(this.wide);
      for (let line = 0; line < LINES; line += 1) {
        const y = row + (line + 0.5) / LINES;
        const crossed = edges.filter((edge) => edge.y <= y && y < edge.toY).map((edge) => [edge.x + (y - edge.y) * edge.lean, edge.turn]).sort((a, b) => a[0] - b[0]);
        let turns = 0;
        for (let nth = 0; nth < crossed.length - 1; nth += 1) {
          turns += crossed[nth][1];
          if (rule === 'evenodd' ? nth % 2 === 0 : turns !== 0) cover(covered, crossed[nth][0], crossed[nth + 1][0]);
        }
      }
      covered.forEach((share, column) => {
        if (share === 0) return;
        const pixel = this.pixels[row * this.wide + column];
        const seen = Math.min(1, (share / LINES) * much);
        for (const part of [0, 1, 2]) pixel[part] += (color[part] - pixel[part]) * seen;
      });
    }
  }

  /** How much there is to see in each column: how much the colors change from each pixel to those around it. */
  detail() {
    const { wide, high, pixels } = this;
    const apart = (one, other) => one.reduce((sum, part, nth) => sum + (part - other[nth]) ** 2, 0);
    return Array.from({ length: wide }, (_, x) => {
      if (x === 0 || x === wide - 1) return 0;
      let sum = 0;
      for (let y = 1; y < high - 1; y += 1) {
        const here = y * wide + x;
        sum += Math.sqrt(apart(pixels[here - 1], pixels[here + 1]) + apart(pixels[here - wide], pixels[here + wide]));
      }
      return sum;
    });
  }
}

/** Adds how much of each pixel of a row is between `from` and `to`. */
function cover(row, from, to) {
  const [start, end] = [Math.max(0, from), Math.min(row.length, to)];
  for (let x = Math.floor(start); x < end; x += 1) row[x] += Math.min(x + 1, end) - Math.max(x, start);
}

/** The sides of a line along `outline`, which goes so `far` out from it: each stretch of it as a box. */
function beside(outline, far) {
  return outline.slice(1).flatMap(([toX, toY], nth) => {
    const [x, y] = outline[nth];
    const long = Math.hypot(toX - x, toY - y);
    if (long === 0) return [];
    const [sideX, sideY] = [(-(toY - y) / long) * far, ((toX - x) / long) * far];
    return [[[x + sideX, y + sideY], [toX + sideX, toY + sideY], [toX - sideX, toY - sideY], [x - sideX, y - sideY]]];
  });
}
