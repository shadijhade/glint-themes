// The shelf that the themes stand on: in what order, which of them answer what is looked for, and whose day it is. The gallery on
// the web has this as a script, and the one in Glint goes by the same rules (crates/glint-model/src/style/shelf.rs there). So what
// comes first here comes first there, and both have the same theme of the day.

/** The colors a theme is found by, in the order of the wheel, and what they are called. */
export const SHADES = {
  red: 'Red',
  orange: 'Orange',
  yellow: 'Yellow',
  green: 'Green',
  teal: 'Teal',
  blue: 'Blue',
  purple: 'Purple',
  pink: 'Pink',
  plain: 'Black and white',
};

/** How many downloads are as good as none: those of a few people, and of whoever tried it out. */
export const A_FEW = 10;
/** About how many `downloads` are: twice as many is one more. */
export const about = (downloads) => 32 - Math.clz32(Math.floor(downloads / A_FEW));

const text = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
/** By color: a theme's `place` is where it stands among all of them then. */
const byColor = (a, b) => a.place - b.place;
/** In what orders the themes can stand. Those that are about as popular as each other stand by color. */
export const ORDERS = {
  popular: { name: 'Popular', by: (a, b) => about(b.downloads) - about(a.downloads) || about(b.week) - about(a.week) || byColor(a, b) },
  week: { name: 'This week', by: (a, b) => about(b.week) - about(a.week) || about(b.downloads) - about(a.downloads) || byColor(a, b) },
  new: { name: 'Newest', by: (a, b) => text(b.added, a.added) || byColor(a, b) },
  name: { name: 'Name', by: (a, b) => text(folded(a.name), folded(b.name)) || byColor(a, b) },
  color: { name: 'Color', by: byColor },
};

/** `said` in small letters and without accents, so that a word is found however it is written. */
export const folded = (said) =>
  said
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .replaceAll('ß', 'ss')
    .replaceAll('ł', 'l');

/** Words that only join others, and those that ask for a theme: nothing is looked for by them, unless there is nothing else. */
export const SMALL = new Set(
  (
    'a an the of in on at and or for with to my your our his her its i me we is are by from as like it this that some but no not over under ' +
    'after before into through between & + theme themes look looks style styled vibe vibes aesthetic mode please make give want need something ' +
    "colors colours feel feeling inspired based would create i'd i'm"
  ).split(' '),
);
/** What ends the word before it, or a sentence. */
const MARKS = /^[:.!?/|،؛؟。，、！？；：…]+|[:.!?/|،؛؟。，、！？；：…]+$/g;
/** The words of what was `typed` that say something. */
export function telling(typed) {
  const all = folded(typed).split(/[\s,;]+/).map((word) => word.replace(MARKS, '')).filter(Boolean);
  const some = all.filter((word) => !SMALL.has(word));
  return some.length > 0 ? some : all;
}

/** Whether a word of `said` begins with `word`: "red" is not in "colored". What isn't written with our letters can be anywhere. */
function begins(said, word) {
  if (/[^\0-\x7f]/.test(word)) return said.includes(word);
  for (let at = said.indexOf(word); at >= 0; at = said.indexOf(word, at + 1)) if (at === 0 || !/[\p{L}\p{N}]/u.test(said[at - 1])) return true;
  return false;
}

/** How much it counts that a theme is of the color that was typed: more than a word of the line about it, and less than a tag. */
const COLOR_SAYS = 2;
const read = new WeakMap();
/** What `theme` is found by, folded once. */
function factsOf(theme) {
  if (!read.has(theme)) {
    const { name, author = '', about: line = '', tags = [], shades = [], words = '' } = theme;
    read.set(theme, {
      name: folded(name),
      author: folded(author),
      about: folded(line),
      tags: tags.map(folded),
      shades: folded(shades.map((shade) => SHADES[shade]).join(' ')),
      words: folded(words),
    });
  }
  return read.get(theme);
}

/** How well `theme` answers `word`: 0 where it doesn't. */
function says(theme, word) {
  const facts = factsOf(theme);
  const tagged = facts.tags.map((tag) => (tag === word ? 6 : begins(tag, word) ? 4 : 0));
  const said = [
    facts.name.startsWith(word) && 8,
    begins(facts.name, word) && 7,
    begins(facts.author, word) && 5,
    begins(facts.words, word) && 3,
    begins(facts.shades, word) && COLOR_SAYS,
    begins(facts.about, word) && 1,
  ];
  return Math.max(0, ...tagged, ...said.map(Number));
}

