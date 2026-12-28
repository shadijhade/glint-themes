// The colors of a window, worked out from the few a theme names. The previews are only worth something where this comes to
// what Glint comes to, so what is said here is what Glint's own tests say.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BLACK,
  FILLS,
  READS,
  USUAL,
  WHITE,
  colorsOf,
  contrast,
  covers,
  dress,
  endsOf,
  fillText,
  fromHsl,
  hex,
  hueOf,
  inksOf,
  isDark,
  lightOf,
  luminance,
  middleOf,
  mostLight,
  paletteOf,
  parse,
  parseFill,
  readableOn,
  readsOn,
  sceneColors,
  secondOf,
  solid,
  toHsl,
  topOf,
  toward,
  underWords,
  veilOver,
  writtenOn,
} from '../scripts/colors.mjs';
import { PALETTE } from '../scripts/format.mjs';

const GROUNDS = ['#0b0620', '#101418', '#f4efe6', '#ffffff', '#000000', '#ff8800'].map(parse);

test('a color reads as it is written', () => {
  assert.deepEqual(parse('#0af'), [0, 170, 255]);
  assert.deepEqual(parse(' 00AAff '), [0, 170, 255]);
  assert.equal(hex(parse('#00AAFF')), '#00aaff');
  for (const wrong of ['', '#', '#12', '#12345', '#1234567', 'red', '#12345\u00e9', 'url(x)', undefined, 7]) assert.equal(parse(wrong), undefined, String(wrong));
});

test('a color that goes to another reads as it is written, and is written as it reads', () => {
  const both = (text) => fillText(parseFill(text));
  for (const text of ['#1b1030', '#1b1030 to #ff4d8d', '#1b1030 to #ff4d8d at 90', '#1b1030 to #ff4d8d at 0']) assert.equal(both(text), text);
  // Down is the way that isn't said.
  assert.equal(both('#abc to #DEF at 180'), '#aabbcc to #ddeeff');
  assert.equal(both('#abc to #def at 450deg'), '#aabbcc to #ddeeff at 90');
  assert.deepEqual(parseFill('#000 to #fff'), { first: BLACK, second: WHITE, angle: 180 });
  const [plain, going] = ['#102030', '#000000 to #ffffff'].map(parseFill);
  assert.deepEqual([endsOf(plain).map(hex), hex(middleOf(plain))], [['#102030', '#102030'], '#102030']);
  assert.deepEqual([endsOf(going).map(hex), hex(middleOf(going))], [['#000000', '#ffffff'], '#808080']);
  // What reads on it reads at both its ends.
  assert.equal(readsOn(going, WHITE), 1);
  assert.equal(readsOn(parseFill('#000000 to #777777'), WHITE), contrast(parse('#777777'), WHITE));
  for (const wrong of ['#1b1030 to', 'to #fff', '#fff to red', '#fff at 90 to #000', '#fff to #000 at', '#fff to #000 at left', '#fff to #000 at -90', '#fff to #000 at 99999', '', 7]) {
    assert.equal(parseFill(wrong), undefined, String(wrong));
  }
});

test('the colors that can go to another are those the options say', () => {
  assert.deepEqual(PALETTE.filter(({ type }) => type === 'fill').map(({ key }) => key).sort(), [...FILLS].sort());
  const read = paletteOf({ dark: { accent: '#fff to #000', text: '#fff to #000', sheet: '#abc', panel: 'red', scene: 'sea' } }, true);
  assert.deepEqual(read, { accent: { first: WHITE, second: BLACK, angle: 180 }, sheet: parse('#abc') });
  assert.deepEqual(paletteOf({}, true), {});
});

test('contrast is what WCAG says it is', () => {
  const said = [['#000000', '#ffffff', 21], ['#777777', '#ffffff', 4.48], ['#0000ff', '#ffffff', 8.59], ['#ffffff', '#ffffff', 1]];
  for (const [a, b, times] of said) {
    assert.equal(Number(contrast(parse(a), parse(b)).toFixed(2)), times);
    assert.equal(contrast(parse(a), parse(b)), contrast(parse(b), parse(a)));
  }
});

