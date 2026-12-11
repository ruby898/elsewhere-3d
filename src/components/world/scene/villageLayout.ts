import { MathUtils } from 'three';
import type { ProductStatus } from '../../../data/worldData';
import type { Point } from './entranceGeometry';

export const CAVE = { foot: 11.5, mouth: 16.5, end: 22.8, exit: 20.6, rise: 3.2, steps: 7 };
export const BRIDGE_X = 11.6;
export const BRIDGE_Z = [-1.2, 6.2];
export const BRIDGE_SPAN = 3.35;
export const WATER_LEVEL = .17;

export const HOUSE: Point = [-2.25, 0, -17.35];
export const MILL: Point = [-5.35, 0, -13.7];
export const STUDY: Point = [20.05, 0, -11.85];
export const PAVILION: Point = [21.85, 0, 10.05];
export const WORKSHOP: Point = [-12.2, 0, 2.4];
export const TREE: Point = [0, 0, -.65];
export const DOCK: Point = [-9.65, .27, 13.12];
export const PIER_LANDING: Point = [-8, 0, 11];
export const PAVILION_STOOLS = [1.6, 3.58, 5.56].map(angle => [
  PAVILION[0] + Math.sin(angle) * .95, .47, PAVILION[2] + Math.cos(angle) * .95,
] as Point);

export const VILLAGER_SPOTS = [
  [-1.75, 2.52], [-3.82, .32], [3.96, 1.42], [-10.63, -13.56],
  [-1.48, -12.45], [-6.8, -21.3], [2.9, -26.9], [10.1, -27.5],
  [-17.85, -4.92], [-22.35, -.04], [17.55, 4.88], [20.5, -9.2],
  [7.85, 7.65], [18.7, -5.7], [20.1, 7.1], [-8.1, 10.4],
] as const satisfies readonly (readonly [number, number])[];

export const DOG_SPOT = [-3.74, -12.2] as const;

export const CHICK_SPOTS = [
  [-4.9, -10.3, .83, 1.16],
  [-4.48, -9.92, .32, .79],
  [-3.98, -9.48, 2.06, .73],
  [-4.28, -10.72, 1.33, .68],
  [-3.78, -10.18, -1.11, .72],
] as const satisfies readonly (readonly [number, number, number, number])[];

export const COTTAGE_ROWS = [
  [[-14.1, -16.4], [-8.5, -17.0], [HOUSE[0], HOUSE[2]], [3.6, -15.6], [8.6, -19.25], [14.3, -19.22], [19.65, -19.25]],
  [[-15.2, -23.7], [-10.0, -24.45], [-4.9, -23.7], [.5, -23.58], [5.8, -23.55], [11.2, -23.9], [16.7, -24.8]],
  [[-13.9, -30.3], [-8.65, -30.9], [-3.8, -29.5], [1.4, -30.55], [6.35, -29.75], [11.7, -30.6], [17.25, -30.9]],
];

const PLOT_STATUSES: readonly ProductStatus[] = [
  'launched', 'launched', 'launched', 'launched', 'incubating', 'archived',
  'launched', 'incubating', 'launched', 'launched', 'incubating', 'archived',
  'launched', 'launched', 'incubating', 'launched', 'launched', 'archived',
  'incubating', 'launched', 'launched', 'incubating', 'launched', 'launched',
];

export const PLOTS = Array.from({ length: 24 }, (_, index) => {
  const tier = Math.floor(index / 6);
  const row = index % 6;
  const boundaries = [-19.2, -14.5, -9.8, -5.0, -.22, 4.43, 9.15];
  const shift = Math.sin(row * .82 + tier * .48) * .18;
  return {
    x: -18.65 - tier * 4.25 + shift, z: (boundaries[row] + boundaries[row + 1]) / 2 + tier * .2,
    width: 3.38, depth: boundaries[row + 1] - boundaries[row] - .58,
    y: .08 + tier * .58,
    status: PLOT_STATUSES[index],
    crop: PLOT_STATUSES[index] === 'incubating' ? 'seedling' as const
      : PLOT_STATUSES[index] === 'archived' ? 'fallow' as const
        : (['rice', 'sorghum', 'pumpkin'] as const)[(row + tier * 2) % 3],
    product: tier === 0 && row > 0 ? row - 1 : -1,
  };
});

