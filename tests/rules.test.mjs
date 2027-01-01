// What the checks say of a theme. Each sentence names what is wrong, and what to write instead.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LIMITS, MODE, MUCH, STICKER, STYLE, weightOf } from '../scripts/format.mjs';
import { distance, look, lookOf, nearest } from '../scripts/rules.mjs';
import { BLENDS, MOON, RIGHT as ANY, everyOption } from './values.mjs';

const RIGHT = { glint: 'theme', version: 1, name: 'Harbor', about: 'A line.', tags: ['dark'], mode: 'dark', style: { corners: 'round' } };
const styled = (style) => ({ style: { ...RIGHT.style, ...style } });
const stuck = (...stickers) => styled({ stickers });
const drawn = (drawings, style) => styled({ drawings, ...style });
const SIGNS = ['cat', 'anchor', 'moon', 'moon-star'];

/** What is said of a theme that is right but for `more`: what has to be changed, and what is only good to know. */
function said(more = {}, { file = 'harbor.json', others, signs = SIGNS, stickers } = {}) {
  const { theme, problems } = look(JSON.stringify({ ...RIGHT, ...more }), { file, others, signs, stickers });
  const of = (which) => problems.filter(({ level }) => level === which).map((problem) => problem.said);
  assert.equal(theme === undefined, of('error').length > 0, 'there is a theme where nothing has to be changed');
  return { wrong: of('error'), notes: of('warning') };
}
const wrong = (more, how) => said(more, how).wrong;
const notes = (more, how) => said(more, how).notes;

test('of a theme that is right there is nothing to say', () => {
  assert.deepEqual(said(), { wrong: [], notes: [] });
});

test('every value of every option is taken', () => {
  const OWN = { drawings: { moon: MOON, scene: MOON, pattern: MOON } };
  for (const { is, path, put } of everyOption((style) => styled({ ...OWN, ...style }))) {
    for (const value of ANY[is.type](is)) {
      const file = is.key === 'name' ? 'some-words.json' : undefined;
      assert.deepEqual(wrong(put(value), { file }), [], `${path}: ${JSON.stringify(value)}`);
    }
  }
  assert.deepEqual(wrong(styled({ ...OWN, emblem: 'art:tape', headCover: 'scene' })), []);
});

test('a misspelt option gets the nearest one', () => {
  assert.deepEqual(wrong(styled({ cornrs: 'round', glwo: 20, tabz: 'top' })), [
    'There is no option "cornrs": write "corners" instead.',
    'There is no option "glwo": write "glowStrength" instead.',
    'There is no option "tabz": write "tabs" instead.',
  ]);
  assert.deepEqual(wrong({ auther: 'x' }), ['There is no option "auther": write "author" instead.']);
  assert.deepEqual(wrong(styled({ dark: { driveBarColor: '#60a5fa' } })), ['There is no option "driveBarColor": write "driveBar" instead.']);
  assert.deepEqual(wrong(styled({ head_align: 'center', 'Head align': 'center' })).length, 2);
  assert.deepEqual(wrong(stuck({ draw: 'cat', trun: 12, hight: 40 })), [
    'There is no option "trun": write "turn" instead.',
    'There is no option "hight": write "size" instead.',
  ]);
});

test('so does one that other programs call something else', () => {
  const instead = (more) => wrong(more).map((one) => /write "(\w+)" instead/.exec(one)?.[1]);
  assert.deepEqual(instead({ title: 'x', description: 'y' }), ['name', 'about']);
  assert.deepEqual(instead(styled({ radius: 'soft', shadows: 'soft', dark: { primary: '#fff', background: '#000' } })), ['corners', 'depth', 'accent', 'sheet']);
  assert.deepEqual(instead(styled({ shader: 'aurora', borderStyle: 'dashed', daynight: {}, dark: { heatmap: 'neon' } })), ['backdropFx', 'lineStyle', 'cycle', 'treemap']);
  assert.deepEqual(instead(stuck({ icon: 'cat', position: 'top', rotate: 5, mirrored: true, opacity: 40, animation: 'floats' })), ['draw', 'at', 'turn', 'flip', 'strength', 'moves']);
  assert.deepEqual(instead(styled({ titleWeight: 'heavy', mirrored: 'none' })), ['headWeight', 'mirrors']);
  assert.deepEqual(instead({ name: undefined, title: 'x' }), ['name'], 'one sentence for one mistake');
});

test('an option that stands somewhere else is told where it belongs', () => {
  assert.deepEqual(wrong({ corners: 'round', window: '#000000' }), [
    '"corners" stands at the top of the file: move it into "style".',
    '"window" stands at the top of the file: move it into "dark" or "light", which hold the colors.',
  ]);
  assert.deepEqual(wrong(styled({ name: 'x', dark: { density: 'roomy' } })), [
    '"name" stands in "style": move it to the top of the file, beside "glint".',
    '"density" stands among the colors: move it into "style".',
  ]);
  // A mode can have corners of its own, by that name or by another.
  assert.deepEqual(wrong(styled({ dark: { corners: 'soft' } })), []);
  assert.deepEqual(wrong(styled({ dark: { radius: 'soft' } })), ['There is no option "radius": write "corners" instead.']);
  // Some names are in both places, for something else in each.
  assert.deepEqual(wrong(styled({ sidebar: '#102030', dark: { head: 'large' } })), [
    '"#102030" is a color: move "sidebar" into "dark" or "light", which hold the colors.',
    '"large" is no color: move "head" out of the colors, into "style".',
  ]);
  assert.deepEqual(wrong(stuck({ draw: 'cat', corners: 'round' })), ['"corners" stands in a sticker: move it into "style".']);
});

test('an option that is like none has to go', () => {
  assert.deepEqual(wrong({ zzzzzz: 1 }), ['There is no option "zzzzzz": take it out. If a newer Glint has it, say so in the pull request.']);
  // Names every object has are no options.
  assert.equal(look(`{"glint": "theme", "version": 1, "name": "Harbor", "style": {"glowStrength": 1}, "constructor": 1, "__proto__": 1}`).problems.filter(({ level }) => level === 'error').length, 2);
});

