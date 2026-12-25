// A theme as the cover of a record: its art over all of it, and its name in its own letters. The gallery in Glint hangs such
// covers on its wall, and draws them by the same rules (crates/glint-views/src/components/miniature/cover.rs there): what is
// seen here of a theme is seen there.

import { paint } from './colors.mjs';
import { shadesOf } from './drawings.mjs';
import { aside } from './focus.mjs';
import { modesOf, motifOf } from './format.mjs';
import { Drawing, HEADS, HIGH, STUCK, WIDE, spotOf } from './preview.mjs';

/** The sides of one, in the pixels that a sticker's size is in. */
export const COVER = [356, 290];
/** And those of a banner, which has as much of a theme's art as the head of a wide window. */
export const BANNER = [760, 190];

/** The room round what is written on a cover, and on a banner. */
const PAD = 16;
const ASIDE_ON_BANNER = 28;
/** The largest letters of a name on each of them, and the smallest. */
const LARGEST = 58;
const LARGEST_ON_BANNER = 76;
const SMALLEST = 17;
/** How high a line of it is for its letters, how much of the cover all of its lines take at the most, and one of them. */
const LINE = 1.08;
const NAMES = 0.62;
const ONE = 0.3;
/** How much larger the letters have to be with a word to a line for the name to be broken, and how many words it can have. */
const WORTH = 1.25;
const WORDS = 3;
/** How much of the room beside the name there is under it. */
const UNDER = 0.25;

/** From how many times as wide as a cover on something goes along the head it is for. */
const ALONG = 3;
/** How high something on a head is at the least to be on a cover too: what is smaller is a note to something there. */
const NOTED = 14;
/** From how plain on something is looked at, in percent. What is fainter lies under everything. */
const PLAIN = 60;
/** How much of the room under the name what stands there takes at the least and at the most, and how much of its width what lies there. */
const STANDS = [0.5, 0.9];
const LIES = 0.8;

/** How much larger than on a head a figure is at the most, and how wide for its height. What it has beyond that goes out to the side. */
const GROWS = 1.8;
const BROAD = 1.2;
/** How high a part of a figure is for its highest one, at the least, to say how much room all of it takes. */
const MAIN = 0.8;
/** How far down a head something goes that goes on to its end. */
const TO_THE_END = 0.8;

/** How far beyond the name a picture still gives way to it, to the side and down, as shares of the cover. */
const ASIDE = 0.24;
const DOWN = 0.32;
/** And how far something that hangs there does, in pixels. */
const NEAR = [30, 12];

const n = (value) => String(Math.round(value * 100) / 100);
const clamp = (value, least, most) => Math.min(most, Math.max(least, value));

class Poster extends Drawing {
  constructor(theme, dark, art, [across, tall] = COVER, pad = PAD) {
    super(theme, dark, art);
    /** All of it, and the room round what is written on it. */
    Object.assign(this, { across, tall, pad, all: { x: 0, y: 0, right: across, bottom: tall } });
  }

  /**
   * This, and the same in the other mode where the theme is made for both. The two are shown as one picture that is cut in two,
   * so what has to go on from one to the other asks both.
   */
  get both() {
    return modesOf(this.theme).map((dark) => (dark === this.dark ? this : new this.constructor(this.theme, dark, this.art)));
  }

  // ------------------------------------------------------------------------------------------------------------- The name

  /** The name: its `lines`, how large its letters are, how wide and how high it is, where it begins, and where what is under it does. */
  lettering(most) {
    const { cased } = this;
    const wide = (lines, size) => Math.max(...lines.map((line) => this.wide(line, size, this.lettered)));
    const fits = (lines) => Math.min(((this.across - this.pad * 2) * 0.97) / wide(lines, 1), LARGEST, this.tall * Math.min(NAMES / (LINE * lines.length), ONE));
    const words = cased.split(/\s+/).filter(Boolean);
    const isBroken = words.length > 1 && words.length <= most && fits(words) > fits([cased]) * WORTH;
    const lines = isBroken ? words : [cased];
    const size = Math.floor(Math.max(SMALLEST, fits(lines)));
    const title = { lines, size, wide: Math.min(this.across - this.pad * 2, wide(lines, size)), high: size * LINE * lines.length };
    return { ...title, top: this.pad, foot: this.pad + title.high + this.pad * UNDER };
  }

