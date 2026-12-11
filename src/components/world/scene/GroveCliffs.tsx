import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CAVE_FACE_Z, CAVE_FLOOR, CAVE_X, STEP_COUNT, STEP_DEPTH, STEPS_BEGIN_Z,
  stepSurface, trailCenter,
} from './entranceLayout';
import { Facets, seededRandom, type Point } from './entranceGeometry';

const rockMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94, side: THREE.DoubleSide });
const ROCK = ['#74766b', '#666f64', '#858578', '#97927d', '#646d63', '#717e70'];
const MOSS = ['#416e51', '#618c55', '#648c56', '#8aa361', '#367b57', '#538656'];

export interface Crag {
  position: Point;
  size: Point;
  seed: number;
  moss?: boolean;
}

function sculptRock(mesh: Facets, { position: [x, y, z], size: [w, h, d], seed, moss = true }: Crag) {
  const random = seededRandom(seed);
  const sides = 8;
  const initialAngle = random() * 6.28;
  const rim = Array.from({ length: sides }, (_, i) => {
    const angle = initialAngle + i * Math.PI * 2 / sides + (random() - .5) * .25;
    const radius = .84 + random() * .22;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  const layers = [[-.16, .88], [.08, 1], [.5, .88], [.84, .94], [1, .70]];
  const leanX = (random() - .5) * w * .55, leanZ = (random() - .5) * d * .53;
  const rings = layers.map(([level, radius]) => rim.map(([dx, dz]): Point => [
    x + w * dx * radius + leanX * level + (random() - .5) * .075 * w,
    y + h * (level + (random() - .5) * .12),
    z + d * dz * radius + leanZ * level + (random() - .5) * .09 * d,
  ]));
  const sample = (colors: string[]) => colors[Math.floor(random() * colors.length)];
  for (let layer = 0; layer < rings.length - 1; layer++) {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const a = rings[layer][i], b = rings[layer][j], c = rings[layer + 1][j], d = rings[layer + 1][i];
      mesh.triangle(a, d, b, sample(ROCK));
      mesh.triangle(b, d, c, sample(moss && layer === 3 && random() > .27 ? MOSS : ROCK));
    }
  }
  const top = rings.at(-1)!;
  for (let i = 0; i < sides; i++) {
    mesh.triangle(top[i], [x + leanX, y + h * 1.011, z + leanZ], top[(i + 1) % sides], sample(moss ? MOSS : ROCK));
  }
}

export const CAVE_CRAGS: Crag[] = [
  { position: [1.95, .30, 22.9], size: [2.05, 6.8, 2.20], seed: 81 },
  { position: [2.75, 2.25, 23.08], size: [1.20, 4.35, 1.76], seed: 241 },
  { position: [1.1, .55, 24.6], size: [1.62, 3.45, 1.57], seed: 703 },
  { position: [-.75, -.1, 23.7], size: [1.55, 3.75, 1.96], seed: 707 },
  { position: [-2.42, -.25, 22.55], size: [1.48, 2.82, 2.23], seed: 718 },
  { position: [-3.42, -.2, 20.15], size: [1.35, 3.95, 2.05], seed: 611 },
  { position: [9.18, 1.28, 22.98], size: [2.04, 6.65, 2.16], seed: 459 },
  { position: [8.67, .68, 25.02], size: [1.22, 4.42, 1.41], seed: 444 },
  { position: [9.42, .40, 26.0], size: [2.07, 2.59, 1.75], seed: 772 },
  { position: [11.75, .24, 24.0], size: [2.75, 7.80, 2.93], seed: 853 },
  { position: [13.55, .25, 22.4], size: [2.15, 10.35, 3.73], seed: 811 },
  { position: [16.30, .15, 23.3], size: [3.27, 11.85, 3.5], seed: 816 },
  { position: [19.15, .23, 21.5], size: [4.03, 14.22, 5.3], seed: 823 },
  { position: [22.8, .3, 22.55], size: [4.48, 13.72, 5.0], seed: 831 },
  { position: [5.55, 6.95, 22.35], size: [3.40, 2.04, 2.29], seed: 441 },
  { position: [7.4, 7.52, 20.95], size: [3.42, 1.71, 2.70], seed: 462 },
  { position: [3.7, 7.15, 21.55], size: [2.37, 1.34, 1.95], seed: 464 },
  { position: [4.63, 7.88, 18.9], size: [3.62, 1.51, 2.88], seed: 468 },
  { position: [8.6, 8.17, 18.4], size: [3.48, 2.03, 3.31], seed: 482 },
];

export function Crags({ rocks }: { rocks: Crag[] }) {
  const geometry = useMemo(() => {
    const mesh = new Facets();
    for (const rock of rocks) sculptRock(mesh, rock);
    return mesh.geometry();
  }, [rocks]);

  return <mesh geometry={geometry} material={rockMaterial} castShadow receiveShadow />;
}

function arch(z: number, width: number, rise: number, foot: number, jagged: number, offsetX = 0): Point[] {
  const sides = 12;
  return Array.from({ length: sides + 1 }, (_, i) => {
    const theta = i / sides * Math.PI;
    const sharpness = Math.sin(i * 5.67) * jagged;
    const x = CAVE_X + offsetX + Math.cos(theta) * (width + sharpness) + Math.sin(theta) * .13;
    const y = foot + Math.pow(Math.sin(theta), .71) * (rise + sharpness);
    return [x, y, z + Math.sin(i * 2.12) * jagged * .46];
  });
}

function grottoMeshes() {
  const rock = new Facets();
  const inner = new Facets();
  const portal = new Facets();
  const outer = arch(CAVE_FACE_Z - .04, 3.02, 4.73, CAVE_FLOOR - .45, .31);
  const mouth = arch(CAVE_FACE_Z + .38, 2.06, 3.57, CAVE_FLOOR - .035, .17, 0);
  const rim = arch(CAVE_FACE_Z - .80, 1.72, 3.16, CAVE_FLOOR, .12, 0);
  const bend = arch(CAVE_FACE_Z - 2.20, 1.38, 2.76, CAVE_FLOOR, .095, -.08);
  const throat = arch(CAVE_FACE_Z - 3.70, 1.08, 2.48, CAVE_FLOOR, .075, -.26);
  const deep = arch(CAVE_FACE_Z - 5.25, .88, 2.34, CAVE_FLOOR, .055, -.52);
  const turn = arch(CAVE_FACE_Z - 6.35, .82, 2.28, CAVE_FLOOR, .045, -.72);
  const chamber = arch(CAVE_FACE_Z - 7.45, .76, 2.20, CAVE_FLOOR, .035, -.92);
  const layers = [mouth, rim, bend, throat, deep, turn, chamber];

  for (let i = 0; i < mouth.length - 1; i++) {
    rock.triangle(outer[i], outer[i + 1], mouth[i], ROCK[(i * 3) % ROCK.length]);
    rock.triangle(mouth[i], outer[i + 1], mouth[i + 1], ROCK[(i + 2) % ROCK.length]);
    for (let k = 0; k < layers.length - 1; k++) {
      const from = layers[k], to = layers[k + 1];
      const colors = [
        ['#7a6b58', '#897761', '#6e6251', '#907d65'],
        ['#826e55', '#8f785c', '#76644d', '#967e60'],
        ['#78644c', '#846e54', '#6c5a45', '#8a7459'],
        ['#62513e', '#6d5a45', '#584837', '#73604a'],
        ['#4d3f30', '#574736', '#45382a', '#5d4c3a'],
        ['#43362a', '#504031', '#3d3025', '#594735'],
      ][k];
      inner.triangle(from[i], to[i], from[i + 1], colors[i % 4]);
      inner.triangle(from[i + 1], to[i], to[i + 1], colors[(i + 2) % 4]);
      if (i === 0) {
        const ri = from.length - 1;
        inner.quad(from[ri], to[ri], to[0], from[0], ['#968265', '#877459', '#77664e', '#635440', '#4f4232', '#43362a'][k]);
      }
    }
    portal.triangle(chamber[i], chamber[i + 1], [CAVE_X - .92, CAVE_FLOOR + .92, CAVE_FACE_Z - 7.46], '#493a2b');
  }
  portal.triangle(chamber[0], [CAVE_X - .92, CAVE_FLOOR + .92, CAVE_FACE_Z - 7.46], chamber.at(-1)!, '#493a2b');
  return { rock: rock.geometry(), inner: inner.geometry(), portal: portal.geometry() };
}

const CORE_VERTEX = /* glsl */ `
  varying vec2 p;
  void main() {
    p = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const CORE_FRAGMENT = /* glsl */ `
  uniform float reveal;
  varying vec2 p;
  void main() {
    vec2 rel = (p - vec2(4.87, 4.18)) * vec2(1.45, .85);
    float light = 1. - smoothstep(.06, .92, length(rel));
    vec3 shadow = vec3(.048, .036, .025);
    vec3 warm = vec3(.14, .095, .052);
    vec3 glint = vec3(.34, .22, .10);
    vec3 glow = mix(shadow, mix(warm, glint, light * light), .22 + .78 * reveal);
    gl_FragColor = vec4(glow, 1.);
    #include <colorspace_fragment>
  }
`;

const SPILL_VERTEX = /* glsl */ `
  varying vec2 p;
  void main() {
    p = uv * 2. - 1.;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const SPILL_FRAGMENT = /* glsl */ `
  uniform float strength;
  varying vec2 p;
  void main() {
    float falloff = pow(max(0., 1. - length(p)), 2.65);
    float beam = pow(1. - smoothstep(.0, .32, abs(p.x + p.y * .25)), 2.) * .11;
    float lift = smoothstep(-1., -.66, p.y) * (1. - smoothstep(.42, 1., p.y));
    gl_FragColor = vec4(1., .60, .22, strength * (falloff + beam * lift));
  }
`;

function terracedStones() {
  const facets = new Facets();
  const random = seededRandom(2213);
  for (let i = 0; i < STEP_COUNT; i++) {
    const front = STEPS_BEGIN_Z - i * STEP_DEPTH;
    const back = front - STEP_DEPTH - .025;
    const z = (front + back) * .5;
    const center = trailCenter(z);
    const y = stepSurface(z);
    const width = 1.25 + Math.sin(i * 2.23) * .12 + i * .012;
    const leftF = center - width + random() * .17;
    const rightF = center + width - random() * .17;
    const split = center + (random() - .5) * .56;
    const lip = .06 + random() * .07;
    const p: Point[] = [
      [leftF, y - .025, front - .10], [leftF + .22, y, front], [split, y, front + .018],
      [rightF - .22, y - .02, front - .056], [rightF, y - .07, front - .26],
      [rightF - .04, y, back + .12], [rightF - .26, y, back],
      [split + .11, y, back - .043], [leftF + .16, y, back],
    ];
    for (let j = 0; j < p.length; j++) {
      const a = p[j], b = p[(j + 1) % p.length];
      const sun = i > 6 ? ['#a8a78a', '#beb295', '#aead91', '#aca484'] : ['#8c987b', '#a2ad8b', '#9aa489', '#b2b698'];
      facets.triangle(a, b, [split, y, z], sun[(j + i) % 4]);
      facets.quad(a, [a[0], y - lip - .19, a[2] - .017], [b[0], y - lip - .19, b[2] - .017], b, WATER_ROCK[(j + i) % 4]);
    }
  }
  const entry = STEPS_BEGIN_Z - STEP_COUNT * STEP_DEPTH;
  const thresholdZ = CAVE_FACE_Z + .38;
  facets.quad([CAVE_X - 1.24, CAVE_FLOOR - .012, thresholdZ], [CAVE_X - 1.26, CAVE_FLOOR - .012, entry],
    [CAVE_X + 1.24, CAVE_FLOOR - .012, entry], [CAVE_X + 1.22, CAVE_FLOOR - .012, thresholdZ], '#9e8d71');
  return facets.geometry();
}
const WATER_ROCK = ['#637766', '#79816c', '#7e876c', '#868770'];

function sealedFace() {
  const mesh = new Facets();
  const colors = ['#718e82', '#819792', '#67867e', '#92a095', '#778d80', '#617d79'];
  const random = seededRandom(875);
  const rows = Array.from({ length: 7 }, (_, row) =>
    Array.from({ length: 7 }, (_, col): Point => {
      const edge = row === 0 || row === 6 || col === 0 || col === 6;
      const x = (col - 3) * (.92 - row * .047);
      return [CAVE_X + x + (random() - .5) * .36, CAVE_FLOOR - .54 + row * .79 + (random() - .5) * .29,
        CAVE_FACE_Z + (edge ? .02 : .38) + (1 - Math.abs(col - 3) / 3) * .46 + (random() - .5) * .28];
    }),
  );
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const a = rows[row][col], b = rows[row][col + 1], c = rows[row + 1][col], d = rows[row + 1][col + 1];
      mesh.triangle(a, b, c, colors[Math.floor(random() * colors.length)]);
      mesh.triangle(b, d, c, colors[Math.floor(random() * colors.length)]);
    }
  }
  return mesh.geometry();
}

