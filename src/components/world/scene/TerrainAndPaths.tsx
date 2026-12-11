import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { Crags, type Crag } from './GroveCliffs';
import { Facets, seededRandom, type Point } from './entranceGeometry';
import { box, rock, rod, villageMaterial } from './villageGeometry';
import { VillageWater } from './VillageWater';
import {
  BRIDGE_SPAN, BRIDGE_X, BRIDGE_Z, CAVE, HOUSE,
  bridgeHeight, groundHeight, meadowHeight, northHeight, passageCenter, shoreDistance, stairWidth,
} from './villageLayout';

interface TerrainAndPathsProps {
  walkTarget: THREE.Vector3 | null;
  onGroundClick: (point: THREE.Vector3) => void;
}

const greens = ['#93a966', '#8fa660', '#8da658', '#91ad65', '#9bb16e', '#9fb471', '#87a364', '#8caa67'];
const stone = ['#8f9d91', '#9da99c', '#aeb6a8', '#778e84', '#96a9a1', '#a7ada0'];

function landscape() {
  const facets = new Facets();
  const random = seededRandom(257);
  const color = new THREE.Color();
  const side = 146;
  const grid: Point[][] = Array.from({ length: side + 1 }, (_, row) => (
    Array.from({ length: side + 1 }, (_, column) => {
      const rawX = -56 + column * .78;
      const rawZ = -60 + row * .74;
      const x = rawX + (random() - .5) * .29;
      const z = rawZ + (random() - .5) * .26;
      return [x, meadowHeight(x, z), z];
    })
  ));
  for (let z = 0; z < side; z++) {
    for (let x = 0; x < side; x++) {
      const a = grid[z][x], b = grid[z + 1][x], c = grid[z + 1][x + 1], d = grid[z][x + 1];
      const shore = shoreDistance(a[0], a[2]);
      const tint = shore < .45 ? '#a9ab7c' : greens[Math.floor(random() * greens.length)];
      color.set(tint).multiplyScalar(.965 + random() * .07);
      facets.triangle(a, b, c, color);
      facets.triangle(a, c, d, color.multiplyScalar(.97 + random() * .06));
    }
  }
  const heightAt = (x: number, z: number) => {
    const column = Math.floor((x + 56) / .78), row = Math.floor((z + 60) / .74);
    const triangleHeight = (a: Point, b: Point, c: Point) => {
      const dx = x - a[0], dz = z - a[2];
      const abX = b[0] - a[0], abZ = b[2] - a[2], acX = c[0] - a[0], acZ = c[2] - a[2];
      const determinant = abX * acZ - abZ * acX;
      const u = (dx * acZ - dz * acX) / determinant, v = (abX * dz - abZ * dx) / determinant;
      return u >= 0 && v >= 0 && u + v <= 1 ? a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v : undefined;
    };
    for (let j = Math.max(0, row - 1); j <= Math.min(side - 1, row + 1); j++) {
      for (let i = Math.max(0, column - 1); i <= Math.min(side - 1, column + 1); i++) {
        const a = grid[j][i], b = grid[j + 1][i], c = grid[j + 1][i + 1], d = grid[j][i + 1];
        const height = triangleHeight(a, b, c) ?? triangleHeight(a, c, d);
        if (height !== undefined) return height;
      }
    }
    return meadowHeight(x, z);
  };
  return { geometry: facets.geometry(), heightAt };
}

