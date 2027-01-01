// The pictures behind a window that Glint works out for each dot of it, from a short list of steps: the ones it has itself, and the
// machine that goes through the steps. It is the one of crates/glint-model/src/style/shader/run.rs, and a picture that stands still
// is the same here as in Glint. This runs in a browser as it does in Node.

import { parse } from './colors.mjs';

/** The steps of each picture that Glint has by its name, as a theme writes its own. */
export const WORKED_OUT = {
  aurora: [
    ['mul', 'r7', 'time', 0.05],
    ['vec', 'r6', 'r7', 0, 0],
    ['mul', 'r1', 'p', [0.9, 0.25]],
    ['add', 'r1', 'r1', 'r6'],
    ['warp', 'r1', 'r1', 0.6],
    ['fbm', 'r2', 'r1', 2.2, 4],
    ['pick', 'r3', 'uv', 1],
    ['smoothstep', 'r4', 0.95, 0.1, 'r3'],
    ['smoothstep', 'r2', 0.35, 0.8, 'r2'],
    ['mul', 'r2', 'r2', 'r4'],
    ['mix', 'r5', '@accent', '@second', 'r3'],
    ['mix', 'r0', '@window', 'r5', 'r2'],
  ],
  fluidMesh: [
    ['mul', 'r7', 'time', 0.04],
    ['vec', 'r6', 'r7', 'r7', 0],
    ['mul', 'r1', 'p', 0.8],
    ['add', 'r1', 'r1', 'r6'],
    ['warp', 'r1', 'r1', 0.9],
    ['warp', 'r1', 'r1', 0.5],
    ['fbm', 'r2', 'r1', 1.3, 3],
    ['sub', 'r3', 'r1', 'r6'],
    ['noise', 'r3', 'r3', 0.9],
    ['mix', 'r4', '@window', '@accent', 'r2'],
    ['mix', 'r5', '@glow', '@second', 'r3'],
    ['smoothstep', 'r2', 0.3, 0.75, 'r2'],
    ['mix', 'r0', 'r4', 'r5', 'r2'],
  ],
  caustics: [
    ['mul', 'r7', 'time', 0.08],
    ['vec', 'r6', 'r7', 0, 0],
    ['add', 'r1', 'p', 'r6'],
    ['warp', 'r1', 'r1', 0.25],
    ['worley', 'r2', 'r1', 3],
    ['sub', 'r3', 'p', 'r6'],
    ['warp', 'r3', 'r3', 0.25],
    ['worley', 'r3', 'r3', 4.3],
    ['smoothstep', 'r2', 0.28, 0.6, 'r2'],
    ['smoothstep', 'r3', 0.28, 0.6, 'r3'],
    ['add', 'r2', 'r2', 'r3'],
    ['mul', 'r2', 'r2', 0.5],
    ['pow', 'r2', 'r2', 1.6],
    ['mix', 'r4', '@window', '@accent', 0.25],
    ['mix', 'r0', 'r4', '@glow', 'r2'],
  ],
  nebula: [
    ['mul', 'r7', 'time', 0.015],
    ['vec', 'r6', 'r7', 'r7', 0],
    ['add', 'r1', 'p', 'r6'],
    ['fbm', 'r2', 'r1', 1.4, 5],
    ['warp', 'r3', 'r1', 0.7],
    ['fbm', 'r3', 'r3', 2.3, 4],
    ['smoothstep', 'r2', 0.35, 0.85, 'r2'],
    ['smoothstep', 'r3', 0.45, 0.9, 'r3'],
    ['mix', 'r4', '@window', '@accent', 'r2'],
    ['mix', 'r4', 'r4', '@second', 'r3'],
    ['worley', 'r5', 'p', 26],
    ['smoothstep', 'r5', 0.06, 0, 'r5'],
    ['noise', 'r6', 'p', 9],
    ['mul', 'r5', 'r5', 'r6'],
    ['mix', 'r0', 'r4', [1, 1, 1], 'r5'],
  ],
  synthGrid: [
    ['pick', 'r1', 'uv', 1],
    ['sub', 'r2', 'r1', 0.55],
    ['max', 'r3', 'r2', 0.02],
    ['div', 'r3', 0.35, 'r3'],
    ['pick', 'r4', 'p', 0],
    ['mul', 'r4', 'r4', 'r3'],
    ['mul', 'r7', 'time', 0.35],
    ['add', 'r5', 'r3', 'r7'],
    ['vec', 'r4', 'r4', 'r5', 0],
    ['fract', 'r4', 'r4'],
    ['sub', 'r4', 'r4', 0.5],
    ['abs', 'r4', 'r4'],
    ['smoothstep', 'r4', 0.44, 0.5, 'r4'],
    ['pick', 'r5', 'r4', 1],
    ['max', 'r4', 'r4', 'r5'],
    ['pick', 'r4', 'r4', 0],
    ['smoothstep', 'r5', 0, 0.25, 'r2'],
    ['mul', 'r4', 'r4', 'r5'],
    ['circle', 'r6', 'p', [0, -0.05], 0.42],
    ['smoothstep', 'r6', 0.01, -0.01, 'r6'],
    ['smoothstep', 'r7', 0.01, -0.01, 'r2'],
    ['mul', 'r6', 'r6', 'r7'],
    ['mix', 'r0', '@window', '@second', 'r6'],
    ['mix', 'r0', 'r0', '@accent', 'r4'],
  ],
  isolines: [
    ['mul', 'r7', 'time', 0.02],
    ['vec', 'r6', 'r7', 0, 0],
    ['add', 'r1', 'p', 'r6'],
    ['fbm', 'r2', 'r1', 1.1, 4],
    ['mul', 'r2', 'r2', 9],
    ['fract', 'r2', 'r2'],
    ['sub', 'r2', 'r2', 0.5],
    ['abs', 'r2', 'r2'],
    ['smoothstep', 'r2', 0.07, 0, 'r2'],
    ['mul', 'r2', 'r2', 0.6],
    ['mix', 'r0', '@window', '@accent', 'r2'],
  ],
  silkWaves: [
    ['mul', 'r7', 'time', 0.25],
    ['pick', 'r1', 'p', 0],
    ['pick', 'r2', 'p', 1],
    ['mul', 'r3', 'r1', 2.4],
    ['add', 'r3', 'r3', 'r7'],
    ['sin', 'r3', 'r3'],
    ['mul', 'r3', 'r3', 0.22],
    ['mul', 'r4', 'r1', 5.1],
    ['sub', 'r4', 'r4', 'r7'],
    ['sin', 'r4', 'r4'],
    ['mul', 'r4', 'r4', 0.08],
    ['add', 'r3', 'r3', 'r4'],
    ['add', 'r5', 'r2', 'r3'],
    ['mul', 'r5', 'r5', 7],
    ['sin', 'r5', 'r5'],
    ['mul', 'r5', 'r5', 0.5],
    ['add', 'r5', 'r5', 0.5],
    ['pow', 'r5', 'r5', 3],
    ['mul', 'r1', 'r1', 0.5],
    ['add', 'r1', 'r1', 0.5],
    ['clamp', 'r1', 'r1', 0, 1],
    ['mix', 'r6', '@accent', '@second', 'r1'],
    ['mul', 'r5', 'r5', 0.7],
    ['mix', 'r0', '@window', 'r6', 'r5'],
  ],
};

