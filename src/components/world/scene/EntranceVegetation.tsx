import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bankHeight, CORRIDOR_END_Z, CORRIDOR_START_Z, riverCenter, riverEdge, trailCenter } from './entranceLayout';
import { branch, Facets, instanceGeometry, petalGeometry, seededRandom, type Point } from './entranceGeometry';

const BLOSSOM_COLORS = ['#f89cb2', '#fcb6c7', '#fed1dc', '#eb829c'];
const twigMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .93 });
const blossomMaterial = new THREE.MeshStandardMaterial({ roughness: .85, flatShading: true, emissive: '#ee89a2', emissiveIntensity: .075 });
const petalMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .82, emissive: '#f290a8', emissiveIntensity: .085 });
const fallingPetalGeometry = petalGeometry();

function flowerGeometry() {
  const mesh = new Facets();
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5;
    const point = (x: number, y: number, z: number): Point =>
      [Math.cos(angle) * x + Math.sin(angle) * z, y, Math.cos(angle) * z - Math.sin(angle) * x];
    const a = point(0, 0, 0), b = point(-.21, .041, .30), c = point(0, .085, .59), d = point(.22, .048, .33);
    mesh.triangle(a, b, c, '#ffb7c7');
    mesh.triangle(c, d, a, '#ffd5df');
  }
  return mesh.geometry();
}

const flower = flowerGeometry();
const tuft = mergeGeometries([
  new THREE.IcosahedronGeometry(1, 1).scale(.85, .75, .82),
  new THREE.IcosahedronGeometry(1, 0).scale(.56, .48, .58).translate(-.36, .16, -.14),
  new THREE.IcosahedronGeometry(1, 0).scale(.53, .53, .59).translate(.37, .20, .19),
]);
const tuftPositions = tuft.attributes.position;
for (let i = 0; i < tuftPositions.count; i++) {
  const x = tuftPositions.getX(i);
  const y = tuftPositions.getY(i);
  const z = tuftPositions.getZ(i);
  const radius = 1 + Math.sin(x * 10 + z * 8) * Math.sin(y * 9 - z * 5) * .14;
  tuftPositions.setXYZ(i, x * radius, y * radius, z * radius);
}
tuft.computeVertexNormals();

