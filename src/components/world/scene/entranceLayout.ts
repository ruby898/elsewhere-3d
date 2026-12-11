import { MathUtils } from 'three';

export { GROVE_START } from '../openingBeats';
export const CAVE_X = 5.65;
export const CAVE_FACE_Z = 24.4;
export const CAVE_ENTRY_Z = 22.3;
export const CAVE_FLOOR = 3.1;
export const WATER_LEVEL = -0.24;
export const GROVE_FAR_EDGE = 21.9;
export const GROVE_NEAR_EDGE = 96;
export const CORRIDOR_START_Z = 62;
export const CORRIDOR_END_Z = 44;
export const LANDING_Z = 39.8;

type Sample = readonly [z: number, value: number];

function profile(z: number, samples: readonly Sample[]) {
  for (let i = 1; i < samples.length; i++) {
    const [start, a] = samples[i - 1];
    const [end, b] = samples[i];
    if (z <= end) return MathUtils.lerp(a, b, MathUtils.smoothstep(z, start, end));
  }
  return samples[samples.length - 1][1];
}

const OUTER_CAVE_OFFSETS: readonly Sample[] = [
  [CAVE_FACE_Z - 7.45, -.92],
  [CAVE_FACE_Z - 6.35, -.72],
  [CAVE_FACE_Z - 5.25, -.52],
  [CAVE_FACE_Z - 3.70, -.26],
  [CAVE_FACE_Z - 2.20, -.08],
  [CAVE_FACE_Z - .80, 0],
  [CAVE_FACE_Z + .38, 0],
];

/** Centerline shared with the sandstone arch offsets in GroveCliffs. */
export function outerCaveCenter(z: number) {
  return CAVE_X + profile(z, OUTER_CAVE_OFFSETS);
}

const NORTH_RIVER: readonly Sample[] = [[21, -7.1], [27, -4.15], [33.5, .2], [42, -1.35]];
const SOUTH_RIVER: readonly Sample[] = [[42, -1.35], [49, -2.45], [56, -3.05], [62, -2.55], [68, -.35], [74, 1.85], [82, 2.55], [90, 1.55], [96, .35]];
const RIVER_WIDTHS: readonly Sample[] = [[21, 1.15], [28, 2.05], [35, 3.55], [41, 4.1], [46, 3.6], [55, 3.05], [64, 3.1], [73, 3.75], [87, 3.85], [96, 4.5]];

export function riverCenter(z: number) {
  if (z <= 42) return profile(z, NORTH_RIVER);
  const rows = SOUTH_RIVER;
  for (let i = 1; i < rows.length; i++) {
    const [a, xa] = rows[i - 1], [b, xb] = rows[i];
    if (z > b) continue;
    const [before, xBefore] = rows[Math.max(0, i - 2)];
    const [after, xAfter] = rows[Math.min(rows.length - 1, i + 1)];
    const start = i === 1 ? 0 : (xb - xBefore) / (b - before);
    const end = (xAfter - xa) / (after - a);
    const t = (z - a) / (b - a);
    return MathUtils.lerp(xa, xb, t * t * (3 - 2 * t))
      + (b - a) * t * (1 - t) * ((1 - t) * start - t * end);
  }
  return rows[rows.length - 1][1];
}

export function riverWidth(z: number) {
  return profile(z, RIVER_WIDTHS);
}

export function riverEdge(z: number, side: -1 | 1) {
  return riverCenter(z) + side * (riverWidth(z) + Math.sin(z * 1.55 + side) * 0.1);
}

export function trailCenter(z: number) {
  return profile(z, [[21, CAVE_X], [25, CAVE_X], [27.6, 4.4], [29.4, 4.08], [31.2, 4.42], [33.5, 5.22], [39.2, 4.8], [45, 5.4], [52, 6.15]]);
}

export const STEPS_BEGIN_Z = 30.55;
export const STEP_DEPTH = .56;
export const STEP_COUNT = 10;
const STEP_RISE = .226;
const STEP_FIRST_HEIGHT = CAVE_FLOOR - (STEP_COUNT - 1) * STEP_RISE;

export function stepSurface(z: number) {
  const index = MathUtils.clamp(Math.floor((STEPS_BEGIN_Z - z) / STEP_DEPTH), 0, STEP_COUNT - 1);
  return STEP_FIRST_HEIGHT + index * STEP_RISE;
}

function bankTrailHeight(z: number) {
  if (z <= STEPS_BEGIN_Z) return stepSurface(z) - (z < 25.05 ? .04 : .17);
  return profile(z, [[30.5, .98], [33.5, .66], [38.5, .67], [41.5, .64], [46, .86], [55, .66]]);
}

export function bankHeight(x: number, z: number, side: -1 | 1) {
  const edge = riverEdge(z, side);
  const distance = Math.max(0, (x - edge) * side);
  const rise = MathUtils.smoothstep(distance, -.16, 1.18);
  const along = Math.sin(z * .56) * .19 + Math.sin(z * 1.2 + x * .9) * .10;
  const mound = MathUtils.smoothstep(distance, 1.8, 8) *
    (.79 + Math.sin(z * .48 + side) * .42 + Math.sin(x * .74 + z * .23) * .34);
  const southernHill = MathUtils.smoothstep(z, 66, 73) * MathUtils.smoothstep(distance, 6, 25)
    * (2.8 + Math.sin(z * .19 + side) * 1.32 + .95 * Math.cos(x * .22 + z * .21));
  if (side === -1) return -.42 + rise * (1.14 + along + mound + southernHill);
  const height = bankTrailHeight(z);
  const nearTrail = 1 - MathUtils.smoothstep(Math.abs(x - trailCenter(z)), .86, 2.55);
  return -.42 + rise * (.98 + along + mound + southernHill + nearTrail * (height - .56 - along - mound));
}

export function groveWalkHeight(x: number, z: number) {
  const u = (STEPS_BEGIN_Z - z) / STEP_DEPTH;
  if (u <= -.14) return bankHeight(x, z, 1) + .018;
  if (u >= STEP_COUNT - 1 + .14) return CAVE_FLOOR;
  if (u < .14) {
    const base = bankHeight(x, STEPS_BEGIN_Z + .08, 1) + .018;
    return MathUtils.lerp(base, STEP_FIRST_HEIGHT + .012, MathUtils.smoothstep(u, -.14, .14));
  }
  const riser = MathUtils.clamp(Math.floor(u + .5), 1, STEP_COUNT - 1);
  const blend = MathUtils.smoothstep(u - riser, -.14, .14);
  return STEP_FIRST_HEIGHT + (riser - 1 + blend) * STEP_RISE + .012;
}