type Trail = { line: [number, number][]; width: number };
const trails: Trail[] = [
  { line: [[0, .9], [.25, 2.9], [.75, 5.4], [.21, 8.6], [0, CAVE.foot]], width: 2.65 },
  { line: [[-2.1, .7], [-2.35, -3.2], [-1.4, -6.6], [-1.15, -10.3], [HOUSE[0], -15.72]], width: 2.25 },
  { line: [[-1.8, 1.7], [-4.35, .0], [-7.5, -1.36], [-10.55, -1.84], [-15.4, -2], [-17.2, -2]], width: 1.95 },
  { line: [[1.45, 1.2], [4.2, .25], [6.44, -1.1], [8.45, -1.2]], width: 1.95 },
  { line: [[1.8, 3.7], [4.25, 4.43], [6.46, 5.97], [8.43, 6.2]], width: 1.85 },
  { line: [[14.75, -1.2], [16.3, -1.13], [18.25, -.8], [21.45, -.5], [24.25, -.75], [26, -1], [28.7, -2.5], [33.4, -5.65]], width: 1.65 },
  { line: [[17.1, -1.02], [18.05, -3.25], [18.4, -5.72], [19, -9], [19.9, -10.3]], width: 1.65 },
  { line: [[14.74, 6.2], [17.2, 6.6], [19.3, 7.6], [20, 8], [21.15, 8.8]], width: 1.75 },
  { line: [[-1.9, 3.3], [-3.9, 5.45], [-5.7, 7.88], [-7.55, 10.45], [-8.5, 11.33], [-9.6, 11.85]], width: 1.85 },
  { line: [[-13.92, -13.8], [-9.3, -14.0], [-4.0, -14.4], [.73, -13.15], [5.95, -13.15], [10.4, -14.38]], width: 1.35 },
  { line: [[-5.6, -15.1], [-5.84, -18.7], [-6.34, -21.65], [-6.69, -25.95], [-6.15, -28.4], [-6.0, -32.11]], width: 1.04 },
  { line: [[-15.9, -20.55], [-9.33, -20.65], [-5.7, -20.9], [1.35, -20.24], [7.2, -20.53], [13.1, -20.95], [18.0, -21.1]], width: 1.14 },
  { line: [[-15.4, -27.25], [-8.92, -26.61], [-6.1, -26.8], [.5, -27.01], [7.6, -26.65], [12.9, -27.29], [18.1, -27.45]], width: 1.12 },
  { line: [[-15.4, -1.9], [-13.75, -.25], [-12.55, 1.08], [-12.2, 1.55]], width: 1.5 },
];

function paths(heightAt: (x: number, z: number) => number) {
  const facets = new Facets();
  const random = seededRandom(508);
  const colors = ['#d0b583', '#d7bf92', '#cdb487', '#d9c397', '#ceb58b', '#d4bc91'];
  const color = () => colors[Math.floor(random() * colors.length)];
  const point = (x: number, z: number): Point => [x, heightAt(x, z) + .048, z];
  const middle = point(.0, 1.2);
  const border: Point[] = Array.from({ length: 24 }, (_, i) => {
    const angle = i / 24 * Math.PI * 2;
    const radius = 3.36 + random() * .35;
    return point(Math.cos(angle) * radius, 1.2 + Math.sin(angle) * radius * .85);
  });
  border.forEach((a, i) => facets.triangle(middle, border[(i + 1) % border.length], a, color()));
  for (const { line, width } of trails) {
    const curve = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const count = Math.ceil(curve.getLength() / .36);
    let last: Point[] | undefined;
    for (let i = 0; i <= count; i++) {
      const at = i / count;
      const pos = curve.getPointAt(at), tangent = curve.getTangentAt(at);
      const half = width * (.46 + random() * .08);
      const row = [-1, -.60, 0, .60, 1].map(side => point(pos.x + tangent.z * half * side, pos.z - tangent.x * half * side));
      if (last) {
        for (let j = 0; j < row.length - 1; j++) facets.quad(last[j + 1], last[j], row[j], row[j + 1], color());
      }
      if (i > 0 && i < count && i % 4 === 0 && random() < .65) {
        const slide = (random() - .5) * width * .54;
        const x = pos.x + tangent.z * slide, z = pos.z - tangent.x * slide;
        rock(facets, [x, heightAt(x, z) + .057, z], [.23 + random() * .14, .058, .17 + random() * .11],
          stone[i % stone.length], [0, random() * 3, 0], true);
      }
      last = row;
    }
  }
  return facets.geometry();
}