export function canalCenter(tier: number, z: number) {
  return -16.48 - tier * 4.25 + Math.sin(z * .72 + tier) * .12;
}

/** Graceful step-over arc when striding across one of the narrow west irrigation canals. */
export function canalHopHeight(x: number, z: number) {
  if (z < -19.3 || z > 8.7) return 0;
  for (let tier = 0; tier < 4; tier++) {
    const dist = Math.abs(x - canalCenter(tier, z));
    if (dist < .38) return .18 * Math.cos((dist / .38) * Math.PI * .5);
  }
  return 0;
}

/** Keep idle/clicked stop points on dry bank edges instead of stopping directly inside a canal. */
export function snapOutOfCanal(x: number, z: number): [number, number] {
  if (z < -19.3 || z > 8.7) return [x, z];
  for (let tier = 0; tier < 4; tier++) {
    const center = canalCenter(tier, z);
    const dx = x - center;
    if (Math.abs(dx) < .38) {
      const side = dx >= 0 ? 1 : -1;
      const preferred = center + side * .46;
      const fallback = center - side * .46;
      if (canWalk(preferred, z)) return [preferred, z];
      if (canWalk(fallback, z)) return [fallback, z];
    }
  }
  return [x, z];
}

const smooth = (value: number, from: number, to: number) => MathUtils.smoothstep(value, from, to);

export function northHeight(x: number, z: number) {
  const blend = smooth(x, -20, -16) * (1 - smooth(x, 18, 24));
  const north = -z + .48 * Math.cos(x * .36) + .43 * Math.sin(x * .18);
  return blend * (1.23 * smooth(north, 20.55, 22.35) + 1.32 * smooth(north, 26.65, 28.35)
    + 1.46 * smooth(north, 33.2, 35.6));
}

export function streamX(z: number) {
  return BRIDGE_X + Math.sin((z + 1.2) * Math.PI / 7.4) * (1.15 + .35 * Math.sin(z * .27));
}

function oval(x: number, z: number, cx: number, cz: number, width: number, depth: number) {
  return (Math.hypot((x - cx) / width, (z - cz) / depth) - 1) * Math.min(width, depth);
}

/** Negative on the water side of the bank. */
export function shoreDistance(x: number, z: number) {
  const pond = oval(x, z, 11.9, -10.85, 5.95, 6.55) + Math.cos(x * 1.07 + z * .36) * .29;
  const stream = Math.max(Math.abs(x - streamX(z)) - (1.85 + .27 * Math.sin(z * .47)), -z - 14.2, z - 28);
  const inlet = oval(x, z, -9.6, 16.7, 7.05, 4.9) + Math.sin(x * .7 + z * .7) * .25;
  const bend = Math.max(Math.abs(z - (19.2 + x * .23 + Math.sin(x * .3) * .6)) - 1.62, -x - 6, x - 12);
  // The southern stream disappears under the enclosing ridge, below the tunnel.
  return Math.min(pond, stream, inlet, bend);
}

// Cover the shared environment's flat water ribbons where the hand-cut banks extend past them.
const sharedWaterRibbons = [[11.6, -2, 2.5, 19, .08], [-8.2, 15.2, 8.5, 3.8, .05], [4.2, 14.4, 6, 2.7, -.22]];