  /** It as the theme has a folder's name. */
  get cased() {
    const { name = 'A theme' } = this.theme;
    return { plain: name, upper: name.toUpperCase(), lower: name.toLowerCase() }[this.is('headCase')];
  }

  /** The room under the name. */
  under({ foot }) {
    return { ...this.all, y: foot };
  }

  get lettered() {
    return { weight: this.heft, font: this.theme.headFont ?? this.theme.font };
  }

  /** It where nothing of what hangs from the top is behind it, if there is room for it there. */
  nameUnder() {
    const hung = this.both.some(({ figures }) => figures.length > 0) ? [] : this.both.flatMap((it) => it.hung);
    const beside = (title) => {
      const top = this.clearOf(hung, title);
      return top === undefined ? undefined : top === 0 ? title : { ...title, top, foot: top + title.high + this.pad * UNDER };
    };
    const title = this.lettering(WORDS);
    return beside(title) ?? beside(this.lettering(1)) ?? title;
  }

  /** Where `title` is clear of what is `hung` from the top: 0 for where it is, or where it begins then. Nothing where there is no room for it. */
  clearOf(hung, title) {
    const both = (from, to, begins, ends) => Math.max(0, Math.min(to, ends) - Math.max(from, begins));
    const behind = hung
      .filter(({ strength, moves, room }) => strength >= PLAIN && moves !== 'passes' && this.across >= room)
      .map((sticker) => this.placeOf(sticker, this.all))
      .map(({ left, top, wide, tall }) => ({ foot: top + tall, over: both(this.pad, this.pad + title.wide, left, left + wide) * both(title.top, title.top + title.high, top, top + tall) }))
      .filter(({ over }) => over > 0);
    if (behind.reduce((sum, { over }) => sum + over, 0) < (title.wide * title.high) / 2) return 0;
    const top = Math.max(...behind.map(({ foot }) => foot)) + 4;
    return top + title.high <= this.tall * 0.8 ? top : undefined;
  }

  /** The veil that a drawing has under the name is there alone, and fades out round it. Something `isNear` that doesn't cover everything goes back only there. */
  wordsOn(_, { wide, top, foot, isNear }) {
    const [aside, down] = isNear ? NEAR : [this.across * ASIDE, this.tall * DOWN];
    const from = top > this.pad ? top : 0;
    // What would end right before the other side goes on to it.
    const across = !isNear && this.pad + wide > this.across * 0.9 - aside ? this.across * 2 : this.pad + wide + aside / 2;
    const [blurred, over] = [aside / 5, down / 5];
    const words =
      `<feFlood x="${-this.across}" y="${n(from === 0 ? -this.tall : from)}" width="${n(this.across + across)}" height="${n((from === 0 ? this.tall : 0) + foot - from + down / 2)}"/>` +
      `<feGaussianBlur x="${n(-blurred * 3)}" y="${n(-over * 3)}" width="${n(this.across + blurred * 6)}" height="${n(this.tall + over * 6)}" stdDeviation="${n(blurred)} ${n(over)}"/><feComposite in2="much" operator="in" result="much"/>`;
    return { words, before: blurred * 3, over: over * 3 };
  }

  // ---------------------------------------------------------------------------------------------- What is stuck on a head

  /** How high the head is of a window with room for all of the name. */
  get headHigh() {
    if (this.is('head') === 'hidden') return 0;
    const { picture, line, facts, isOneLine, over, under, gap } = HEADS[this.is('head')];
    const [isPictured, hasChips, hasBand] = ['headPicture', 'headChips', 'headBand'].map((key) => this.is(key));
    const block = isOneLine ? line : line + facts + 4;
    const isStacked = this.is('headAlign') === 'center' && !isOneLine;
    const high = isStacked ? (isPictured ? picture + 8 : 0) + block + (hasChips ? 40 : 0) : Math.max(isPictured ? picture + 4 : 0, block, 32);
    return over + high + (hasBand ? gap + 2 : 0) + under;
  }