function stairs() {
  const treads = new Facets();
  const random = seededRandom(662);
  const depth = (CAVE.mouth - CAVE.foot) / CAVE.steps;
  let lastY = 0;
  for (let level = 0; level < CAVE.steps; level++) {
    const z = CAVE.foot + (level + .5) * depth;
    const end = level === CAVE.steps - 1 ? CAVE.mouth + .14 : z + depth;
    const y = (level + 1) * CAVE.rise / CAVE.steps;
    const halfWidth = stairWidth(z);
    const cuts = level % 2 ? [-1, -.54, -.05, .55, 1] : [-1, -.7, -.27, .26, .68, 1];
    for (let block = 0; block < cuts.length - 1; block++) {
      const left = halfWidth * cuts[block] + .014, right = halfWidth * cuts[block + 1] - .014;
      const front = z + random() * .046;
      const top = y + (random() - .5) * .023;
      const lip = .052;
      const a: Point = [left, top, front + lip], b: Point = [left + .015, top, end + .025];
      const c: Point = [right - .014, top, end + .025], d: Point = [right, top, front + lip];
      treads.quad(a, b, c, d, stone[(level + block + 2) % stone.length]);
      treads.quad([right, top - lip, front], [left, top - lip, front], a, d, '#879b9a');
      treads.quad([right, lastY - .05, front], [left, lastY - .05, front], [left, top - lip, front], [right, top - lip, front], '#728683');
    }
    for (const side of [-1, 1]) {
      const edge = side * halfWidth;
      const nextEdge = side * stairWidth(end);
      const shoulder = side * (halfWidth + 2.15);
      const nextShoulder = side * (stairWidth(end) + 2.25);
      const a: Point = [edge, y - .06, z - depth * .52];
      const b: Point = [nextEdge, y - .04, end + .02];
      const c: Point = [nextShoulder, -.22, end + .04];
      const d: Point = [shoulder, -.22, z - depth * .54];
      if (side < 0) treads.quad(a, d, c, b, level % 2 ? '#7b9267' : '#869a72');
      else treads.quad(a, b, c, d, level % 2 ? '#788e63' : '#859870');
      if (level > 0) rock(treads, [edge + side * .38, y - .18, z + .16], [.48, .38, .60],
        stone[level % stone.length], [.15, random() * 3, -.15 * side]);
      if (level % 2 === 1) rock(treads, [edge + side * 1.12, Math.max(.08, y * .38), z + .24], [.64, .44, .68],
        '#6f8562', [.08, random() * 3, .12 * side]);
    }
    lastY = y;
  }
  return treads.geometry();
}

const tunnelSections = [16.5, 17.07, 18.1, 19.24, 20.55, 21.8, 23.2, 24.6, 26.0, 27.4, 28.7];
function cave() {
  const vault = new Facets();
  const floor = new Facets();
  const random = seededRandom(88);
  const moss = ['#7c6750', '#91785b', '#a08362', '#856e54', '#ab8b65', '#74614c'];
  const mouth = ['#8f856d', '#9e9275', '#87806a', '#7e7d67', '#949171', '#75755f'];
  const exterior = ['#6d7961', '#8a9274', '#69766e', '#89947f', '#788a65', '#6c805d'];
  const makeArch = (z: number, section: number, outside: boolean): Point[] => {
    const center = passageCenter(z);
    const flare = 1 - THREE.MathUtils.smoothstep(z, 16.5, 19);
    const halfWidth = THREE.MathUtils.lerp(.80, 1.42, flare);
    const right = halfWidth + .035 * Math.sin(section * 2.4);
    const left = halfWidth + .035 * Math.cos(section * 1.8);
    const offset = outside ? (section === 0 ? .06 : .13) : 0;
    const marks: [number, number][] = outside
      ? [[-4, -2.8], [-3.5, .7], [-2.8, 2.55], [-1.82, 3.4], [-.4, 3.63], [1.22, 3.48], [2.86, 2.76], [3.62, .8], [4.21, -2.7]]
      : [[-left, -.012], [-left, .98], [-left * .92, 1.95], [-.64, 2.48], [-.10, 2.67], [.57, 2.48], [right * .95, 1.98], [right, .91], [right, -.012]];
    return marks.map(([x, y], i) => [
      center + x, CAVE.rise + y + (i > 0 && i < 8 ? (random() - .5) * .22 : 0), z + offset,
    ]);
  };
  const inner = tunnelSections.map((z, index) => makeArch(z, index, false));
  const outer = tunnelSections.map((z, index) => makeArch(z, index, true));
  for (let i = 0; i < inner.length; i++) {
    const arch = inner[i];
    const edge = outer[i];
    for (let s = 0; s < arch.length - 1; s++) {
      if (i === 0) vault.quad(edge[s], arch[s], arch[s + 1], edge[s + 1], exterior[(s + 1) % exterior.length]);
      if (i === inner.length - 1) vault.quad(arch[s], edge[s], edge[s + 1], arch[s + 1], exterior[s % exterior.length]);
      if (i === inner.length - 1) continue;
      const next = inner[i + 1], shell = outer[i + 1];
      const palette = i < 2 ? mouth : moss;
      vault.triangle(arch[s], arch[s + 1], next[s + 1], palette[(i + s) % palette.length]);
      vault.triangle(arch[s], next[s + 1], next[s], palette[(2 * i + s + 3) % palette.length]);
      vault.quad(edge[s + 1], edge[s], shell[s], shell[s + 1], exterior[(i + s) % exterior.length]);
    }
    if (i === inner.length - 1) {
      const center: Point = [passageCenter(tunnelSections[i]), CAVE.rise + 1.15, tunnelSections[i] + .08];
      for (let s = 0; s < arch.length - 1; s++) {
        vault.triangle(arch[s], arch[s + 1], center, s % 2 ? '#6f5d49' : '#7c684f');
      }
      vault.triangle(arch[8], arch[0], center, '#675643');
      continue;
    }
    const next = inner[i + 1];
    const left: Point = [arch[0][0], CAVE.rise, arch[0][2]];
    const right: Point = [arch[8][0], CAVE.rise, arch[8][2]];
    const nextLeft: Point = [next[0][0], CAVE.rise, next[0][2]];
    const nextRight: Point = [next[8][0], CAVE.rise, next[8][2]];
    const seam: Point = [passageCenter(left[2]) - .3 + random() * .54, CAVE.rise + .015, left[2]];
    const nextSeam: Point = [passageCenter(nextLeft[2]) + .24 - random() * .46, CAVE.rise - .01, nextLeft[2]];
    const color = i < 2 ? '#aaa087' : '#806e59';
    floor.quad(left, nextLeft, nextSeam, seam, color);
    floor.quad(seam, nextSeam, nextRight, right, i < 2 ? '#b4a486' : '#8d7960');
    // Narrow toe rocks leave the center of the passage clear.
    const flare = 1 - THREE.MathUtils.smoothstep(left[2], 16.5, 19);
    const toeWidth = THREE.MathUtils.lerp(.80, 1.42, flare);
    for (const side of [-1, 1]) {
      rock(vault, [passageCenter(left[2]) + side * (toeWidth - .06), CAVE.rise + .05, left[2] + .24],
        [.19, .14, .30], (i < 2 ? mouth : moss)[(i + 2) % moss.length]);
    }
  }
  return { vault: vault.geometry(), floor: floor.geometry() };
}

