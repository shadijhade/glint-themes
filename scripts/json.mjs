// Reads JSON as a person writes it: it knows where everything stands, says in plain words what is wrong, and reads on after
// most mistakes, so that one look is enough to find them all. This runs in a browser as it does in Node.

/** Brackets inside each other, at the most. A theme has four. */
const DEEPEST = 12;
/** Mistakes to find before giving up: what has more is something else than a theme. */
const MOST = 50;
/** Quotes that word processors and phones make of straight ones. */
const CURLY = '\u201c\u201d\u201e\u201f\u00ab\u00bb\u2018\u2019\u201a`\u00b4';
/** What the text of a drawing begins with. */
const DRAWING = /^\s*<(?:svg|\?xml|!)/;

/** Thrown where nothing after can be read. */
class Lost extends Error {}

/** `text`, no longer than a sentence can carry, and with nothing in it that would break the line. */
function short(text, longest = 40) {
  const shown = [...String(text)].map((letter) => (/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(letter) ? '\ufffd' : letter));
  return shown.length > longest ? `${shown.slice(0, longest - 1).join('')}\u2026` : shown.join('');
}

/** `text` in quotes, for a sentence. */
export const quoted = (text, longest) => `"${short(text, longest)}"`;

/** Where `at` is in `text`: the line and the column, each from 1. */
export function placeOf(text, at) {
  const before = text.slice(0, at).split(/\r\n|\r|\n/);
  return { line: before.length, column: before.at(-1).length + 1 };
}

/**
 * Reads `text`. Gives `{ root, problems }`: a problem is `{ at, said }`, and a node is `{ type, value, at, end }`, with
 * `entries` of `{ key, at, node }` for an object and `items` for an array. No `root` where there is nothing to go on with.
 */