  /** All that is stuck on the window. */
  get stuck() {
    this.sticks ??= this.is('stickers')
      .map((said) => ({ ...STUCK, ...said }))
      .filter((sticker) => sticker.strength > 0 && this.isThere(motifOf(sticker.draw)));
    return this.sticks;
  }

  /** What is stuck on the head, but for notes. */
  get onHead() {
    if (this.is('head') === 'hidden') return [];
    return this.stuck.filter((sticker) => ['head', 'breakout'].includes(sticker.on) && (sticker.size >= NOTED || this.goesAlong(sticker)));
  }

  /** What hangs from the top of the head: all that keeps to the same place there as something that begins there. */
  get hung() {
    if (this.covered[0] !== 'head') return [];
    const [onHead, figures] = [this.onHead, this.figures];
    const hangs = (at) => spotOf(at)[1] === 0 && !figures.some(({ corner }) => corner === at) && onHead.some((sticker) => sticker.at === at && sticker.y <= 0);
    return onHead.filter(({ at }) => hangs(at));
  }

  get figures() {
    return this.figuresOf(this.onHead);
  }

  goesAlong(sticker) {
    return this.boxOf(sticker)[0] + Math.max(0, sticker.x) > this.across * ALONG;
  }

  /** `sticker` so many `times` as large, `x` and `y` from its place. */
  sized(sticker, times, x, y) {
    return { ...sticker, x: Math.round(x), y: Math.round(y), size: Math.floor(sticker.size * times), room: 0 };
  }

  /** `sticker` in a `room` that is narrower than any head it was drawn for: a little smaller where some of it would be cut off. */
  fitted(sticker, room) {
    const [wide, tall] = this.boxOf(sticker);
    const [across, high] = [wide + Math.max(0, sticker.x), tall + Math.max(0, sticker.y)];
    const fits = this.goesAlong(sticker) ? 1 : Math.min(1, this.across / Math.max(1, across), (room.bottom - room.y) / Math.max(1, high));
    return this.sized(sticker, fits, sticker.x * fits, sticker.y * fits);
  }

  /**
   * The figures of `all` that is on a head: what is in one of its top corners, is only there with enough room, and goes on to
   * where the head ends or is cut off there. Each with how wide a head has to be for it, how far from its side it stands there and
   * how far it goes in from that, how high it is, where it ends, and how far over the end of the head that is.
   */
  figuresOf(all) {
    const high = this.headHigh;
    return ['top-start', 'top', 'top-end'].flatMap((corner) => {
      const parts = all.filter((sticker) => sticker.at === corner && sticker.room > 0).map((sticker) => ({ ...sticker, sides: this.boxOf(sticker) }));
      const foot = Math.max(0, ...parts.map(({ y, sides }) => y + sides[1]));
      if (parts.length === 0 || foot < high * TO_THE_END) return [];
      const top = Math.min(foot, ...parts.map(({ y }) => y));
      const highest = Math.max(...parts.map(({ sides }) => sides[1]));
      const main = parts.filter(({ sides }) => sides[1] >= highest * MAIN);
      const least = (of) => Math.min(...main.map(of));
      const from = Math.max(0, least(({ x }) => x));
      const reach = Math.max(1, least(({ x, sides }) => x - from + Math.min(sides[0], sides[1] * BROAD)));
      return [{ corner, asks: least(({ room }) => room), from, reach, high: foot - top, foot, over: Math.max(0, high - foot) }];
    });
  }

  /** How `figures` are shown in the room under the name: all of them where a head as wide as that has them all, else the largest. */
  shownIn(figures, { y, bottom }) {
    const [main] = [...figures].sort((one, other) => other.reach * other.high - one.reach * one.high);
    const asked = Math.max(...figures.map(({ asks }) => asks));
    if (this.across >= asked) {
      const ground = Math.min(...figures.map(({ over }) => over));
      const high = Math.max(...figures.map((figure) => figure.high + figure.over)) - ground;
      const times = Math.min(this.across / asked, (bottom - y) / high, GROWS);
      return { times, wide: this.across / times, ground };
    }
    return { only: main.corner, times: Math.min(this.across / main.reach, (bottom - y) / main.high, GROWS), wide: main.asks, ground: main.over };
  }

