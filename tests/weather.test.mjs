// The weather behind a window. Where a flake is follows from its number and the time alone, as in Glint, so a picture of it is
// the same each time it is made, here and in a browser.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WHITE, dress, hex, inksOf, luminance, parse, toward } from '../scripts/colors.mjs';
import { STYLE } from '../scripts/format.mjs';
import { chance, weatherOf } from '../scripts/weather.mjs';
import { isSound } from './svg.mjs';

const WEATHERS = STYLE.find(({ key }) => key === 'weather').values.map(({ value }) => value).filter((one) => one !== 'none');

/** The parts of a `weather` in a window with Glint's own colors. */
function parts(weather, { dark = true, amount = 0.5, wide = 840, high = 525, color } = {}) {
  const { window, palette } = dress({}, dark);
  const drawn = weatherOf(weather, { wide, high, amount, color, t: window, inks: inksOf(window, palette, 'kinds'), font: '&#39;Mono&#39;, sans-serif' });
  return isSound(`<svg>${drawn}</svg>`, weather).slice(1);
}
/** How many flakes, lines or letters there are of it. */
const many = (elements) => elements.reduce((sum, { is, words }) => sum + (is.x ?? is.d?.replace(/[^M]/g, ' ').trim() ?? ' ').split(/\s+/).length + words.length, 0);

test('a number belongs to a thing about a flake, and is the one Glint has for it', () => {
  // As crates/glint-kit/src/art/weather.rs makes it, in numbers of 32 bits.
  const wraps = (value) => value & 0xffffffffn;
  const glints = (i, of) => {
    let mixed = wraps(BigInt(i) * 0x9e3779b9n) ^ wraps(BigInt(of + 1) * 0x85ebca6bn);
    mixed ^= mixed >> 16n;
    mixed = wraps(mixed * 0x7feb352dn);
    mixed ^= mixed >> 15n;
    mixed = wraps(mixed * 0x846ca68bn);
    mixed ^= mixed >> 16n;
    return Number(mixed >> 8n) / 2 ** 24;
  };
  let sum = 0;
  for (let i = 0; i < 900; i += 1) {
    for (let of = 0; of < 10; of += 1) {
      const it = chance(i, of);
      assert.equal(it, glints(i, of), `${i}, ${of}`);
      assert.ok(it >= 0 && it < 1);
      sum += it / 9000;
    }
  }
  assert.ok(Math.abs(sum - 0.5) < 0.02, `they are about even: ${sum}`);
});

test('every weather is drawn, in the dark and in the light', () => {
  assert.ok(WEATHERS.length >= 9);
  for (const dark of [true, false]) {
    const seen = new Set();
    for (const weather of WEATHERS) {
      const drawn = () => JSON.stringify(parts(weather, { dark }).map(({ name, is }) => [name, is]));
      assert.ok(!seen.has(drawn()), `${weather} looks as another one does`);
      seen.add(drawn());
      assert.equal(drawn(), drawn(), `${weather} is the same each time`);
    }
  }
});

test('every flake is somewhere in the room or just out of it', () => {
  for (const weather of WEATHERS) {
    for (const { name, is } of parts(weather, { amount: 1 })) {
      const [x, y] = name === 'circle' ? [is.cx, is.cy] : (/translate\(([-\d.]+) ([-\d.]+)\)/.exec(is.transform) ?? []).slice(1);
      if (x === undefined) continue;
      assert.ok(Number(x) >= -70 && Number(x) <= 910 && Number(y) >= -50 && Number(y) <= 575, `${weather} at ${x}, ${y}`);
      for (const strength of [is['fill-opacity'], is['stroke-opacity']]) assert.ok(strength === undefined || (Number(strength) > 0 && Number(strength) <= 1), `${weather}: ${strength}`);
    }
  }
});

test('there is more of it the stronger it is, and never too much', () => {
  for (const weather of WEATHERS) {
    const [little, some, much] = [0.1, 0.5, 1].map((amount) => many(parts(weather, { amount })));
    assert.ok(little < some && some < much, `${weather}: ${little}, ${some}, ${much}`);
  }
  assert.equal(parts('snow', { amount: 1, wide: 90_000 }).length, 900);
  assert.equal(parts('snow', { amount: 1, wide: 1 }).length, 0);
});

test('what is white in the dark is a shade in the light', () => {
  for (const weather of ['snow', 'rain', 'stars']) {
    const light = (dark) => luminance(parse(Object.values(parts(weather, { dark })[0].is).find((value) => /^#[0-9a-f]{6}$/.test(value))));
    assert.ok(light(true) > 0.8, `${weather} in the dark`);
    assert.ok(light(false) < 0.6, `${weather} in the light`);
  }
  // Leaves are red, orange and yellow whatever the window is.
  const colors = new Set(parts('leaves', { amount: 1 }).map(({ is }) => is.fill));
  assert.equal(colors.size, 3);
  assert.ok(!colors.has(hex([255, 255, 255])));
});

test('a color that is chosen for it is the one it has, with two lighter ones', () => {
  const chosen = [40, 120, 200];
  const ones = [chosen, toward(chosen, WHITE, 0.3), toward(chosen, WHITE, 0.55)].map(hex);
  for (const weather of WEATHERS) {
    for (const dark of [true, false]) {
      const elements = parts(weather, { dark, color: chosen, amount: 1 });
      const colors = new Set(elements.flatMap(({ is }) => [is.fill, is.stroke]).filter((color) => color?.startsWith('#')));
      assert.ok(colors.has(ones[0]), `${weather} has it`);
      for (const color of colors) assert.ok(ones.includes(color), `${weather} is ${color} too`);
      const where = (of) => of.map(({ name, is: { fill, stroke, ...is } }) => [name, is]);
      assert.deepEqual(where(elements), where(parts(weather, { dark, amount: 1 })), `${weather} is where it is without`);
    }
  }
  assert.equal(new Set(parts('leaves', { color: chosen, amount: 1 }).map(({ is }) => is.fill)).size, 3);
});