const mistFragment = /* glsl */ `
  uniform float time;
  uniform float strength;
  varying vec2 p;
  void main() {
    float drift = sin(p.x * 2.5 + time * .17) * .23 + sin(p.x * 5.3 - time * .24) * .15;
    float fold = exp(-pow((p.y + drift) * 2.7, 2.));
    float soft = exp(-pow((p.y - .3 + drift * .6) * 1.9, 2.));
    float xFade = 1. - smoothstep(.4, 1., abs(p.x));
    float yFade = 1. - smoothstep(.62, 1., abs(p.y));
    vec3 tint = vec3(.69, .86, .84);
    gl_FragColor = vec4(tint, (.63 * fold + .27 * soft) * xFade * yFade * strength);
    #include <colorspace_fragment>
  }
`;

function SealedCave({ progressRef }: { progressRef: RefObject<number> }) {
  const geometry = useMemo(sealedFace, []);
  const rockMesh = useRef<THREE.Mesh>(null);
  const strengths = useMemo(() => [.45, .36, .27, .19], []);
  const fog = useMemo(() => strengths.map(() => ({
    time: { value: 0 }, strength: { value: 0 },
  })), []);
  const sealedRock = useMemo(() => rockMaterial.clone(), []);
  useFrame(({ clock }) => {
    fog.forEach((layer, i) => {
      layer.time.value = clock.elapsedTime + i * 8.2;
      layer.strength.value = strengths[i] * progressRef.current;
    });
    if (rockMesh.current) rockMesh.current.visible = progressRef.current > .005;
    sealedRock.transparent = true;
    sealedRock.opacity = progressRef.current;
    sealedRock.depthWrite = progressRef.current > .65;
  });
  return (
    <>
      <mesh ref={rockMesh} geometry={geometry} material={sealedRock} castShadow receiveShadow visible={false} />
      {[[3.8, 5.4, 25.75, 16.1, 6.3], [1.6, 3.9, 27.6, 22.5, 5.4],
        [-.4, 2.4, 30.1, 23, 3.8], [-5.4, .78, 32.4, 18, 1.7]].map(([x, y, z, w, h], index) => (
        <mesh key={z} position={[x, y, z]} rotation={[0, -.09 * index, .07 + index * .027]} raycast={() => null}>
          <planeGeometry args={[w, h]} />
          <shaderMaterial vertexShader={SPILL_VERTEX} fragmentShader={mistFragment} uniforms={fog[index]}
            transparent depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </>
  );
}

export function Grotto({ caveSealed, actor, sealProgressRef }: {
  caveSealed: boolean;
  actor: RefObject<THREE.Vector3>;
  sealProgressRef?: RefObject<number>;
}) {
  const { rock, inner, portal } = useMemo(grottoMeshes, []);
  const steps = useMemo(terracedStones, []);
  const spillUniforms = useMemo(() => ({ strength: { value: 0 } }), []);
  const coreUniforms = useMemo(() => ({ reveal: { value: 0 } }), []);
  const interior = useRef<THREE.MeshStandardMaterial>(null);
  const interiorLight = useRef<THREE.PointLight>(null);
  const lipLight = useRef<THREE.PointLight>(null);
  const localSeal = useRef(caveSealed ? 1 : 0);
  const seal = sealProgressRef ?? localSeal;
  useFrame(() => {
    if (caveSealed) seal.current = 1;
    const open = 1 - seal.current;
    const reveal = (1 - THREE.MathUtils.smoothstep(actor.current.z, 44.25, 50.5)) * open;
    const mouthSpill = THREE.MathUtils.lerp(.32, 1,
      THREE.MathUtils.smoothstep(actor.current.z, CAVE_FACE_Z - 1.2, CAVE_FACE_Z + 1.8));
    coreUniforms.reveal.value = reveal * mouthSpill;
    spillUniforms.strength.value = .09 * reveal * mouthSpill;
    if (interior.current) interior.current.emissiveIntensity = .04 * reveal;
    if (interiorLight.current) interiorLight.current.intensity = 3.2 * reveal;
    if (lipLight.current) lipLight.current.intensity = 1.4 * reveal;
  });

  return (
    <group>
      <mesh geometry={steps} material={rockMaterial} receiveShadow castShadow />
      <mesh geometry={rock} material={rockMaterial} castShadow receiveShadow />
      <>
          <mesh geometry={inner}>
            <meshStandardMaterial ref={interior} vertexColors side={THREE.DoubleSide} roughness={.94} emissive="#ff972e" emissiveIntensity={0} />
          </mesh>
          <mesh geometry={portal}>
            <shaderMaterial vertexShader={CORE_VERTEX} fragmentShader={CORE_FRAGMENT} uniforms={coreUniforms} side={THREE.DoubleSide} />
          </mesh>
          <pointLight ref={interiorLight} position={[CAVE_X, CAVE_FLOOR + 1.22, CAVE_FACE_Z - 1.6]} color="#ffbf62" intensity={0} distance={13} decay={2} />
          <pointLight ref={lipLight} position={[CAVE_X + .2, CAVE_FLOOR + .30, CAVE_FACE_Z + .62]} color="#ffbc65" intensity={0} distance={8} decay={2} />
          <mesh position={[CAVE_X, CAVE_FLOOR + 1.18, CAVE_FACE_Z - .11]} renderOrder={4} raycast={() => null}>
            <planeGeometry args={[6.1, 5.3]} />
            <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} vertexShader={SPILL_VERTEX} fragmentShader={SPILL_FRAGMENT} uniforms={spillUniforms} />
          </mesh>
          <mesh position={[CAVE_X-.16, CAVE_FLOOR - .35, CAVE_FACE_Z + 1.41]} rotation={[-.95, 0, -.08]} renderOrder={4} raycast={() => null}>
            <planeGeometry args={[4.5, 4]} />
            <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} vertexShader={SPILL_VERTEX} fragmentShader={SPILL_FRAGMENT} uniforms={spillUniforms} />
          </mesh>
      </>
      <SealedCave progressRef={seal} />
    </group>
  );
}
