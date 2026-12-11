import { useEffect, useMemo, useRef } from 'react';
import { Billboard } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { SITE_CONFIG } from '../../../config/site';
import type { Locale } from '../../../data/worldData';
import { Facets, instanceGeometry, seededRandom, type Point } from './entranceGeometry';
import { box, rock, rod, villageMaterial } from './villageGeometry';
import { COTTAGES } from './villageLayout';

const timber = '#644632';
const trim = '#866245';
const plaster = '#e0cba6';
const roofColors = ['#586365', '#626e70', '#6a7676', '#677177', '#65777a', '#737e7e'];
const foundations = ['#8a8a7c', '#aa9f89', '#939589', '#a09d94', '#aca995'];

function tiles(facets: Facets, halfWidth: number, halfDepth: number, eave: number, ridge: number, shed = false) {
  const random = seededRandom(shed ? 648 : 564);
  const palette = shed ? ['#856240', '#9c774b', '#a28055', '#917047'] : roofColors;
  const run = Math.ceil(halfDepth * 5), columns = Math.ceil(halfWidth * 9);
  for (const sign of [-1, 1]) {
    const roofAt = (z: number) => ridge - (ridge - eave) * (z / halfDepth) ** .85;
    for (let row = 0; row < run; row++) {
      const z0 = row / run * halfDepth, z1 = (row + 1.07) / run * halfDepth;
      for (let col = 0; col < columns; col++) {
        const x0 = -halfWidth + col * (2 * halfWidth / columns), x1 = -halfWidth + (col + 1) * (2 * halfWidth / columns);
        const camber = .045 + random() * .036;
        const mid0: Point = [x0 + .052, roofAt(z0) + camber, sign * z0];
        const mid1: Point = [x0 + .052, roofAt(z1) + camber - .016, sign * z1];
        const a: Point = [x0, roofAt(z0) + .006, sign * z0], b: Point = [x0, roofAt(z1) - .01, sign * z1];
        const c: Point = [x1, roofAt(z1) - .012, sign * z1], d: Point = [x1, roofAt(z0) + .002, sign * z0];
        const color = palette[Math.floor(random() * palette.length)];
        if (sign > 0) {
          facets.quad(a, b, mid1, mid0, palette[col % palette.length]);
          facets.quad(mid0, mid1, c, d, color);
        } else {
          facets.quad(a, mid0, mid1, b, palette[col % palette.length]);
          facets.quad(mid0, d, c, mid1, color);
        }
      }
    }
    box(facets, [0, eave - .058, sign * (halfDepth + .025)], [halfWidth * 2.04, .108, .131], shed ? trim : '#4c5454');
    for (const x of [-halfWidth, halfWidth]) {
      rod(facets, [x, ridge, 0], [x, eave, sign * halfDepth], .089, shed ? '#896847' : '#4e5b5f');
    }
    for (let col = 0; col <= 12; col++) {
      const x = (col / 12 - .5) * halfWidth * 1.94;
      box(facets, [x, eave - .15, sign * (halfDepth - .12)], [.09, .14, .29], timber);
    }
  }
  rod(facets, [-halfWidth - .08, ridge + .022, 0], [halfWidth + .08, ridge + .022, 0], .109, shed ? '#785d3d' : '#4e5e64');
  for (const x of [-halfWidth, halfWidth]) {
    rod(facets, [x, ridge, 0], [x * 1.049, ridge + .112, 0], .099, shed ? '#856942' : '#566569', .064);
  }
}

function windows(facets: Facets, x: number, z: number, facing: number, main: boolean) {
  const trans = (a: number, b: number): Point => [x + a * Math.cos(facing) + b * Math.sin(facing), 1.36,
    z - a * Math.sin(facing) + b * Math.cos(facing)];
  const at = (a: number, y: number, b: number): Point => {
    const point = trans(a, b);
    point[1] = y;
    return point;
  };
  const angle: Point = [0, facing, 0];
  box(facets, trans(0, 0), [.62, .62, .064], '#74543a', angle);
  box(facets, trans(0, .039), [.48, .49, .026], main ? '#edbd78' : '#b49b71', angle);
  for (const u of [-.19, -.094, 0, .094, .19]) box(facets, trans(u, .062), [.027, .5, .031], timber, angle);
  for (const y of [1.21, 1.49]) box(facets, at(0, y, .063), [.5, .029, .034], trim, angle);
  box(facets, at(0, 1.034, .077), [.69, .067, .18], '#8b6645', angle);
}

