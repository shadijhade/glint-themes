// How a fill of more than one color is drawn in an SVG: along a line, out of a point, and round one or across a grid, which an SVG
// has nothing for. Those are woven of rows. This runs in a browser as it does in Node.

import { along, colorAt, hex } from './colors.mjs';

const n = (value, many = 100) => String(Math.round(value * many) / many);
const clamp = (value, least, most) => Math.min(most, Math.max(least, value));

/** In how many steps the colors along a way are written, and how fine something is woven: so many rows of so many steps. */
const STEPS = 16;
export const FINE = [20, 24];
/** How much of each row there is again under the next one, so that no line is seen between them. */
const UNDER = 0.5;

const stops = (steps, color) => Array.from({ length: steps + 1 }, (_, at) => `<stop offset="${n(at / steps, 1000)}" stop-color="${hex(color(at / steps))}"/>`).join('');

/**
 * So many rows from the top to the foot, as a pattern called `id` that fills any shape as it is filled itself. Each has the colors
 * that are there from the left to the right, in so many steps, and goes over into those of the next. `color(x, y)` says the one
 * that is at a place, each from 0 to 1.
 */
export function woven(id, [rows, steps], color) {
  const each = 1 / rows;
  const ways = Array.from({ length: rows + 1 }, (_, row) => `<linearGradient id="${id}-${row}">${stops(steps, (at) => color(at, row * each))}</linearGradient>`);
  const lines = Array.from({ length: rows }, (_, row) => {
    const at = `y="${n(row * each, 10000)}" width="1" height="${n(each * (1 + UNDER), 10000)}"`;
    return `<rect ${at} fill="url(#${id}-${row})"/><rect ${at} fill="url(#${id}-${row + 1})" mask="url(#${id}-m)"/>`;
  });
  return (
    `<linearGradient id="${id}-f" x2="0" y2="1"><stop stop-color="#000"/><stop offset="${n(1 / (1 + UNDER), 1000)}" stop-color="#fff"/></linearGradient>` +
    `<mask id="${id}-m" maskContentUnits="objectBoundingBox"><path d="M0 0h1v1H0z" fill="url(#${id}-f)"/></mask>${ways.join('')}` +
    `<pattern id="${id}" width="1" height="1" patternContentUnits="objectBoundingBox">${lines.join('')}</pattern>`
  );
}

/** What says in the definitions of an SVG how a box is filled with `fill`, which has more than one color. It is called `id` there. */
export function defined(id, fill, { x, y, wide, high }) {
  const { first, second, angle, spread } = fill;
  const { kind = 'linear', center = [50, 50], shape } = spread ?? {};
  if (kind === 'conic' || kind === 'mesh') return woven(id, FINE, (across, down) => colorAt(fill, across, down, wide / high));
  if (kind === 'radial') {
    const [cx, cy] = [x + (wide * center[0]) / 100, y + (high * center[1]) / 100];
    const isCircle = shape !== 'ellipse';
    const away = (corner) => Math.hypot((corner[0] - cx) / (isCircle ? 1 : wide), (corner[1] - cy) / (isCircle ? 1 : high));
    const far = Math.max(...[[x, y], [x + wide, y], [x, y + high], [x + wide, y + high]].map(away));
    const turned = `translate(${n(cx)} ${n(cy)}) scale(${isCircle ? n(far) : `${n(far * wide)} ${n(far * high)}`})`;
    return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="${turned}">${stops(STEPS, (at) => along(spread, at))}</radialGradient>`;
  }
  // Glint draws the way it goes out to the longer side, so that a corner is a corner in a box that isn't square.
  const turn = ((angle - 90) * Math.PI) / 180;
  const [across, down] = [Math.cos(turn) * Math.min(1, wide / high), Math.sin(turn) * Math.min(1, high / wide)];
  const far = (Math.abs(across) > Math.abs(down) ? wide : high) / 2 / Math.hypot(across, down);
  const [mx, my, dx, dy] = [x + wide / 2, y + high / 2, across * far, down * far];
  const colors = spread ? stops(STEPS, (at) => along(spread, clamp(at, 0, 1))) : [first, second].map((color, at) => `<stop offset="${at}" stop-color="${hex(color)}"/>`).join('');
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n(mx - dx)}" y1="${n(my - dy)}" x2="${n(mx + dx)}" y2="${n(my + dy)}">${colors}</linearGradient>`;
}
