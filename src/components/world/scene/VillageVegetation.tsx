import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PeachTree, RidgePines } from './EntranceVegetation';
import { branch, Facets, instanceGeometry, seededRandom, type Point } from './entranceGeometry';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rock, rod, villageMaterial } from './villageGeometry';
import { MULBERRY_TREES, PEACH_TREES, PINE_TREES, meadowHeight, shoreDistance } from './villageLayout';

const green = ['#668747', '#7c994b', '#8eab58', '#779b51', '#9aac62', '#6f914d', '#5f844e'];
const leafMaterial = villageMaterial.clone();
leafMaterial.side = THREE.DoubleSide;

function bambooGeometry() {
  const facets = new Facets();
  const random = seededRandom(82);
  const tip: Point = [.45, 4.5, .23];
  const point = (at: number): Point => [tip[0] * at ** 1.65, tip[1] * at, tip[2] * at ** 1.6];
  for (let n = 0; n < 11; n++) {
    const next = (n + 1) / 11;
    const a = point(n / 11), b = point(next);
    const width = .06 - n * .0044;
    rod(facets, a, b, width, ['#668648', '#759350', '#839c50', '#98a960'][n % 4], width * .91, 5);
    rod(facets, [b[0] - .004, b[1] - .026, b[2] - .002], b, width * 1.19, '#a7b468', width * 1.15, 5);
    if (n < 3 || n % 3 === 1) continue;
    for (let side = 0; side < 2; side++) {
      const angle = n * 2.2 + side * 2.68;
      const u = Math.sin(angle), v = Math.cos(angle);
      const reach = .39 + random() * .38;
      const branch: Point = [b[0] + u * reach, b[1] + .22, b[2] + v * reach];
      rod(facets, b, branch, .014, '#6c8d4b', .005, 4);
      for (let leaf = 0; leaf < 5; leaf++) {
        const at = (leaf + 2) / 6, swing = leaf % 2 ? 1 : -1;
        const x = b[0] + u * reach * at, y = b[1] + .20 * at, z = b[2] + v * reach * at;
        const a: Point = [x, y, z];
        const middle: Point = [x + u * .16 + v * swing * .16, y + .072, z + v * .16 - u * swing * .16];
        const end: Point = [x + u * .32 + v * swing * .29, y - .115, z + v * .32 - u * swing * .29];
        const edge: Point = [middle[0] + v * .082, middle[1] - .019, middle[2] - u * .082];
        facets.triangle(a, middle, edge, green[(leaf + n) % green.length]);
        facets.triangle(middle, end, edge, green[(leaf + n + 2) % green.length]);
        facets.triangle(a, [middle[0] - v * .044, middle[1] - .027, middle[2] + u * .044], middle, green[(leaf + 2) % green.length]);
        facets.triangle(middle, [middle[0] - v * .044, middle[1] - .027, middle[2] + u * .044], end, green[n % green.length]);
      }
    }
  }
  return facets.geometry();
}

function mulberryGeometry() {
  const facets = new Facets();
  const random = seededRandom(461);
  rod(facets, [0, -.06, 0], [.22, 1.37, .08], .21, '#735c45', .154, 7);
  rod(facets, [.22, 1.25, .08], [.13, 2.5, -.09], .155, '#806348', .084, 7);
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.407, size = .8 + random() * .53;
    const x = Math.cos(angle) * size, z = Math.sin(angle) * size;
    const y = 2.19 + random() * .72;
    rod(facets, [.19, 1.38 + i * .113, .05], [x, y, z], .102, '#866b4c', .043);
    for (let j = 0; j < 3; j++) {
      const r = .52 + random() * .46;
      rock(facets, [x * (j === 0 ? 1.09 : .72), y + .2 + j * .32, z * (j === 0 ? 1.09 : .72)],
        [r, r * .81, r * .96], green[(i + j) % green.length], [random(), random() * 4, random() * .5], j !== 2);
    }
  }
  return facets.geometry();
}