/** The least a number is divided by or raised to a power, and the farthest from nothing a step's outcome is. */
const LEAST = 1e-6;
const FARTHEST = 1e6;
const TAU = Math.PI * 2;

const clamp = (value, least, most) => Math.min(most, Math.max(least, value));
const each = (one, other, both) => one.map((part, at) => both(part, other[at]));
const same = (value) => [value, value, value, value];

/** A number that is as good as any other, and the same for the same place. */
function hash(across, down) {
  let mixed = (Math.imul(across, 0x9e3779b1) ^ ((Math.imul(down, 0x85ebca77) + 0xc2b2ae3d) | 0)) >>> 0;
  mixed ^= mixed >>> 15;
  mixed = Math.imul(mixed, 0x2c1b3c6d) >>> 0;
  mixed ^= mixed >>> 12;
  mixed = Math.imul(mixed, 0x297a2d39) >>> 0;
  return (mixed ^ (mixed >>> 15)) >>> 0;
}
/** That as a number from 0 to 1, without the 1. */
const unit = (number) => (number >>> 8) / 16777216;

/** Soft noise at a point: 0 to 1, and the same for the same point. */
function noise(across, down) {
  const [column, row] = [Math.floor(across), Math.floor(down)];
  const [inX, inY] = [across - column, down - row];
  const eased = (share) => share * share * (3 - 2 * share);
  // Each corner of the square pulls its own way.
  const corner = (dx, dy) => {
    const turn = unit(hash(column + dx, row + dy)) * TAU;
    return Math.cos(turn) * (inX - dx) + Math.sin(turn) * (inY - dy);
  };
  const [shareX, shareY] = [eased(inX), eased(inY)];
  const [a, b, c, d] = [corner(0, 0), corner(1, 0), corner(0, 1), corner(1, 1)];
  const [top, foot] = [a + (b - a) * shareX, c + (d - c) * shareX];
  return clamp((top + (foot - top) * shareY) * Math.SQRT1_2 + 0.5, 0, 1);
}

