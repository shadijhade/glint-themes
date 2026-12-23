// The drawings a theme brings along. They come from strangers and are shown on a page, so what gets through is written anew
// from what is known to be harmless, and nothing else does.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DRAWN_IN, filled, hasOwnColor, readDrawing, shadesOf } from '../scripts/drawings.mjs';
import { LIMITS, ROLES } from '../scripts/format.mjs';
import { isSound } from './svg.mjs';

const svg = (inside, attributes = 'viewBox="0 0 24 24"') => `<svg ${attributes}>${inside}</svg>`;
const SHAPE = '<path d="M0 0h9v9z"/>';
const inside = (text) => readDrawing(text).drawing?.inside;
const wrong = (text) => readDrawing(text).problems;

const INKS = { ...Object.fromEntries(ROLES.map(({ value }, at) => [value, [at, at, at]])), accent: [255, 0, 0], window: [0, 0, 0], ...shadesOf([100, 150, 200]) };

test('shapes, groups, gradients, clips and masks get through, and what says nothing of how they look does not', () => {
  const moon =
    '<!-- a moon --><title>Moon</title><desc>By me</desc><metadata><rdf:RDF><cc:Work/></rdf:RDF></metadata>' +
    '<defs><linearGradient id="a b"><stop offset="0" stop-color="@accent"/><stop offset="100%" stop-color="@accent-30"/></linearGradient>' +
    '<clipPath id="half"><rect width="12" height="24"/></clipPath></defs>' +
    '<g id="Layer_1" data-name="Layer 1" inkscape:label="Moon" class="x"><circle cx="12" cy="12" r="10px" fill="url(#a b)" clip-path="url(#half)"/>' +
    "<path d='M4 4 L 20 30 z' fill='#fff' stroke='@dark'/></g>";
  assert.deepEqual(readDrawing(svg(moon)).problems, []);
  assert.equal(
    inside(svg(moon)),
    '<defs><linearGradient id="~0"><stop offset="0" stop-color="@accent"/><stop offset="100%" stop-color="@accent-30"/></linearGradient>' +
      '<clipPath id="~1"><rect width="12" height="24"/></clipPath></defs>' +
      '<g id="~2"><circle cx="12" cy="12" r="10" fill="url(#~0)" clip-path="url(#~1)"/><path d="M4 4 L 20 30 z" fill="#ffffff" stroke="@dark"/></g>',
  );
});

test('it says how large it is, by its box or by its sides', () => {
  const box = (attributes) => readDrawing(svg(SHAPE, attributes)).drawing?.box;
  assert.deepEqual(box('viewBox="0 0 48 32"'), [0, 0, 48, 32]);
  assert.deepEqual(box('viewBox="-4, -4, 8.5, 8" width="100"'), [-4, -4, 8.5, 8]);
  assert.deepEqual(box('width="20px" height="10"'), [0, 0, 20, 10]);
  for (const none of ['', 'width="20"', 'viewBox="0 0 0 9"', 'viewBox="0 0 9"', 'viewBox="a b c d"', 'width="-4" height="9"']) assert.equal(box(none), undefined, none);
  assert.deepEqual(wrong(svg(SHAPE, 'width="20"')), ['doesn\'t say how large it is: add viewBox="0 0 48 48" to <svg>, with its own width and height']);
});

test('a file as drawing programs write one is read', () => {
  const file =
    '\uFEFF<?xml version="1.0" encoding="utf-8"?>\r\n<!-- Generator: a program -->\r\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\r\n' +
    '<svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xml:space="preserve" width="20" height="10">\r\n' +
    '<sodipodi:namedview id="n"><inkscape:grid type="xygrid"/></sodipodi:namedview>\r\n<g>\r\n\t<path d="m 1,1 c 0,0 1e-3,.5 2,2 z"/>\r\n</g>\r\n</svg>\r\n';
  assert.deepEqual(readDrawing(file), { problems: [], drawing: { box: [0, 0, 20, 10], inside: '<g><path d="m 1,1 c 0,0 1e-3,.5 2,2 z"/></g>' } });
});

