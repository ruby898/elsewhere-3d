import { useEffect, useMemo } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { PRODUCTS, type ProductStatus } from '../../../data/worldData';
import { Facets, instanceGeometry, seededRandom, type Point } from './entranceGeometry';
import { box, rock, rod, villageMaterial } from './villageGeometry';
import { PLOTS, canalCenter, meadowHeight } from './villageLayout';

const soil = ['#976741', '#88633c', '#9b754b', '#a2814d', '#88764b', '#9c7949'];
const grasses = ['#c89e42', '#d8b552', '#cd9d37', '#d9b758', '#c09642'];
const vegetables = ['#54804a', '#62894a', '#7ba24f', '#4e7e45', '#81a653'];
const leafy = villageMaterial.clone();
leafy.side = THREE.DoubleSide;

function riceGeometry() {
  const facets = new Facets();
  const random = seededRandom(32);
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.407, spread = .05 + random() * .113;
    const x = Math.cos(angle) * spread, z = Math.sin(angle) * spread;
    const height = .30 + random() * .145;
    const bend: Point = [x * .52, height * .57, z * .52];
    const flower: Point = [x, height, z];
    const side: Point = [bend[0] - Math.sin(angle) * .021, bend[1], bend[2] + Math.cos(angle) * .021];
    facets.triangle([x * .19, 0, z * .19], bend, side, grasses[i % 5]);
    facets.triangle(bend, flower, side, grasses[(i + 2) % 5]);
    const color = ['#f3d373', '#edc263', '#e8bb54'][i % 3];
    facets.triangle(bend, [x * .52 - z * .52, height * .61, z * .52 + x * .52], [x * 1.31, height * .76, z * 1.31], color);
    const grain: Point = [x * 1.10, height - .061, z * 1.10];
    const left: Point = [x * 1.1 - Math.sin(angle) * .022, height - .017, z * 1.1 + Math.cos(angle) * .022];
    const right: Point = [x * 1.1 + Math.sin(angle) * .021, height - .019, z * 1.1 - Math.cos(angle) * .021];
    facets.triangle(grain, left, flower, color);
    facets.triangle(grain, flower, right, '#c69e42');
    facets.triangle(grain, right, left, '#bd8c3a');
  }
  return facets.geometry();
}

function seedlingGeometry() {
  const facets = new Facets();
  const random = seededRandom(645);
  for (let i = 0; i < 8; i++) {
    const angle = i * 2.407, extent = .09 + random() * .12;
    const x = Math.cos(angle) * extent, z = Math.sin(angle) * extent;
    const center: Point = [0, .04, 0];
    const mid: Point = [x * .57, .13 + random() * .055, z * .56];
    const end: Point = [x, .09 + random() * .042, z];
    const a: Point = [x * .52 + z * .27, .088, z * .50 - x * .31];
    const b: Point = [x * .47 - z * .29, .093, z * .51 + x * .30];
    const color = vegetables[i % vegetables.length], light = vegetables[(i + 2) % vegetables.length];
    facets.triangle(center, mid, a, color);
    facets.triangle(mid, end, a, light);
    facets.triangle(center, b, mid, light);
    facets.triangle(mid, b, end, color);
  }
  rock(facets, [0, .12, 0], [.07, .084, .075], '#86a35a', [0, .35, 0], true);
  return facets.geometry();
}

function sorghumGeometry() {
  const facets = new Facets();
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .07;
    const height = .48 + i * .035;
    rod(facets, [x, 0, 0], [x, height, 0], .018, i === 1 ? '#779044' : '#6e873d', .014, 6);
    facets.triangle([x, .18, 0], [x + .15, .30, .018], [x + .025, .27, -.012], '#6f934a');
    facets.triangle([x, .29, 0], [x - .14, .40, -.015], [x - .02, .38, .018], '#83a252');
    rock(facets, [x, height + .035, 0], [.052, .082, .05], i === 1 ? '#a94f38' : '#d2a340', [0, i * .7, 0], true);
  }
  return facets.geometry();
}

