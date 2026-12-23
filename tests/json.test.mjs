// The reader of JSON: it reads what JSON.parse reads, and of what isn't right it says where that is and what to write instead.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeOf, plain, read } from '../scripts/json.mjs';

/** What is wrong with `text`, each with its line and column before it. */
const wrong = (text) =>
  read(text).problems.map(({ at, said }) => {
    const { line, column } = placeOf(text, at);
    return `${line}:${column} ${said}`;
  });

/** That `text` has these mistakes, and what is read of it all the same. */
function mends(text, said, value) {
  assert.deepEqual(wrong(text), said, text);
  if (value !== undefined) assert.deepEqual(plain(read(text).root), value, text);
}

test('what is right reads as JSON.parse reads it', () => {
  const texts = [
    '{}',
    '[]',
    ' \t\r\n{ "a" : 1 }\r\n',
    '{"a":[1,-2.5,3e2,0,true,false,null,"x",{}],"b":{"c":"\\u00e9\\n\\"\\\\\\/"}}',
    '{"__proto__":{"name":"x"},"constructor":1}',
    '"alone"',
  ];
  for (const text of texts) {
    assert.deepEqual(wrong(text), [], text);
    assert.deepEqual(plain(read(text).root), JSON.parse(text), text);
  }
  assert.deepEqual(plain(read('\ufeff{"a":1}').root), { a: 1 }, 'with the mark some editors put first');
});

test('it knows the line and the column of everything, however the lines end', () => {
  for (const end of ['\n', '\r\n', '\r']) {
    const text = ['{', '  "a": 1,', '  "b": [2, true]', '}'].join(end);
    const [a, b] = read(text).root.entries;
    assert.deepEqual(placeOf(text, a.at), { line: 2, column: 3 });
    assert.deepEqual(placeOf(text, b.node.items[1].at), { line: 3, column: 12 });
  }
});

test('commas', () => {
  mends('{"a": 1,}', ['1:8 Take out the comma before the }: there is none after the last one.'], { a: 1 });
  mends('{"a": 1,, "b": 2}', ['1:9 There is a comma too many: take one out.'], { a: 1, b: 2 });
  mends('{,"a": 1}', ['1:2 There is a comma too many: take one out.'], { a: 1 });
  mends('{\n  "a": 1\n  "b": 2\n}', ['2:9 There is a comma missing after ""a": 1": put one there.'], { a: 1, b: 2 });
});

test('colons and values', () => {
  mends('{"a" 1}', ['1:6 There is a colon missing after "a": put one there.'], { a: 1 });
  mends('{"a" = 1}', ['1:6 Write a colon after "a" instead of =.'], { a: 1 });
  mends('{"a":, "b": 2}', ['1:2 "a" has no value: give it one, or take it out.'], { b: 2 });
  mends('{"a"}', ['1:2 "a" has no value: give it one, or take it out.'], {});
  mends('{"a": 1, "a": 2}', ['1:10 "a" is there twice: keep one of them.']);
});

test('quotes', () => {
  mends("{'a': 'b'}", [
    "1:2 Texts stand in straight double quotes: write \"a\" instead of 'a'.",
    "1:7 Texts stand in straight double quotes: write \"b\" instead of 'b'.",
  ], { a: 'b' });
  mends('{\u201ca\u201d: 1}', ['1:2 Texts stand in straight double quotes: write "a" instead of \u201ca\u201d.'], { a: 1 });
  mends('{a: dark}', [
    '1:2 The names of options stand in double quotes: write "a" instead of a.',
    '1:5 Texts stand in double quotes: write "dark" instead of dark.',
  ], { a: 'dark' });
  mends('{"a": "b}', ['1:7 The text "b}" has no closing quote: put a " where it ends.']);
});

test('numbers and switches as other programs write them', () => {
  mends('{"a": 05, "b": +5, "c": .5}', [
    '1:7 Write 5 instead of 05.',
    '1:16 Write 5 instead of +5.',
    '1:25 Write 0.5 instead of .5.',
  ], { a: 5, b: 5, c: 0.5 });
  mends('{"a": True}', ['1:7 Write true in small letters instead of True.'], { a: true });
});

test('what a theme has no room for', () => {
  mends('// mine\n{"a": 1 /* why */}', [
    '1:1 A theme can\'t have notes in it: take out "// mine".',
    '2:9 A theme can\'t have notes in it: take out "/* why */".',
  ], { a: 1 });
  const fence = 'Take out the line that begins with ```: the file is the theme alone, from { to }.';
  mends('```json\n{"a": 1}\n```', [`1:1 ${fence}`, `3:1 ${fence}`], { a: 1 });
  mends('{"a": 1} and more', ['1:10 The theme ends before "and more": take out what comes after it.'], { a: 1 });
  mends('{"a": @}', ['1:7 "@" can\'t stand here: take it out.']);
  mends('{"a": "C:\\x"}', ['1:10 There is a single \\ in a text: write \\\\ for one, or take it out.']);
  mends('{"a": "\t"}', ["1:8 There is a character in a text that can't be seen, such as a tab: take it out."]);
});

test('brackets', () => {
  mends('{"a": 1', ['1:1 The { that begins the theme is never closed: put a } where it ends.']);
  mends('{"a": [1, 2}', ['1:12 There is a } where a ] belongs: write ] instead.']);
  for (const text of ['', '  \n ']) mends(text, ['1:1 The file is empty: paste the theme into it.']);
});

test('it ends with whatever it is given', () => {
  assert.match(wrong('['.repeat(100_000))[0], /more brackets inside each other than a theme has/);
  assert.equal(wrong('a '.repeat(10_000)).length, 2);
  assert.equal(wrong(`{${'a: b, '.repeat(10_000)}}`).length, 50, 'it stops at some point');
  // Whatever is cut off or turned round, there is an answer, and one with a place in the text.
  const whole = '{"glint": "theme", "tags": ["a", "b"], "style": {"dark": {"window": "#101010"}, "glow": 5, "headBand": false}}';
  for (let at = 0; at < whole.length; at += 1) {
    for (const text of [whole.slice(0, at), whole.slice(at), whole.slice(0, at) + whole.slice(at + 1), `${whole.slice(0, at)}}${whole.slice(at)}`]) {
      const { root, problems } = read(text);
      assert.ok(root || problems.length > 0, text);
      for (const { at: place, said } of problems) assert.ok(place >= 0 && place <= text.length && said.endsWith('.'), `${text}: ${said}`);
      let isJson = true;
      try {
        JSON.parse(text);
      } catch {
        isJson = false;
      }
      assert.equal(problems.length === 0, isJson, text);
    }
  }
});