const ridge: Crag[] = [
  { position: [-4.35, .24, 17.1], size: [1.8, 4.05, 2.7], seed: 172 },
  { position: [4.18, .1, 17.8], size: [2.1, 4.85, 3.1], seed: 213 },
  { position: [-5.6, -.24, 19.18], size: [2.8, 6.4, 3.7], seed: 176 },
  { position: [5.9, -.15, 19.95], size: [3.3, 7.15, 4.1], seed: 214 },
  { position: [-8.95, .1, 22.3], size: [4.35, 8.2, 5.1], seed: 175 },
  { position: [10.35, .15, 21.15], size: [4.7, 8.12, 5.4], seed: 236 },
  { position: [16.25, .3, 22.85], size: [5.2, 9.4, 5.0], seed: 229 },
  { position: [-15.2, .2, 23.0], size: [5.0, 8.25, 5.2], seed: 171 },
  { position: [-21.8, .2, 25.05], size: [6.6, 10.4, 6.1], seed: 167 },
  { position: [23.2, .45, 23.1], size: [5.3, 11.5, 6.2], seed: 164 },
  { position: [-27.3, .32, 25.9], size: [6.7, 12.4, 6.4], seed: 161 },
  { position: [29.7, .51, 24.7], size: [5.5, 12.1, 6.4], seed: 165 },
];

function bridge() {
  const facets = new Facets();
  const random = seededRandom(891);
  const woods = ['#9a6a42', '#b37f4e', '#a97549', '#93633d', '#aa774a'];
  for (const z of BRIDGE_Z) {
    const width = 2.54, count = 26;
    for (let i = 0; i < count; i++) {
      const x = BRIDGE_X - BRIDGE_SPAN + (i + .5) * 2 * BRIDGE_SPAN / count;
      const angle = Math.atan2(bridgeHeight(x + .05) - bridgeHeight(x - .05), .1);
      box(facets, [x, bridgeHeight(x) - .049, z], [2 * BRIDGE_SPAN / count - .012, .098, width + (random() - .5) * .13],
        woods[i % woods.length], [0, 0, angle]);
    }
    for (const sign of [-1, 1]) {
      const edge = z + sign * 1.14;
      for (let i = 0; i < 8; i++) {
        const x = BRIDGE_X - BRIDGE_SPAN + .095 + i * (2 * BRIDGE_SPAN - .19) / 7;
        const height = bridgeHeight(x);
        box(facets, [x, height + .29, edge], [.107, .66, .115], '#785237');
        box(facets, [x, height + .638, edge], [.155, .063, .16], '#bc8b58');
        if (i === 7) continue;
        const next = x + (2 * BRIDGE_SPAN - .19) / 7;
        for (const lift of [-.115, .31, .59]) {
          rod(facets, [x, height + lift, edge], [next, bridgeHeight(next) + lift, edge], lift < 0 ? .091 : .05,
            lift < 0 ? '#76583c' : '#a2724b');
        }
      }
    }
  }
  return facets.geometry();
}