/** What is asked for where nothing is. */
export const ANY = { typed: '', tag: '', shade: '', mode: '', moves: false };

/**
 * The `themes` that answer all of what is `sought`: words that were `typed`, a `tag`, a `shade`, the `mode` they are made for, and
 * whether something `moves` in them. They stand in this `order`; where something was typed, those called so are first, and then
 * those that say most of it.
 */
export function found(themes, sought, order = 'popular') {
  const { typed, tag, shade, mode, moves } = { ...ANY, ...sought };
  const words = telling(typed);
  const name = folded(typed.trim().replace(/\s+/g, ' '));
  const answers = themes.flatMap((theme) => {
    const fits =
      (!tag || theme.tags?.includes(tag)) &&
      (!shade || theme.shades.includes(shade)) &&
      (!mode || theme.modes.includes(mode)) &&
      (!moves || (mode ? theme.moves.includes(mode) : theme.moves.length > 0));
    const said = fits ? words.map((word) => says(theme, word)) : [0];
    if (said.includes(0)) return [];
    return [{ theme, isCalled: factsOf(theme).name.startsWith(name), much: said.reduce((sum, one) => sum + one, 0) }];
  });
  const by = ORDERS[order].by;
  return answers.sort((a, b) => b.isCalled - a.isCalled || b.much - a.much || by(a.theme, b.theme)).map(({ theme }) => theme);
}

/** How many of `themes` each choice would leave beside what is `sought`, or in the place of the same thing there. */
export function offers(themes, sought) {
  const left = (chosen) => found(themes, { ...ANY, ...sought, ...chosen });
  const count = (all, has) => {
    const counts = new Map();
    for (const one of all.flatMap(has)) counts.set(one, (counts.get(one) ?? 0) + 1);
    return counts;
  };
  return {
    light: left({ mode: 'light' }).length,
    dark: left({ mode: 'dark' }).length,
    moves: left({ moves: true }).length,
    shades: count(left({ shade: '' }), ({ shades }) => shades),
    tags: count(left({ tag: '' }), ({ tags = [] }) => tags),
  };
}

/** The day it is where `now` is said, counted from 1970-01-01. */
export const dayIn = (now) => Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);

const ALL_BITS = (1n << 64n) - 1n;
/** A number for the theme in `file` that stands for its turn in this `round` (FNV-1a): the same in every browser, and in Glint. */
function thrown(file, round) {
  const turn = BigInt.asUintN(64, BigInt(round));
  const bytes = [...Array.from({ length: 8 }, (_, nth) => (turn >> BigInt(nth * 8)) & 0xffn), ...Array.from(new TextEncoder().encode(file), BigInt)];
  const mixed = bytes.reduce((hash, byte) => ((hash ^ byte) * 0x100000001b3n) & ALL_BITS, 0xcbf29ce484222325n);
  // Its last bits say most of the last letters: all of it has a say.
  return mixed ^ (mixed >> 29n);
}

/**
 * The theme of the `day`, and up to `most` in all with those that stand beside it. It is the same one for everybody that day, and
 * each has its turn before one comes again. Those beside it are of other colors, as far as there are any.
 */
export function ofTheDay(themes, day, most = 1) {
  if (themes.length === 0) return [];
  // Thrown together anew each time round.
  const round = Math.floor(day / themes.length);
  const turns = new Map(themes.map((theme) => [theme, thrown(theme.file, round)]));
  const sorted = [...themes].sort((a, b) => text(turns.get(a), turns.get(b)));
  const start = day - round * themes.length;
  const left = [...sorted.slice(start), ...sorted.slice(0, start)];
  const stage = left.splice(0, 1);
  while (stage.length < most && left.length > 0) {
    const seen = stage.map(({ shades }) => shades[0]);
    const other = left.findIndex(({ shades }) => !seen.includes(shades[0]));
    stage.push(...left.splice(Math.max(0, other), 1));
  }
  return stage;
}