test('what <svg> says of colors and lines holds for all that is in it', () => {
  // As the signs of Lucide are written, and most others that are drawn in lines.
  const lines = 'xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="lucide"';
  assert.equal(inside(svg('<path d="M4 4h9"/>', lines)), '<g fill="none" stroke="@color" stroke-width="2" stroke-linecap="round"><path d="M4 4h9"/></g>');
  assert.equal(inside(svg('<path d="M4 4h9"/>', 'viewBox="0 0 24 24" id="a" x="4" preserveAspectRatio="none" style="fill:#fff"')), '<g fill="#ffffff"><path d="M4 4h9"/></g>');
  assert.deepEqual(wrong(svg(SHAPE, 'viewBox="0 0 24 24" transform="scale(2)"')), ['has a transform at <svg> itself: put all of it in a <g>, and write it there']);
});

test('what a style says at a shape counts more than its attributes, and the last of it most', () => {
  const at = (attributes) => inside(svg(`<path d="M0 0h1" ${attributes}/>`)).replace('<path', '').replace(/ ?d="M0 0h1"/, '').replace('/>', '').trim();
  assert.equal(at('style="fill:#f80;stroke:none"'), 'stroke="none" fill="#ff8800"');
  assert.equal(at('fill="#123456" style="fill : @accent ;"'), 'fill="@accent"');
  assert.equal(at('style="fill:#111111;fill:#222222 !important"'), 'fill="#222222"');
  assert.equal(at('style="/* fill:#111111; */stroke-width:1.5px;-inkscape-stroke:none;display:block"'), 'display="inline" stroke-width="1.5"');
  assert.equal(at('style="stroke:#123;/* and no end"'), 'stroke="#112233"');
  assert.deepEqual(wrong(svg('<path d="M0 0h1" style="fill:url(https://example.com/x#a)"/>')), ['has the color "url(https://example.com/x#a)": write it as "#rrggbb", or by its name, as "@accent"']);
});

test('the edges of a shape can be crisp, for what is drawn in squares', () => {
  const at = (attributes) => inside(svg(`<path d="M0 0h1"${attributes}/>`));
  for (const how of ['auto', 'crispEdges', 'optimizeSpeed', 'geometricPrecision']) {
    assert.equal(at(` shape-rendering="${how}"`), `<path d="M0 0h1" shape-rendering="${how}"/>`);
  }
  assert.equal(at(' style="shape-rendering:crispEdges"'), '<path shape-rendering="crispEdges" d="M0 0h1"/>');
  assert.equal(inside(svg(SHAPE, 'viewBox="0 0 24 24" shape-rendering="crispEdges"')), `<g shape-rendering="crispEdges">${SHAPE}</g>`);
});