function wideBackWindow(facets: Facets, x: number, z: number) {
  // Matches the single wide scenic rear window inside HouseInteriorScene (side lattice panels + wide open garden pane).
  const w = 1.72, h = .82, y = 1.38;
  box(facets, [x, y, z], [w + .16, h + .14, .064], '#74543a');
  box(facets, [x, y, z - .036], [w, h, .026], '#e6c387');
  // Side lattice mullions matching interior windowLeft..windowRight framing
  for (const mx of [-.86, -.54, .54, .86]) box(facets, [x + mx, y, z - .056], [.046, h + .04, .036], timber);
  for (const side of [-1, 1]) {
    const cx = x + side * .70;
    box(facets, [cx, y, z - .058], [.026, h, .032], trim);
    for (const dy of [-.20, 0, .20]) box(facets, [cx, y + dy, z - .058], [.30, .026, .032], trim);
  }
  box(facets, [x, y - h * .5 - .055, z - .078], [w + .26, .072, .20], '#8b6645');
  box(facets, [x, y + h * .5 + .05, z - .055], [w + .22, .072, .12], timber);
}

function houseShell(main: boolean) {
  const facets = new Facets();
  const random = seededRandom(main ? 2510 : 991);
  box(facets, [0, -.205, 0], [3.86, .439, 3.12], '#8a8e82');
  box(facets, [0, .144, 0], [3.94, .29, 3.18], '#8c8f83');
  for (const z of [-1.58, 1.58]) {
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 9; i++) {
        const x = -1.766 + i * .439 + (row === 1 ? .046 : 0);
        box(facets, [x, .075 + row * .146, z], [.421, .125, .114], foundations[Math.floor(random() * foundations.length)],
          [0, 0, (random() - .5) * .037]);
      }
    }
  }
  for (const x of [-1.92, 1.92]) {
    box(facets, [x, 1.289, 0], [.10, 2.007, 3.00], '#d8c4a0');
    const a: Point = [x, 2.285, -1.53], b: Point = [x, 2.285, 1.53], c: Point = [x, 3.37, 0];
    if (x > 0) facets.triangle(b, a, c, plaster);
    else facets.triangle(a, b, c, plaster);
    rod(facets, [x, 2.27, -1.57], [x, 3.36, 0], .071, trim);
    rod(facets, [x, 3.36, 0], [x, 2.27, 1.57], .071, trim);
    box(facets, [x, 2.72, 0], [.135, .89, .115], timber);
    for (const z of [-.86, .86]) box(facets, [x, 2.507, z], [.129, .45, .079], trim);
    for (const z of [-1.49, 0, 1.49]) box(facets, [x, 1.3, z], [.184, 2.04, .127], timber);
    for (const y of [.31, 2.29]) box(facets, [x, y, 0], [.162, .145, 3.107], timber);
  }
  box(facets, [0, 1.285, -1.49], [3.85, 2.01, .10], plaster);
  for (const sign of [-1, 1]) box(facets, [sign * 1.225, 1.285, 1.49], [1.44, 2.01, .10], main ? '#ebd7b0' : plaster);
  box(facets, [0, 2.098, 1.49], [1.09, .40, .10], plaster);
  for (const z of [-1.49, 1.49]) {
    for (const y of [.295, 2.277]) box(facets, [0, y, z], [3.97, .137, .156], timber);
    const posts = main && z < 0 ? [-1.93, 1.93, -1.48, .58] : [-1.93, 1.93, -.54, .54];
    for (const x of posts) box(facets, [x, 1.287, z], [.131, 2.079, .178], timber);
  }
  box(facets, [0, 1.924, 1.55], [1.19, .132, .152], timber);
  for (const x of [-1.22, 1.22]) {
    windows(facets, x, 1.552, 0, main);
    if (!main) windows(facets, x, -1.552, Math.PI, false);
  }
  if (main) wideBackWindow(facets, -.45, -1.552);
  windows(facets, -1.977, 0, -Math.PI / 2, false);
  windows(facets, 1.977, 0, Math.PI / 2, false);
  for (let level = 0; level < 2; level++) {
    box(facets, [0, .077 + .07 * level, 1.825 - .12 * level],
      [1.22 - .10 * level, .146 + .074 * level, .51 - .14 * level], foundations[3 + level]);
  }
  tiles(facets, 2.24, 1.79, 2.25, 3.43);
  if (main) {
    box(facets, [0, .284, 0], [3.74, .076, 2.86], '#94714f');
    for (let i = 0; i < 11; i++) box(facets, [-1.65 + i * .33, .329, 0], [.32, .02, 2.86], i % 3 ? '#aa825a' : '#bc9366');
    box(facets, [.34, .746, -.42], [1.05, .096, .58], '#9b6e42');
    for (const x of [-.12, .77]) for (const z of [-.66, -.2]) box(facets, [x, .522, z], [.078, .43, .08], trim);
    box(facets, [.24, .808, -.40], [.37, .029, .245], '#dec895', [0, -.13, 0]);
    rod(facets, [.69, .789, -.46], [.69, .955, -.46], .08, '#956342', .046);
    box(facets, [-.29, 1.095, 1.13], [.056, 1.5, .84], '#936442', [0, -.31, 0]);
    box(facets, [-.25, 1.378, 1.14], [.077, .063, .78], timber, [0, -.31, 0]);
    box(facets, [0, 1.924, 1.648], [1.14, .20, .052], '#6b4c32');
    box(facets, [1.025, 3.017, -.52], [.36, 1.19, .39], '#88867c');
    for (const y of [3.04, 3.21, 3.38, 3.55]) box(facets, [1.025, y, -.52], [.381, .018, .411], '#777870');
    box(facets, [1.025, 3.633, -.52], [.47, .064, .489], '#737974');
  }
  return facets.geometry();
}

