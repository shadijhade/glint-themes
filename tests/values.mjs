// Values for every kind of option, for the tests that go through all of them: some that one can have, and some that it can't.
// And every option there is, also those that stand within another, with what it takes to put one into a theme.

import { BACKDROP, LIMITS, MODE, ROLES, ROOT, STICKER, STOP, STYLE } from '../scripts/format.mjs';

export const MOON = "<svg viewBox='0 0 24 24'><path d='M9 3a9 9 0 1 0 12 12A9 9 0 0 1 9 3z' fill='@accent'/></svg>";
/** One blend of each kind. */
export const BLENDS = [
  'oklch(#1b1030, #7a2060 45%, #ff4d8d) at 135',
  'srgb(#1b1030, #7a2060, #ff4d8d)',
  'oklab(#abc 0%, #def 100%) at 0',
  'radial(#ff4d8d, #1b1030 at 50% 0% ellipse in oklab)',
  'conic(#ff4d8d, #1b1030 from 45 in oklch)',
  'mesh(2x2: #1b1030, #7a2060 +10 -50, #102040, #ff4d8d)',
  'mesh(3x2 oklch: #1b1030, #7a2060, #102040, #ff4d8d, #abc, #def)',
];
const STEPS = [['set', 'r0', '@accent'], ['noise', 'r1', 'uv', [4, 4.5]], ['mix', 'r0', 'r0', '#102030', 'r1']];
const wordsOf = ({ values }) => values.map(({ value }) => value);
const first = (options) => ({ [options[0].key]: RIGHT[options[0].type](options[0])[0] });

/** What an option of each kind can be. */
export const RIGHT = {
  text: () => ['Some words'],
  tags: () => [['one', 'two words', 'three-3', '\u00e9t\u00e9'], []],
  choice: wordsOf,
  list: (is) => [[], wordsOf(is)],
  color: () => ['#ABC', '#a0b1c2'],
  fill: () => ['#abc', '#AABBCC', '#a0b1c2 to #def', '#abc to #def at 0', '#000000 to #FFFFFF at 359'],
  ink: () => ['#abc', ...wordsOf({ values: ROLES })],
  percent: () => [0, 1, 100],
  number: ({ least, most }) => [least, Math.max(least, 1), most],
  switch: () => [true, false],
  motif: () => ['cat', 'words:Hello there', 'own:moon', '\u{1f308}', '\u{1f469}\u200d\u{1f680}', '\u2602\ufe0f', '1\ufe0f\u20e3'],
  stickers: () => [[], [{ draw: 'cat' }, { draw: 'cat' }]],
  drawings: () => [{}, { moon: MOON, scene: MOON, 'folder-music': MOON, 'ext-rs': MOON, 'frame-card': MOON }],
  palette: () => [{}, { accent: '#abc' }],
  blend: ({ canBeTwo }) => [...BLENDS, ...(canBeTwo ? ['#abc to #def', '#abc to #def at 90'] : [])],
  anyFill: () => [...RIGHT.fill(), ...BLENDS],
  group: ({ options, canBeTrue }) => [{}, first(options), ...(canBeTrue ? [true] : [])],
  records: ({ options, needs, most }) => {
    const one = { [needs]: RIGHT[options.find(({ key }) => key === needs).type](options.find(({ key }) => key === needs))[0] };
    return [[], [one], Array(most).fill(one)];
  },
  pair: ({ usual, ends }) => [usual, ends.map(([, least]) => least), ends.map(([, , most]) => most)],
  mote: (is) => [...wordsOf(is), ...RIGHT.motif()],
  motifs: ({ most }) => [[], ['cat', 'own:moon'], Array(most).fill('cat')],
  inks: () => [[], ['accent', '#fff'], Array(LIMITS.inks).fill('pink')],
  ownDrawing: () => ['own:moon'],
  preset: wordsOf,
  backdrop: ({ options }) => [...wordsOf(options[0]), { kind: 'aurora', strength: 20 }, { kind: 'custom', ops: STEPS }],
  ops: () => [STEPS, [['set', 'r7', -10000]], Array(LIMITS.ops).fill(['add', 'r0', 'r0', 1])],
  hour: () => [0, 6.5, 23.99],
  colors: () => [{}, { accent: '#abc', windowFill: BLENDS[0], syntax: { keyword: '#abc' } }],
  cycle: () => [{ stops: [{ hour: 6 }, { hour: 20 }] }, { stops: Array.from({ length: LIMITS.stops }, (_, nth) => ({ hour: nth })) }],
};