test('a misspelt value gets the nearest one, or all there are', () => {
  assert.deepEqual(wrong(styled({ corners: 'rond', icons: 'pixels', scene: 'mountains', sheet: 'floating' })), [
    '"rond" is no value of "corners": write "round" instead.',
    '"pixels" is no value of "icons": write "pixel" instead.',
    '"mountains" is no value of "scene": write "peaks" instead.',
    '"floating" is no value of "sheet": write "joined", "card", "islands" or "open".',
  ]);
  assert.deepEqual(wrong(styled({ sidebar: 1 })), ['The value of "sidebar" is a word in double quotes: write "start" or "end".']);
});

test('colors, and what other programs write for one', () => {
  const instead = { navy: '#000080', 'rgb(255, 0, 0)': '#ff0000', 'RGBA(0 128 255 / 50%)': '#0080ff', 'hsl(200, 50%, 50%)': '#4095bf', '#ffffffcc': '#ffffff', '1a2b3c': '#1a2b3c', '0xFF8800': '#ff8800' };
  for (const [value, hex] of Object.entries(instead)) {
    assert.deepEqual(wrong(styled({ dark: { accent: value } })), [`"accent" is a color as "#rrggbb": write "${hex}" instead of "${value}".`]);
  }
  for (const value of ['#12345', 'nope', '', 12, null, ['#ffffff']]) {
    assert.deepEqual(wrong(styled({ dark: { window: value } })), ['"window" is a color as "#rrggbb", a # and six of 0 to 9 and a to f: write "#4cc2a0", for example.']);
  }
});

test('numbers, switches and lists', () => {
  assert.deepEqual(wrong(styled({ glowStrength: 120, seeThrough: -3, pattern: 'dots', patternStrength: '40', scene: 'sea', sceneStrength: 0.5 })), [
    '"glowStrength" is a whole number from 0 to 100: write 100 instead of 120.',
    '"seeThrough" is a whole number from 0 to 100: write 0 instead of -3.',
    '"patternStrength" is a whole number from 0 to 100 without quotes: write 40 instead of "40".',
    '"sceneStrength" is a whole number from 0 to 100: write 50 instead of 0.5.',
  ]);
  assert.deepEqual(wrong(styled({ glowStrength: 'much' })), ['"glowStrength" is a whole number from 0 to 100: write 50, for example.']);
  assert.deepEqual(wrong({ stripes: 'yes', ...styled({ headBand: 0, headChips: 'perhaps' }) }), [
    '"headBand" is true or false: write false, without quotes.',
    '"headChips" is true or false: write one of them, without quotes.',
    '"stripes" is true or false: write true, without quotes.',
  ]);
  assert.deepEqual(wrong(styled({ barHides: 'paste' })), ['"barHides" is a list: write ["paste"], for example.']);
  assert.deepEqual(wrong(styled({ barHides: ['paste', 'paste', 'disc'] })), [
    '"paste" is there twice: keep one of them.',
    '"disc" is no value of "barHides": write "disk" instead.',
  ]);
  assert.deepEqual(wrong({ style: 'round' }), ['"style" holds the options of the look: write { and } round them.']);
  assert.deepEqual(wrong(styled({ dark: '#101010' })), ['"dark" holds the colors: write { and } round them.']);
});

test('the file is called what the theme is called', () => {
  assert.deepEqual(wrong({ name: 'Paper & Ink' }), ['The file of a theme called "Paper & Ink" is themes/paper-ink.json: rename themes/harbor.json to that.']);
  assert.deepEqual(wrong({ name: 'Paper & Ink' }, { file: 'paper-ink.json' }), []);
  // One whose name has no letter from a to z gets a file of any name, but not the one Glint gives to all of those.
  const name = '\u5915\u713c\u3051';
  assert.deepEqual(wrong({ name }, { file: 'evening-glow.json' }), []);
  for (const file of ['theme.json', 'Evening.json', '\u5915.json', 'nul.json']) {
    assert.match(wrong({ name }, { file })[0], /^"\u5915\u713c\u3051" has no letter from a to z and no digit to name the file by: give the file a name of your own/);
  }
  assert.deepEqual(wrong({ name: 'Con' }, { file: 'con.json' }), ['Windows has no files called "con.json": give the theme another name.']);
});

test('no two themes have one name, however it is written', () => {
  const others = [{ file: 'harbor.json', name: 'Harbor', look: 'x' }, { file: 'evening.json', name: 'E V E N I N G', look: 'y' }];
  assert.deepEqual(wrong({ name: 'hARBOR' }, { file: 'harbor-2.json', others })[0], 'The name "hARBOR" is taken by themes/harbor.json: give yours another.');
  assert.deepEqual(wrong({}, { others }), [], 'its own name is its own');
  assert.deepEqual(wrong({ name: 'GLINT' }, { file: 'glint.json' }), ['"GLINT" is the name of Glint\'s own look: give yours another.']);
});

test('names and other texts are short, on one line and without links', () => {
  const long = { name: 'x'.repeat(41), author: 'y'.repeat(60), about: '\u{1f30a}'.repeat(161) };
  assert.deepEqual(wrong(long, { file: `${'x'.repeat(40)}.json` }), [
    '"name" has 41 characters and can have 40: make it 1 shorter.',
    '"about" has 161 characters and can have 160: make it 1 shorter.',
    '"author" has 60 characters and can have 40: make it 20 shorter.',
  ]);
  assert.deepEqual(wrong({ about: 'two  spaces ' }), ['"about" has a space too many: write "two spaces".']);
  assert.deepEqual(wrong({ author: 'a\u202eb' }), ['"author" has characters in it that can\'t be seen: type it again without them.']);
  for (const link of ['https://example.com/a?b=c', 'www.example.org', 'example.com', 'mailto:me@example.net']) {
    assert.match(wrong({ about: `See ${link}` })[0], /^"about" has a link in it, ".+": take it out, as themes carry no links\.$/, link);
  }
  for (const about of ['Version 2.0, e.g. for the night...', 'Mr. Fox and St. Ives', 'Inspired by the sea.It is calm.', '3.5 mm, a.m. and p.m.']) {
    assert.deepEqual(wrong({ about }), [], about);
  }
  for (const name of ['', '   ', '\u200b']) assert.deepEqual(wrong({ name }), ['The theme has no name: write what it is called.']);
  assert.deepEqual(wrong({ name: undefined }), ['The theme has no name: add "name" and what it is called.']);
  assert.deepEqual(wrong({ author: 7 }), ['"author" is a text in double quotes: write "7" instead of 7.']);
});