test('a color goes to its hue and back', () => {
  for (const text of ['#ff0000', '#00ff00', '#0000ff', '#e64980', '#1a1b26', '#f7f3e8', '#808080', '#000000', '#ffffff']) {
    assert.equal(hex(fromHsl(toHsl(parse(text)))), text);
  }
  assert.deepEqual(fromHsl([1, 1, 0.5]), [255, 0, 0], 'the end of the wheel is its start');
});

test('text that could not be read is brought to where it can, and what can is kept', () => {
  assert.deepEqual(readableOn(WHITE, parse('#202020'), 4.5), WHITE);
  for (const [text, ground] of [['#222222', '#202020'], ['#ffff66', '#ffffff'], ['#777777', '#808080']].map((pair) => pair.map(parse))) {
    assert.ok(contrast(readableOn(text, ground, 4.5), ground) >= 4.5);
  }
});

test('a veil comes out as the color chosen, or on the way there', () => {
  for (const ground of GROUNDS) {
    for (const sheet of GROUNDS) {
      for (const cover of [0.035, 0.35, 0.6, 0.9, 1]) {
        toward(ground, veilOver(sheet, ground, cover), cover).forEach((there, at) => {
          const [least, most] = [Math.min(sheet[at], ground[at]) - 1, Math.max(sheet[at], ground[at]) + 1];
          assert.ok(there >= least && there <= most, `${there} from ${ground[at]} to ${sheet[at]}`);
        });
      }
    }
  }
  const there = (sheet, ground, cover) => hex(toward(parse(ground), veilOver(parse(sheet), parse(ground), cover), cover));
  assert.equal(there('#161b20', '#101418', 0.35), '#161b20');
  assert.equal(there('#ffffff', '#f4f4f5', 0.58), '#fafafb');
  assert.equal(there('#ffffff', '#000000', 1), '#ffffff');
});

/** The light of each gray. */
const LIGHT = Array.from({ length: 256 }, (_, part) => luminance([part, part, part]));

/** What is seen of a color with a veil over it, as the preview mixes the two. */
function under({ color, isLight, shares }, seen) {
  const at = luminance(seen) * (shares.length - 1);
  const step = Math.min(Math.floor(at), shares.length - 2);
  const much = shares[step] + (shares[step + 1] - shares[step]) * (at - step);
  if (!isLight) return toward(seen, color, much);
  return seen.map((part, side) => LIGHT.findIndex((light) => light >= LIGHT[part] + (LIGHT[color[side]] - LIGHT[part]) * much));
}

test('a picture gives way to the words on it, in light and not in color', () => {
  const pages = [
    { ground: [20, 20, 28], text: [235, 235, 240], quiet: [150, 150, 160], grays: [60, 100, 150, 250] },
    { ground: [250, 247, 240], text: [40, 36, 30], quiet: [110, 104, 96], grays: [200, 140, 80, 5] },
  ];
  const steps = [0, 51, 102, 153, 204, 255];
  const colors = steps.flatMap((r) => steps.flatMap((g) => steps.map((b) => [r, g, b])));
  for (const { ground, text, quiet, grays } of pages) {
    const veil = underWords(ground, text, quiet);
    for (const color of colors) {
      for (const share of [40 / 255, 130 / 255, 1]) {
        const seen = under(veil, toward(ground, color, share));
        const said = `${hex(color)}, as opaque as ${share.toFixed(2)}, on ${hex(ground)}`;
        assert.ok(contrast(text, seen) >= READS - 0.15 && contrast(quiet, seen) >= 3 - 0.1, said);
      }
    }
    const far = grays.map((gray) => Math.abs(luminance(under(veil, [gray, gray, gray])) - luminance(ground)));
    assert.ok(far.every((one, at) => at === 0 || one > far[at - 1]), 'the plainer of two stays the plainer');
    assert.deepEqual(under(veil, ground), ground);
    assert.ok(veil.shares.every((share) => share >= 0 && share < 1), 'something is left of each');
  }
  const veil = underWords(pages[0].ground, pages[0].text, pages[0].quiet);
  assert.deepEqual(under(veil, [16, 28, 96]), [16, 28, 96], 'a deep blue can be read on as it is');
  const [r, g, b] = under(veil, [255, 40, 40]);
  assert.ok(r > 90 && r > 3 * g && r > 3 * b, `red is still red: ${r} ${g} ${b}`);
});