function pumpkinGeometry() {
  const facets = new Facets();
  rod(facets, [-.19, .018, -.10], [.20, .02, .11], .014, '#587d3f', .012, 5);
  for (const [x, z, scale] of [[-.10, -.03, 1], [.14, .06, .76]] as const) {
    rock(facets, [x, .075 * scale, z], [.12 * scale, .08 * scale, .11 * scale], '#dc812f', [0, x * 3, 0], true);
    rod(facets, [x, .13 * scale, z], [x + .01, .18 * scale, z], .012, '#6b7140', .009, 5);
  }
  for (const [x, z, turn] of [[-.22, .10, .2], [.04, -.15, 1.1], [.24, -.08, 2.2]] as const) {
    const c = Math.cos(turn), s = Math.sin(turn);
    facets.triangle([x, .025, z], [x + c * .13, .04, z + s * .13], [x - s * .09, .035, z + c * .09], '#659044');
    facets.triangle([x, .025, z], [x - c * .12, .038, z - s * .12], [x + s * .09, .035, z - c * .09], '#779d4d');
  }
  return facets.geometry();
}

function fallowGeometry() {
  const facets = new Facets();
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .055, z = Math.sin(i * 2.1) * .045;
    rod(facets, [x, 0, z], [x + .025 * Math.sin(i), .12 + i * .012, z], .009, '#b99a62', .005, 4);
  }
  for (const side of [-1, 1]) {
    rod(facets, [side * .11, 0, -.08], [side * .10, .085, -.08], .007, '#6f8c52', .004, 4);
    rock(facets, [side * .10, .093, -.08], [.018, .014, .018], side > 0 ? '#e5b15d' : '#d990a0', [0, 0, 0], true);
  }
  return facets.geometry();
}

function fields() {
  const banks = new Facets();
  const random = seededRandom(1507);
  const rice: Parameters<typeof instanceGeometry>[2] = [];
  const sorghum: Parameters<typeof instanceGeometry>[2] = [];
  const pumpkins: Parameters<typeof instanceGeometry>[2] = [];
  const seedlings: Parameters<typeof instanceGeometry>[2] = [];
  const fallow: Parameters<typeof instanceGeometry>[2] = [];
  for (const plot of PLOTS) {
    const { x, z, width, depth, y } = plot;
    box(banks, [x, y - .047, z], [width, .138, depth], '#9a764b');
    for (const side of [-1, 1]) {
      box(banks, [x + side * width * .486, y + .02, z], [.136, .079, depth + .18], '#aa9059', [0, 0, side * .135]);
      box(banks, [x, y + .014, z + side * depth * .495], [width, .073, .164], '#a58b57', [-side * .145, 0, 0]);
    }
    const columns = plot.crop === 'rice' ? 10 : plot.crop === 'pumpkin' ? 5 : plot.crop === 'fallow' ? 6 : 8;
    const rows = plot.crop === 'rice' ? 13 : plot.crop === 'pumpkin' ? 6 : plot.crop === 'fallow' ? 4 : 9;
    for (let a = 0; a < columns; a++) {
      const xx = x + (a / (columns - 1) - .5) * (width - .53);
      box(banks, [xx, y + .015, z], [.206, .093, depth - .37], soil[a % soil.length], [0, random() * .015, 0]);
      for (let b = 0; b < rows; b++) {
        const zz = z + (b / (rows - 1) - .5) * (depth - .54);
        if (plot.crop === 'fallow' && random() < .48) continue;
        const scale = .84 + random() * .31;
        const seed = {
          position: [xx + (random() - .5) * .096, y + .053, zz + (random() - .5) * .125] as Point,
          scale: [scale, scale * (.88 + random() * .34), scale] as Point,
          rotation: [0, random() * Math.PI * 2, 0] as Point,
          color: new THREE.Color('#ffffff').multiplyScalar(.85 + random() * .18),
        };
        const collection = plot.crop === 'rice' ? rice : plot.crop === 'sorghum' ? sorghum
          : plot.crop === 'pumpkin' ? pumpkins : plot.crop === 'seedling' ? seedlings : fallow;
        collection.push(seed);
      }
    }
  }
  const canals = new Facets();
  for (let tier = 0; tier < 4; tier++) {
    for (let i = 0; i < 59; i++) {
      const z = -19.23 + i * .472;
      const a = canalCenter(tier, z);
      const b = canalCenter(tier, z + .473);
      const y = meadowHeight(a, z) + .060, nextY = meadowHeight(b, z + .473) + .060;
      canals.quad([a - .145, y, z], [b - .168, nextY, z + .473],
        [b + .126, nextY, z + .473], [a + .136, y, z], new THREE.Color('#75b4a4').multiplyScalar(.8 + random() * .25));
      for (const sign of [-1, 1]) {
        const side = sign * .19;
        rock(banks, [a + side, y + .021, z + .16], [.103, .075, .268], soil[(i + tier) % soil.length]);
      }
    }
  }
  const cropMeshes = [
    instanceGeometry(riceGeometry(), leafy, rice),
    instanceGeometry(sorghumGeometry(), leafy, sorghum),
    instanceGeometry(pumpkinGeometry(), leafy, pumpkins),
    instanceGeometry(seedlingGeometry(), leafy, seedlings),
    instanceGeometry(fallowGeometry(), leafy, fallow),
  ];
  cropMeshes.forEach(crop => { crop.receiveShadow = true; });
  return { banks: banks.geometry(), canals: canals.geometry(), cropMeshes };
}