function bankHeight(x: number, z: number) {
  let height = 0;
  for (const [cx, cz, halfWidth, halfLength, spin] of sharedWaterRibbons) {
    const dx = x - cx, dz = z - cz;
    const c = Math.cos(spin), s = Math.sin(spin);
    const distance = Math.max(Math.abs(c * dx - s * dz) - halfWidth, Math.abs(s * dx + c * dz) - halfLength);
    height = Math.max(height, .19 * (1 - smooth(distance, .12, .82)));
  }
  const landing = (1 - smooth(Math.abs(x - PIER_LANDING[0]), .42, 1.25)) * (1 - smooth(z, 11.1, 11.4));
  return height * (1 - landing);
}

export function meadowHeight(x: number, z: number) {
  const shore = shoreDistance(x, z);
  const bank = Math.max(bankHeight(x, z), .25 * (1 - smooth(shore, .1, 1.1)));
  const west = smooth(z, -22, -19) * (1 - smooth(z, 9.7, 12.0));
  const terraces = .58 * (smooth(-x, 20.55, 21.05) + smooth(-x, 24.83, 25.34) + smooth(-x, 29.08, 29.59));
  const elevation = Math.max(northHeight(x, z), west * terraces, bank);
  return MathUtils.lerp(-.47, elevation, smooth(shore, -.4, .25));
}

export function bridgeHeight(x: number) {
  return .235 + Math.cos((x - BRIDGE_X) / BRIDGE_SPAN * Math.PI * .5) * .54;
}

export function stairWidth(z: number) {
  return MathUtils.lerp(2.25, 1.46, smooth(z, CAVE.foot, CAVE.mouth));
}

export function stairHeight(z: number) {
  const depth = (CAVE.mouth - CAVE.foot) / CAVE.steps;
  const stepRise = CAVE.rise / CAVE.steps;
  const firstRiser = CAVE.foot + .5 * depth + .02;
  const u = (z - firstRiser) / depth;
  if (u <= -.10) return 0;
  if (u >= CAVE.steps - 1 + .10) return CAVE.rise;
  const riser = MathUtils.clamp(Math.floor(u + .5), 0, CAVE.steps - 1);
  const blend = smooth(u - riser, -.10, .10);
  const clearance = .014 * smooth(u, -.10, .10) * (1 - smooth(z, CAVE.mouth - .2, CAVE.mouth));
  return (riser + blend) * stepRise + clearance;
}

export function passageCenter(z: number) {
  const bend = smooth(z, 21.5, 28.7);
  return .105 * Math.sin((z - CAVE.mouth) * 1.22) - bend * bend * .96;
}

export const SWING_PIVOT: Point = [TREE[0] - 1.99 * 1.35, TREE[1] + 3.38 * 1.35, TREE[2] + .28 * 1.35];
export const SWING_LENGTH = 2.91 * 1.35;
export const SWING_APPROACH: Point = [SWING_PIVOT[0], 0, SWING_PIVOT[2] + 1.48];
export const STUDY_ROTATION = -.17;
export const WORKSHOP_ROTATION = .32;

function toLocal(x: number, z: number, cx: number, cz: number, rotation: number): [number, number] {
  const dx = x - cx, dz = z - cz;
  const c = Math.cos(rotation), s = Math.sin(rotation);
  return [c * dx - s * dz, s * dx + c * dz];
}

export function groundHeight(x: number, z: number) {
  if (z >= CAVE.foot && Math.abs(x) < stairWidth(z)) return stairHeight(z);
  if (Math.abs(x - BRIDGE_X) <= BRIDGE_SPAN && BRIDGE_Z.some(cz => Math.abs(cz - z) < .99)) return bridgeHeight(x);
  if (onDock(x, z)) return DOCK[1];
  const pavilionDx = x - PAVILION[0], pavilionDz = z - PAVILION[2];
  if (Math.hypot(pavilionDx, pavilionDz) < 1.98) return .29;
  const [wx, wz] = toLocal(x, z, WORKSHOP[0], WORKSHOP[2], WORKSHOP_ROTATION);
  if (Math.abs(wx) < 1.78 && Math.abs(wz) < 1.45) return .28;
  const [sx, sz] = toLocal(x, z, STUDY[0], STUDY[2], STUDY_ROTATION);
  if (Math.abs(sx) < 2.26 && Math.abs(sz) < 1.64) return .28;
  return meadowHeight(x, z);
}

