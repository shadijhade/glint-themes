// The covers and the banners. As with the windows, whether one looks right has to be looked at. What is said here is what each
// shows of a theme, and where: it is the same that Glint shows on its wall.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { readArt } from '../scripts/art.mjs';
import { readDrawing } from '../scripts/drawings.mjs';
import { HERE, themesIn } from '../scripts/files.mjs';
import { aside, centerOf, fullest } from '../scripts/focus.mjs';
import { modesOf } from '../scripts/format.mjs';
import { BANNER, COVER, banner, poster } from '../scripts/poster.mjs';
import { isSound, readSvg } from './svg.mjs';

const art = readArt();
const sample = JSON.parse(readFileSync(join(HERE, 'site', 'sample.json'), 'utf8')).themes;
const own = themesIn().themes.map(({ text }) => JSON.parse(text.replace(/^\ufeff/, '')));
const ROCKET = '\u{1f680}';
const MOON = '\u{1f319}';
/** A drawing for a head, twenty times as wide as it is high. */
const HEAD = '<svg viewBox="0 0 2000 100"><path d="M0 0h2000v100H0z" fill="#205080"/><path d="M1900 0h100v100h-100z" fill="#d08040"/></svg>';

const unescaped = (words) => words.replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(code));
const isNear = (is, was, said, by = 0.6) => assert.ok(Math.abs(is - was) <= by, `${said}: ${is}, not ${was}`);

/** What is written on a cover of a theme with this `style`, the emoji stuck on it among that: where each is, and how large. */
function written(style, { draw = poster, dark = true, name = 'Harbor', ...more } = {}) {
  const svg = draw({ name, ...more, style }, { dark, art });
  const all = isSound(svg, JSON.stringify(style)?.slice(0, 200)).filter((one) => one.name === 'text');
  const places = all.map(({ words, is }) => {
    const [size, x, y] = [is['font-size'], is.x, is.y].map(Number);
    const said = unescaped(words);
    // An emoji fills most of the place it has, and the line it stands on is a little under its middle.
    const [side, middle] = [size / 0.78, y - size * 0.36];
    return { said, size, x, y, stuck: { size: side, left: x - side / 2, right: x + side / 2, top: middle - side / 2, foot: middle + side / 2 } };
  });
  const [stuck, names] = [places.filter(({ said }) => /\p{Extended_Pictographic}/u.test(said)), places.filter(({ said }) => !/\p{Extended_Pictographic}/u.test(said))];
  return { svg, names, of: (draw) => stuck.find(({ said }) => said === draw)?.stuck };
}

// ----------------------------------------------------------------------------------------------------------------- All of it

test('each theme has a cover and a banner that are whole, in both modes', () => {
  for (const [draw, [wide, high]] of [[poster, COVER], [banner, BANNER]]) {
    for (const theme of [...own, ...sample]) {
      for (const dark of modesOf(theme)) {
        const [{ is }] = isSound(draw(theme, { dark, art }), theme.name);
        assert.deepEqual([is.viewBox, is.role], [`0 0 ${wide} ${high}`, 'img'], theme.name);
      }
    }
  }
});

test('the name is at one place by day and by night: the two are shown as one picture', () => {
  for (const draw of [poster, banner]) {
    for (const theme of [...own, ...sample].filter((one) => modesOf(one).length === 2)) {
      const words = theme.name.toLowerCase().split(/\s+/);
      const isName = (said) => words.includes(said.toLowerCase()) || said.toLowerCase() === theme.name.toLowerCase();
      const [night, day] = [true, false].map((dark) => {
        const texts = readSvg(draw(theme, { dark, art })).filter((one) => one.name === 'text' && isName(unescaped(one.words)));
        return texts.map(({ is }) => [is.x, is.y, is['font-size']].join(' '));
      });
      assert.ok(night.length > 0, theme.name);
      assert.deepEqual(night, day, theme.name);
    }
  }
});

test('a name is as large as it can be, and is broken where its letters are much larger then', () => {
  const sizes = (name, style) => written(style ?? {}, { name }).names.map(({ said, size }) => [said, size]);
  assert.deepEqual(sizes('Harbor'), [['Harbor', 58]]);
  const broken = sizes('Paper Lantern Festival');
  assert.deepEqual(broken.map(([said]) => said), ['Paper', 'Lantern', 'Festival']);
  assert.ok(broken.every(([, size]) => size > 50 && size === broken[0][1]), String(broken));
  // Its letters would be a little larger with a word in each line, and that is not worth it.
  assert.deepEqual(sizes('The Last Ferry').map(([said]) => said), ['The Last Ferry']);
  // A long one stays on one line, and has letters that can be read.
  const [[, small], ...none] = sizes('A name that has all of the forty letters');
  assert.ok(small >= 17 && small < 24 && none.length === 0, String(small));
  assert.deepEqual(sizes('Ink', { headCase: 'upper' }), [['INK', 58]]);
  assert.deepEqual(sizes('Ink', { headCase: 'lower' }), [['ink', 58]]);
});