test('a sheet lets through what Glint does until it is told otherwise', () => {
  const near = (value, other) => assert.ok(Math.abs(value - other) < 1e-9, `${value} is not ${other}`);
  near(covers(50, 0.9), 0.9);
  near(covers(0, 0.58), 1);
  near(covers(100, 0.9), 0.35);
  const all = Array.from({ length: 101 }, (_, through) => covers(through, 0.9));
  assert.ok(all.every((cover, at) => at === 0 || cover <= all[at - 1]), 'the more, the more');
});

test('a light stops where text would be lost in it', () => {
  const [ground, text, light] = ['#0b0620', '#f3e8ff', '#ff4d8d'].map(parse);
  const most = mostLight(ground, light, text, 4.5, 0.6);
  assert.ok(most > 0.3, `a light that can be seen: ${most}`);
  assert.ok(contrast(text, toward(ground, light, most)) >= 4.5);
  assert.ok(mostLight(ground, WHITE, text, 4.5, 1) < 0.6);
  assert.equal(mostLight(ground, WHITE, ground, 4.5, 1), 0, 'text that was lost before');
});

test("a theme without colors has Glint's own", () => {
  const usual = {
    dark: { window: '#121214', sheet: '#1a1a1e', panel: '#242429', text: '#f2f2f5', accent: '#ec4699' },
    light: { window: '#f3f3f4', sheet: '#ffffff', panel: '#ffffff', text: '#17171c', accent: '#db2979' },
  };
  for (const [mode, colors] of Object.entries(usual)) {
    for (const [key, color] of Object.entries(colors)) assert.equal(hex(USUAL[mode][key]), color, `${key} in the ${mode}`);
    const { window, sheet, panel, on, onWindow, turned } = colorsOf({}, mode === 'dark');
    assert.deepEqual([middleOf(window), sheet, panel, on.text].map(hex), [colors.window, colors.sheet, colors.panel, colors.text]);
    assert.deepEqual([on.folder, onWindow, turned], [undefined, on, false]);
  }
});

test('a ground that is not named goes with the one that is', () => {
  for (const text of ['#1d1024', '#1d1024 to #2a1030 at 45']) {
    const { window, sheet, panel } = colorsOf({ window: parseFill(text) }, true);
    assert.equal(fillText(window), text, 'a dark window is kept as chosen');
    assert.ok(luminance(middleOf(window)) < luminance(sheet) && luminance(sheet) < luminance(panel));
    const [r, g, b] = sheet;
    assert.ok(g < r && r < b, `the sheet is plum too: ${hex(sheet)}`);
  }
});

test('a window can be dark round light files, and light round dark ones', () => {
  for (const [dark, window] of [[false, '#4a154b'], [true, '#f4efe6']]) {
    const palette = { window: parseFill(window), accent: parseFill('#ecb22e') };
    const usual = USUAL[dark ? 'dark' : 'light'];
    const colors = colorsOf(palette, dark);
    assert.equal(fillText(colors.window), window, 'as chosen');
    assert.deepEqual([colors.sheet, colors.panel, colors.on.text], [usual.sheet, usual.panel, usual.text]);
    assert.equal(isDark(colors.onWindow.text), dark, 'what is written on it is the other way round');
    // Files that are on the window itself have to be read on it in the mode's own colors.
    const open = colorsOf(palette, dark, true);
    assert.deepEqual([middleOf(open.window), isDark(open.sheet), open.onWindow], [open.sheet, dark, open.on]);
  }
});