  /** What of `all` that is on the head is in the `room` under the name, in the order it is drawn in. A figure stands at the foot. */
  underName(all, figures, room) {
    const shown = figures.length > 0 ? this.shownIn(figures, room) : undefined;
    return all.flatMap((sticker) => {
      const figure = figures.find(({ corner }) => corner === sticker.at);
      // What isn't on every head leaves the room to the figure.
      if (!figure) return shown && sticker.room > 0 ? [] : [this.fitted(sticker, room)];
      if ((shown.only ?? figure.corner) !== figure.corner || sticker.room > shown.wide) return [];
      const down = figure.foot - sticker.y - this.boxOf(sticker)[1] + figure.over - shown.ground;
      return [{ ...this.sized(sticker, shown.times, (sticker.x - figure.from) * shown.times, down * shown.times), at: AT_FOOT[spotOf(sticker.at)[0]] }];
    });
  }

  // --------------------------------------------------------------------------------------- What a cover without a head has

  /** What lies faint under the files, as large as there is a `room` for. */
  lying(room) {
    const isFaint = ({ on, strength, draw }) => on === 'files' && strength < PLAIN && motifOf(draw).kind !== 'words';
    return this.stuck.filter(isFaint).map((sticker) => {
      const [wide, tall] = this.boxOf(sticker);
      const times = Math.min(1, (this.across * LIES) / wide, (room.bottom - room.y) / tall);
      return this.sized(sticker, times, sticker.x * times, sticker.y * times);
    });
  }

  /** What stands at the foot: the largest drawing among the files, in the sidebar or over all of the window. What hangs there would hang from nothing here. */
  standing(room) {
    const stands = ({ on, at, strength, draw }) => ['files', 'sidebar', 'top'].includes(on) && spotOf(at)[1] !== 0 && strength >= PLAIN && motifOf(draw).kind !== 'words';
    // Of those that are as large as each other Glint takes the last.
    const [sticker] = this.stuck.filter(stands).reverse().sort((one, other) => other.size - one.size);
    if (!sticker) return undefined;
    const [wide, tall] = this.boxOf(sticker);
    const share = Math.max(wide / (this.across - this.pad * 2), tall / (room.bottom - room.y));
    const near = (from) => clamp(from, -this.pad, this.pad);
    return { ...this.sized(sticker, clamp(share, ...STANDS) / share, near(sticker.x), near(sticker.y)), at: AT_FOOT[spotOf(sticker.at)[0]] };
  }

  /** The folder, large, at the foot. */
  folder({ right, bottom, y }, t) {
    const size = Math.min(right * 0.42, (bottom - y) * 0.56);
    if (size >= 24) this.pictured(t).folder(right - this.pad - size, bottom - this.pad * 0.75 - size, size);
  }

  // ----------------------------------------------------------------------------------------------------------- All of it

  /** What covers it, and the colors that has: the theme's drawing for a head, the color of the head, or the window. */
  get covered() {
    if (this.own.has('head')) return ['head', this.cover ?? this.sheet];
    const isPlain = this.is('scene') === 'none' || this.is('sceneStrength') === 0;
    if (this.cover && isPlain && ['block', 'card'].includes(this.headCover)) return ['block', this.cover];
    return ['window', this.window];
  }

  svg() {
    const [what, t] = this.covered;
    const { figures, hung } = this;
    const others = this.onHead.filter((sticker) => !hung.includes(sticker));
    const title = this.nameUnder();
    const under = this.under(title);

    this.box(0, 0, this.across, this.tall, { fill: t === this.sheet ? paint(t.background) : t.ground });
    if (what === 'head') {
      // What hangs over the drawing, and a figure before it, were drawn for its end.
      this.veiled('art', t, title, () => this.banner(t, figures.length > 0 || hung.length > 0));
      if (hung.length > 0) this.veiled('hung', t, { ...title, isNear: true }, () => this.put(hung, this.all, t));
    } else if (what === 'window') this.backing(t, title);
    if (what !== 'head') this.put(this.lying(under), under, t);
    this.put(this.underName(others, figures, under), under, t);
    const isFull = figures.length > 0 || (others.length > 0 && this.tall - under.y < this.across * 0.9);
    if (what !== 'head' && !isFull) {
      const it = this.standing(under);
      if (it) this.put([it], under, t);
      else this.folder(under, t);
    }
    this.write(title, t);
    return this.whole();
  }