/** And what it can't. */
export const WRONG = {
  text: ({ longest }) => ['x'.repeat(longest + 1), 5],
  tags: () => [['a', 'b', 'c', 'd', 'e', 'f'], ['Dark'], ['a', 'a'], ['x'.repeat(17)], 'dark'],
  choice: () => ['nope', 1, ''],
  list: () => ['new', ['nope'], ['new', 'new']],
  color: () => ['#abcd', 'red', 5, '#abc to #def'],
  fill: () => ['#abc to red', '#abc TO #def', '#abc to #def at 360', '#abc, #def', '#abc to #def at -5', 5, BLENDS[0]],
  ink: () => ['nope', 'red green', '#abcd', 5],
  percent: () => [-1, 101, 0.5, '5'],
  number: ({ least, most }) => [least - 1, most + 1, least + 0.5, String(most)],
  switch: () => ['true', 1],
  motif: () => ['Cat', 'cta', 'words:', 'own:My moon', '', 5],
  stickers: () => ['cat', ['cat'], [{}], [{ draw: 'cat', nope: 1 }], Array(LIMITS.stickers + 1).fill({ draw: 'cat' })],
  drawings: () => ['x', { Moon: MOON }, { moon: 'x' }, { moon: 5 }, { folder: 'x' }],
  palette: () => [{ accent: 'red' }, { nope: '#abc' }, []],
  blend: ({ canBeTwo }) => ['#abc', 'oklch(#abc)', 'oklch(#abc, red)', 'mesh(2x2: #abc, #def)', 'OKLCH(#abc, #def)', 'conic(#abc, #def from 360)', 5, ...(canBeTwo ? [] : ['#abc to #def'])],
  anyFill: () => ['red', 5, 'oklch(#abc)', '#abc to #def at 360', 'mesh(2x2: #abc, #def)'],
  group: ({ options, canBeTrue }) => ['x', 5, [], { nope: 1 }, { [options[0].key]: null }, canBeTrue ? false : true],
  records: ({ needs, most }) => ['x', ['x'], [{}], [{ nope: 1 }], Array(most + 1).fill({ [needs]: 'disk' })],
  pair: ({ ends }) => [5, [1], [1, 2, 3], ['1', 2], [ends[0][1] - 1, ends[1][1]], [ends[0][1], ends[1][2] + 1], [1.5, 2]],
  mote: () => ['Disk', 'dsk', '', 5],
  motifs: ({ most }) => ['cat', ['Cat'], [5], Array(most + 1).fill('cat')],
  inks: () => ['accent', ['nope'], [5], Array(LIMITS.inks + 1).fill('pink')],
  ownDrawing: () => ['moon', 'cat', 'own:', 'own:My moon', 'words:Hi', 5],
  preset: () => ['nope', 5],
  backdrop: () => ['nope', 'custom', 5, {}, { kind: 'custom' }, { kind: 'aurora', ops: STEPS }, { kind: 'aurora', nope: 1 }, []],
  ops: () => [
    ...['x', [], ['set'], [['set', 'r0']], [['set', 'r8', 1]], [['nope', 'r0', 1]], [['set', 'r0', 'red']], [['set', 'r0', 10001]], [['set', 'r0', [1, 2, 3, 4, 5]]]],
    ...[[['add', 'r0', 1]], [['set', 'r0', 1, 2]], [['set', 'r0', '@nope']], Array(LIMITS.ops + 1).fill(['add', 'r0', 'r0', 1])],
  ],
  hour: () => [-1, 24, '6:30', 'six'],
  colors: () => ['#abc', { accent: 'red' }, { nope: 1 }, { corners: 'round' }],
  cycle: () => [[], {}, { stops: [] }, { stops: [{ hour: 6 }] }, { stops: [{ hour: 6 }, {}] }, { stops: [{ hour: 6 }, { hour: 25 }] }, { stops: [{ hour: 6 }, { hour: 7 }], nope: 1 }],
};

/**
 * Every option there is, as `{ is, path, put }`: `put(value)` is a theme, without its name, in which the option has that value.
 * `styled` makes one of a style. What stands in several places, such as what glass is made of, is gone into once.
 */
export function everyOption(styled) {
  const seen = new Set();
  const walk = (options, path, put) =>
    options.flatMap((is) => {
      const into = (value) => put({ [is.key]: value });
      const here = { is, path: [...path, is.key].join('.'), put: into };
      const inner = is.type === 'cycle' ? STOP : is.type === 'backdrop' ? BACKDROP : ['group', 'records'].includes(is.type) ? is.options : undefined;
      if (!inner || seen.has(inner)) return [here];
      seen.add(inner);
      if (is.type === 'group') return [here, ...walk(inner, [...path, is.key], into)];
      if (is.type === 'records') return [here, ...walk(inner, [...path, is.key], (one) => into([{ [is.needs]: 'disk', ...one }]))];
      if (is.type === 'cycle') return [here, ...walk(inner, [...path, is.key], (one) => into({ stops: [{ hour: 6, ...one }, { hour: 20.5 }] }))];
      return [here, ...walk(inner, [...path, is.key], (one) => into({ kind: one.ops ? 'custom' : 'aurora', ...one }))];
    });
  return [
    ...walk(ROOT.filter(({ type }) => type !== 'style'), [], (one) => ({ ...styled({}), ...one })),
    ...walk(STYLE, ['style'], styled),
    ...walk(MODE, ['style', 'dark'], (one) => styled({ dark: one })),
    ...walk(STICKER, ['style', 'stickers'], (one) => styled({ stickers: [{ draw: 'cat', ...one }] })),
  ];
}