test('whatever colors are chosen, everything written can be read', () => {
  const some = ['#000000', '#ffffff', '#808080', '#ff0000', '#ffff00', '#0000ff', '#00ffcc'];
  let seed = 7;
  const any = () => fromHsl([0, 1, 2].map(() => (seed = (seed * 48271) % 2147483647) / 2147483647));
  const palettes = some.flatMap((window, i) =>
    some.map((sheet, j) => {
      const [panel, text] = [some[(i + j) % some.length], some[(i * 3 + j) % some.length]];
      const parts = { title: sheet, sidebar: panel, head: text, toolbar: window, preview: sheet, selection: panel };
      return { window, sheet, panel, text, quiet: sheet, accent: window, folder: sheet, red: text, line: text, ...parts };
    }),
  );
  const keys = Object.keys(palettes[0]);
  for (let nth = 0; nth < 400; nth += 1) {
    palettes.push(Object.fromEntries(keys.filter(() => any()[0] > 90).map((key) => [key, hex(any())])));
  }
  const looks = [{}, { sheet: 'open' }, { barFill: 'ink', headCover: 'card' }, { barFill: 'accent', headCover: 'block', sheet: 'islands', tones: 'ink' }];
  // Where a palette names none of these, the files have Glint's own colors as they are, and its pink is a little weak there.
  const files = ['window', 'sheet', 'panel', 'text', 'quiet', 'accent'];
  for (const [nth, palette] of palettes.entries()) {
    const isGlints = !files.some((key) => palette[key]);
    const style = { ...looks[nth % looks.length], dark: palette, light: palette };
    for (const dark of [true, false]) {
      const { sheet, window, title, sidebar, pane, bar, cover, mark } = dress({ style }, dark);
      const written = [
        ['sheet', sheet, sheet.background],
        ['menus', sheet, sheet.popover],
        ['window', window, window.chrome],
        ['title bar', title, title.chrome],
        ['sidebar', sidebar, sidebar.chrome],
        ['preview pane', pane, pane?.chrome],
        ['toolbar', bar, bar.popover],
        ['head', cover, cover?.background],
        ['mark', mark, mark.background],
      ];
      for (const [part, t, ground] of written.filter(([, t]) => t)) {
        for (const what of ['foreground', 'quiet', 'primary']) {
          const reads = contrast(t[what], ground);
          assert.ok(reads >= (isGlints && what === 'primary' ? 4.1 : 4.5), `${what} ${hex(t[what])} on the ${part} ${hex(ground)} is ${reads.toFixed(2)}: ${JSON.stringify(style)}`);
        }
      }
      assert.ok(contrast(sheet.onPrimary, sheet.primary) >= 4.4, `what is written on ${hex(sheet.primary)}`);
    }
  }
});

test('what is written on a part with a color of its own can be read, on both ends of one that goes to another', () => {
  for (const ground of GROUNDS) {
    for (const fill of [solid(ground), { first: ground, second: toward(ground, isDark(ground) ? BLACK : WHITE, 0.4), angle: 90 }]) {
      const { text, quiet, accent } = writtenOn({ accent: parseFill('#808080') }, fill, WHITE);
      for (const color of [text, quiet, accent]) assert.ok(readsOn(fill, color) >= READS, `${hex(color)} on ${fillText(fill)}`);
    }
  }
  // The theme's own text stays where it reads there.
  const own = parse('#ffeeaa');
  assert.equal(writtenOn({ text: own }, parseFill('#202040'), WHITE).text, own);
  assert.notEqual(writtenOn({ text: own }, parseFill('#fffff0'), WHITE).text, own);
});