test('tags', () => {
  assert.deepEqual(wrong({ tags: ['a', 'b', 'c', 'd', 'e', 'f'] }), ['There are 6 tags and there can be 5: keep those that say most.']);
  assert.deepEqual(wrong({ tags: 'Dark, Blue' }), ['"tags" is a list of texts: write ["dark", "blue"].']);
  assert.deepEqual(wrong({ tags: ['Dark'] }), ['A tag is in small letters, with nothing but letters, digits, spaces and "-": write "dark" instead of "Dark".']);
  assert.deepEqual(wrong({ tags: ['dark', 'dark'] }), ['The tag "dark" is there twice: keep one of them.']);
  assert.deepEqual(wrong({ tags: ['night, sea'] }), ['"night, sea" is more than one tag: write "night", "sea" instead.']);
  assert.deepEqual(wrong({ tags: ['averyveryverylongtag'] }), ['The tag "averyveryverylongtag" has 20 characters and can have 16: use a shorter word.']);
  assert.deepEqual(wrong({ tags: ['', 3] }), ['There is an empty tag: take it out.', 'Each tag is a text in double quotes, such as "night".']);
  assert.deepEqual(wrong({ tags: ['example.com'] }), ['The tag "example.com" is a link: take it out, as themes carry no links.']);
});

test('the lines Glint knows a theme by', () => {
  assert.deepEqual(wrong({ glint: undefined, version: undefined }), [
    'The line "glint": "theme" is missing: put it first, as Glint knows a theme by it.',
    'The line "version": 1 is missing: put it under "glint".',
  ]);
  assert.deepEqual(wrong({ glint: 'themes' }), ['This is the list of all themes, and no theme: add a file with yours alone.']);
  assert.deepEqual(wrong({ version: '1' }), ["The version of a theme's file is 1: write 1 here, without quotes."]);
  assert.deepEqual(wrong({ version: 2 }), ["The version of a theme's file is 1: write 1 here."]);
  assert.deepEqual(look('[1]').problems.map((one) => one.said), ['A theme begins with { and ends with }: copy all of it from Glint again.']);
});

test('a file has 1 MB at the most', () => {
  const size = (bytes) => {
    const text = JSON.stringify(RIGHT);
    return text + ' '.repeat(bytes - text.length);
  };
  const problems = (bytes) => look(size(bytes), { file: 'harbor.json' }).problems.map((one) => one.said);
  assert.deepEqual(problems(LIMITS.bytes), []);
  assert.ok(look(size(LIMITS.bytes), { file: 'harbor.json' }).theme);
  assert.equal(look(size(LIMITS.bytes + 1), { file: 'harbor.json' }).theme, undefined);
  assert.deepEqual(problems(LIMITS.bytes + 1), ['The file is 1025 KB and can be 1024 KB: make the drawings in it simpler, or take some out.']);
});

test('whoever has much in drawings is told that the list goes without them', () => {
  /** A theme with one drawing for files and one for folders, of `bytes` in all. */
  const large = (bytes) => {
    const file = MOON.padEnd(MUCH / 2);
    const folder = MOON.padEnd(bytes - weightOf(drawn({ file, folder: '' })));
    return drawn({ file, folder });
  };
  assert.deepEqual([weightOf(large(MUCH)), weightOf(large(MUCH + 1)), weightOf(drawn({})), weightOf({})], [MUCH, MUCH + 1, 0, 0]);
  assert.deepEqual(said(large(MUCH)), { wrong: [], notes: [] });
  assert.deepEqual(said(large(MUCH + 1)), {
    wrong: [],
    notes: ['The drawings have 65 KB. With more than 64 a theme is listed without them, and Glint shows them once somebody presses it: make them simpler, if you can.'],
  });
});

test('a theme that changes nothing is none', () => {
  for (const style of [undefined, {}]) {
    assert.deepEqual(wrong({ style }), ['The theme changes nothing, and looks as Glint itself: put your look on in Glint and share that.']);
  }
  assert.deepEqual(wrong({ style: {}, font: 'Georgia' }), [], 'a font is something');
});