export function PeachTree({ position, scale = 1, rotation = 0, seed, interactive = false }: {
  position: Point; scale?: number; rotation?: number; seed: number; interactive?: boolean;
}) {
  const sway = useRef<THREE.Group>(null);
  const falling = useRef<(THREE.Mesh | null)[]>([]);
  const rustle = useRef({ start: -10, count: 0 });
  const { trunk, blossoms, flowers } = useMemo(() => {
    const random = seededRandom(seed);
    const roots: Point[] = [[0, -.14, 0], [-.16, .57, .035], [-.09, 1.15, .065], [.18, 1.68, -.025], [.3, 2.15, -.15]];
    const limbs = roots.slice(1).map((p, i) => branch(roots[i], p, .25 - i * .04, .21 - i * .04, i));
    const canopy: Parameters<typeof instanceGeometry>[2] = [];
    const petals: Parameters<typeof instanceGeometry>[2] = [];
    const forks = [
      { start: roots[1], bend: [-.67, 1.45, .08], end: [-1.3, 2.31, .16] },
      { start: roots[2], bend: [-.34, 1.71, -.60], end: [-.62, 2.63, -1.03] },
      { start: roots[3], bend: [.38, 2.37, -.16], end: [.17, 3.02, -.35] },
      { start: roots[2], bend: [.61, 1.87, .36], end: [1.37, 2.55, .20] },
      { start: roots[3], bend: [.7, 2.21, -.49], end: [1.17, 2.78, -.93] },
    ] as { start: Point; bend: Point; end: Point }[];
    for (const [i, fork] of forks.entries()) {
      const [x, y, z] = fork.end;
      const crown: Point = [x + (random() - .5) * .19, y + .27, z];
      limbs.push(branch(fork.start, fork.bend, .15 - (i % 2) * .025, .10, i + 1));
      limbs.push(branch(fork.bend, fork.end, .105, .042, i + 1), branch(fork.end, crown, .052, .024, i + 2));
      for (let j = 0; j < 3; j++) {
        const turn = i * 1.6 + j * 2.15;
        const mid: Point = [x + Math.cos(turn) * .27, y + .10, z + Math.sin(turn) * .30];
        const tip: Point = [x + Math.cos(turn) * .52, y + .31, z + Math.sin(turn) * .58];
        limbs.push(branch(fork.end, mid, .046, .028, i + j), branch(mid, tip, .028, .008, i + j));
      }
      for (let j = 0; j < 8; j++) {
        const turn = j * 2.4 + i;
        const reach = j === 0 ? 0 : .25 + random() * .46;
        const px = crown[0] + Math.cos(turn) * reach;
        const pz = crown[2] + Math.sin(turn) * reach;
        const py = crown[1] + (random() - .53) * .57;
        const r = .22 + random() * .17;
        const color = BLOSSOM_COLORS[Math.floor(random() * 4)];
        canopy.push({ position: [px, py, pz], scale: [r * 1.35, r * .76, r * 1.16], rotation: [random(), turn, random() * .6], color });
        for (let f = 0; f < 8; f++) {
          const a = f * 2.4 + random() * .8;
          const elevation = -.25 + random() * 1.6;
          const azimuth = [Math.cos(a) * Math.cos(elevation), Math.sin(elevation), Math.sin(a) * Math.cos(elevation)];
          const size = .22 + random() * .18;
          petals.push({
            position: [px + azimuth[0] * r * 1.35, py + azimuth[1] * r * .83, pz + azimuth[2] * r * 1.21],
            scale: [size, size, size], rotation: [Math.cos(a) * (1.45 - elevation), a, Math.sin(a) * (1.45 - elevation)],
            color: BLOSSOM_COLORS[Math.floor(random() * 4)],
          });
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      const turn = i * Math.PI / 2 + random() * .4;
      limbs.push(branch([0, .16, 0], [Math.cos(turn) * .43, -.05, Math.sin(turn) * .38], .11, .022, i));
    }
    const trunk = mergeGeometries(limbs);
    limbs.forEach(limb => limb.dispose());
    return {
      trunk,
      blossoms: instanceGeometry(tuft, blossomMaterial, canopy),
      flowers: instanceGeometry(flower, petalMaterial, petals),
    };
  }, [seed]);

  useFrame(() => {
    const elapsed = performance.now() / 1000 - rustle.current.start;
    if (sway.current) sway.current.rotation.z = elapsed >= 0 && elapsed < .8
      ? Math.sin(elapsed * 18) * .055 * (1 - elapsed / .8) : 0;
    falling.current.forEach((petal, index) => {
      if (!petal) return;
      const active = index < rustle.current.count && elapsed >= 0 && elapsed < 2.4;
      petal.visible = active;
      if (!active) return;
      const phase = elapsed + index * .17;
      petal.position.set(Math.sin(index * 2.31) * .75 + Math.sin(phase * 3.2) * .22,
        2.8 - elapsed * (1.02 + index * .045), Math.cos(index * 1.77) * .68 + Math.sin(phase * 2.1) * .18);
      petal.rotation.set(phase * 2.4, phase * (1.8 + index * .08), phase * 1.3);
      (petal.material as THREE.MeshBasicMaterial).opacity = 1 - THREE.MathUtils.smoothstep(elapsed, 1.65, 2.4);
    });
  });

  const rustleTree = (event: import('@react-three/fiber').ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    event.stopPropagation();
    if (event.delta > 8) return;
    rustle.current.start = performance.now() / 1000;
    rustle.current.count = 3 + Math.floor(Math.random() * 4);
  };

  return (
    <group position={position} scale={scale} rotation-y={rotation} onClick={rustleTree}>
      <group ref={sway}>
        <mesh geometry={trunk} material={twigMaterial} castShadow receiveShadow />
        <primitive object={blossoms} receiveShadow />
        <primitive object={flowers} />
      </group>
      {interactive && Array.from({ length: 6 }, (_, index) => (
        <mesh key={index} ref={node => { falling.current[index] = node; }} visible={false} geometry={fallingPetalGeometry} scale={.16}>
          <meshBasicMaterial color={BLOSSOM_COLORS[index % BLOSSOM_COLORS.length]} side={THREE.DoubleSide} transparent depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

const pineWood = new THREE.MeshStandardMaterial({ color: '#465046', flatShading: true });
const pineLeaves = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .94 });
const foliage = new Facets();
for (let tier = 0; tier < 5; tier++) {
  const height = .44 + tier * .34;
  const width = .65 - tier * .098;
  const palette = ['#284d42', '#356353', '#477764', '#2e574b', '#507d61'];
  for (let i = 0; i < 9; i++) {
    const a = i * Math.PI * 2 / 9 + tier * .27;
    const b = a + Math.PI * 2 / 9;
    const tip: Point = [Math.sin(tier) * .07, height + .72, .06 * Math.cos(tier)];
    const radius = width * (i % 2 === 0 ? 1 : .77);
    const nextRadius = width * (i % 2 === 0 ? .77 : 1);
    const lobe: Point = [Math.cos(a) * radius, height + (i % 2) * .10, Math.sin(a) * radius];
    const next: Point = [Math.cos(b) * nextRadius, height + ((i + 1) % 2) * .10, Math.sin(b) * nextRadius];
    foliage.triangle(lobe, tip, next, palette[(i + tier) % 5]);
    foliage.triangle(next, [0, height - .08, 0], lobe, '#244c41');
  }
}
const pineCanopy = foliage.geometry();
const pineTrunk = new THREE.CylinderGeometry(.04, .105, 1.6, 6).translate(0, .8, 0);

export function RidgePines({ trees }: { trees: { position: Point; scale: number }[] }) {
  const [wood, leaves] = useMemo(() => {
    const instances = trees.map(({ position, scale }, i) => ({
      position, scale: [scale, scale, scale] as Point, rotation: [0, i * 1.93, 0] as Point,
    }));
    return [instanceGeometry(pineTrunk, pineWood, instances), instanceGeometry(pineCanopy, pineLeaves, instances)];
  }, [trees]);
  return <group><primitive object={wood} /><primitive object={leaves} castShadow receiveShadow /></group>;
}

export function GroundCover() {
  const { grass, petals, stones, moss } = useMemo(() => {
    const random = seededRandom(3721);
    const grasses: Parameters<typeof instanceGeometry>[2] = [];
    const fallen: Parameters<typeof instanceGeometry>[2] = [];
    const rocks: Parameters<typeof instanceGeometry>[2] = [];
    const mosses: Parameters<typeof instanceGeometry>[2] = [];
    const blade = new Facets();
    for (let i = 0; i < 5; i++) {
      const turn = i * 2.399;
      const x = Math.cos(turn), z = Math.sin(turn);
      const foot: Point = [x * .08, 0, z * .08];
      const mid: Point = [x * .19, .22 + i * .06, z * .19];
      const tip: Point = [x * .43, .48 + i * .08, z * .43];
      const sideA: Point = [mid[0] + z * .09, mid[1], mid[2] - x * .09];
      const sideB: Point = [mid[0] - z * .10, mid[1] * .88, mid[2] + x * .10];
      blade.triangle(foot, sideA, mid, '#a5bc67');
      blade.triangle(mid, sideA, tip, '#c0c67b');
      blade.triangle(foot, mid, sideB, '#77964b');
      blade.triangle(mid, tip, sideB, '#8aaa50');
    }
    for (let i = 0; i < 4400; i++) {
      const z = 23 + random() * 71;
      const side = i % 2 === 0 ? -1 : 1;
      const x = riverEdge(z, side) + side * (.35 + Math.pow(random(), 1.7) * 11);
      if (side === 1 && z < 46 && Math.abs(x - trailCenter(z)) < (z < 31 ? 1.48 : .88)) continue;
      const y = bankHeight(x, z, side);
      const bunch = .13 + random() * .42;
      grasses.push({ position: [x, y - .045, z], scale: [bunch * 1.48, bunch, bunch * 1.48], rotation: [0, random() * 6.28, 0] });
      if (z < CORRIDOR_END_Z && i % 3 === 0) {
        const size = .105 + random() * .15;
        fallen.push({ position: [x, y + .035, z], scale: [size, size * .55, size], rotation: [0, random() * 6.28, 0], color: BLOSSOM_COLORS[i % 4] });
      }
    }
    for (let i = 0; i < 2300; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = THREE.MathUtils.lerp(CORRIDOR_END_Z, CORRIDOR_START_Z, random());
      const x = riverEdge(z, side) + side * (.25 + Math.pow(random(), 1.4) * 7.4);
      const y = bankHeight(x, z, side);
      const size = .068 + random() * .146;
      fallen.push({ position: [x, y + .060, z], scale: [size, size, size],
        rotation: [0, random() * 6.28, 0], color: BLOSSOM_COLORS[i % 4] });
    }
    for (let i = 0; i < 410; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 24 + random() * 69;
      const x = riverEdge(z, side) + side * (random() * .56 - .18);
      const r = .09 + Math.pow(random(), 1.8) * .31;
      rocks.push({ position: [x, bankHeight(x, z, side), z], scale: [r * 1.5, r * .6, r], rotation: [random() * .3, random() * 6.28, 0],
        color: ['#7b8f80', '#9caa85', '#536d68', '#a2ad99'][i % 4] });
    }
    for (let i = 0; i < 980; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 26.5 + random() * 66.5;
      const offset = .55 + random() ** 1.4 * 2.6;
      const x = riverEdge(z, side) + side * offset;
      if (side === 1 && z < 33 && Math.abs(x - trailCenter(z)) < 1.29) continue;
      const w = .12 + random() ** 1.7 * .53;
      mosses.push({
        position: [x, bankHeight(x, z, side) + .013, z], scale: [w, .044 + random() * .091, w * .72],
        rotation: [0, random() * Math.PI * 2, side * .17 * (1 - Math.min(1, offset / 1.35))],
        color: ['#4d7043', '#6e8d52', '#708e52', '#597d45', '#7b9254'][i % 5],
      });
    }
    const coverMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
    return {
      grass: instanceGeometry(blade.geometry(), coverMaterial, grasses),
      petals: instanceGeometry(petalGeometry(), petalMaterial, fallen),
      stones: instanceGeometry(new THREE.IcosahedronGeometry(1, 0), blossomMaterial, rocks),
      moss: instanceGeometry(new THREE.IcosahedronGeometry(1, 0), blossomMaterial, mosses),
    };
  }, []);
  return <group>
    <primitive object={grass} receiveShadow />
    <primitive object={petals} />
    <primitive object={stones} receiveShadow />
    <primitive object={moss} receiveShadow />
  </group>;
}

type Instances = Parameters<typeof instanceGeometry>[2];
const CORRIDOR_BLOSSOMS = ['#f28ca4', '#faa8bc', '#fdcbd6', '#f79cb2', '#fcc0ce', '#e67d97'];

function buildCorridorSection(section: number) {
  const random = seededRandom(9809 + section * 6253);
  const limbs: THREE.BufferGeometry[] = [];
  const crowns: Instances = [];
  const flowers: Instances = [];
  for (const side of [-1, 1] as const) {
    for (let index = section * 4; index < Math.min(9, section * 4 + 4); index++) {
      for (let row = 0; row < 2; row++) {
        const z = CORRIDOR_END_Z + .65 + index * 1.96 + side * .28 + row * .62 + (random() - .5) * .7;
        const entryFade = 1 - THREE.MathUtils.smoothstep(z, CORRIDOR_START_Z - 3.5, CORRIDOR_START_Z + .5) * .28;
        const x = riverEdge(z, side) + side * ((row ? 3.55 : .82 + (1 - entryFade) * 1.15) + random() * .65);
        const y = bankHeight(x, z, side);
        const h = (2.77 + random() * 1.35 + (row ? .55 : .12)) * entryFade;
        const s = (.80 + random() * .38) * entryFade;
        const lean = -.78 + random() * 1.34;
        const forkZ = z + (random() - .5) * .95;
        const root: Point = [x, y - .20, z];
        const knee: Point = [x - side * .18, y + h * .27, z - .13];
        const fork: Point = [x - side * (.24 + lean * .36), y + h * .55, forkZ];
        const upper: Point = [x - side * (.45 + lean * .53), y + h * .80, forkZ + .17];
        limbs.push(branch(root, knee, .23 * s, .18 * s, 0),
          branch(knee, fork, .19 * s, .138 * s, 0), branch(fork, upper, .148 * s, .076 * s, 1));
        for (let tip = 0; tip < 4; tip++) {
          const reach = [2.55 + random() * .65, 1.45, -.90, .30][tip] * s * (row ? .78 : 1);
          const end: Point = [x - side * reach, y + h + [0, .49, -.23, .86][tip], forkZ + [-.50, 1.18, -.77, .1][tip] * s];
          const elbow: Point = [
            THREE.MathUtils.lerp(fork[0], end[0], .56),
            THREE.MathUtils.lerp(fork[1], end[1], .74),
            THREE.MathUtils.lerp(fork[2], end[2], .41) + (tip % 2 ? .19 : -.24),
          ];
          const origin = tip === 3 ? upper : fork;
          limbs.push(branch(origin, elbow, (.12 - tip * .013) * s, .075 * s, 0),
            branch(elbow, end, .08 * s, .031 * s, 1));
          for (let twig = 0; twig < 3; twig++) {
            const spin = twig * 2.39 + tip * 1.7 + index;
            const reach = .68 + random() * .40;
            const sprig: Point = [end[0] + Math.cos(spin) * reach, end[1] + (twig === 0 ? .29 : -.17) * s, end[2] + Math.sin(spin) * reach];
            limbs.push(branch(twig === 0 ? elbow : end, sprig, .032 * s, .011, 1));
            for (let puff = 0; puff < 2; puff++) {
              const a = spin + puff * 2.17;
              const cx = sprig[0] + Math.cos(a) * .31 * s;
              const cy = sprig[1] + (random() - .5) * .58;
              const cz = sprig[2] + Math.sin(a) * .38 * s;
              const r = (.47 + random() * .19) * s;
              crowns.push({ position: [cx, cy, cz], scale: [r * 1.31, r * .79, r * 1.20],
                rotation: [.11, a, .32], color: CORRIDOR_BLOSSOMS[Math.floor(random() * CORRIDOR_BLOSSOMS.length)] });
              for (let detail = 0; detail < 7; detail++) {
                const a = detail * 2.399 + spin;
                const v = -.82 + detail * .271 + (random() - .5) * .19;
                const sphere = Math.sqrt(1 - v * v);
                const fl = .195 + random() * .225;
                flowers.push({
                  position: [cx + Math.cos(a) * sphere * r * 1.11, cy + v * r * .88, cz + Math.sin(a) * sphere * r * 1.09],
                  scale: [fl, fl, fl], rotation: [Math.cos(a) * (1.5 - v), a, Math.sin(a) * (1.5 - v)],
                  color: CORRIDOR_BLOSSOMS[Math.floor(random() * CORRIDOR_BLOSSOMS.length)],
                });
              }
            }
          }
        }
      }
    }
  }
  const trunk = mergeGeometries(limbs);
  limbs.forEach(limb => limb.dispose());
  return { trunk, crowns: instanceGeometry(tuft, blossomMaterial, crowns), flowers: instanceGeometry(flower, petalMaterial, flowers) };
}

export function PeachCorridor() {
  const sections = useMemo(() => [0, 1, 2].map(buildCorridorSection), []);
  return <group>{sections.map(({ trunk, crowns, flowers }, index) => (
    <group key={index}>
      <mesh geometry={trunk} material={twigMaterial} castShadow receiveShadow />
      <primitive object={crowns} receiveShadow />
      <primitive object={flowers} />
    </group>
  ))}</group>;
}

export function SouthernVegetation() {
  const { pine, wood, leaves, reeds, cattails } = useMemo(() => {
    const random = seededRandom(33617);
    const pine: { position: Point; scale: number }[] = [];
    const foliage: Instances = [];
    const reedStems: Instances = [];
    const heads: Instances = [];
    const limbs: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < 65; i++) {
        const z = 65.5 + Math.pow(random(), .82) * 28.5;
        const transitionPull = (1 - THREE.MathUtils.smoothstep(z, 65.5, 72.5)) * 3.8;
        const setback = (i < 18 ? 1.85 + random() * 3.4 : 4.4 + Math.pow(random(), 1.5) * 24) + transitionPull;
        const x = riverEdge(z, side) + side * setback;
        const y = bankHeight(x, z, side);
        const size = 1 + random() * (i < 18 ? 1.56 : 1.22);
        if (i % 4 !== 0) {
          pine.push({ position: [x, y - .09, z], scale: size });
          continue;
        }
        const root: Point = [x, y - .08, z];
        const bend: Point = [x - side * size * .22, y + size * .54, z + .23];
        limbs.push(branch(root, bend, .17 * size, .135 * size, 0));
        for (let j = 0; j < 4; j++) {
          const angle = j * 2.4 + i * .89;
          const end: Point = [bend[0] + Math.cos(angle) * size * .67, y + size * (1.15 + j * .15), z + Math.sin(angle) * size * .60];
          limbs.push(branch(bend, end, .097 * size, .034 * size, 1));
          const colors = ['#467658', '#679b62', '#567f50', '#315f52', '#779957'];
          foliage.push({ position: end, scale: [size * .62, size * .44, size * .54],
            rotation: [.12, random() * 6.28, .27], color: colors[(i + j * 2) % colors.length] });
        }
      }
      for (let i = 0; i < 150; i++) {
        const z = 64.5 + random() * 29;
        const x = riverEdge(z, side) + side * (random() * .37 - .17);
        const y = bankHeight(x, z, side);
        const h = .38 + random() * .92;
        const bend = (random() - .5) * .31;
        const lean = (random() - .5) * .25;
        reedStems.push({ position: [x, y + .018, z], scale: [.34 + random() * .42, h, .65], rotation: [bend, random() * 6.28, lean],
          color: ['#466940', '#6e8649', '#577950', '#7f8b4f'][i % 4] });
        if (i % 3 === 0) heads.push({ position: [x + .012, y + h * .82, z], scale: [1, h, 1], rotation: [0, 0, lean * .55] });
      }
    }
    const leaf = new Facets();
    leaf.triangle([0, 0, 0], [.17, .48, 0], [.05, 1, .036], '#759946');
    leaf.triangle([0, 0, 0], [.05, 1, .036], [-.032, .47, .067], '#a7ad57');
    leaf.triangle([0, .1, 0], [-.21, .50, -.21], [-.35, .70, -.29], '#8d9c4b');
    leaf.triangle([0, .1, 0], [-.35, .70, -.29], [-.15, .47, -.17], '#648044');
    const cattail = mergeGeometries([
      new THREE.CylinderGeometry(.012, .021, .86, 5).translate(0, -.34, 0),
      new THREE.CapsuleGeometry(.036, .124, 2, 7).translate(0, .09, 0),
    ]);
    const timber = mergeGeometries(limbs);
    limbs.forEach(limb => limb.dispose());
    return { pine, wood: timber,
      leaves: instanceGeometry(new THREE.IcosahedronGeometry(1, 1), blossomMaterial, foliage),
      reeds: instanceGeometry(leaf.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }), reedStems),
      cattails: instanceGeometry(cattail, new THREE.MeshStandardMaterial({ color: '#777248', roughness: .92 }), heads),
    };
  }, []);
  return (
    <group>
      <RidgePines trees={pine} />
      <mesh geometry={wood} material={twigMaterial} castShadow />
      <primitive object={leaves} castShadow receiveShadow />
      <primitive object={reeds} />
      <primitive object={cattails} />
    </group>
  );
}

export function GrovePetalRain({ calm }: { calm: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(petalGeometry, []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(() => {
    const random = seededRandom(1403);
    if (calm) {
      return Array.from({ length: 18 }, (_, i) => {
        const z = 25.5 + random() * 14.5;
        const side = i % 2 === 0 ? -1 : 1;
        const x = riverCenter(z) + side * (2.6 + random() * 8.2);
        return { z, x, y: random(), phase: random() * Math.PI * 2, size: .048 + random() * .045, speed: .038 + (i % 4) * .007, span: 6.2 };
      });
    }
    return Array.from({ length: 380 }, (_, i) => {
      const corridor = i < 310;
      const z = corridor ? 44.2 + random() * 21.5 : 26 + random() * 18;
      return {
        z,
        x: riverCenter(z) + (random() - .5) * (corridor ? 11.5 : 20),
        y: random(),
        phase: random() * Math.PI * 2,
        size: .052 + random() ** 2 * .105,
        speed: .064 + (i % 4) * .011,
        span: corridor ? 6.6 : 7.2,
      };
    });
  }, [calm]);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = clock.elapsedTime;
    seeds.forEach(({ x, y, z, phase, size, speed, span }, i) => {
      const progress = (1 + y - (t * speed) % 1) % 1;
      const height = progress * span;
      dummy.position.set(x + Math.sin(t * .68 + phase) * (calm ? .45 : .70), height + .12, z + (calm ? .38 : .64) * Math.cos(t * .54 + phase));
      dummy.rotation.set(.78 * Math.sin(t * 1.25 + phase), phase + t * .82, Math.cos(t * .75 + phase));
      dummy.scale.setScalar(size * THREE.MathUtils.smoothstep(progress, 0, .10) * (1 - THREE.MathUtils.smoothstep(progress, .90, 1)));
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh key={calm ? 'calm' : 'corridor'} ref={mesh} args={[geometry, petalMaterial, seeds.length]} frustumCulled={false} raycast={() => null} />;
}