/** How far a point is from the nearest of the points that are strewn about, one to a square: 0 to 1. */
function worley(across, down) {
  const [column, row] = [Math.floor(across), Math.floor(down)];
  const [inX, inY] = [across - column, down - row];
  let nearest = 1;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const own = hash(column + dx, row + dy);
      const other = Math.imul((own << 16) | (own >>> 16), 0x9e3779b1) >>> 0;
      nearest = Math.min(nearest, Math.hypot(dx + unit(own) - inX, dy + unit(other) - inY));
    }
  }
  return nearest;
}

/** Noise of so many sizes at once, each half as strong and twice as fine as the one before: 0 to 1. */
function fbm(across, down, sizes) {
  let [sum, whole, fine, strong] = [0, 0, 1, 0.5];
  for (let nth = 0; nth < clamp(sizes, 1, 5); nth += 1) {
    // Each a little aside, or all of them would meet at the squares' corners.
    const aside = 19.1 * nth;
    sum += strong * noise(across * fine + aside, down * fine + aside);
    whole += strong;
    fine *= 2;
    strong *= 0.5;
  }
  return sum / whole;
}

const smoothly = (from, to, at) => {
  const way = to - from;
  const share = Math.abs(way) < LEAST ? Number(at >= from) : clamp((at - from) / way, 0, 1);
  return share * share * (3 - 2 * share);
};
/** What each step makes of the values it takes, which are four numbers each. */
const DOES = {
  set: (a) => a,
  add: (a, b) => each(a, b, (one, other) => one + other),
  sub: (a, b) => each(a, b, (one, other) => one - other),
  mul: (a, b) => each(a, b, (one, other) => one * other),
  div: (a, b) => each(a, b, (one, by) => (Math.abs(by) < LEAST ? 0 : one / by)),
  pow: (a, b) => each(a, b, (one, power) => Math.max(Math.abs(one), LEAST) ** clamp(power, -8, 8)),
  abs: (a) => a.map(Math.abs),
  fract: (a) => a.map((one) => one - Math.floor(one)),
  min: (a, b) => each(a, b, Math.min),
  max: (a, b) => each(a, b, Math.max),
  sin: (a) => a.map(Math.sin),
  sinCos: ([x, y]) => [Math.sin(x), Math.cos(x), Math.sin(y), Math.cos(y)],
  length: (a) => same(Math.hypot(...a)),
  dot: (a, b) => same(each(a, b, (one, other) => one * other).reduce((sum, part) => sum + part, 0)),
  rotate: ([x, y, z, w], [turn]) => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), z, w],
  polar: ([x, y]) => [Math.hypot(x, y), Math.atan2(y, x) / TAU + 0.5, 0, 0],
  fold([x, y, z, w], [many]) {
    const slice = TAU / clamp(Math.round(many), 1, 64);
    const turn = Math.abs((((Math.atan2(y, x) % slice) + slice) % slice) - slice / 2);
    const long = Math.hypot(x, y);
    return [long * Math.cos(turn), long * Math.sin(turn), z, w];
  },
  smoothstep: (a, b, c) => a.map((from, at) => smoothly(from, b[at], c[at])),
  mix: (a, b, c) => a.map((from, at) => from + (b[at] - from) * c[at]),
  noise: ([x, y], [fine]) => same(noise(x * fine, y * fine)),
  worley: ([x, y], [fine]) => same(worley(x * fine, y * fine)),
  fbm: ([x, y], [fine], [sizes]) => same(fbm(x * fine, y * fine, Math.round(sizes))),
  warp([x, y, z, w], [far]) {
    const pull = (asideX, asideY) => fbm(x + asideX, y + asideY, 3) * 2 - 1;
    return [x + far * pull(1.7, 9.2), y + far * pull(8.3, 2.8), z, w];
  },
  circle: ([x, y], [cx, cy], [round]) => same(Math.hypot(x - cx, y - cy) - round),
  box([x, y], [cx, cy], [wide, high]) {
    const [outX, outY] = [Math.abs(x - cx) - wide, Math.abs(y - cy) - high];
    return same(Math.hypot(Math.max(outX, 0), Math.max(outY, 0)) + Math.min(Math.max(outX, outY), 0));
  },
  ring: ([x, y], [cx, cy], [round, half]) => same(Math.abs(Math.hypot(x - cx, y - cy) - round) - half),
  line([x, y], [fromX, fromY, toX, toY], [half]) {
    const [wayX, wayY] = [toX - fromX, toY - fromY];
    const share = clamp(((x - fromX) * wayX + (y - fromY) * wayY) / Math.max(wayX * wayX + wayY * wayY, LEAST), 0, 1);
    return same(Math.hypot(x - fromX - wayX * share, y - fromY - wayY * share) - half);
  },
  palette: ([x], begins, often) => [0, 1, 2].map((at) => 0.5 + 0.5 * Math.cos(TAU * (often[at] * x + begins[at]))).concat(1),
  step: (a, b) => each(a, b, (edge, at) => Number(at >= edge)),
  clamp: (a, b, c) => a.map((one, at) => Math.min(c[at], Math.max(b[at], one))),
  pick: (a, [nth]) => same(a[clamp(Math.round(nth), 0, 3)]),
  vec: ([x], [y], [z]) => [x, y, z, 1],
};