test('a part has the color named for it, and else the one of the window or of the files', () => {
  const style = { dark: { window: '#101418', sheet: '#161b20', accent: '#ecb22e to #e01e5a at 90' } };
  const { window, title, sidebar, pane, bar, hasBar, sheet, mark } = dress({ style }, true);
  assert.deepEqual([title, sidebar, bar, pane, hasBar], [window, window, sheet, undefined, false]);
  assert.equal(fillText(mark.ground), '#ecb22e to #e01e5a at 90');
  const named = { title: '#4a154b', sidebar: '#4a154b to #1a1040', toolbar: '#ecb22e', preview: '#f4efe6', head: '#ffffff', selection: '#36c5f0' };
  const parts = dress({ style: { dark: { ...style.dark, ...named } } }, true);
  const grounds = { title: parts.title, sidebar: parts.sidebar, toolbar: parts.bar, preview: parts.pane, head: parts.cover, selection: parts.mark };
  for (const [key, text] of Object.entries(named)) {
    assert.equal(fillText(grounds[key].ground), text, key);
    // A light part of a dark window has dark text.
    assert.equal(isDark(grounds[key].foreground), !isDark(middleOf(parseFill(text))), key);
  }
  assert.ok(parts.hasBar);
  assert.equal(hex(parts.sheet.background), '#161b20', 'the files stay as they are');
});

test('the toolbar and the head are filled as was chosen where no color says another', () => {
  for (const mode of ['dark', 'light']) {
    const dressed = (style) => dress({ style }, mode === 'dark');
    const filledWith = (part) => fillText(part.ground);
    const usual = dressed({});
    assert.deepEqual([usual.hasBar, usual.cover], [false, undefined]);
    // On Glint's own grounds its highlight is what it is, all over.
    const { bar, cover, mark } = dressed({ barFill: 'accent', headCover: 'block' });
    for (const part of [bar, cover, mark]) assert.equal(filledWith(part), hex(USUAL[mode].accent), mode);
    // On those chosen it can be read, as text in that color can.
    const ground = { dark: '#2b1030', light: '#f0c8dc' }[mode];
    const own = dressed({ [mode]: { sheet: ground }, barFill: 'accent' });
    assert.equal(filledWith(own.bar), hex(own.sheet.primary));
    assert.ok(readsOn(own.bar.ground, parse(ground)) >= READS);
    const ink = dressed({ barFill: 'ink' });
    assert.equal(filledWith(ink.bar), hex(USUAL[mode].text));
    assert.equal(ink.bar.dark, mode === 'light', 'light, on what is written in white');
    assert.equal(filledWith(dressed({ barFill: 'ink', [mode]: { toolbar: '#204060' } }).bar), '#204060');
  }
});

test('what joins a part from above has the color it has there', () => {
  const top = (said) => hex(topOf(parseFill(said)));
  assert.equal(top('#102030'), '#102030');
  assert.equal(top('#000000 to #ffffff at 180'), '#000000', 'it goes down');
  assert.equal(top('#000000 to #ffffff at 0'), '#ffffff', 'it goes up');
  assert.equal(top('#000000 to #ffffff at 90'), '#808080', 'it goes across');
});

test('cards have a color of their own where there is one, and what is written on them can be read', () => {
  const card = (dark) => dress({ style: { dark } }, true).card;
  assert.equal(card({ panel: '#203040' }), undefined);
  for (const color of GROUNDS) {
    const t = card({ card: hex(color) });
    assert.equal(fillText(t.ground), hex(color));
    for (const what of ['foreground', 'quiet', 'primary']) assert.ok(contrast(t[what], color) >= READS - 0.05, `${what} on ${hex(color)}`);
  }
});