test('what a stranger called a theme is text and nothing else', () => {
  for (const draw of [poster, banner]) {
    for (const name of ['</title><script>alert(1)</script>', '"onload="x', "a'&amp;b", '$& $1 $`']) {
      const { svg, names } = written({}, { draw, name });
      assert.doesNotMatch(svg, /<script|onload="/);
      assert.equal(names.map(({ said }) => said).join(' '), name);
      assert.equal(unescaped(readSvg(svg).find((one) => one.name === 'title').words), `${name}, in the dark`);
    }
  }
});

// ------------------------------------------------------------------------------------------------------- What is stuck on it

test('a figure stands at the foot, as large as there is room for', () => {
  const figure = { draw: ROCKET, on: 'breakout', at: 'top-end', x: 20, y: 0, size: 100, room: 700, strength: 100 };
  const { names, of } = written({ stickers: [figure] });
  const stands = of(ROCKET);
  isNear(stands.foot, COVER[1], 'its foot');
  isNear(stands.size, 180, 'how large it is');
  isNear(stands.right, COVER[0], 'it is as far from the side as a figure with nothing round it');
  assert.ok(names[0].y < stands.top + 60, 'the name is over it');
  // What is on every head is no figure: it keeps its place under the name, and as large as it is.
  const { of: always } = written({ stickers: [{ ...figure, room: 0 }] });
  isNear(always(ROCKET).size, 100, 'one that is always there');
  isNear(always(ROCKET).right, COVER[0] - 20, 'and is as far from the side as it was');
  assert.ok(always(ROCKET).foot < 250);
});

test('what stands beside a figure with less room for it is not there, nor what is on narrow heads instead of it', () => {
  const figure = { draw: ROCKET, on: 'head', at: 'top-end', x: 0, y: 0, size: 130, room: 600, strength: 100 };
  const more = (sticker) => written({ stickers: [figure, { draw: MOON, on: 'head', size: 60, strength: 100, ...sticker }] }).of(MOON);
  assert.equal(more({ at: 'top-end', x: 200, y: 10, room: 1400 }), undefined, 'it asks for a much wider head');
  assert.ok(more({ at: 'top-end', x: 0, y: 70, room: 600 }) !== undefined, 'a part of the figure is there with it');
  assert.equal(more({ at: 'top-start', x: 0, y: 40, room: 500 }), undefined);
});

test('what hangs from the top of a drawing stays there, and the name goes under it where it would be on it', () => {
  const lamp = (more) => ({ draw: ROCKET, on: 'head', at: 'top-end', x: 10, y: 0, size: 70, strength: 100, ...more });
  const { names, of } = written({ drawings: { head: HEAD }, stickers: [lamp()] });
  isNear(of(ROCKET).top, 0, 'its top');
  isNear(of(ROCKET).size, 70, 'how large it is');
  const usual = names[0].y;
  const { names: under, of: over } = written({ drawings: { head: HEAD }, stickers: [lamp({ at: 'top-start', x: 0, size: 90 }), lamp({ draw: MOON, at: 'top-start', x: 90, size: 90 })] });
  for (const draw of [ROCKET, MOON]) isNear(over(draw).top, 0, draw);
  assert.ok(under[0].y > usual + 60 && under[0].y - under[0].size > 85, `${under[0].y}, and usually ${usual}`);
});

test('a note is not on a cover, and what is faint lies under the files of a theme without a head', () => {
  assert.equal(written({ stickers: [{ draw: ROCKET, on: 'head', size: 13 }] }).of(ROCKET), undefined);
  const { of } = written({ head: 'hidden', stickers: [{ draw: ROCKET, on: 'files', at: 'bottom-end', x: 0, y: 0, size: 800, strength: 20 }] });
  assert.ok(of(ROCKET).size <= COVER[0] * 0.8 + 1 && of(ROCKET).size > 180, String(of(ROCKET).size));
  assert.equal(written({ head: 'hidden', stickers: [{ draw: ROCKET, on: 'head', size: 100 }] }).of(ROCKET), undefined);
});

test('where nothing is on the head the largest drawing stands there, and else the folder', () => {
  const look = (stickers) => written({ stickers });
  const hasFolder = ({ svg }) => svg.includes('<use ');
  assert.ok(hasFolder(look([])));
  const small = { draw: MOON, on: 'sidebar', at: 'bottom', size: 90, strength: 100 };
  const large = { draw: ROCKET, on: 'files', at: 'bottom-end', x: 12, y: 8, size: 300, strength: 100 };
  const stands = look([small, large]);
  const { of } = stands;
  assert.ok(!hasFolder(stands) && of(MOON) === undefined);
  isNear(of(ROCKET).foot, COVER[1] - 8, 'its foot');
  isNear(of(ROCKET).right, COVER[0] - 12, 'its side');
  assert.ok(of(ROCKET).size > 150 && of(ROCKET).size < 200, String(of(ROCKET).size));
  // A small one is as large as half of the room at the least.
  assert.ok(look([{ ...small, size: 40 }]).of(MOON).size > 100);
  // What hangs from the top of a window would hang from nothing here.
  assert.ok(hasFolder(look([{ ...large, at: 'top-end' }])));
});

test('the name on a banner is where the theme has a name, and beside what would be under it', () => {
  const on = (style) => written(style, { draw: banner });
  const [start] = on({}).names;
  assert.deepEqual([start.x, start.size], [28, 76]);
  isNear(start.y - start.size * 0.36, BANNER[1] / 2, 'its middle', 4);
  const [middle] = on({ headAlign: 'center' }).names;
  assert.ok(middle.x > 230 && middle.x < 280, String(middle.x));
  const stickers = [{ draw: ROCKET, on: 'head', at: 'top-start', x: 60, y: 0, size: 180, strength: 100 }];
  const { names, of } = on({ stickers });
  assert.ok(names[0].x >= of(ROCKET).right - 20, `${names[0].x} is on what ends at ${of(ROCKET).right}`);
});

// ------------------------------------------------------------------------------------------------ The part of a long drawing

/** A drawing a hundred high and `wide`, with a wheel in the middle of each of `at`. */
function wheels(wide, at) {
  const wheel = (x) => `<circle cx="${x}" cy="50" r="30" fill="#d03020"/><path d="M${x} 20v60M${x - 30} 50h60" stroke="#fff" stroke-width="8"/>`;
  return `<svg viewBox="0 0 ${wide} 100"><path d="M0 0h${wide}v100H0z" fill="#f0e0c0"/>${at.map(wheel).join('')}</svg>`;
}
const version = (svg) => [readDrawing(svg).drawing, {}, [30, 30, 40]];

test('a cover shows what there is to see in a long drawing', () => {
  const middle = (svg) => centerOf([version(svg)]);
  isNear(middle(wheels(2000, [1710])), 2.9, 'the wheel is not at the end', 0.08);
  assert.equal(middle(wheels(2000, [900])), undefined, 'what no head shows at its narrowest');
  assert.equal(middle(wheels(2000, [1710, 1950])), undefined, 'the end is as good as any other part with as much in it');
  assert.equal(middle(wheels(2000, [])), undefined);
  assert.equal(middle(wheels(60, [30])), undefined, 'all of it is there');
  // What is hardly there is hardly seen, whatever its colors are.
  const stripes = '<g opacity="0.02"><path d="M1610 0h10v100h-10zM1640 0h10v100h-10zM1670 0h10v100h-10z" fill="#fff"/></g>';
  assert.equal(middle(`<svg viewBox="0 0 2000 100">${stripes}<path d="M1950 0h50v100h-50z" fill="#c04020"/></svg>`), undefined);
});

test('the day and the night show the same part, and a wider cover has it in its middle', () => {
  const [day, night] = [version(wheels(2000, [1710])), version(wheels(2000, [1700]))];
  const first = aside([day, night], 0.8);
  isNear(first, 2.5, 'both', 0.12);
  assert.equal(aside([night, day], 0.8), first);
  isNear(first - aside([day, night], 1.6), 0.4, 'as much on both sides', 0.001);
  assert.equal(aside([day, night], 9), 0);
});

test('a part has to be much fuller than the end to be shown', () => {
  const having = (much) => Array.from({ length: 120 }, (_, at) => (at >= 60 && at < 87 ? much : 1));
  assert.deepEqual([1, 1.15, 2].map((much) => fullest(having(much))), [undefined, undefined, 60]);
  assert.equal(fullest([]), undefined);
});