function onDock(x: number, z: number) {
  return Math.abs(x - DOCK[0]) < 1.06 && z > 11.45 && z < 14.67;
}

export const COTTAGES = COTTAGE_ROWS.flatMap((row, tier) => row.map(([x, z], index) => {
  const main = x === HOUSE[0];
  const rotation = main ? -.045 : Math.sin((index + tier * 3) * 2.25) * .20;
  return {
    position: [x, northHeight(x, z), z] as Point,
    rotation, scale: main ? 1.12 : .79 + (Math.sin(index * 2.1 + tier) + 1) * .091,
    cosine: Math.cos(rotation), sine: Math.sin(rotation), main, tier,
  };
}));

export const PEACH_TREES: readonly (readonly [x: number, z: number, scale: number])[] = [
  [-12.8, -11.4, .82],
  [-6.6, -10.8, .76],
  [-3.45, -20.6, .74],
  [-1.05, -21.2, .68],
  [4.95, -9.4, .78],
  [-18.8, -21.2, .80],
  [-19.8, -25.6, .78],
  [22.8, -23.8, .78],
  [-11.8, -34.6, .78],
  [-.8, -34.5, .80],
  [9.2, -34.4, .78],
  [6.05, -5.95, .86],
  [17.3, -5.02, .75],
  [-12.4, 8.9, 1.0],
];

export const MULBERRY_TREES: readonly (readonly [x: number, z: number])[] = [
  [17.1, -15.65], [19.05, -14.35], [22.4, -15.2], [24.5, -15.3],
  [23.8, -11.45], [26.4, -12.1], [27.6, -8.4], [24.85, -6.4], [28.4, -4.6], [30.6, -4.8], [31.1, -8.1],
  [31.2, -1.6], [31.4, 1.8], [24.6, 3.6], [28.6, 2.2], [29.7, 4.1], [16.1, 11.14], [13.8, 13.18],
];

export const PINE_TREES: readonly (readonly [x: number, z: number, scale: number])[] = Array.from({ length: 52 }, (_, i) => {
  const a = Math.PI * .94 + (i / 51) * Math.PI * 1.14;
  const c = Math.cos(a), s = Math.sin(a);
  // The western terraces and northern cottage tiers extend farther into the ridge.
  const x = c * ((c < 0 ? 38 : 33.5) + Math.sin(i * 27) * 2.4);
  const z = -8 + s * ((s < 0 ? 34.5 : 27.3) + Math.sin(i * 29) * 3.5);
  return [x, z, .85 + Math.abs(Math.sin(i * 31)) * 1.26] as const;
});

const yardProps: readonly (readonly [x: number, z: number, r: number])[] = [
  [TREE[0], TREE[2], 1.55],
  [MILL[0], MILL[2], .95],
  [-6.35, -15.35, .82],
  [.81, -14.07, .85],
  [3.74, -11.50, 1.12],
];