function bankStones() {
  const facets = new Facets();
  const random = seededRandom(248);
  for (let i = 0; i < 295; i++) {
    const x = -18 + random() * 39, z = -19 + random() * 38;
    const bank = shoreDistance(x, z);
    if (bank < -.26 || bank > .55 || (Math.abs(x - BRIDGE_X) < 3.6 && BRIDGE_Z.some(cz => Math.abs(z - cz) < 1.65))
      || (x > -11 && x < -7 && z > 11) || (z > 10.5 && Math.abs(x) < 4.65)) continue;
    const s = .11 + random() * .31;
    rock(facets, [x, meadowHeight(x, z) + .07, z], [s * 1.32, s * .61, s], stone[i % stone.length],
      [random() * .2, random() * 5, 0], true);
  }
  for (let i = 0; i < 86; i++) {
    const x = -16.8 + i % 43 * .84 + random() * .24;
    const z = (i < 43 ? -20.56 : -26.99) + .34 * Math.sin(x * .31) + .35 * Math.cos(x * .16);
    const y = northHeight(x, z);
    if ((Math.abs(x + 6.4) < .95) || y < .27 || shoreDistance(x, z) < .6) continue;
    rock(facets, [x, y - .12, z - .25], [.39 + random() * .22, .25 + random() * .2, .39],
      stone[i % stone.length], [.11, random() * 1.3, .14], true);
  }
  return facets.geometry();
}

const caveStone = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .97 });
const caveEntranceHit = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
const pathMaterial = villageMaterial.clone();
pathMaterial.polygonOffset = true;
pathMaterial.polygonOffsetFactor = -1;

export function TerrainAndPaths({ walkTarget, onGroundClick }: TerrainAndPathsProps) {
  const ripple = useRef<THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>>(null);
  const mesh = useMemo(() => {
    const terrain = landscape();
    return {
      landscape: terrain.geometry, paths: paths(terrain.heightAt), stairs: stairs(), cave: cave(), bridge: bridge(), banks: bankStones(),
    };
  }, []);

  useFrame(({ clock }) => {
    if (!ripple.current) return;
    const cycle = (clock.elapsedTime * 1.65) % 1;
    ripple.current.scale.setScalar(.75 + cycle * .85);
    ripple.current.material.opacity = (1 - cycle) * .64;
  });

  const walk = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 8) return;
    event.stopPropagation();
    onGroundClick(event.point.clone());
  };

  return (
    <group name="Village terrain">
      <mesh geometry={mesh.landscape} material={villageMaterial} receiveShadow onClick={walk} />
      <mesh geometry={mesh.paths} material={pathMaterial} receiveShadow onClick={walk} />
      <mesh geometry={mesh.banks} material={villageMaterial} castShadow receiveShadow />
      <VillageWater />
      <mesh geometry={mesh.bridge} material={villageMaterial} castShadow receiveShadow onClick={walk} />
      <Crags rocks={ridge} />
      <mesh geometry={mesh.stairs} material={caveStone} castShadow receiveShadow onClick={walk} />
      <mesh geometry={mesh.cave.vault} material={caveStone} castShadow receiveShadow />
      <mesh geometry={mesh.cave.floor} material={caveStone} receiveShadow onClick={walk} />
      <mesh position={[0, CAVE.rise + 1.02, CAVE.mouth + .04]} material={caveEntranceHit}
        onClick={(event) => {
          if (event.delta > 8) return;
          event.stopPropagation();
          onGroundClick(new THREE.Vector3(0, CAVE.rise, CAVE.exit + .35));
        }}>
        <planeGeometry args={[1.82, 2.03]} />
      </mesh>
      <pointLight position={[.15, 4.73, 16.88]} color="#ffd8a1" intensity={2.2} distance={5.1} decay={2} />
      {walkTarget && (
        <mesh ref={ripple} position={[walkTarget.x, groundHeight(walkTarget.x, walkTarget.z) + .068, walkTarget.z]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[.35, .42, 24]} />
          <meshBasicMaterial color="#f8e8c5" transparent depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