const vertex = /* glsl */ `
  #include <common>
  #include <color_pars_vertex>
  #include <fog_pars_vertex>
  varying vec3 point;
  void main() {
    #include <color_vertex>
    point = position;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
const fragment = /* glsl */ `
  #include <common>
  #include <color_pars_fragment>
  #include <fog_pars_fragment>
  uniform float time;
  varying vec3 point;
  void main() {
    float flow = smoothstep(.79, .99, sin(point.z * 13. - time * 2.5 + point.x * 8.));
    gl_FragColor = vec4(vColor * (1.1 + flow * .55), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

const targetMaterial = new THREE.MeshBasicMaterial({ visible: false });

export function VillageFields({ onPlot }: {
  onPlot: (selection: { productId?: string; status: ProductStatus }) => void;
}) {
  const mesh = useMemo(fields, []);
  const uniforms = useMemo(() => THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 } }]), []);
  useEffect(() => () => {
    for (const crops of mesh.cropMeshes) {
      crops.geometry.dispose();
      crops.dispose();
    }
  }, [mesh]);
  useFrame(({ clock }) => { uniforms.time.value = clock.elapsedTime; });
  return (
    <group name="West terraces">
      <mesh geometry={mesh.banks} material={villageMaterial} receiveShadow />
      <mesh geometry={mesh.canals}>
        <shaderMaterial fog vertexColors vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} />
      </mesh>
      {mesh.cropMeshes.map(crops => <primitive key={crops.uuid} object={crops} />)}
      {PLOTS.map((plot, index) => {
        const product = PRODUCTS.find(item => item.plotIndex === plot.product);
        const activate = (event: ThreeEvent<MouseEvent>) => {
          event.stopPropagation();
          if (event.delta <= 8) onPlot({ productId: product?.id, status: plot.status });
        };
        return (
          <mesh key={`plot-${index}`} position={[plot.x, plot.y + .19, plot.z]} material={targetMaterial} onClick={activate}>
            <boxGeometry args={[plot.width + .17, .51, plot.depth + .1]} />
          </mesh>
        );
      })}
    </group>
  );
}