test('what is no shape is named, with what to do about it', () => {
  const said = {
    '<text x="1">Hi <tspan>there</tspan></text>': 'has text in it: turn it into outlines in your drawing program first',
    '<image href="x.png"/>': 'has a picture in it: draw it in shapes instead',
    '<pattern id="p"><path d="M0 0h1"/></pattern>': 'has a <pattern> in it: draw the shapes themselves, or make the drawing the pattern of the window',
    '<svg width="4" height="4"><path d="M0 0h1"/></svg>': 'has an <svg> inside of it: write <g> in its place',
    '<style><![CDATA[.a{fill:red} a>b{}]]></style>':
      'has a style sheet in it: write the colors at the shapes themselves, as fill="#ff8800", or choose the file in Glint\'s Theme Studio, which does it for you',
    '<script>alert(1)</script>': 'has <script> in it: take it out, as a drawing has only shapes',
    '<foreignObject><p>x</p></foreignObject>': 'has <foreignObject> in it: take it out, as a drawing has only shapes',
    '<animate attributeName="x"/>': 'has <animate> in it: take it out, as a drawing has only shapes',
    '<path d="M0 0h1" onclick="x()"/>': 'has "onclick" in it, which does something: take it out, as a drawing has only shapes',
    '<path d="M0 0h1" style="fill:red"/>': 'has the color "red": write it as "#rrggbb", or by its name, as "@accent"',
    '<path d="M0 0h1" fill="papayawhip"/>': 'has the color "papayawhip": write it as "#rrggbb", or by its name, as "@accent"',
    '<path d="M0 0h1" stroke="@acent"/>': 'has the color "@acent": write it as "#rrggbb", or by its name, as "@accent"',
    '<rect width="10mm" height="1"/>': 'has width="10mm", which can\'t be read: write a number without a unit, or what SVG has there',
    '<path d="M0 0h1" fill="url(#gone)"/>': 'names a part of itself that isn\'t there: draw it again, or copy all of it',
    '<use href="#gone"/>': 'names a part of itself that isn\'t there: draw it again, or copy all of it',
    '<path d="M0 0h1" mask="moon"/>': 'has mask="moon", which isn\'t the name of a part of the same drawing: take it out',
    '<linearGradient id="a"><stop stop-color="none"/></linearGradient>': 'has no color at one end of a gradient: write the color it goes from there, and stop-opacity="0" beside it',
  };
  for (const [what, sentence] of Object.entries(said)) assert.deepEqual(wrong(svg(what + SHAPE)), [sentence], what);
  const nothing = ['<g/>', '<defs><path d="M0 0h1"/></defs>', '<clipPath id="a"><path d="M0 0h1"/></clipPath>', '<rect id="mark" width="9" height="9"/>', '<symbol id="a"><path d="M0 0h1"/></symbol>', '<g display="none"><path d="M0 0h1"/></g>', '<path d="M0 0h1" opacity="0"/>'];
  for (const what of nothing) assert.deepEqual(wrong(svg(what)), ['has nothing in it to see: draw something, or take it out'], what);
});

test('what Glint leaves out of a drawing is left out here too', () => {
  // Shadows and blurs are nothing Glint draws, and the shape without them is still what was meant.
  const file = '<defs><filter id="f"><feGaussianBlur stdDeviation="2"/></filter><marker id="m"><path d="M0 0h1"/></marker></defs><path d="M0 0h1" filter="url(#f)" marker-end="url(#m)" vector-effect="none"/>';
  assert.equal(inside(svg(file)), '<defs></defs><path d="M0 0h1"/>');
  // So is the blur behind a shape made of glass, which Figma writes as a page. One with anything on it could be seen.
  const page = (style, more = '') => svg(`<foreignObject x="0" y="9" width="9" height="9"><div xmlns="http://www.w3.org/1999/xhtml" style="${style}">${more}</div></foreignObject>${SHAPE}`);
  for (const more of ['', ';clip-path:url(#bgblur_0_3_12_clip_path);height:100%;width:100%']) assert.equal(inside(page(`backdrop-filter:blur(3px)${more}`)), SHAPE);
  for (const [style, more] of [[''], ['width:100%'], ['backdrop-filter:blur(3px);background:#ff0000'], ['backdrop-filter:blur(3px)', 'words'], ['backdrop-filter:blur(3px)', '<div/>']]) {
    assert.deepEqual(wrong(page(style, more)), ['has <foreignObject> in it: take it out, as a drawing has only shapes'], `${style} ${more}`);
  }
});