export function ancientTree() {
  const leaves = new Facets();
  const boughs: THREE.BufferGeometry[] = [];
  const random = seededRandom(31);
  const wood = (a: Point, b: Point, base: number, tip: number, color = 0) => boughs.push(branch(a, b, base, tip, color));
  wood([-.14, -.13, .12], [.09, 1.38, .16], .76, .57);
  wood([.09, 1.05, .16], [.03, 2.78, -.19], .58, .42, 1);
  wood([.03, 2.58, -.19], [.38, 4.21, -.13], .43, .21, 1);
  wood([.08, 2.35, -.08], [-1.19, 3.19, .20], .34, .225, 2);
  wood([-1.19, 3.19, .20], [-2.69, 3.46, .34], .225, .126, 2);
  wood([-2.69, 3.46, .34], [-3.27, 4.07, .32], .126, .048, 3);
  wood([.08, 2.73, -.26], [1.52, 3.55, -.48], .30, .135, 1);
  wood([1.52, 3.55, -.48], [2.47, 4.41, -.79], .135, .052, 2);
  for (let i = 0; i < 7; i++) {
    const angle = i / 7 * Math.PI * 2, length = 1.02 + random() * .55;
    wood([-.12, .4, .07], [Math.cos(angle) * length, .04, Math.sin(angle) * length], .24, .061, i % 4);
  }
  for (let i = 0; i < 11; i++) {
    const angle = i * 2.399, spread = 1 + random() * 2;
    const x = Math.cos(angle) * spread, z = Math.sin(angle) * spread * .70;
    const y = 3.86 + random() * 1.65;
    const r = .79 + random() * .68;
    wood([.13, 3.0 + random() * .88, -.13], [x * .83, y, z], .109, .038, i % 4);
    rock(leaves, [x, y + .55, z], [r * 1.25, r * .92, r], green[i % green.length], [random(), i, random() * .5], true);
    rock(leaves, [x * .7, y + 1.05, z * .65], [r * .87, r * .72, r * .84], green[(i + 2) % green.length], [random(), i, 0]);
  }
  rock(leaves, [.15, 5.45, -.18], [1.70, 1.36, 1.50], '#759650', [.15, 1.71, 0], true);
  const woodMesh = mergeGeometries(boughs)!;
  boughs.forEach(geometry => geometry.dispose());
  return { wood: woodMesh, leaves: leaves.geometry() };
}

const peaches = PEACH_TREES;

