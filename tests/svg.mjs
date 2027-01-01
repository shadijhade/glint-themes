// Reads an SVG as strictly as a browser reads one it shows as an image, where one tag that isn't closed leaves nothing to see.

import assert from 'node:assert/strict';

const ENTITY = /&(?!(?:#\d+|#x[\da-f]+|amp|lt|gt|quot|apos);)/i;

/** The elements of `text` in their order, each `{ name, is, words, inside }`: its attributes, its text, and what it is in. */
export function readSvg(text) {
  const [elements, open] = [[], []];
  const tag = /<(\/?)([A-Za-z][\w:.-]*)((?:\s+[A-Za-z][\w:.-]*="[^"<]*")*)\s*(\/?)>/y;
  const wrong = (what, at) => new Error(`${what}: ${text.slice(Math.max(0, at - 40), at + 80)}`);
  let at = 0;
  while (at < text.length) {
    const next = text.indexOf('<', at);
    const words = text.slice(at, next < 0 ? undefined : next);
    if (ENTITY.test(words)) throw wrong('a bare &', at);
    if (open.length > 0) open.at(-1).words += words;
    else if (words.trim() !== '') throw wrong('text outside of everything', at);
    if (next < 0) break;
    if (text.startsWith('<!--', next)) {
      const end = text.indexOf('-->', next);
      if (end < 0) throw wrong('a note without an end', next);
      at = end + 3;
      continue;
    }
    tag.lastIndex = next;
    const found = tag.exec(text);
    if (!found) throw wrong('no tag', next);
    const [whole, isEnd, name, attributes, isEmpty] = found;
    if (isEnd) {
      if (open.pop()?.name !== name) throw wrong(`</${name}> closes something else`, next);
    } else {
      const is = {};
      for (const [, key, value] of attributes.matchAll(/([\w:.-]+)="([^"]*)"/g)) {
        if (Object.hasOwn(is, key)) throw wrong(`${key} is there twice`, next);
        if (ENTITY.test(value)) throw wrong('a bare &', next);
        is[key] = value;
      }
      const element = { name, is, words: '', inside: open.at(-1) };
      elements.push(element);
      if (!isEmpty) open.push(element);
    }
    at = next + whole.length;
  }
  if (open.length > 0) throw wrong(`<${open.at(-1).name}> is never closed`, text.length);
  if (elements[0]?.name !== 'svg' || elements.slice(1).some((element) => !element.inside)) throw wrong('not one <svg>', 0);
  return elements;
}

const DRAWS = new Set(
  (
    'svg title defs g symbol use path rect circle ellipse line polyline polygon text clipPath mask pattern linearGradient radialGradient stop ' +
    'filter feFlood feGaussianBlur feOffset feComponentTransfer feFuncR feFuncG feFuncB feFuncA feComposite feMerge feMergeNode feTurbulence feColorMatrix feBlend'
  ).split(' '),
);

/** That `text` is an SVG that is whole, asks for nothing from anywhere, and does nothing but draw. Gives its elements. */
export function isSound(text, where = '') {
  const elements = readSvg(text);
  const ids = elements.filter(({ is }) => is.id !== undefined).map(({ is }) => is.id);
  assert.equal(new Set(ids).size, ids.length, `${where}: an id is there twice`);
  for (const { name, is } of elements) {
    assert.ok(DRAWS.has(name), `${where}: <${name}> doesn't draw`);
    for (const [key, value] of Object.entries(is)) {
      assert.doesNotMatch(key, /^on|^style$|^xlink:/i, `${where}: ${key} on <${name}>`);
      if (key === 'xmlns') continue;
      if (key === 'font-family') {
        // Names in quotes, whatever is in them, and then the ones every computer has.
        assert.match(value.replaceAll('&#39;', "'"), /^(?:'[^'"\\\n]+', )+(?:system-ui, sans-serif|sans-serif|Consolas, monospace)$/, `${where}: ${key}="${value}"`);
        continue;
      }
      assert.doesNotMatch(value, /NaN|undefined|Infinity|\[object|null/, `${where}: ${key}="${value}" on <${name}>`);
      assert.doesNotMatch(value, /:\/\/|javascript:|data:/i, `${where}: ${key}="${value}" on <${name}>`);
      for (const [, id] of value.matchAll(/url\((?:#([^)]*))?/g)) assert.ok(ids.includes(id), `${where}: nothing is called ${id}`);
      if (/^(href|src)$/.test(key)) assert.ok(value.startsWith('#') && ids.includes(value.slice(1)), `${where}: ${key}="${value}"`);
    }
  }
  return elements;
}