/** What a color or a number of a step is, as four numbers. */
function numbersOf(said) {
  if (typeof said === 'number') return same(said);
  if (Array.isArray(said)) return [0, 1, 2, 3].map((at) => said[at] ?? 0);
  // In thousandths, as Glint keeps them.
  return [...parse(said).map((part) => Math.trunc((part * 1000) / 255) / 1000), 1];
}

/**
 * The picture that the steps `ops` work out, as `(x, y) => [red, green, blue]`: x across and y down, each from 0 to 1. It stands still
 * and is `aspect` times as wide as it is high, with its shapes `zoom` times as large. `colors` are those of the window by the names
 * they have in a step: `window`, `accent`, `second`, `glow` and `folder`.
 */
export function pictureOf(ops, { aspect, zoom = 1, colors }) {
  const given = { time: same(0), scroll: same(0), pointer: [0.5, 0.5, 0, 0] };
  for (const [name, color] of Object.entries(colors)) given[`@${name}`] = [...color.map((part) => part / 255), 1];
  // Each value that is no register and no place is the same for every dot.
  const steps = ops.map(([does, out, ...takes]) => ({
    does: DOES[does],
    out: Number(out.trim().slice(1)),
    takes: takes.map((said) => {
      const name = typeof said === 'string' ? said.trim() : '';
      if (/^r[0-7]$/.test(name)) return { register: Number(name.slice(1)) };
      return name === 'uv' || name === 'p' ? { place: name } : { value: given[name] ?? numbersOf(said) };
    }),
  }));
  return (x, y) => {
    const places = { uv: [x, y, 0, 0], p: [((x - 0.5) * 2 * aspect) / zoom, ((y - 0.5) * 2) / zoom, 0, 0] };
    const registers = Array.from({ length: 8 }, () => same(0));
    for (const { does, out, takes } of steps) {
      const values = takes.map(({ register, place, value }) => value ?? (place ? places[place] : registers[register]));
      registers[out] = does(...values).map((part) => (Number.isFinite(part) ? clamp(part, -FARTHEST, FARTHEST) : 0));
    }
    return registers[0].slice(0, 3).map((part) => Math.round(clamp(part, 0, 1) * 255));
  };
}

/** How many times as large as they are written the shapes of a picture are, by its `scale`. */
export const zoomOf = (scale) => 4 ** (scale / 50 - 1);