  /** Writes the name. Where the theme's font isn't installed another could be too wide for the cover: a long one is as wide as this one is. */
  write({ lines, size, top, x = this.pad }, t) {
    lines.forEach((line, nth) => {
      const wide = this.wide(line, size, this.lettered);
      const isLong = wide > (this.across - this.pad * 2) * 0.72;
      this.say(line, x, top + (nth + 0.5) * size * LINE, { size, color: t.foreground, ...this.lettered, ...(isLong && { fits: Math.min(wide, this.across - this.pad * 2) }) });
    });
  }

  /** What `inside` adds, under a name in the colors `t`: it gives way to that as far as it has to. `id` is its name. */
  veiled(id, t, title, inside) {
    const before = this.drawn;
    this.drawn = [];
    inside();
    const added = this.drawn;
    this.drawn = before;
    this.add(`<g filter="${this.veil(id, t.background, t, this.all, title)}">`, ...added, '</g>');
  }

  /** Puts `all` in a `room` with the colors `t`, and shows nothing of it beyond. */
  put(all, room, t) {
    const [there, id] = [all.filter((sticker) => this.across >= sticker.room), `room${this.fills}`];
    this.fills += 1;
    this.clipped(id, `<rect y="${n(room.y)}" width="${this.across}" height="${n(room.bottom - room.y)}"/>`, () => {
      for (const sticker of there) this.stick(sticker, this.placeOf(sticker, room), t);
    });
  }

  /** The theme's drawing for a head, as high as the cover: its end, or the part of it with the most in it. */
  banner(t, isEnd) {
    const own = this.own.get('head');
    const across = (own.box[2] * this.tall) / own.box[3];
    const far = isEnd ? 0 : aside(this.versions, this.across / this.tall) * this.tall;
    // A drawing that isn't as wide as the cover is over all of it, and kept at its foot.
    const [wide, high] = across < this.across ? [this.across, (own.box[3] * this.across) / own.box[2]] : [across, this.tall];
    const left = this.across - wide + clamp(far, 0, wide - this.across);
    this.add(this.pictures.drawing('head', own, this.colorsOf(t), [left, this.tall - high, wide, high]));
  }

  /** The colors a drawing behind something can name, on what has the colors `t`. */
  colorsOf(t) {
    return { ...this.inks(t), ...shadesOf(t.primary) };
  }

  /** The drawing for a head as the theme has it in the light and in the dark, each in its colors. */
  get versions() {
    return this.both.map((it) => {
      const [, t] = it.covered;
      return [it.own.get('head') ?? this.own.get('head'), it.colorsOf(t), t.background];
    });
  }

  /** The window itself, with all that is on it. Where its scene is a drawing of the theme's own, that gives way to the name alone. */
  backing(t, title) {
    this.shrunk(() => this.light(t));
    const own = this.is('scene') === 'own' && this.is('sceneStrength') > 0 && this.own.get('scene');
    if (own) {
      const [wide, high] = own.box.slice(2);
      const scale = Math.max(this.across / wide, this.tall / high);
      const place = [(this.across - wide * scale) / 2, this.tall - high * scale, wide * scale, high * scale];
      this.add(`<g opacity="${n(this.is('sceneStrength') / 100)}">`);
      this.veiled('art', { ...t, background: t.chrome }, title, () => this.add(this.pictures.drawing('scene', own, this.colorsOf(t), place)));
      this.add('</g>');
    } else this.scene(t, this.all, 1);
    this.pattern(t, 1);
    this.weather(t, 1);
    this.put(this.stuck.filter(({ on }) => on === 'window'), this.all, t);
  }

  /** What `inside` adds, which is made for all of a window, over all of the cover. */
  shrunk(inside) {
    this.add(`<g transform="scale(${n(this.across / WIDE)} ${n(this.tall / HIGH)})">`);
    inside();
    this.add('</g>');
  }