test('all that Glint writes of a drawing is read, as it is', () => {
  // A theme that is shared from Glint has its drawings like this, and none may be turned down here. Its parts are called a, b
  // and so on as they come, which is what they are called here by their number.
  const read = (text, attributes) => inside(svg(text, attributes)).replace(/~(\d)/g, (_, at) => 'abc'[at]);
  const START = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"';
  const written = [
    '<symbol id="a" viewBox="0 0 8 8" preserveAspectRatio="xMinYMin slice"><path d="M0 0h8v8z"/></symbol><use id="b" href="#a" x="2" width="16" height="16" fill="#ff0000"/>',
    '<defs><circle id="a" cx="50" cy="40" r="36"/></defs><clipPath id="b"><use href="#a"/></clipPath><rect x="10" width="80" height="80" fill="#29abe2" clip-path="url(#b)"/>',
    '<clipPath id="a"><path id="b" d="M0 0h9v9z" clip-rule="evenodd"/></clipPath><clipPath id="c" clip-path="url(#a)"><use href="#b" transform="translate(2 .5)"/></clipPath><path d="M0 0h9" clip-path="url(#c)"/>',
    '<linearGradient id="a" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 64) scale(1 -1)" spreadMethod="reflect"><stop stop-color="#ffffff"/><stop offset=".5" stop-color="@accent-30" stop-opacity=".6"/></linearGradient>' +
      '<radialGradient id="b" cx="50%" cy="50%" r="4" fx="-1" fr=".5" href="#a"/><ellipse cx="4" cy="4" rx="4" ry="2" fill="url(#b)" fill-opacity=".24"/>',
    '<g opacity=".5" stroke="@text" stroke-opacity=".3" stroke-width="1.5" stroke-linejoin="bevel" stroke-miterlimit="10" stroke-dasharray="1 2.5" stroke-dashoffset="-1"><line x1="1" y1="-1" x2="3"/><polyline points="20 32 29 41 45 23" stroke-dasharray="none"/><polygon points="1 2 3 4" fill="none"/></g>',
  ];
  for (const what of written) assert.equal(read(what, START), what);
  const mask = '<mask id="a" x="4" y="8" width="40" height="32" maskUnits="userSpaceOnUse" maskContentUnits="objectBoundingBox" mask-type="alpha" fill="#d9d9d9"><path d="M4 12z"/></mask><g mask="url(#a)"><path d="M4 12z" fill-rule="evenodd" fill="#ffb020"/></g>';
  assert.equal(read(mask, `${START} fill="none" opacity=".9"`), `<g fill="none" opacity=".9">${mask}</g>`);
});