test("the drives' bars have the color chosen for them, and are told from the empty part of a bar", () => {
  assert.equal(dress({}, true).sheet.driveBar, undefined, 'each as it suits its place');
  const both = ({ sheet, sidebar }) => [sheet, sidebar].map((t) => hex(t.driveBar));
  const wearing = (palette, dark = true) => dress({ style: { [dark ? 'dark' : 'light']: palette } }, dark);
  assert.deepEqual(both(wearing({ driveBar: '#60a5fa' })), ['#60a5fa', '#60a5fa'], 'as it is written');
  assert.equal(dress({ style: { dark: { driveBar: '#60a5fa' } } }, false).sheet.driveBar, undefined, 'in that mode alone');
  for (const window of [undefined, '#0b0620', '#f4efe6', '#101418 to #2a1650']) {
    for (const color of GROUNDS) {
      for (const dark of [true, false]) {
        const { sheet, sidebar } = wearing({ window, driveBar: hex(color) }, dark);
        for (const [t, grounds] of [[sidebar, endsOf(sidebar.ground)], [sheet, [toward(sheet.background, sheet.glass.rgb, sheet.glass.a)]]]) {
          for (const ground of grounds) {
            const told = contrast(t.driveBar, toward(ground, t.pressed.rgb, t.pressed.a));
            assert.ok(told >= 1.5, `${hex(color)} on ${hex(ground)} in the ${dark ? 'dark' : 'light'}: ${told.toFixed(2)}`);
          }
        }
      }
    }
  }
});

test('lines are as plain as was chosen, and a field is always seen', () => {
  const [soft, none, clear, bold] = ['soft', 'none', 'clear', 'bold'].map((lines) => dress({ style: { lines } }, true).sheet);
  assert.deepEqual(soft, dress({}, true).sheet);
  assert.deepEqual([none.stroke.a, none.border.a], [0, 0]);
  assert.deepEqual(none.input, soft.input, 'where to write is seen without lines too');
  assert.ok(soft.stroke.a < clear.stroke.a && clear.stroke.a < bold.stroke.a);
  assert.ok(luminance(soft.border.rgb) < luminance(clear.border.rgb) && luminance(clear.border.rgb) < luminance(bold.border.rgb));
  // A color of their own, but where there are none.
  const own = (lines) => dress({ style: { lines, dark: { line: '#ff8800' } } }, true).sheet.stroke;
  assert.deepEqual([hex(own('soft').rgb), own('none').a], ['#ff8800', 0]);
});

test('files on the window itself have its color, and there is no sheet', () => {
  const { sheet } = dress({ style: { sheet: 'open', dark: { window: '#10202c' } } }, true);
  assert.deepEqual([sheet.sheet.a, hex(sheet.background), hex(sheet.chrome)], [0, '#10202c', '#10202c']);
});

test('what is selected is seen in any color, and what is written on it can be read', () => {
  for (const mode of ['dark', 'light']) {
    for (const selection of GROUNDS) {
      const { sheet } = dress({ style: { [mode]: { selection: hex(selection) } } }, mode === 'dark');
      assert.ok(sheet.selected.a >= 0.119, hex(selection));
      const reads = contrast(toward(sheet.background, sheet.selected.rgb, sheet.selected.a), sheet.foreground);
      assert.ok(reads >= 4.4, `${hex(selection)} in the ${mode}: ${reads.toFixed(2)}`);
    }
  }
});

test('folders have the tones chosen', () => {
  const folder = (tones, dark) => dress({ style: { tones, dark } }, true).sheet;
  const [own, pastel, muted, ink] = ['kinds', 'pastel', 'muted', 'ink'].map((tones) => folder(tones));
  const [[, , light], [, , lighter]] = [own, pastel].map((sheet) => toHsl(sheet.folder));
  assert.ok(lighter > light);
  assert.ok(toHsl(muted.folder)[1] < 0.3, 'nearly gray');
  assert.equal(hex(ink.folder), hex(ink.foreground));
  // Folders are amber: they have the hue that is chosen for amber.
  assert.equal(hex(folder('kinds', { orange: '#c0ff33', yellow: '#c0ff33' }).folder), '#c0ff33');
});