export function canWalk(x: number, z: number, ignoreVillager = -1) {
  if (x < -32.5 || x > 31 || z < -35.5 || z > CAVE.end) return false;
  if (z >= CAVE.mouth) return Math.abs(x - passageCenter(z)) < .82;
  if (z >= CAVE.foot && Math.abs(x) < stairWidth(z) - .16) return true;
  if (z > 11.9 && z < CAVE.mouth && Math.abs(x) < 4.2) return false;
  if (z > 16.0) return false;
  if (Math.abs(x - BRIDGE_X) <= BRIDGE_SPAN) {
    const fromBridge = Math.min(Math.abs(BRIDGE_Z[0] - z), Math.abs(BRIDGE_Z[1] - z));
    if (fromBridge < .94) return true;
    if (fromBridge < 1.35 && Math.abs(x - BRIDGE_X) < BRIDGE_SPAN - .10) return false;
  }
  if (onDock(x, z)) return true;
  if (shoreDistance(x, z) < .48) return false;
  if (Math.abs(x - SWING_PIVOT[0]) < .96 && Math.abs(z - SWING_PIVOT[2]) < .98) return false;
  if (yardProps.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) return false;
  if (Math.hypot(x - DOG_SPOT[0], z - DOG_SPOT[1]) < .84) return false;
  if (CHICK_SPOTS.some(([cx, cz, , scale]) => Math.hypot(x - cx, z - cz) < (scale > 1 ? .72 : .58))) return false;
  if (VILLAGER_SPOTS.some(([vx, vz], index) => index !== ignoreVillager && Math.hypot(x - vx, z - vz) < .55)) return false;
  if (PEACH_TREES.some(([tx, tz, scale]) => Math.hypot(x - tx, z - tz) < .62 * scale + .22)) return false;
  if (MULBERRY_TREES.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < .78)) return false;
  if (PINE_TREES.some(([tx, tz, scale]) => Math.hypot(x - tx, z - tz) < .75 * scale + .25)) return false;
  if (PLOTS.some(p => Math.abs(x - p.x) < p.width * .5 + .06 && Math.abs(z - p.z) < p.depth * .5 + .06)) return false;
  if (serviceBuildings.some(([cx, , cz]) => {
    if (cx === PAVILION[0] && cz === PAVILION[2]) {
      const dx = x - cx, dz = z - cz;
      if (Math.hypot(dx, dz) < .78) return true;
      return Array.from({ length: 8 }, (_, i) => (i + .5) * Math.PI * .25)
        .some(angle => Math.hypot(dx - Math.sin(angle) * 1.66, dz - Math.cos(angle) * 1.66) < .25);
    }
    if (cx === WORKSHOP[0] && cz === WORKSHOP[2]) {
      const [lx, lz] = toLocal(x, z, cx, cz, WORKSHOP_ROTATION);
      if (Math.abs(lx) > 2.05 || Math.abs(lz) > 1.75) return false;
      for (const px of [-1.55, 1.55]) for (const pz of [-1.26, 1.26]) {
        if (Math.hypot(lx - px, lz - pz) < .28) return true;
      }
      // Workbench table, crate & rear tool rack stay solid while open wooden floor allows walking right through.
      if (lx > -1.42 && lx < .30 && lz > -.30 && lz < .58) return true;
      if (lx > .62 && lx < 1.50 && lz > .10 && lz < .90) return true;
      if (lx > .20 && lx < 1.44 && lz < -.76) return true;
      return false;
    }
    if (cx === STUDY[0] && cz === STUDY[2]) {
      const [lx, lz] = toLocal(x, z, cx, cz, STUDY_ROTATION);
      if (Math.abs(lx) > 2.55 || Math.abs(lz) > 1.95) return false;
      for (const px of [-2.00, 2.00]) for (const pz of [-1.44, 1.44]) {
        if (Math.hypot(lx - px, lz - pz) < .28) return true;
      }
      // Back bookshelf wall & desk stay solid while open front deck is walkable.
      if (lz < -.74 && Math.abs(lx) < 2.05) return true;
      if (lx > -.26 && lx < 1.52 && lz > -.12 && lz < .80) return true;
      return false;
    }
    return Math.abs(x - cx) < 2.05 && Math.abs(z - cz) < 1.78;
  })) return false;
  if (z > -12.8 || z < -34.2 || x < -19.5 || x > 23.0) return true;
  return !COTTAGES.some(({ position: [cx, , cz], cosine, sine, scale }) => {
    const dx = x - cx, dz = z - cz;
    return Math.abs(cosine * dx - sine * dz) < 2.34 * scale && Math.abs(sine * dx + cosine * dz) < 1.98 * scale;
  });
}

const serviceBuildings = [STUDY, PAVILION, WORKSHOP];