test('what is no SVG, or only half of one, is not read', () => {
  for (const text of ['', 'moon', '<svg', '<div><svg viewBox="0 0 9 9"/></div>', svg(SHAPE) + '<svg/>', svg(`<g>${SHAPE}`), svg(SHAPE).slice(0, 40), svg(`${SHAPE}</g>`), '<!DOCTYPE svg [<!ENTITY a "b">]>' + svg('<path d="&a;"/>')]) {
    const { problems, drawing } = readDrawing(text);
    assert.equal(drawing, undefined, text);
    assert.equal(problems.length, 1, `${text}: ${problems.join(' | ')}`);
    assert.match(problems[0], /isn't an SVG/, text);
  }
});

test('nothing reaches out of a drawing', () => {
  const bad = 'https://example.com/x';
  const tries = [
    `<path d="M0 0h1" fill="url(${bad}#a)"/>`,
    `<path d="M0 0h1" mask="url(${bad}#a)"/>`,
    `<path d="M0 0h1" clip-path="url('${bad}#a')"/>`,
    `<linearGradient id="a" href="${bad}#b"/>${SHAPE}`,
    `<linearGradient id="a" xlink:href="${bad}#b"/>${SHAPE}`,
    `<a href="javascript:x()">${SHAPE}</a>`,
    `<a xlink:href="${bad}">${SHAPE}</a>`,
    `<path d="M0 0h1" href="${bad}"/>`,
    `<path d="M0 0h1" fill="#fff;}</style><script>"/>`,
    `<path d="M0 0h1" transform="rotate(4) url(${bad})"/>`,
    `<image src="data:image/png;base64,AA"/>${SHAPE}`,
    `<use href="${bad}#a"/>${SHAPE}`,
    `<use xlink:href="data:image/svg+xml,x"/>${SHAPE}`,
    `<path d="M0 0h1" style="mask:url(${bad}#a)"/>`,
    `<path d="M0 0h1" style="fill:#fff;background:0" onload="x()"/>`,
    `<linearGradient id="a"><stop stop-color="url(#a)"/></linearGradient>${SHAPE}`,
  ];
  for (const what of tries) assert.equal(readDrawing(svg(what)).drawing, undefined, what);
  // What is left out takes its addresses with it.
  const without = [`<filter id="f"><feImage href="${bad}"/></filter>`, `<metadata><a href="${bad}"/></metadata>`, `<x:image x:href="${bad}"/>`, `<g style="background:url(${bad});--a:url(${bad})" cursor="url(${bad})"/>`];
  for (const what of without) assert.doesNotMatch(inside(svg(what + SHAPE)), /example|style|url|href/, what);
  // What a stranger called a part of the drawing isn't there any more, and can't close a quote or a tag.
  const odd = (id) => inside(svg(`<path d="M0 0h1" id='${id}' fill="@text"/>`));
  for (const id of ['" onclick="x()', '"/>&lt;script>alert(1)&lt;/script>', 'a b~1']) assert.equal(odd(id), '<path d="M0 0h1" id="~0" fill="@text"/>', id);
  assert.equal(odd('"><script>alert(1)</script>'), undefined, 'and one with a tag in it is not SVG at all');
});

test('what would take forever to draw is not drawn', () => {
  const much = ['has too much to draw in it: make it simpler. What is shown again counts each time, and a mask or a clip as ten shapes'];
  const deep = ['has too many groups in each other: take some of them apart'];
  // Each shows the one before it twice, so that a few lines draw one shape a million times.
  const again = (times, how) => svg(`<path id="p0" d="M0 0h1"/>${Array.from({ length: times }, (_, at) => how(`p${at + 1}`, `#p${at}`)).join('')}`);
  const twice = (id, last) => `<g id="${id}"><use href="${last}"/><use href="${last}"/></g>`;
  assert.deepEqual(wrong(again(10, twice)), []);
  assert.deepEqual(wrong(again(20, twice)), much);
  assert.deepEqual(wrong(again(30, twice)), much);
  const masked = (id, last) => `<mask id="${id}"><path d="M0 0h1" mask="url(${last})"/><path d="M0 0h1" mask="url(${last})"/></mask>`;
  const masks = (times) => again(times, masked).replace('<path id="p0" d="M0 0h1"/>', `<mask id="p0">${SHAPE}</mask>`).replace('</svg>', `<path d="M0 0h1" mask="url(#p${times})"/></svg>`);
  assert.deepEqual(wrong(masks(3)), []);
  assert.deepEqual(wrong(masks(12)), much);
  // A cut or a mask is ten shapes, and so is one of many that show through.
  const cut = (many) => svg(`<clipPath id="a"><path d="M0 0h9v9z"/></clipPath>${'<path d="M0 0" clip-path="url(#a)"/>'.repeat(many)}`);
  assert.deepEqual([wrong(cut(1500)), wrong(cut(1700))], [[], much]);
  assert.deepEqual(wrong(svg(`<path d="M0 0" opacity="1"/><g id="a">${'<path d="M0 0" opacity=".5"/>'.repeat(1500)}</g><use href="#a"/>`)), much);
  // So many in each other, as they stand and as they are shown again.
  const groups = (many) => svg(`${'<g>'.repeat(many)}${SHAPE}${'</g>'.repeat(many)}`);
  assert.deepEqual([wrong(groups(38)), wrong(groups(39)), wrong(groups(900))], [[], deep, deep]);
  const once = (id, last) => `<g id="${id}"><use href="${last}"/></g>`;
  assert.deepEqual([wrong(again(30, once)), wrong(again(40, once)), wrong(again(400, once))], [[], deep, deep]);
  // One that shows itself would never end.
  const circle = ['has a part that shows itself: take out its <use>, its mask or its clip'];
  for (const what of [
    '<g id="a"><use href="#a"/></g>',
    '<g id="a"><use href="#b"/></g><g id="b"><path d="M0 0h1"/><use href="#a"/></g>',
    '<mask id="a"><path d="M0 0h1" mask="url(#a)"/></mask><path d="M0 0h1" mask="url(#a)"/>',
    '<clipPath id="a" clip-path="url(#b)"><path d="M0 0h1"/></clipPath><clipPath id="b" clip-path="url(#a)"><path d="M0 0h1"/></clipPath><path d="M0 0h1" clip-path="url(#a)"/>',
  ]) {
    assert.deepEqual(wrong(svg(what)), circle, what);
  }
  const colors = (many) => svg(`<linearGradient id="a">${'<stop stop-color="#fff"/>'.repeat(many)}</linearGradient>${SHAPE}`);
  assert.deepEqual([wrong(colors(100)), wrong(colors(101))], [[], ['has a gradient of more than 100 colors: take some of them out']]);
  const large = (bytes) => svg(SHAPE.padEnd(bytes - svg('').length));
  assert.deepEqual(wrong(large(LIMITS.drawing)), []);
  assert.deepEqual(wrong(large(LIMITS.drawing + 1)), ['is 65 KB and can be 64 KB: make it simpler, with fewer points and shapes']);
  // Nor to read: these have what makes a careless reader go back and forth.
  const start = performance.now();
  const nasty = ['<path ' + 'a '.repeat(30000), '<path d="' + 'M0 0 '.repeat(12000), '<'.repeat(60000), '<path ' + 'a="b" '.repeat(9000), '<g>'.repeat(20000), '<!--'.repeat(15000), `<path transform="${'scale(1) '.repeat(6000)}x"/>`, `<polygon points="${'1,'.repeat(30000)}x"/>`, `<rect x="${'1'.repeat(60000)}x"/>`, `<path style="${'/*'.repeat(30000)}"/>`, `<path style="fill:${' '.repeat(60000)}x"/>`, `<path style="fill:${'! '.repeat(30000)}x"/>`, `<path style="${';:'.repeat(30000)}"/>`, '<![CDATA['.repeat(6000)];
  for (const what of nasty) assert.equal(readDrawing(`<svg viewBox="0 0 9 9">${what}`).drawing, undefined);
  assert.ok(performance.now() - start < 1500, `${Math.round(performance.now() - start)} ms`);
});

test('a drawing has the colors of the window, by their names', () => {
  const drawn = (color) => /fill="([^"]*)"/.exec(filled(readDrawing(svg(`<path d="M0 0h1" fill="${color}"/>`)).drawing, INKS, 'x-'))[1];
  assert.equal(drawn('@accent'), '#ff0000');
  assert.equal(drawn('@accent-40'), '#660000', 'so much of it on the color of the window');
  assert.equal(drawn('@Accent-05'), '#0d0000');
  assert.equal(drawn('#8AF'), '#88aaff');
  assert.equal(drawn('white'), '#ffffff');
  assert.equal(drawn('none'), 'none');
  assert.deepEqual(['@color', '@light', '@dark'].map((color) => drawn(color)), ['#6496c8', '#9abbdb', '#416282']);
  assert.equal(drawn('currentColor'), '#6496c8', 'which is what SVG calls it');
  for (const name of DRAWN_IN) assert.match(drawn(`@${name}`), /^#[0-9a-f]{6}$/, name);
  for (const no of ['@accent-0', '@accent-100', '@accent40', '@', '@window-', '@constructor', 'constructor']) assert.equal(inside(svg(`<path d="M0 0h1" fill="${no}"/>`)), undefined, no);
});

test('two drawings on one page keep their parts apart', () => {
  const { drawing } = readDrawing(svg('<linearGradient id="a"><stop stop-color="@accent"/></linearGradient><linearGradient id="b" href="#a"/><path d="M0 0h1" fill="url(#b)"/>'));
  const page = `<svg>${filled(drawing, INKS, 'one-')}${filled(drawing, INKS, 'two-')}</svg>`;
  assert.equal(isSound(page).filter(({ is }) => is.id).length, 4);
  assert.match(page, /href="#one-0"/);
  assert.match(page, /fill="url\(#two-1\)"/);
});

test('a rectangle called "mark" is the place for the sign of what the drawing is for', () => {
  const SIGN = '<path d="M4 4h16"/><circle cx="12" cy="12" r="3"/>';
  const signed = (mark, sign = SIGN) => filled(readDrawing(svg(SHAPE + mark)).drawing, INKS, 'x-', { sign }).slice(SHAPE.length);
  const LINES = 'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="none"';
  assert.equal(
    signed('<rect id="mark" x="4" y="6" width="18" height="12" fill="@accent" fill-opacity=".5" opacity=".9"/>'),
    `<g opacity=".9" transform="translate(7 6) scale(0.5)" fill="none" stroke="#ff0000" stroke-opacity=".5" ${LINES}>${SIGN}</g>`,
  );
  const place = (said) => /transform="([^"]*)"/.exec(signed(`<rect id="mark" ${said}/>`))?.[1];
  assert.equal(place('x="4" y="6" width="6" height="12"'), 'translate(4 9) scale(0.25)', 'as large as it goes, and in the middle');
  assert.equal(place('x="25%" y="50%" width="50%" height="50%"'), 'translate(6 12) scale(0.5)', 'in parts of the drawing');
  assert.equal(place('x="4" width="12" height="12" transform="rotate(10)"'), 'rotate(10) translate(4 0) scale(0.5)');
  const color = (said) => /stroke="([^"]*)"/.exec(signed(`<rect id="mark" width="24" height="24" ${said}/>`))[1];
  const text = filled(readDrawing(svg('<path d="M0 0h1" fill="@text"/>')).drawing, INKS, '').match(/#\w+/)[0];
  assert.deepEqual(['fill="#ff0000"', 'fill="@color"', 'style="fill:#abc"'].map(color), ['#ff0000', '#6496c8', '#aabbcc']);
  // One that can't be seen says only where the sign goes.
  for (const said of ['', 'fill="none"', 'fill="#ff0000" fill-opacity="0"']) assert.equal(color(said), text, said);
  assert.equal(color('fill="#ff0000" opacity="0"'), '#ff0000');
  // By its name in any case, and only the first rectangle of that name.
  for (const name of ['id=" MARK "', 'id="rect12" inkscape:label="Mark"']) assert.match(signed(`<rect ${name} width="4" height="4"/>`), /^<g opacity/, name);
  assert.equal(signed('<rect id="mark" width="4" height="4"/><rect id="mark" width="9" height="9"/>').match(/<g /g).length, 1);
  // One that isn't drawn doesn't take the place of one that is.
  const far = '<rect id="mark" x="9" width="4" height="4"/>';
  const apart = ['<defs>*</defs>', '<g display="none">*</g>', '<g opacity="0">*</g>', '<symbol id="s">*</symbol>', '<mask id="s">*</mask>'].map((where) => where.replace('*', far));
  for (const other of [...apart, far.replace('/>', ' display="none"/>'), far.replace('width="4"', '')]) {
    const drawn = signed(`${other}<g><rect id="mark" width="12" height="12"/></g>`);
    assert.deepEqual([...drawn.matchAll(/transform="([^"]*)"/g)].map(([, way]) => way), ['translate(0 0) scale(0.5)'], other);
    isSound(`<svg>${drawn}</svg>`, other);
  }
  assert.match(signed(`<symbol id="s">${far}</symbol><use href="#s"/>`), /transform="translate\(9 0\)/, 'one that is drawn elsewhere is drawn');
  // Without a sign there is nothing, and what has no place for one is as it is.
  assert.equal(signed('<rect id="mark" width="4" height="4"/><path d="M1 1h1"/>', ''), '<path d="M1 1h1"/>');
  for (const none of ['<rect id="mark"/>', '<rect id="mark" width="4" height="0"/>', '']) assert.equal(signed(none), '', none);
  assert.equal(signed('<clipPath id="a"><rect id="mark" width="4" height="4"/></clipPath>'), '<clipPath id="x-0"><rect id="x-1" width="4" height="4"/></clipPath>', 'a clip is cut to its shape');
  // In a mask it leaves a hole of its own shape.
  const hole = '<mask id="a"><path d="M0 0h24v24H0z" fill="#ffffff"/><rect id="mark" x="6" y="6" width="12" height="12" fill="#000000"/></mask><path d="M0 0h24v24H0z" fill="@color" mask="url(#a)"/>';
  assert.match(filled(readDrawing(svg(hole)).drawing, INKS, 'x-', { sign: SIGN }), /stroke="#000000"[^>]*><path d="M4 4h16"\/>.*<\/g><\/mask><path [^>]*fill="#6496c8"/);
});

test('it can be told whether a drawing has the color of what it is for', () => {
  for (const color of ['@color', '@light', '@dark-40', '@Color', 'currentColor']) assert.ok(hasOwnColor(svg(`<path d="M0 0h1" fill="${color}"/>`)), color);
  for (const color of ['@accent', '#123456', '@colors']) assert.ok(!hasOwnColor(svg(`<path d="M0 0h1" fill="${color}"/>`)), color);
});
