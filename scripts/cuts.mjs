// Corners that are cut in other ways than round, and lines that are drawn in other styles than a plain one, as Glint has them
// (crates/glint-kit/src/theme/sculpt.rs). A theme that says nothing of them is drawn as it always was. This runs in a browser as
// it does in Node.

/** A number as short as it can be written, to a hundredth. */
const n = (value) => String(Math.round(value * 100) / 100);

const [RIGHT, DOWN, LEFT, UP] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/** How far along both of its edges a corner goes that is so `round`, on something whose smaller side is `small`. */
export const reachOf = (cut, round, small) => (cut === 'squircle' ? Math.min(round * 1.5, small / 2) : round);

/** How much less round a corner is that goes along beside another, for each pixel that it is further in. */
const LESS = { round: 1, squircle: 1, chamfer: 2 - Math.SQRT2, notch: 0, step: 0 };
/** How round a corner is that goes along beside one that is so `round`, so far further in. */
export const furtherIn = (cut, round, by) => (round > 0 ? Math.max(0, round - by * LESS[cut]) : 0);

/** The way through a corner that is so `round`, for one who comes along `into` and goes on along `on`. */
export function through(cut, round, small, into, on) {
  if (round <= 0) return '';
  const reach = reachOf(cut, round, small);
  const to = (along, across) => [0, 1].map((at) => n(along * into[at] + across * on[at])).join(' ');
  if (cut === 'notch') return `a${n(round)} ${n(round)} 0 0 0 ${to(round, round)}`;
  if (cut === 'chamfer') return `l${to(round, round)}`;
  if (cut === 'step') {
    const near = Math.min(round, Math.max(1, Math.round(round / 3)));
    const far = Math.min(round, Math.max(near, Math.round((round * 2) / 3)));
    const steps = [[round - far, 0], [0, near], [far - near, 0], [0, far - near], [near, 0], [0, round - far]];
    return steps.map(([along, across]) => `l${to(along, across)}`).join('');
  }
  if (cut === 'squircle') {
    // As far from the corner in its middle as a round one that begins later.
    const bend = (0.5 - ((1 - Math.SQRT1_2) * round) / reach) / 0.375;
    return `c${to(bend * reach, 0)} ${to(reach, reach - bend * reach)} ${to(reach, reach)}`;
  }
  return `a${n(round)} ${n(round)} 0 0 1 ${to(round, round)}`;
}

/** The way round a box in four pieces: through both upper corners, down the right side, back through both lower ones, and up. */
function sidesOf({ x, y, right, bottom }, corners, cut) {
  const small = Math.min(right - x, bottom - y);
  const [a, b, c, d] = corners.map((round) => Math.min(round, small / 2));
  const [ra, rb, rc, rd] = [a, b, c, d].map((round) => reachOf(cut, round, small));
  return [
    `${through(cut, a, small, UP, RIGHT)}H${n(right - rb)}${through(cut, b, small, RIGHT, DOWN)}`,
    `V${n(bottom - rc)}`,
    `${through(cut, c, small, DOWN, LEFT)}H${n(x + rd)}${through(cut, d, small, LEFT, UP)}`,
    `V${n(y + ra)}`,
  ];
}

/** The box so far further in, with the corners it has there. */
export function boxIn({ x, y, right, bottom }, corners, cut, by) {
  return [{ x: x + by, y: y + by, right: right - by, bottom: bottom - by }, corners.map((round) => furtherIn(cut, round, by))];
}

/** The way round a box whose corners are so round and are cut in this way. `by`: so far inside of it. */
export function wayOf(box, corners, cut, by = 0) {
  const [inner, own] = boxIn(box, corners, cut, by);
  const small = Math.min(inner.right - inner.x, inner.bottom - inner.y);
  return `M${n(inner.x)} ${n(inner.y + reachOf(cut, Math.min(own[0], small / 2), small))}${sidesOf(inner, own, cut).join('')}Z`;
}

/** How wide the lines are that `lineWidth` asks for. */
export const LINES_WIDE = { hairline: 1, medium: 1.5, thick: 2, bold: 3 };
/** How much of the light a side of a raised line gets that looks up, and one that looks to the left. The others are as much darker. */
const LIT = [0.4, 0.21];

/**
 * A line just inside the edge of something, in one of the styles of `lineStyle`: the paths of it, each `{ d, wide, much, color, more }`.
 * `way(by)` is the way round so far inside of it, `much` how plain the line is, and `color` what it is drawn in where that isn't the
 * line's own. `sides(by)` are the four pieces of that way, each from its own beginning.
 */
export function ruled(style, wide, much, way, sides) {
  const plain = (by, width, share = much) => ({ d: way(by + width / 2), wide: width, much: share });
  const lit = (by, width, isRaised) =>
    sides(by + width / 2).map((d, at) => {
      const light = [LIT[0], -LIT[1], -LIT[0], LIT[1]][at];
      return { d, wide: width, much: Math.abs(light) * much, color: light > 0 === isRaised ? '#ffffff' : '#000000' };
    });
  switch (style) {
    case 'dashed':
      return [{ ...plain(0, wide), more: ` stroke-dasharray="${n(wide * 2)} ${n(wide)}"` }];
    case 'dotted':
      return [{ ...plain(0, wide), more: ` stroke-linecap="round" stroke-dasharray=".01 ${n(wide * 2)}"` }];
    case 'double':
      // Two that are narrower than a third of three can't be told apart.
      return wide >= 3 ? [plain(0, wide / 3), plain((wide * 2) / 3, wide / 3)] : [plain(0, wide)];
    case 'bevelRaised':
      return [plain(0, wide), ...lit(0, wide, true)];
    case 'bevelSunken':
      return [plain(0, wide), ...lit(0, wide, false)];
    case 'ridge':
      return [plain(0, wide), ...lit(0, wide / 2, true), ...lit(wide / 2, wide / 2, false)];
    case 'glow': {
      const soft = wide * 2.5 + 1.5;
      const shine = [[0, 2], [2, 2], [4, 2], [6, 3]].map(([begins, long]) => plain(wide + begins, long, much * 0.55 * Math.exp(-(begins + long / 2) / soft)));
      return [plain(0, wide), ...shine];
    }
    default:
      return [plain(0, wide)];
  }
}

/** The four sides of the way round a box so far inside of it, each as a way of its own. */
export function sidesIn(box, corners, cut, by) {
  const [inner, own] = boxIn(box, corners, cut, by);
  const { x, y, right, bottom } = inner;
  const small = Math.min(right - x, bottom - y);
  const [a, b, c, d] = own.map((round) => reachOf(cut, Math.min(round, small / 2), small));
  const from = [[x, y + a], [right, y + b], [right, bottom - c], [x, bottom - d]];
  return sidesOf(inner, own, cut).map((side, at) => `M${from[at].map(n).join(' ')}${side}`);
}