function foliage() {
  const random = seededRandom(396);
  const bamboo = [];
  for (const [cx, cz, density] of [[24.5, 7.7, 40], [18.6, 12.42, 27], [24.4, 13.0, 37], [27.3, 4.4, 28], [29.6, 9.2, 21]]) {
    for (let i = 0; i < density; i++) {
      const angle = i * 2.399 + random() * .25, distance = .19 + Math.sqrt(i / density) * 2.26;
      const x = cx + Math.cos(angle) * distance, z = cz + Math.sin(angle) * distance * .88;
      if (Math.hypot(x - 20, z - 8) < 1.45 || Math.hypot(x - 22.0, z - 10.15) < 2.25 || Math.hypot(x - 24.5, z - 11) < .59) continue;
      const size = .52 + random() * .51;
      bamboo.push({ position: [x, meadowHeight(x, z), z] as Point,
        scale: [size, size * (.79 + random() * .55), size] as Point,
        rotation: [.13 * (random() - .5), random() * 6.28, .14 * (random() - .5)] as Point,
        color: new THREE.Color('#ffffec').multiplyScalar(.78 + random() * .25),
      });
    }
  }
  const mulberry = instanceGeometry(mulberryGeometry(), villageMaterial, MULBERRY_TREES.map(([x, z]) => {
    const size = .68 + random() * .37;
    return { position: [x, meadowHeight(x, z), z], scale: [size, size, size], rotation: [0, random() * 6.28, 0],
      color: new THREE.Color('#fcffef').multiplyScalar(.84 + random() * .19) };
  }));

  const meadow = new Facets();
  const grass = new Facets();
  for (let i = 0; i < 10; i++) {
    const angle = i * 2.399, r = .12 + random() * .21, h = .14 + random() * .22;
    const x = Math.cos(angle) * r, z = Math.sin(angle) * r;
    grass.triangle([x * .37-.034, 0, z * .37], [x, h, z], [x * .34+.041, 0, z * .34], green[i % green.length]);
    grass.triangle([x*.4, .0, z*.25-.028], [x, h * .9, z], [x*.4, .0, z*.25+.035], green[(i + 2) % green.length]);
  }
  const meadowSeeds = [];
  for (let i = 0; i < 1190; i++) {
    const x = -36 + random() * 71, z = -39 + random() * 60;
    const shore = shoreDistance(x, z);
    if (shore < .34 || (z > 10.8 && Math.abs(x) < 5.0) || (x < -15.5 && z > -20 && z < 9.2)
      || (Math.abs(x) < 4 && z > -15 && z < 12) || (x > -11 && x < -6.6 && z > 9 && z < 15)
      || ((Math.abs(z + 1.2) < 1.13 || Math.abs(z - 6.2) < 1.13) && x > 5 && x < 16)) continue;
    const size = (shore < .94 ? 1.4 : .94) * (.44 + random() * .57);
    const y = meadowHeight(x, z);
    meadowSeeds.push({ position: [x, y, z] as Point, scale: [size, size, size] as Point, rotation: [0, random() * 6.28, 0] as Point });
    if (i % 11 === 0) {
      const cm = ['#eddaaa', '#e6b9af', '#d3b479'][i % 3];
      for (let j = 0; j < 3; j++) {
        const cx = x + (random() - .5) * .51, cz = z + (random() - .5) * .51;
        const cy = meadowHeight(cx, cz), lift = .13 + random() * .12;
        rod(meadow, [cx, cy, cz], [cx, cy+lift, cz], .008, '#81974d', .004, 3);
        rock(meadow, [cx, cy+lift, cz], [.048, .023, .048], cm);
      }
    }
  }
  const grassMesh = instanceGeometry(grass.geometry(), leafMaterial, meadowSeeds);
  grassMesh.userData.cameraIgnore = true;
  const bambooMesh = instanceGeometry(bambooGeometry(), leafMaterial, bamboo);
  bambooMesh.castShadow = bambooMesh.receiveShadow = mulberry.castShadow = mulberry.receiveShadow = true;
  return { bamboo: bambooMesh, mulberry, grass: grassMesh, meadow: meadow.geometry() };
}

const pines = PINE_TREES.map(([x, z, scale]) => ({
  position: [x, meadowHeight(x, z), z] as Point,
  scale,
}));

export function VillageVegetation() {
  const mesh = useMemo(foliage, []);
  const sway = useRef<THREE.Group>(null);
  useEffect(() => () => {
    for (const plant of [mesh.bamboo, mesh.mulberry, mesh.grass]) {
      plant.geometry.dispose();
      plant.dispose();
    }
  }, [mesh]);
  useFrame(({ clock }) => {
    if (sway.current) sway.current.rotation.z = Math.sin(clock.elapsedTime * 1.35) * .0028;
  });
  return (
    <group name="Village orchard and bamboo grove">
      <group ref={sway}><primitive object={mesh.bamboo} /></group>
      <primitive object={mesh.mulberry} />
      <primitive object={mesh.grass} />
      <mesh geometry={mesh.meadow} material={villageMaterial} userData={{ cameraIgnore: true }} />
      <RidgePines trees={pines} />
      {peaches.map(([x, z, scale], i) => (
        <PeachTree key={i} position={[x, meadowHeight(x, z), z]} scale={scale} seed={267 + i * 17} rotation={i * .76} interactive />
      ))}
    </group>
  );
}