test('the second color of a window is what its highlight goes to, or its light, or its folders', () => {
  const second = (dark) => hex(secondOf(paletteOf({ dark }, true), { folder: parse('#aabbcc') }));
  assert.equal(second({ accent: '#111111 to #222222', glow: '#333333 to #444444' }), '#222222');
  assert.equal(second({ accent: '#111111', glow: '#333333 to #444444' }), '#444444');
  assert.equal(second({ accent: '#111111', glow: '#333333' }), '#333333');
  assert.equal(second({}), '#aabbcc');
});

test('drawings, signs and words have the colors of the window by what they are for', () => {
  const style = { dark: { window: '#101418', sheet: '#161b20', text: '#f0f0f0', accent: '#ecb22e', folder: '#36c5f0', red: '#ff5566' } };
  const { sheet, palette } = dress({ style }, true);
  const inks = Object.fromEntries(Object.entries(inksOf(sheet, palette)).map(([name, color]) => [name, hex(color)]));
  assert.deepEqual([inks.accent, inks.second, inks.text, inks.folder, inks.window, inks.sheet, inks.red], ['#ecb22e', '#36c5f0', '#f0f0f0', '#36c5f0', '#101418', '#161b20', '#ff5566']);
  assert.equal(Object.keys(inks).length, 16);
  assert.notEqual(hex(inksOf(sheet, palette, 'muted').red), '#ff5566', 'as soft as the pictures');
});

test('a dark part of a light window has the hues of the dark', () => {
  const style = { light: { red: '#aa0011', head: '#101010' }, dark: { red: '#ff5566' } };
  const { sheet, cover, palette, other } = dress({ style }, false);
  assert.deepEqual([sheet.dark, cover.dark], [false, true]);
  const red = (t, hues) => hex(inksOf(t, palette, 'kinds', hues).red);
  assert.deepEqual([red(sheet), red(cover, other)], ['#aa0011', '#ff5566']);
});

test("a hue takes the place of Glint's nearest", () => {
  const palette = Object.fromEntries(['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'].map((name) => [name, name]));
  const nearest = {
    '#ef4444': 'red', '#f43f5e': 'red', '#f97316': 'orange', '#f59e0b': 'orange', '#eab308': 'yellow', '#22c55e': 'green', '#10b981': 'green', '#2dd4bf': 'teal',
    '#22d3ee': 'teal', '#0ea5e9': 'blue', '#2563eb': 'blue', '#6366f1': 'purple', '#8b5cf6': 'purple', '#d946ef': 'pink', '#ec4899': 'pink',
    // Grays have none.
    '#64748b': undefined, '#808080': undefined, '#000000': undefined,
  };
  for (const [color, name] of Object.entries(nearest)) assert.equal(hueOf(palette, parse(color)), name, color);
  assert.equal(hueOf({}, parse('#ef4444')), undefined);
});

test('names can be read over any light and any scene', () => {
  for (const [window, accent, text] of [['#0b0620', '#ff4d8d', '#f3e8ff'], ['#ffffff', '#ffee00', '#444444'], ['#1c1a2b', '#f6a878', undefined], ['#4a154b', '#ecb22e', undefined]]) {
    const palette = { window, accent, ...(text && { text }) };
    const own = { ...palette, glow: '#ffffff to #ffff00' };
    const theme = { style: { dark: own, light: own, glowFrom: 'own', glowStrength: 100, scene: 'sea' } };
    for (const dark of [true, false]) {
      const { window: t, palette: read } = dress(theme, dark);
      const { colors, strong } = lightOf(theme, t, read);
      colors.forEach((color, at) => assert.ok(contrast(t.foreground, toward(t.chrome, color, strong[at])) >= 4.5));
      for (const [name, color] of sceneColors(t, read)) {
        if (name !== '@LIT') assert.ok(contrast(t.foreground, parse(color)) >= 4.5, `${name} ${color} under ${hex(t.foreground)} on ${hex(t.chrome)}`);
      }
    }
  }
  assert.equal(lightOf({ style: { glowStrength: 0 } }, dress({}, true).window, {}), undefined);
});