test('it says where text will not be read, and what Glint makes of it', () => {
  const [text, accent] = notes(styled({ dark: { sheet: '#202020', text: '#2a2a2a', accent: '#222222' } }));
  assert.match(text, /^"text" #2a2a2a can't be read in the dark on "\w+" #[0-9a-f]{6}, with a contrast of 1 where 4\.5 is needed: Glint will show #[0-9a-f]{6}\.$/);
  assert.match(accent, /^"accent" #222222 can't be read/);
  assert.match(notes(styled({ dark: { sheet: '#ffffff' } }))[0], /^"sheet" #ffffff is too light for light text: Glint will show #[0-9a-f]{6}\.$/);
  assert.deepEqual(notes(styled({ dark: { sheet: '#202020', text: '#eeeeee', accent: '#7cc4ff' } })), []);
  assert.deepEqual(notes({ mode: 'dark', ...styled({ dark: { accent: '#7cc4ff' }, light: { text: '#ffffff' } }) }), [], 'the light is never seen');
});

test('it says what does nothing', () => {
  assert.deepEqual(notes(styled({ dark: { glow: '#ff0000', patternColor: '#ff0000' }, patternStrength: 20, sceneStrength: 20, weatherStrength: 20 })), [
    '"glow" does nothing until "glowFrom" is "own": write that into "style" too, or take it out.',
    '"patternColor" does nothing until there is a "pattern": choose one, or take it out.',
    '"patternStrength" does nothing until there is a "pattern": choose one, or take it out.',
    '"sceneStrength" does nothing until there is a "scene": choose one, or take it out.',
    '"weatherStrength" does nothing until there is a "weather": choose one, or take it out.',
  ]);
  // In the light alone there can be one, and the theme is for the dark.
  assert.equal(notes(styled({ light: { scene: 'sea' }, sceneStrength: 20 })).length, 1);
  assert.deepEqual(notes(styled({ dark: { scene: 'sea' }, sceneStrength: 20 })), []);
  assert.match(notes(styled({ headCover: 'scene' }))[0], /^There is no scene to have behind the head/);
  assert.match(notes(styled({ headCover: 'scene', scene: 'city', head: 'hidden' }))[0], /^The scene is behind the head, and the head is hidden/);
  assert.deepEqual(notes(styled({ headCover: 'scene', scene: 'city' })), []);
});

test('it says when nothing shows the color of cards or of the weather', () => {
  const dark = { card: '#203040', weatherColor: '#a0c0ff' };
  assert.deepEqual(notes(styled({ dark })), [
    '"card" does nothing until rows or tiles are cards: write "rows": "cards" or "tiles": "card" into "style" too, or take it out.',
    '"weatherColor" does nothing until there is a "weather": choose one, or take it out.',
  ]);
  for (const cards of [{ rows: 'cards' }, { tiles: 'card' }, { tiles: 'polaroid' }, { tiles: 'shelf' }]) {
    assert.deepEqual(notes(styled({ dark: { ...dark, weather: 'snow' }, ...cards })), [], JSON.stringify(cards));
  }
  assert.equal(notes({ ...styled({ rows: 'cards', dark: { ...dark, weather: 'snow' }, light: dark }), mode: 'system' }).length, 1, 'there is no weather in the light');
});

test('it says when the colors are for another mode', () => {
  assert.deepEqual(notes({ mode: 'light', ...styled({ dark: { accent: '#4cc2a0' } }) }), ['The theme is made for the light and has colors for the dark only: put them under "light".']);
  assert.deepEqual(notes({ mode: undefined, ...styled({ light: { accent: '#0b6b53' } }) }), ['In the dark this theme has Glint\'s own colors: add some under "dark", or write "mode": "light".']);
  assert.deepEqual(notes({ mode: 'system', ...styled({ light: { accent: '#0b6b53' }, dark: { accent: '#4cc2a0' } }) }), []);
});

test('a theme that looks as another does is pointed out, whatever it is called', () => {
  const others = [{ file: 'port.json', name: 'Port', look: lookOf({ ...RIGHT, name: 'Port', author: 'Somebody else', style: { ...RIGHT.style, density: 'regular' } }) }];
  assert.deepEqual(notes({}, { others }), ['The theme looks exactly as themes/port.json does: say in the pull request why it is worth having twice.']);
  assert.deepEqual(notes(styled({ density: 'roomy' }), { others }), []);
});

test('a color can go to another where that can be seen, and is one color elsewhere', () => {
  const [good, bad] = ['#102030 to #405060 at 90', 'linear-gradient(to right,#102030,navy)'];
  for (const key of ['window', 'title', 'sidebar', 'accent', 'glow']) {
    assert.deepEqual(wrong(styled({ glowFrom: 'own', dark: { [key]: good } })), [], key);
    assert.deepEqual(wrong(styled({ glowFrom: 'own', dark: { [key]: bad } })), [`"${key}" goes from one color to another: write "#102030 to #000080 at 90" instead of "${bad}".`]);
  }
  assert.deepEqual(wrong(styled({ dark: { text: '#ffffff to #000000' } })), [
    '"text" is one color, which can\'t go to another: write "#808080", which is between the two.',
  ]);
  for (const [value, instead] of [
    ['#102030 -> #405060', '#102030 to #405060'],
    ['#102030, #405060', '#102030 to #405060'],
    // Glint reads the two words in small letters alone.
    ['#102030 TO #405060 AT 90', '#102030 to #405060 at 90'],
    ['#102030 to #405060 at 180', undefined],
    ['#102030 to #405060 at 360', '#102030 to #405060 at 0'],
    ['gradient(45deg, rgb(16,32,48), #405060)', '#102030 to #405060 at 45'],
    ['linear-gradient(#102030 5%, #405060)', '#102030 to #405060'],
  ]) {
    const said = instead ? [`"window" goes from one color to another: write "${instead}" instead of "${value}".`] : [];
    assert.deepEqual(wrong(styled({ dark: { window: value } })), said, value);
  }
  // Two that are so far from each other that nothing can be written on both.
  assert.match(notes(styled({ dark: { sidebar: '#000000 to #ffffff' } }))[0], /^"sidebar" goes from #000000 to #ffffff, and no color is read on both: take two that are nearer to each other\.$/);
});

test('signs, emoji, words and drawings', () => {
  assert.deepEqual(wrong(styled({ emblem: 'cta', folderSign: 'Moon Star' })), [
    'There is no sign called "cta": write "cat" instead.',
    'The names of signs are in small letters: write "moon-star" instead of "Moon Star".',
  ]);
  assert.deepEqual(wrong(styled({ emblem: 'zeppelin' })), ['There is no sign called "zeppelin": take a name from https://lucide.dev/icons.']);
  assert.deepEqual(wrong(styled({ emblem: 'My files' })), ['"My files" is no sign and no emoji: write "words:My files" for words.']);
  assert.deepEqual(wrong(styled({ emblem: '\u{1f308}\u{1f319}'.repeat(8) })), ['This is more than one emoji: keep one of them.']);
  assert.deepEqual(wrong(styled({ emblem: 'words: ' })), ['There are no words after "words:": write some, or take it out.']);
  assert.deepEqual(wrong(styled({ emblem: 'words:see example.com' })), ['The text after "words:" has a link in it, "example.com": take it out, as themes carry no links.']);
  assert.deepEqual(wrong(styled({ emblem: `words:${'x'.repeat(41)}` })), ['The text after "words:" has 41 characters and can have 40: make it 1 shorter.']);
  assert.deepEqual(wrong(drawn({ moon: MOON }, { emblem: 'own:mooon' })), ['There is no drawing called "mooon": write "own:moon" instead.']);
  assert.deepEqual(wrong(styled({ emblem: 'own:moon' })), ['There is no drawing called "moon": add it under "drawings".']);
  assert.deepEqual(wrong(drawn({ moon: MOON }, { emblem: 'own:Moon' })), ['The name of a drawing has small letters, digits and "-": write "own:moon" instead of "own:Moon".']);
  assert.deepEqual(wrong(styled({ emblem: 7 })), ['"emblem" is a text: write a sign such as "cat", an emoji, "words:Hello" or "own:moon".']);
  // Without knowing Glint's signs and drawings, nothing is said of a name that could be one.
  assert.deepEqual(wrong(styled({ emblem: 'zeppelin' }), { signs: null, stickers: null }), []);
  assert.deepEqual(wrong(styled({ emblem: 'art:tepe' }), { stickers: ['tape', 'stamp'] }), ['There is no drawing that comes with Glint called "tepe": write "art:tape" instead.']);
  assert.deepEqual(notes(styled({ emblem: 'art:tape' })), ['Whether Glint has a drawing called "tape" isn\'t known here yet: say in the pull request that you saw it.']);
});

test('stickers', () => {
  assert.deepEqual(wrong(styled({ stickers: { draw: 'cat' } })), ['"stickers" is a list: write [{ "draw": "cat" }], for example.']);
  assert.deepEqual(wrong(stuck('cat')), ['A sticker stands in { and }: write { "draw": "cat" }, for example.']);
  assert.deepEqual(wrong(stuck({ at: 'top' })), ['This sticker shows nothing: add what it shows, such as "draw": "cat".']);
  assert.deepEqual(wrong(stuck({ draw: 'cat', size: 4, x: 1.5, turn: 720, on: 'front', at: 'bottom-right', color: 'accnt' })), [
    '"size" is a whole number from 8 to 2400: write 8 instead of 4.',
    '"x" is a whole number from -4000 to 4000: write 2 instead of 1.5.',
    '"turn" is a whole number from -360 to 360: write 0 instead of 720.',
    '"front" is no value of "on": write "window", "files", "head", "breakout", "sidebar" or "top".',
    '"bottom-right" is no value of "at": write "bottom-end" instead.',
    '"accnt" is no value of "color": write "accent" instead.',
  ]);
  assert.deepEqual(wrong(stuck({ draw: 'cat', color: 'navy' })), ['"color" is a color as "#rrggbb": write "#000080" instead of "navy".']);
  const many = Array.from({ length: LIMITS.stickers + 1 }, () => ({ draw: 'cat' }));
  assert.deepEqual(wrong(stuck(...many)), ['There are 65 stickers and there can be 64: keep those that matter.']);
  assert.deepEqual(notes(stuck({ draw: '\u{1f308}', turn: 20, color: 'text' }, { draw: 'words:hi', turn: 20, flip: true, color: 'text' })), [
    '"turn" does nothing here: emoji and words are not turned.',
    '"color" does nothing here: an emoji has its own colors.',
    '"turn" does nothing here: emoji and words are not turned.',
    '"flip" does nothing here: emoji and words never look the other way.',
  ]);
  assert.deepEqual(notes(stuck({ draw: 'cat', turn: 20, flip: true }, { draw: 'words:hi', flip: false })), []);
  assert.deepEqual(notes(styled({ mirrors: 'all', stickers: [{ draw: 'cat', mirrors: false }, { draw: 'words:hi', mirrors: true }] })), []);
  assert.deepEqual(notes(stuck({ draw: 'cat', mirrors: false }, { draw: 'words:hi', mirrors: false })), [
    '"mirrors" does nothing here: only where "mirrors" of the style is "all" does a sticker look the other way.',
    '"mirrors" does nothing here: emoji and words never look the other way.',
  ]);
  const kept = { draw: 'cat', keepsClear: true };
  assert.deepEqual(notes(stuck({ ...kept, on: 'sidebar' }, { ...kept, on: 'sidebar', at: 'top' })), []);
  assert.deepEqual(notes(stuck({ ...kept, on: 'sidebar', at: 'middle' })), [
    '"keepsClear" does nothing here: only at the top or the foot of the sidebar are rows kept away from a sticker.',
  ]);
  // One on the head is seen where there is room for it.
  const onHead = (head) => notes(styled({ head, stickers: [{ draw: 'cat', on: 'head' }] }));
  for (const head of [undefined, 'regular', 'large', 'huge', 'poster']) assert.deepEqual(onHead(head), []);
  for (const head of ['hidden', 'small']) {
    assert.deepEqual(onHead(head), [`This sticker is on the head, which has no room for one while "head" is "${head}", so it is seen nowhere: make the head larger, or put the sticker on "files".`]);
  }
});

test('options that stand together in { and }', () => {
  assert.deepEqual(wrong(styled({ glass: 'all', material: 'frosted' })), ['"material" holds what the glass is made of: write { and } round them.']);
  assert.deepEqual(wrong(styled({ glass: 'all', material: { blurr: 4, blur: 90, finish: 'frosted', zzzz: 1 } })), [
    'There is no option "blurr" in "material": write "blur" instead.',
    '"blur" is a whole number from 0 to 48: write 48 instead of 90.',
    '"frosted" is no value of "finish": write "frostedCrystal" instead.',
    'There is no option "zzzz" in "material": take it out. If a newer Glint has it, say so in the pull request.',
  ]);
  assert.deepEqual(wrong(styled({ glass: 'all', materials: { sidebar: { refraction: 99 }, menus: {} } })), [
    '"refraction" is a whole number from -40 to 40: write 40 instead of 99.',
    'There is no option "menus" in "materials": write "floating" instead.',
  ]);
  // What is done to the whole picture is there as it comes, or with more said of it.
  assert.deepEqual(wrong(styled({ postFx: { crt: true, print: { kind: 'risograph' }, grain: {} } })), []);
  assert.deepEqual(wrong(styled({ postFx: { crt: 'yes', vignette: { strength: 200 } } })), [
    '"crt" is true, or says more of an old screen: write true, without quotes, or { "scanlines": 50 }, for example.',
    '"strength" is a whole number from 0 to 100: write 100 instead of 200.',
  ]);
  assert.deepEqual(wrong(styled({ dark: { syntax: { keywords: '#ff8800', string: 'navy' } } })), [
    'There is no option "keywords" in "syntax": write "keyword" instead.',
    '"string" is a color as "#rrggbb": write "#000080" instead of "navy".',
  ]);
});

test('specks', () => {
  const strewn = (...emitters) => styled({ emitters });
  assert.deepEqual(wrong(strewn({ draw: 'disk' }, { draw: 'cat', velocity: [-40, 0] }, { draw: 'words:z', colors: ['accent', '#fff'] })), []);
  assert.deepEqual(wrong(styled({ emitters: { draw: 'disk' } })), ['"emitters" is a list: write [{ "draw": "disk" }], for example.']);
  assert.deepEqual(wrong(strewn('disk', { amount: 20 })), [
    'Each in "emitters" is a kind of specks in { and }: write { "draw": "disk" }, for example.',
    'This one in "emitters" has no "draw": add it, such as "draw": "disk".',
  ]);
  assert.deepEqual(wrong(strewn({ draw: 'Dots' }, { draw: 'sprak' }, { draw: 'cta' })), [
    '"Dots" is no value of "draw": write "disk" instead.',
    '"sprak" is no value of "draw": write "spark" instead.',
    'There is no sign called "cta": write "cat" instead.',
  ]);
  assert.deepEqual(wrong(strewn({ draw: 'ring', size: 4, velocity: [0, 9000], sway: [1, 2, 3], colors: 'accent' })), [
    '"size" is two numbers, the smallest and the largest: write [2, 6], for example.',
    'In "velocity", down is a whole number from -2000 to 2000: write 2000 instead of 9000.',
    '"sway" is two numbers, how far and how quickly: write [0, 50], for example.',
    '"colors" is a list: write ["accent", "#ffffff"], for example.',
  ]);
  const many = (key, most) => `There are ${most + 1} in "${key}" and there can be ${most}: keep those that matter.`;
  assert.deepEqual(wrong(strewn(...Array(LIMITS.emitters + 1).fill({ draw: 'disk' }))), [many('emitters', LIMITS.emitters)]);
  assert.deepEqual(wrong(strewn({ draw: 'disk', colors: Array(LIMITS.inks + 1).fill('pink') })), [many('colors', LIMITS.inks)]);
});

test('a picture behind the window, by its name or of its own steps', () => {
  const behind = (backdropFx) => wrong(styled({ backdropFx }));
  const custom = (...ops) => behind({ kind: 'custom', ops });
  assert.deepEqual([behind('aurora'), behind({ kind: 'nebula', speed: 20 }), custom(['set', 'r0', '@accent'])], [[], [], []]);
  assert.deepEqual(behind('auroar'), ['"auroar" is no value of "backdropFx": write "aurora" instead.']);
  assert.deepEqual(behind('custom'), ['"backdropFx" of your own needs its steps: write { "kind": "custom", "ops": [["set", "r0", "@accent"]] }, for example.']);
  assert.deepEqual(behind({ speed: 20 }), ['"backdropFx" doesn\'t say which picture it is: add "kind", such as "kind": "aurora".']);
  assert.deepEqual(behind({ kind: 'custom' }), ['"backdropFx" of your own needs its steps: add "ops", such as "ops": [["set", "r0", "@accent"]].']);
  assert.deepEqual(behind({ kind: 'aurora', ops: [['set', 'r0', 1]] }), ['"ops" is for a picture whose "kind" is "custom": take it out, or write "kind": "custom".']);
  assert.deepEqual(custom(), ['"ops" is a list of steps: write [["set", "r0", "@accent"]], for example.']);
  assert.deepEqual(custom('set', ['sett', 'r0', 1], ['add', 'r9', 1, 2], ['add', 'r0', 1]), [
    'A step is a list: what it does, the register it is put in, and what it takes. Write ["set", "r0", "@accent"], for example.',
    'There is no step called "sett": write "set" instead.',
    'A step is put in a register: write one from "r0" to "r7" here.',
    '"add" takes 2 values after its register, and has 1 here.',
  ]);
  assert.match(custom(['set', 'r0', '@akzent'])[0], /^A value of a step is a register, a color, a number up to 10000, up to four of those in \[ and \], or one of "uv", /);
  // The machine has room for so many steps, and for so many different numbers in them.
  const adding = (many, number) => Array.from({ length: many }, (_, nth) => ['mix', 'r0', 'r0', number(nth), number(nth + 100)]);
  assert.deepEqual(custom(...adding(LIMITS.ops, () => 1)), []);
  assert.deepEqual(custom(...adding(LIMITS.ops + 1, () => 1)), ['There are 33 steps and there can be 32: do more with fewer.']);
  assert.deepEqual(custom(...adding(17, (nth) => nth)), ['There are 34 different numbers and colors in the steps and there can be 32: use some of them again.']);
});

test('times of day, and kinds of places', () => {
  const going = (...stops) => wrong(styled({ cycle: { stops } }));
  assert.deepEqual(going({ hour: 6.5, dark: { accent: '#abc' }, glowStrength: 20 }, { hour: 20 }), []);
  assert.deepEqual(wrong(styled({ cycle: [{ hour: 6 }] })), ['"cycle" holds the times of day in a list: write { "stops": [{ "hour": 6 }, { "hour": 20 }] }, for example.']);
  assert.deepEqual(going({ hour: 6 }), ['A day has two times at the least: add another, or take "cycle" out.']);
  assert.deepEqual(going({ hour: '18:45' }, { hour: 30 }, { hour: 'dusk' }, {}), [
    '"hour" is hours after midnight, from 0 to less than 24, without quotes: write 18.75 instead of "18:45".',
    '"hour" is hours after midnight, from 0 to less than 24: write 6 instead of 30.',
    '"hour" is hours after midnight, from 0 to less than 24, without quotes: write 6.5, which is half past six, instead of "dusk".',
    'This one in "stops" has no "hour": add it, such as "hour": 6.',
  ]);
  assert.deepEqual(going({ hour: 6 }, { hour: 20 }, { hour: 6 }), ['There is a time at 6 already: keep one of them, or take another hour.']);
  assert.deepEqual(going({ hour: 6, dark: { corners: 'round' } }, { hour: 20 }), ['"corners" is the same at every time of day: move it out of "cycle", into "dark" of the style.']);
  const among = (music, more) => wrong(styled({ moods: { music }, ...more }));
  assert.deepEqual(among({ accent: BLENDS[0], scene: 'sea', headDrawing: 'own:moon' }, { drawings: { moon: MOON } }), []);
  assert.deepEqual(among({ headDrawing: 'moon', scene: 'own' }, { drawings: { moon: MOON } }), [
    '"headDrawing" is one of the theme\'s own drawings: write "own:moon".',
    '"scene" is "own", and there is no drawing called "scene": add it under "drawings", or choose another scene.',
  ]);
  assert.deepEqual(wrong(styled({ moods: { musik: {} } })), ['There is no option "musik" in "moods": write "music" instead.']);
});

test('a blend of more colors stands beside what a Glint from before it can read', () => {
  const [blend, two] = [BLENDS[0], '#102030 to #405060'];
  assert.deepEqual(said(styled({ dark: { window: '#201030', windowFill: 'oklch(#1b1030, #201030, #281840)' } })), { wrong: [], notes: [] });
  // Said where a plain color goes, it has another place, and something nearest to it stays.
  assert.deepEqual(wrong(styled({ dark: { window: blend, sheet: two } })), [
    `"window" goes from one color to another, for a Glint from before 1.3: write "#1b1030 to #ff4d8d at 135" here, and "windowFill": "${blend}" beside it.`,
    `"sheet" is one color, for a Glint from before 1.3: write "#283848" here, and "sheetFill": "${two}" beside it.`,
  ]);
  assert.deepEqual(wrong(styled({ dark: { windowFill: two, sheetFill: '#102030', accentFill: 'oklch(#abc)' } })), [
    `"windowFill" is for a blend of more colors: write "window": "${two}", and take "windowFill" out.`,
    '"sheetFill" is for a blend of more colors: write "sheet": "#102030", and take "sheetFill" out.',
    `"accentFill" is a blend: write "${blend}", for example.`,
  ]);
  assert.deepEqual(notes(styled({ dark: { windowFill: 'oklch(#1b1030, #201030, #281840)' } })), [
    'A Glint from before 1.3 doesn\'t know "windowFill", and has its own color there: add "window": "#1b1030 to #281840".',
  ]);
});

test('it says what does nothing of what came later', () => {
  const once = (style, why) => {
    const all = notes(styled(style));
    assert.ok(all.length === 1 && why.test(all[0]), `${JSON.stringify(style)}: ${all}`);
  };
  once({ material: { blur: 4 } }, /^"material" does nothing until something is of glass/);
  once({ lines: 'none', lineStyle: 'dashed' }, /^"lineStyle" does nothing while there are no lines/);
  once({ sheet: 'islands', railStyle: 'floating' }, /^"railStyle" does nothing here: with "sheet": "islands"/);
  once({ cardGap: 'wide' }, /^"cardGap" does nothing until there are cards/);
  once({ marks: 'frame' }, /^"marks" does nothing more than "outline" without a frame/);
  once({ buttons: 'own' }, /^"buttons" does nothing without drawings for them: add some called "btn-min", "btn-max" and "btn-close"/);
  for (const style of [{ glass: 'floats', material: { blur: 4 } }, { lineStyle: 'dashed' }, { sheet: 'card', cardGap: 'wide' }, { railStyle: 'floating', cardGap: 'wide' }]) {
    assert.deepEqual(notes(styled(style)), [], JSON.stringify(style));
  }
  assert.deepEqual(notes(drawn({ 'frame-selected': MOON, 'btn-close': MOON, 'ext-rs': MOON }, { marks: 'frame', buttons: 'own' })), []);
  // A sticker that changes its picture, hangs or goes along.
  assert.deepEqual(notes(stuck({ draw: 'cat', frames: ['moon'], fps: 4, pingPong: true }, { draw: 'cat', moves: 'swings', pivot: 'top-start', speed: 20, reach: 90 })), []);
  assert.deepEqual(notes(stuck({ draw: 'cat', frames: ['moon'] }, { draw: 'cat', fps: 4, pivot: 'top', speed: 20 })), [
    '"frames" does nothing until there is an "fps": write how many of them a second shows, such as "fps": 4.',
    '"fps" does nothing without "frames", which it shows one after another.',
    '"pivot" does nothing here: only what "swings" hangs from a point.',
    '"speed" does nothing here: this sticker stays still.',
  ]);
});

test('a drawing for one mode alone is shown where the one for both would be', () => {
  const ways = { 'moon-dark': MOON, 'moon-light': MOON, 'folder-dark': MOON, 'file-image-light': MOON };
  assert.deepEqual([wrong(drawn(ways, { emblem: 'own:moon' })), notes(drawn(ways, { emblem: 'own:moon' }))], [[], []]);
  assert.match(notes(drawn({ 'moon-dark': MOON }))[0], /^Nothing shows the drawing "moon-dark"/);
  assert.equal(wrong(drawn({ 'sun-dark': MOON }, { emblem: 'own:moon' })).length, 1);
});

test('drawings of its own: what is in them, what they are called, and whether anything shows them', () => {
  assert.deepEqual(wrong(drawn({ moon: '<svg viewBox="0 0 9 9"><script>1</script><path d="M0 0h9v9z"/></svg>' }, { emblem: 'own:moon' })).length, 1);
  assert.deepEqual(wrong(drawn({ 'My Moon': MOON }, { emblem: 'cat' }))[0], 'The name of a drawing has small letters, digits and "-": write "my-moon" instead of "My Moon".');
  assert.deepEqual(wrong(drawn({ moon: 5 }, { emblem: 'own:moon' })), ['The drawing "moon" is the text of an SVG in double quotes: write "<svg …</svg>".']);
  const many = Object.fromEntries(Array.from({ length: LIMITS.drawings + 1 }, (_, nth) => [`moon-${nth}`, MOON]));
  assert.deepEqual(wrong(drawn(many)), ['There are 193 drawings and there can be 192: keep those that matter.']);
  assert.deepEqual(wrong(styled({ scene: 'own' })), ['"scene" is "own", and there is no drawing called "scene": add it under "drawings", or choose another scene.']);
  assert.deepEqual(wrong(drawn({ 'pattern-light': MOON }, { pattern: 'own' })), ['"pattern" is "own", and there is no drawing called "pattern": add it under "drawings", or choose another pattern.']);
  assert.deepEqual(wrong(drawn({ 'pattern-dark': MOON }, { pattern: 'own' })), [], 'the theme is for the dark alone');
  assert.deepEqual(notes(drawn({ moon: MOON, foldr: MOON, scene: MOON, folder: MOON, 'file-image': MOON })), [
    'Nothing shows the drawing "moon": put it on a sticker as "own:moon", or take it out.',
    'Nothing shows the drawing "foldr": call it "folder", or put it on a sticker as "own:foldr", or take it out.',
    'Nothing shows the drawing "scene": write "scene": "own" to see it, or take it out.',
  ]);
  assert.deepEqual(notes(drawn({ moon: MOON }, { stickers: [{ draw: 'own:moon' }] })), []);
  // A sticker and a pattern have a color of their own only where the drawing asks for it.
  const moon = (fill) => drawn({ moon: MOON.replace('@accent', fill) }, { stickers: [{ draw: 'own:moon', color: 'red' }] });
  assert.deepEqual([notes(moon('@color')), notes(moon('@light-40'))], [[], []]);
  assert.deepEqual(notes(moon('@accent')), ['"color" is what this drawing calls "@color", and it calls nothing that: write fill="@color" in the drawing, or take "color" out.']);
  const own = (fill) => drawn({ pattern: MOON.replace('@accent', fill) }, { pattern: 'own', dark: { patternColor: '#ff0000' } });
  assert.deepEqual(notes(own('@color')), []);
  assert.deepEqual(notes(own('currentColor')), []);
  assert.match(notes(own('@accent'))[0], /^"patternColor" is what your pattern calls "@color", and it calls nothing that: write fill="@color" in the drawing, or take "patternColor" out\.$/);
});

test('what is behind the window or the head can be one drawing for both modes, or one for each', () => {
  const unseen = (names, style, mode) =>
    notes({ mode, ...drawn(Object.fromEntries(names.map((name) => [name, MOON])), style) }).map((one) => /^Nothing shows the drawing "([a-z-]+)": (.*)\.$/.exec(one)?.slice(1));
  const places = [['scene', { scene: 'own' }, '"scene": "own"'], ['pattern', { pattern: 'own' }, '"pattern": "own"'], ['head', { headCover: 'scene' }, '"headCover": "scene"']];
  for (const [place, shown, said] of places) {
    const [both, dark, light] = [place, `${place}-dark`, `${place}-light`];
    for (const names of [[both], [dark, light], [both, dark], [both, light]]) {
      for (const mode of ['dark', 'light', 'system']) assert.deepEqual(unseen(names, shown, mode), [], `${names} in ${mode}`);
    }
    // Whoever puts on a theme for the light can turn to the dark, so what is there for that is not too much.
    assert.deepEqual([unseen([dark], {}, 'light'), unseen([light], {}, 'dark')], [[], []]);
    assert.deepEqual(unseen([both, dark, light], {}, 'system'), [both, dark, light].map((name) => [name, `write ${said} to see it, or take it out`]));
    assert.deepEqual(unseen([both, dark, light], shown, 'system'), [[both, 'take it out, as the dark and the light each have their own']]);
  }
  // A scene and a pattern can be chosen for one mode alone.
  for (const key of ['scene', 'pattern']) {
    const names = [`${key}-dark`, `${key}-light`];
    const each = { dark: { [key]: 'own' }, light: { [key]: 'own' } };
    for (const mode of ['dark', 'light', 'system']) assert.deepEqual(unseen(names, each, mode), [], mode);
    assert.deepEqual(unseen(names, { dark: each.dark }, 'system'), [[names[1], `write "${key}": "own" to see it, or take it out`]]);
    assert.deepEqual(unseen(names, { [key]: 'own', light: { [key]: 'none' } }, 'system'), [[names[1], `take "${key}" out of "light" to see it, or take the drawing out`]]);
  }
});

test('a drawing for the head alone is as good there as a scene', () => {
  for (const name of ['head', 'head-dark']) assert.deepEqual(notes(drawn({ [name]: MOON }, { headCover: 'scene' })), [], name);
  assert.match(notes(drawn({ 'head-light': MOON }, { headCover: 'scene' }))[0], /^There is no scene to have behind the head, .* draw something called "head", or write "wash"\.$/, 'the theme is for the dark');
  assert.deepEqual(notes(drawn({ head: MOON }, { headCover: 'scene', head: 'hidden' })), [
    'The drawing "head" is behind the head, and the head is hidden, so it is seen nowhere: show the head, or take the drawing out.',
  ]);
});

test('each thing is said once, by the place it is at, and not without end', () => {
  const text = JSON.stringify({ ...RIGHT, ...styled({ corners: 'rond', glowStrength: 500 }), zzzz: 1 }, null, 2);
  const { problems } = look(text, { file: 'harbor.json' });
  assert.deepEqual(problems.map(({ line, column }) => [line, column]), [[11, 16], [12, 21], [14, 3]]);
  const many = Object.fromEntries(Array.from({ length: 200 }, (_, nth) => [`zzzz${nth}`, 1]));
  assert.equal(look(JSON.stringify({ ...RIGHT, ...many })).problems.length, 50);
});

test('it has an answer to anything', () => {
  const odd = [null, true, 0, '', [], {}, [[]], [null], { a: null }, 'x'.repeat(500), '\u202e<script>', 1e999];
  for (const key of ['glint', 'version', 'name', 'author', 'tags', 'mode', 'stripes', 'style']) {
    for (const value of odd) for (const one of [...said({ [key]: value }).wrong, ...said({ [key]: value }).notes]) assert.match(one, /^[^\n\u202e]{10,400}\.$/u, `${key}: ${one}`);
  }
  const sound = (more) => {
    for (const one of Object.values(said(more)).flat()) assert.match(one, /^[^\n\u202e]{10,600}\.$/u, one);
  };
  for (const value of odd) {
    for (const { key } of STYLE) sound(styled({ [key]: value }));
    for (const { key } of MODE) sound(styled({ dark: { [key]: value } }));
    for (const { key } of STICKER) sound(stuck({ draw: 'cat', [key]: value }));
    for (const { put } of everyOption(styled)) sound(put(value));
    sound(stuck(value));
    sound(drawn({ moon: value }));
  }
});

test('how far one word is from another', () => {
  assert.deepEqual([distance('', 'abc'), distance('corners', 'corners'), distance('glwo', 'glow'), distance('cat', 'cart'), distance('kitten', 'sitting')], [3, 0, 1, 1, 3]);
  const names = [['corners', 'corners'], ['density', 'density']];
  assert.equal(nearest('Corner', names), 'corners');
  assert.equal(nearest('window', names), undefined);
  assert.equal(nearest('', names), undefined);
});