  whole() {
    const { name = 'A theme', font } = this.theme;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.across} ${this.tall}" width="${this.across}" height="${this.tall}" role="img" font-family="${this.family(font)}" font-weight="${this.weight}">` +
      `<title>${name.replace(/[&<>"']/g, (letter) => `&#${letter.codePointAt(0)};`)}, in the ${this.dark ? 'dark' : 'light'}</title>` +
      `<defs>${this.defs.join('')}${this.pictures.defs}</defs>${this.drawn.join('')}</svg>`
    );
  }
}

/** The places at the foot. */
const AT_FOOT = ['bottom-start', 'bottom', 'bottom-end'];

/** How much of the room of a name on a banner something can be under. */
const FREE = 0.15;
/** How far the places are from each other that are tried for it, and how much it counts that something is under it, to how far it is from its own. */
const STEP = 8;
const COVERED = 4;

/** A theme's art from side to side, and its name before it: the head of a window as wide as a page. */
class Banner extends Poster {
  constructor(theme, dark, art) {
    super(theme, dark, art, BANNER, ASIDE_ON_BANNER);
  }

  /**
   * The name on one line, in the middle between the top and the foot. It is where the theme has a folder's name, or beside that
   * where less of what is stuck there would be under it.
   */
  nameUnder() {
    const wide = (size) => this.wide(this.cased, size, this.lettered);
    const size = Math.floor(Math.min(LARGEST_ON_BANNER, (this.across * 0.5) / wide(1)));
    const high = size * LINE;
    const title = { lines: [this.cased], size, wide: wide(size), high, top: (this.tall - high) / 2, foot: (this.tall + high) / 2 };
    const isMiddle = this.is('headAlign') === 'center';
    const own = isMiddle ? (this.across - title.wide) / 2 : this.pad;
    const { both } = this;
    const behind = both.flatMap((it) => it.behind);
    const under = (x) => {
      const over = ({ left, top, wide, tall }) => Math.max(0, Math.min(x + title.wide, left + wide) - Math.max(x, left)) * Math.max(0, Math.min(title.foot, top + tall) - Math.max(title.top, top));
      return behind.reduce((sum, one) => sum + over(one), 0) / (title.wide * high * both.length);
    };
    if (!isMiddle && under(own) < FREE) return { ...title, x: own };
    const places = Array.from({ length: Math.floor((this.across - this.pad * 2 - title.wide) / STEP) + 1 }, (_, nth) => this.pad + nth * STEP);
    const costs = (x) => under(x) * COVERED + Math.abs(x - own) / this.across;
    return { ...title, x: [own, ...places].reduce((best, x) => (costs(x) < costs(best) ? x : best)) };
  }

  /** The places of what is stuck there and plain to see. */
  get behind() {
    const isPlain = ({ strength, moves, room }) => strength >= PLAIN && moves !== 'passes' && this.across >= room;
    const onHead = this.onHead.filter(({ strength, moves }) => strength >= PLAIN && moves !== 'passes');
    const behind = this.covered[0] === 'window' ? this.stuck.filter((sticker) => sticker.on === 'window' && isPlain(sticker)) : [];
    return [...behind, ...this.underName(onHead, this.figuresOf(onHead), this.all)].map((sticker) => this.placeOf(sticker, this.all));
  }

  /** All of it that is over the name and under it gives way: there is little of that. */
  wordsOn(_, { x, wide }) {
    const blur = this.across * 0.03;
    const from = x > this.pad ? x - blur : -this.across;
    const words =
      `<feFlood x="${n(from)}" width="${n(x + wide + blur * 1.5 - from)}"/><feGaussianBlur x="${n(-blur * 3)}" width="${n(this.across + blur * 6)}" stdDeviation="${n(blur)} 0"/>` +
      '<feComposite in2="much" operator="in" result="much"/>';
    return { words, before: blur * 3 };
  }

  /** What stands beside the name has all the room there is. */
  under() {
    return this.all;
  }
}

/** `theme` as a cover, in its dark colors or in its light ones. */
export const poster = (theme, { dark, art = {} }) => new Poster(theme, dark, art).svg();
/** `theme` as a banner. */
export const banner = (theme, { dark, art = {} }) => new Banner(theme, dark, art).svg();