function door() {
  const facets = new Facets();
  for (let i = 0; i < 9; i++) {
    box(facets, [(i - 4) * .112, 1.102, 1.549], [.106, 1.505, .097],
      ['#9b734b', '#8e6441', '#805c3f', '#96724b'][i % 4]);
  }
  for (const y of [.71, 1.48]) box(facets, [0, y, 1.612], [.928, .078, .054], '#715237');
  for (const x of [-.093, .093]) {
    box(facets, [x, 1.13, 1.613], [.101, .135, .039], '#634b3a');
    rock(facets, [x, 1.13, 1.646], [.034, .043, .02], '#bd9863', [0, 0, 0], true);
  }
  return facets.geometry();
}

function plaqueTexture(text: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#cfa973';
    context.fillRect(0, 0, 512, 128);
    context.fillStyle = 'rgba(130, 92, 52, 0.08)';
    for (let y = 12; y < 128; y += 22) context.fillRect(0, y, 512, 6);
    context.strokeStyle = '#997344';
    context.lineWidth = 4;
    context.strokeRect(12, 12, 488, 104);
    context.fillStyle = '#3b2819';
    context.font = `600 ${text.length > 10 ? 42 : 52}px "Songti SC", Georgia, serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 256, 65);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const SMOKE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
const SMOKE_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3. - 2. * f);
    return mix(
      mix(hash(i), hash(i + vec2(1., 0.)), u.x),
      mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x),
      u.y
    );
  }

  void main() {
    float y = vUv.y;
    // Gentle S-curve sway drifting right as the wisp rises from the chimney
    float sway = sin(y * 5.2 - time * 1.15) * (.045 + y * .095)
      + sin(y * 9.1 - time * 1.65) * (.018 + y * .032);
    float cx = .36 + y * .24 + sway;
    float halfW = .045 + pow(y, .88) * .21;
    float dx = (vUv.x - cx) / halfW;
    float core = exp(-dx * dx * 1.65);

    // Organic rising wispy smoke density (zero hard circles or polygon silhouettes)
    float n1 = vnoise(vec2((vUv.x - cx) * 4.5, y * 4.0 - time * .62));
    float n2 = vnoise(vec2((vUv.x - cx) * 8.5 + 3.1, y * 7.8 - time * 1.05));
    float wisp = .55 + .45 * (n1 * .65 + n2 * .35);

    float fadeBottom = smoothstep(.0, .10, y);
    float fadeTop = 1. - smoothstep(.52, 1., y);
    float fadeSide = smoothstep(.0, .14, vUv.x) * (1. - smoothstep(.86, 1., vUv.x));
    float alpha = core * wisp * fadeBottom * fadeTop * fadeSide * .34;

    if (alpha < .004) discard;
    gl_FragColor = vec4(.97, .94, .89, alpha);
    #include <colorspace_fragment>
  }
`;
const lanternPaper = new THREE.MeshStandardMaterial({
  color: '#efb45b', emissive: '#d77926', emissiveIntensity: .46, roughness: .81, flatShading: true,
});

function MainHouse({ locale, onClick, showDoorCue }: {
  locale: Locale; onClick: (event: ThreeEvent<MouseEvent>) => void; showDoorCue: boolean;
}) {
  const house = COTTAGES.find(cottage => cottage.main)!;
  const mesh = useMemo(() => houseShell(true), []);
  const plaque = useMemo(() => plaqueTexture(locale === 'zh' ? '创作者小屋' : `${SITE_CONFIG.author}'s Cottage`), [locale]);
  const smokeUniforms = useMemo(() => ({ time: { value: 0 } }), []);
  const entryMarker = useRef<THREE.Group>(null);
  useEffect(() => () => plaque.dispose(), [plaque]);

  useFrame(({ clock }) => {
    if (entryMarker.current) {
      entryMarker.current.position.y = 1.48 + Math.sin(clock.elapsedTime * 2.1) * .09;
      entryMarker.current.rotation.y = clock.elapsedTime * .28;
    }
    smokeUniforms.time.value = clock.elapsedTime;
  });

  return (
    <group position={house.position} rotation-y={house.rotation} scale={house.scale} onClick={onClick} name="Creator Cottage">
      <mesh geometry={mesh} material={villageMaterial} castShadow receiveShadow />
      <mesh position={[0, 1.924, 1.685]} receiveShadow>
        <planeGeometry args={[1.06, .185]} />
        <meshStandardMaterial map={plaque} roughness={.92} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {showDoorCue && (
        <group ref={entryMarker} position={[0, 1.48, 2.03]} rotation-x={Math.PI}>
          <mesh>
            <coneGeometry args={[.18, .31, 4]} />
            <meshStandardMaterial color="#e7b85e" emissive="#d99a32" emissiveIntensity={.48} roughness={.66} />
          </mesh>
        </group>
      )}
      {[-1.57, 1.57].map(x => (
        <group key={x} position={[x, 1.79, 1.77]}>
          <mesh position-y={.19}>
            <cylinderGeometry args={[.016, .016, .285, 5]} />
            <meshStandardMaterial color="#754b32" />
          </mesh>
          <mesh material={lanternPaper} scale={[.163, .207, .163]}>
            <sphereGeometry args={[1, 9, 6]} />
          </mesh>
          {[-.122, -.048, .049, .124].map(y => (
            <mesh key={y} position-y={y} rotation-x={Math.PI / 2}>
              <torusGeometry args={[.15 * Math.sqrt(1 - (y / .215) ** 2), .009, 4, 9]} />
              <meshStandardMaterial color="#bb723b" />
            </mesh>
          ))}
          <mesh position-y={-.195}>
            <cylinderGeometry args={[.063, .05, .06, 7]} />
            <meshStandardMaterial color="#934d32" />
          </mesh>
        </group>
      ))}
      <pointLight position={[.05, 1.51, .51]} color="#ffbc70" intensity={6.4} distance={6.1} decay={2} />
      <Billboard position={[1.35, 4.98, -.52]} lockX lockZ>
        <mesh raycast={() => null}>
          <planeGeometry args={[2.3, 2.75]} />
          <shaderMaterial
            vertexShader={SMOKE_VERTEX}
            fragmentShader={SMOKE_FRAGMENT}
            uniforms={smokeUniforms}
            transparent
            depthWrite={false}
          />
        </mesh>
      </Billboard>
    </group>
  );
}

export function VillageCottages({ locale, onHouse, onKnock, showDoorCue }: {
  locale: Locale;
  onHouse: () => void;
  onKnock: (position: Point) => void;
  showDoorCue: boolean;
}) {
  const neighbors = useMemo(() => {
    const instances = COTTAGES.filter(cottage => !cottage.main).map(({ position, rotation, scale, tier }) => ({
      position, rotation: [0, rotation, 0] as Point, scale: [scale, scale, scale] as Point,
      color: ['#ffffff', '#f9f6ed', '#f1f1eb'][tier],
    }));
    const houses = instanceGeometry(houseShell(false), villageMaterial, instances);
    const doors = instanceGeometry(door(), villageMaterial, instances);
    houses.castShadow = houses.receiveShadow = doors.castShadow = doors.receiveShadow = true;
    return { houses, doors };
  }, []);
  useEffect(() => () => {
    for (const mesh of [neighbors.houses, neighbors.doors]) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }, [neighbors]);

  const neighborCottages = useMemo(() => COTTAGES.filter(cottage => !cottage.main), []);
  const interact = (action: () => void) => (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta <= 8) action();
  };
  const knock = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta > 8) return;
    const cottage = neighborCottages[event.instanceId ?? -1];
    if (!cottage) return;
    const [x, y, z] = cottage.position;
    const forward = 1.72 * cottage.scale;
    onKnock([
      x + Math.sin(cottage.rotation) * forward,
      y + 2.42 * cottage.scale,
      z + Math.cos(cottage.rotation) * forward,
    ]);
  };

  return (
    <group name="North foothill cottages">
      <primitive object={neighbors.houses} />
      <primitive object={neighbors.doors} onClick={knock} />
      <MainHouse locale={locale} onClick={interact(onHouse)} showDoorCue={showDoorCue} />
    </group>
  );
}

export { tiles as cottageRoof };