export function read(text) {
  const problems = [];
  let at = text.startsWith('\ufeff') ? 1 : 0;

  const wrong = (where, said) => {
    problems.push({ at: where, said });
    if (problems.length >= MOST) throw new Lost();
  };
  const lost = (where, said) => {
    wrong(where, said);
    throw new Lost();
  };

  function skip() {
    for (;;) {
      while (/\s/.test(text[at] ?? '')) at += 1;
      const from = at;
      if (text.startsWith('/*', at)) {
        const end = text.indexOf('*/', at + 2);
        at = end < 0 ? text.length : end + 2;
      } else if (text.startsWith('//', at) || text[at] === '#') {
        while (at < text.length && !/[\r\n]/.test(text[at])) at += 1;
      } else if (text.startsWith('```', at)) {
        while (at < text.length && !/[\r\n]/.test(text[at])) at += 1;
        wrong(from, 'Take out the line that begins with ```: the file is the theme alone, from { to }.');
        continue;
      } else {
        return;
      }
      wrong(from, `A theme can't have notes in it: take out ${quoted(text.slice(from, at).trim())}.`);
    }
  }

  /** A text in straight quotes. */
  function string() {
    const from = at;
    let value = '';
    at += 1;
    for (;;) {
      const letter = text[at];
      const isEnd = letter === undefined || letter === '\n' || letter === '\r';
      if (isEnd || letter === '"') {
        // What stands after a text that has ended is a comma, a bracket or a colon.
        const isWhole = !isEnd && /^"\s*(?:[,}\]:]|$)/.test(text.slice(at, at + 200));
        if (DRAWING.test(value) && !isWhole) {
          lost(from, 'The text of a drawing stands on one line, with a \\ before each " in it: put the drawing into the theme in Glint, which writes it so, and share it from there.');
        }
        if (isEnd) lost(from, `The text ${quoted(value.trimEnd(), 24)} has no closing quote: put a " where it ends.`);
        at += 1;
        return { type: 'text', value, at: from, end: at };
      }
      at += 1;
      if (letter !== '\\') {
        if (letter < ' ') wrong(at - 1, "There is a character in a text that can't be seen, such as a tab: take it out.");
        value += letter;
        continue;
      }
      const next = text[at];
      at += 1;
      const code = /^[0-9a-f]{4}/i.exec(text.slice(at, at + 4));
      if (next === 'u' && code) {
        value += String.fromCharCode(Number.parseInt(code[0], 16));
        at += 4;
      } else if ('"\\/bfnrt'.includes(next ?? ' ')) {
        value += { b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' }[next] ?? next;
      } else {
        wrong(at - 2, 'There is a single \\ in a text: write \\\\ for one, or take it out.');
        value += next ?? '';
      }
    }
  }

  /** A text in quotes that JSON doesn't have. */
  function quotedOtherwise() {
    const [from, open] = [at, text[at]];
    at += 1;
    const ends = open === "'" ? `'"` : `${CURLY}"`;
    while (at < text.length && !ends.includes(text[at]) && !/[\r\n]/.test(text[at])) at += 1;
    const value = text.slice(from + 1, at);
    if (!ends.includes(text[at] ?? ' ')) lost(from, `The text ${quoted(value, 24)} has no closing quote: put a " where it ends.`);
    at += 1;
    wrong(from, `Texts stand in straight double quotes: write ${quoted(value)} instead of ${short(text.slice(from, at))}.`);
    return { type: 'text', value, at: from, end: at };
  }

  const isWord = (letter) => letter !== undefined && /[\p{L}\p{N}_$.+-]/u.test(letter);

  function word() {
    const from = at;
    while (isWord(text[at])) at += 1;
    const value = text.slice(from, at);
    const node = (type, is) => ({ type, value: is, at: from, end: at });
    if (value === 'true' || value === 'false') return node('switch', value === 'true');
    if (value === 'null') return node('null', null);
    if (/^-?(0|[1-9]\d*)(\.\d+)?(e[+-]?\d+)?$/i.test(value)) return node('number', Number(value));
    if (/^(true|false)$/i.test(value)) {
      wrong(from, `Write ${value.toLowerCase()} in small letters instead of ${value}.`);
      return node('switch', value.toLowerCase() === 'true');
    }
    if (/^[+-]?[\d.]+$/.test(value) && Number.isFinite(Number(value))) {
      wrong(from, `Write ${Number(value)} instead of ${short(value)}.`);
      return node('number', Number(value));
    }
    wrong(from, `Texts stand in double quotes: write ${quoted(value)} instead of ${short(value)}.`);
    return node('text', value);
  }

  function value(deep) {
    const letter = text[at];
    if (deep > DEEPEST) lost(at, 'There are more brackets inside each other than a theme has: take out the inner ones.');
    if (letter === '{') return object(deep);
    if (letter === '[') return array(deep);
    if (letter === '"') return string();
    if (letter === "'" || CURLY.includes(letter)) return quotedOtherwise();
    if (isWord(letter)) return word();
    return lost(at, `${quoted(letter)} can't stand here: take it out.`);
  }

  /** What stands between two brackets, with commas in between: `one` reads each. */
  function between(open, close, what, one) {
    const from = at;
    at += 1;
    let [comma, last] = [undefined, undefined];
    for (;;) {
      skip();
      const letter = text[at];
      if (letter === undefined) {
        lost(from, `The ${open} that begins ${what} is never closed: put a ${close} where it ends.`);
      }
      if (letter === close) {
        if (comma !== undefined) wrong(comma, `Take out the comma before the ${close}: there is none after the last one.`);
        at += 1;
        return from;
      }
      if (letter === ',') {
        if (comma !== undefined || last === undefined) wrong(at, 'There is a comma too many: take one out.');
        comma = at;
        at += 1;
        continue;
      }
      if (letter === (close === '}' ? ']' : '}')) {
        lost(at, `There is a ${letter} where a ${close} belongs: write ${close} instead.`);
      }
      if (last !== undefined && comma === undefined) {
        wrong(last, `There is a comma missing after ${quoted(text.slice(0, last).split(/\r\n|\r|\n/).at(-1).trim())}: put one there.`);
      }
      comma = undefined;
      one();
      last = at;
    }
  }

  function object(deep) {
    const entries = [];
    const from = between('{', '}', deep === 0 ? 'the theme' : 'here', () => {
      const letter = text[at];
      let key;
      if (letter === '"') key = string();
      else if (letter === "'" || CURLY.includes(letter)) key = quotedOtherwise();
      else if (isWord(letter)) {
        const start = at;
        while (isWord(text[at])) at += 1;
        key = { value: text.slice(start, at), at: start };
        wrong(start, `The names of options stand in double quotes: write ${quoted(key.value)} instead of ${short(key.value)}.`);
      } else lost(at, `${quoted(letter)} can't stand here: take it out.`);
      const said = quoted(key.value);
      skip();
      if (text[at] === ':') at += 1;
      else if (text[at] === '=') {
        wrong(at, `Write a colon after ${said} instead of =.`);
        at += 1;
      } else if (text[at] === undefined || ',}'.includes(text[at])) {
        wrong(key.at, `${said} has no value: give it one, or take it out.`);
        return;
      } else wrong(at, `There is a colon missing after ${said}: put one there.`);
      skip();
      if (text[at] === undefined || ',}'.includes(text[at])) {
        wrong(key.at, `${said} has no value: give it one, or take it out.`);
        return;
      }
      if (entries.some((entry) => entry.key === key.value)) {
        wrong(key.at, `${said} is there twice: keep one of them.`);
      }
      entries.push({ key: key.value, at: key.at, node: value(deep + 1) });
    });
    return { type: 'object', entries, at: from, end: at };
  }

  function array(deep) {
    const items = [];
    const from = between('[', ']', 'here', () => items.push(value(deep + 1)));
    return { type: 'list', items, at: from, end: at };
  }

  let root;
  try {
    skip();
    if (at >= text.length) lost(0, 'The file is empty: paste the theme into it.');
    root = value(0);
    skip();
    if (at < text.length) wrong(at, `The theme ends before ${quoted(text.slice(at).trim(), 24)}: take out what comes after it.`);
  } catch (error) {
    if (!(error instanceof Lost)) throw error;
  }
  return { root, problems };
}

/** What `node` says, without its places. */
export function plain(node) {
  if (node.type === 'object') return Object.fromEntries(node.entries.map(({ key, node: value }) => [key, plain(value)]));
  if (node.type === 'list') return node.items.map(plain);
  return node.value;
}
