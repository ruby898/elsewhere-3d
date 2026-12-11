import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GroveDock, GroveRiver, MooredBoat } from './GroveRiver';
import { CAVE_CRAGS, Crags, Grotto, type Crag } from './GroveCliffs';
import { GroundCover, GrovePetalRain, PeachCorridor, PeachTree, RidgePines, SouthernVegetation } from './EntranceVegetation';
import { Facets, seededRandom, type Point } from './entranceGeometry';
import { bankHeight, riverCenter, riverEdge } from './entranceLayout';

const SKY_VERTEX = /* glsl */ `
  varying vec3 direction;
  void main() {
    direction = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  varying vec3 direction;
  uniform float time;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.11, 289.17))) * 44513.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  void main() {
    vec3 d = normalize(direction);
    float elevation = max(0., d.y);
    float azimuth = atan(d.x, -d.z);
    vec3 horizon = vec3(.80, .87, .80);
    vec3 high = vec3(.34, .66, .72);
    vec3 color = mix(horizon, high, smoothstep(.0, .43, elevation));
    float morning = exp(-pow((azimuth + .24) * 1.7, 2.) - pow((d.y - .12) * 4.3, 2.));
    color = mix(color, vec3(.98, .87, .73), morning * .72);
    vec2 p = vec2(azimuth * 9.1 + time * .013, d.y * 28. + sin(azimuth * 2.) * 1.5);
    float clouds = .61 * noise(p) + .23 * noise(p * 2.08) + .12 * noise(p * 4.1) + .04 * noise(p * 8.3);
    clouds = smoothstep(.43, .68, clouds) * smoothstep(.015, .12, elevation);
    vec3 cloudColor = vec3(.98, .94, .88);
    color = mix(color, cloudColor, clouds * .83);

    gl_FragColor = vec4(color, 1.);
    #include <colorspace_fragment>
  }
`;

function Sky() {
  const uniforms = useMemo(() => ({ time: { value: 0 } }), []);
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms, vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, side: THREE.BackSide, depthWrite: false,
  }), [uniforms]);
  const dome = useRef<THREE.Mesh>(null);
  useFrame(({ camera, clock }) => {
    dome.current?.position.copy(camera.position);
    uniforms.time.value = clock.elapsedTime;
    material.uniformsNeedUpdate = true;
  });
  return (
    <mesh ref={dome} material={material} renderOrder={-50} frustumCulled={false} raycast={() => null}>
      <sphereGeometry args={[160, 24, 16]} />
    </mesh>
  );
}

interface Ridge {
  profile: [number, number][];
  z: number;
  depth: number;
  tone: string;
  haze: string;
  seed: number;
}

const RIDGES: Ridge[] = [
  { z: -79, depth: 24, tone: '#a8c6b5', haze: '#dce4ce', seed: 9, profile: [
    [-122, 15], [-96, 33], [-80, 37], [-65, 48], [-55, 42], [-47, 40], [-38, 22], [-27, 34], [-18, 39], [-4, 28], [11, 19], [22, 32], [33, 38], [44, 30], [58, 33], [79, 44], [104, 25],
  ] },
  { z: -59, depth: 24, tone: '#8cad9d', haze: '#cae0ce', seed: 22, profile: [
    [-103, 13], [-71, 34], [-61, 41], [-53, 39], [-46, 22], [-38, 28], [-29, 35], [-22, 28], [-13, 21], [-5, 17], [2, 23], [10, 32], [17, 30], [26, 44], [37, 38], [48, 28], [63, 43], [92, 19],
  ] },
  { z: -34, depth: 26, tone: '#759d88', haze: '#c4dbce', seed: 66, profile: [
    [-82, 10], [-58, 21], [-48, 26], [-42, 27], [-36, 23], [-31, 19], [-27, 15], [-21, 18], [-14, 10], [-4, 7], [8, 18], [14, 29], [19, 37], [25, 40], [34, 31], [40, 33], [53, 39], [72, 20],
  ] },
  { z: -10, depth: 16, tone: '#507f72', haze: '#b0cfc5', seed: 48, profile: [
    [-63, 9], [-48, 17], [-40, 20], [-36, 20.5], [-33, 17], [-29, 15], [-25, 16], [-21, 12], [-18, 9], [-14, 6], [-11, 4], [-5, 1],
    [9, 4], [15, 17], [20, 22], [25, 28], [30, 24], [35, 32], [40, 30], [51, 29], [67, 17],
  ] },
  { z: 10, depth: 10, tone: '#40695f', haze: '#779e8d', seed: 78, profile: [
    [-48, 7], [-38, 10], [-33, 13], [-29, 10], [-26, 11], [-23, 9], [-20, 7], [-17, 6], [-14, 4], [-6, 0], [2, 2], [7, 8], [14, 13],
    [19, 19], [23, 22], [28, 20], [33, 23], [39, 19], [48, 15],
  ] },
];

function makeRidges() {
  const facets = new Facets();
  for (const { profile, tone, haze, z, depth, seed } of RIDGES) {
    const random = seededRandom(seed);
    const tint = new THREE.Color(tone), mist = new THREE.Color(haze);
    const bands = [0, .17, .36, .56, .71, .86, 1];
    const slopes = bands.map((t, i) => profile.map(([x, peak], j): Point => {
      const leg = Math.sin(j * 2.32 + seed) * (1 - t);
      return [x + leg * 4.1 + (random() - .5) * (1 - t) * 4.4, -2 + (peak + 2) * t + (random() - .5) * (i === bands.length - 1 ? 0 : 3.2),
        z + depth * (1 - t) + leg * 4 + (random() - .5) * 6];
    }));
    for (let i = 0; i < bands.length - 1; i++) {
      for (let j = 0; j < profile.length - 1; j++) {
        const a = slopes[i][j], b = slopes[i][j + 1], c = slopes[i + 1][j], d = slopes[i + 1][j + 1];
        const faceTint = (height: number) => tint.clone()
          .lerp(mist, Math.max(0, .66 - height * .037) * (.75 + random() * .27))
          .multiplyScalar(.86 + random() * .24);
        facets.triangle(a, b, c, faceTint((a[1] + b[1] + c[1]) / 3));
        facets.triangle(b, d, c, faceTint((b[1] + d[1] + c[1]) / 3));
      }
    }
  }
  return facets.geometry();
}

const HAZE_VERTEX = /* glsl */ `
  varying vec2 p;
  void main() {
    p = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
const HAZE_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 p;
  void main() {
    float wave = .46 + .11 * sin(p.x * 11.2 + time * .044) + .09 * sin(p.x * 23.3 - time * .084);
    float density = exp(-pow((p.y - wave) * 4.6, 2.));
    float fade = smoothstep(.0, .23, p.x) * (1. - smoothstep(.74, 1., p.x));
    vec3 tint = vec3(.83, .93, .88);
    gl_FragColor = vec4(tint, density * fade * .21);
    #include <colorspace_fragment>
  }
`;

function DistantRidges() {
  const geometry = useMemo(makeRidges, []);
  const uniforms = useMemo(() => ({ time: { value: 0 } }), []);
  const haze = useMemo(() => new THREE.ShaderMaterial({
    uniforms, vertexShader: HAZE_VERTEX, fragmentShader: HAZE_FRAGMENT, transparent: true, depthWrite: false,
  }), [uniforms]);
  useFrame(({ clock }) => {
    uniforms.time.value = clock.elapsedTime;
  });
  return (
    <group>
      <mesh geometry={geometry} raycast={() => null}>
        <meshBasicMaterial vertexColors side={THREE.DoubleSide} />
      </mesh>
      {([[-18, 5, -37, 86, 9], [-13, 4, -10, 61, 8], [-14, 1, 10, 47, 4], [-4, 4.5, 49, 32, 9], [0, 2.2, 64, 28, 4]]).map(([x, y, z, width, height]) => (
        <mesh key={z} position={[x, y, z]} material={haze} raycast={() => null}>
          <planeGeometry args={[width, height]} />
        </mesh>
      ))}
    </group>
  );
}

function onBank(side: -1 | 1, offset: number, z: number, lift = 0): Point {
  const x = riverEdge(z, side) + side * offset;
  return [x, bankHeight(x, z, side) + lift, z];
}

const SHORE_ROCKS: Crag[] = [
  { position: onBank(-1, 1.46, 41.6, -.35), size: [1.06, .78, .65], seed: 163 },
  { position: onBank(-1, .44, 40.4, -.20), size: [.71, .46, 1.01], seed: 166 },
  { position: onBank(-1, 1.91, 37.7, -.23), size: [1.4, .76, .96], seed: 181 },
  { position: onBank(-1, .52, 33.8, -.25), size: [.86, .66, .88], seed: 184 },
  { position: onBank(1, .18, 44.2, -.32), size: [.98, .89, 1.31], seed: 132 },
  { position: onBank(1, .55, 40.4, -.23), size: [.58, .60, .86], seed: 131 },
  { position: onBank(1, 6.36, 43.5, -.37), size: [1.46, .98, 1.16], seed: 144 },
  { position: [7.28, 1.63, 28], size: [.52, .52, .64], seed: 625 },
  { position: [7.95, 2.0, 26.7], size: [.86, .98, .89], seed: 629 },
  { position: [2.58, 1.03, 28.15], size: [.94, .86, 1.02], seed: 643 },
  { position: [1.55, .57, 29.55], size: [1.20, .85, .83], seed: 646 },
  { position: [-1.35, .48, 25.72], size: [.77, .82, .62], seed: 654 },
  { position: [-7.03, .46, 29.9], size: [1.26, 1.15, 1.16], seed: 655 },
  { position: [-10.26, .30, 26.8], size: [1.58, 1.46, 1.5], seed: 667 },
  { position: [-12.15, .21, 24.25], size: [1.96, 2.25, 1.98], seed: 669 },
  { position: [-13.65, .34, 22.3], size: [2.24, 3.4, 2.07], seed: 672 },
];

const GROVE_PEACHES: { position: Point; scale: number; rotation: number }[] = [
  { position: onBank(-1, 2.48, 43.8), scale: 1.65, rotation: -.30 },
  { position: onBank(-1, 2.36, 37.65), scale: 1.21, rotation: .42 },
  { position: onBank(-1, 5.1, 34.55), scale: .97, rotation: 1.45 },
  { position: onBank(-1, 2.15, 31.6), scale: .86, rotation: .24 },
  { position: onBank(-1, 6.2, 30.3), scale: 1.04, rotation: .65 },
  { position: onBank(-1, 3.1, 27), scale: .73, rotation: 1.6 },
  { position: onBank(-1, 3.64, 23.34), scale: .61, rotation: .18 },
  { position: onBank(1, 7.20, 42.15), scale: 1.48, rotation: -.21 },
  { position: onBank(1, 5.11, 36.7), scale: 1.07, rotation: -.75 },
  { position: onBank(1, 8.19, 32.4), scale: 1.06, rotation: .40 },
  { position: [7.70, 1.27, 28.61], scale: .60, rotation: .25 },
  { position: [2.14, 1.55, 27.84], scale: .63, rotation: -.32 },
  { position: [8.75, 3.60, 26.65], scale: .59, rotation: .38 },
  { position: [9.2, 5.38, 24.95], scale: .52, rotation: .85 },
  { position: [2.07, 7.0, 22.05], scale: .65, rotation: .45 },
  { position: [4.17, 8.25, 22.86], scale: .49, rotation: .75 },
  { position: [10.47, 8.0, 23.0], scale: .53, rotation: .79 },
  { position: [15.69, 10.66, 24.87], scale: .65, rotation: .25 },
];

const PINES: { position: Point; scale: number }[] = [
  { position: [-12.9, 3.5, 23.2], scale: .78 },
  { position: [-14.1, 3.63, 22.4], scale: .84 },
  { position: [-11.76, 2.37, 24.1], scale: .63 },
  { position: [-10.68, 1.56, 26.5], scale: .50 },
  { position: [-8.27, .7, 24.31], scale: .65 },
  { position: [-1.25, 3.42, 23.54], scale: .62 },
  { position: [1.65, 3.50, 25.01], scale: .63 },
  { position: [1.42, 6.65, 22.5], scale: .79 },
  { position: [4.28, 8.20, 21.65], scale: 1.02 },
  { position: [6.61, 8.59, 21.48], scale: .71 },
  { position: [7.8, 9.1, 20.0], scale: .84 },
  { position: [10.3, 7.15, 24.2], scale: .88 },
  { position: [10.97, 7.78, 23.72], scale: .70 },
  { position: [12.18, 8.02, 24.0], scale: .92 },
  { position: [13.69, 10.57, 22.23], scale: .86 },
  { position: [14.53, 10.74, 21.62], scale: .69 },
  { position: [16.27, 12.0, 23.20], scale: .86 },
  { position: [17.23, 11.50, 23.36], scale: .82 },
  { position: [19.15, 14.14, 21.23], scale: .79 },
  { position: [20.42, 14.51, 20.38], scale: .84 },
  { position: [22.77, 13.57, 22.46], scale: .69 },
  { position: [9.94, 2.27, 27.49], scale: .82 },
  { position: [9.22, 1.46, 29.62], scale: .68 },
  { position: [2.29, 1.69, 29.86], scale: .61 },
  { position: onBank(1, 9.45, 33.59), scale: .91 },
];

const SOUTH_CRAGS: Crag[] = [
  { position: onBank(-1, 8.4, 69.6, -.7), size: [5.8, 5.2, 5.0], seed: 453 },
  { position: onBank(-1, 12, 71, -.7), size: [8.0, 11.7, 7.3], seed: 640 },
  { position: onBank(-1, 20, 65.6, -.7), size: [9.1, 18.5, 12.3], seed: 734 },
  { position: onBank(1, 8, 76, -.7), size: [7.3, 9.3, 7.6], seed: 285 },
  { position: onBank(1, 14, 72.3, -.7), size: [8, 12.8, 10.3], seed: 608 },
  { position: onBank(1, 24, 67.2, -.7), size: [10.9, 21.2, 12.2], seed: 71 },
  ...Array.from({ length: 32 }, (_, index): Crag => {
    const random = seededRandom(723 + index * 6567);
    const z = 67.9 + random() * 24;
    const size = .32 + random() ** 1.8 * 1.8;
    return { position: onBank(index % 2 ? 1 : -1, .58 + random() * 5.9, z, -.29),
      size: [size * 1.3, size * .68, size * .83], seed: index * 55 + 41 };
  }),
];

const SOUTH_RIDGE_TREES = SOUTH_CRAGS.slice(0, 6).flatMap(({ position, size, seed }, i) => {
  const random = seededRandom(seed + 555);
  return Array.from({ length: 9 }, () => {
    const angle = random() * 2 * Math.PI;
    const r = Math.sqrt(random()) * .52;
    return {
      position: [position[0] + Math.sin(angle) * size[0] * r, position[1] + size[1] * .96,
        position[2] + Math.cos(angle) * size[2] * r] as Point,
      scale: 1 + random() * (i < 3 ? 1.4 : 2),
    };
  });
});

const RAY_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 p;
  void main() {
    float edge = pow(max(0., 1. - abs(p.x * 2. - 1.)), 2.8);
    float ribbon = pow(.38 + .62 * sin(p.x * 16. + time * .17) * sin(p.x * 16. + time * .17), 2.);
    float lengthFade = smoothstep(0., .27, p.y) * (1. - smoothstep(.72, 1., p.y));
    gl_FragColor = vec4(1., .77, .45, edge * lengthFade * (.12 + ribbon * .12));
  }
`;

function MorningRays() {
  const uniforms = useMemo(() => ({ time: { value: 0 } }), []);
  useFrame(({ clock }) => { uniforms.time.value = clock.elapsedTime; });
  return (
    <group>
      {[47.1, 51.7, 55.3, 59.8, 63.8].flatMap((z, i) =>
        [0, 1, 2].map(j => (
          <mesh key={`${z}-${j}`} position={[riverCenter(z) - .62 + j * .85, 3.03, z - j * .28]}
            rotation={[.06, ((i + j) % 2) * .23, -.40 - j * .073]} raycast={() => null}>
            <planeGeometry args={[.76 + j * .48, 6.2 + j * .67]} />
            <shaderMaterial vertexShader={HAZE_VERTEX} fragmentShader={RAY_FRAGMENT} uniforms={uniforms}
              transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
          </mesh>
        )),
      )}
    </group>
  );
}

const BEND_PEACHES: { position: Point; scale: number; rotation: number }[] = [
  { position: onBank(-1, 2.35, 63.4), scale: 1.04, rotation: .35 },
  { position: onBank(1, 2.85, 64.8), scale: .92, rotation: -.52 },
  { position: onBank(-1, 3.85, 66.8), scale: .80, rotation: 1.15 },
];

export function OuterGrove({ caveSealed, actor, sealProgressRef }: {
  caveSealed: boolean;
  actor: RefObject<THREE.Vector3>;
  sealProgressRef?: RefObject<number>;
}) {
  const south = useRef<THREE.Group>(null);
  const corridor = useRef<THREE.Group>(null);
  const moored = useRef<THREE.Group>(null);
  useFrame(() => {
    const z = actor.current.z;
    if (south.current) south.current.visible = !caveSealed && z > 46;
    if (corridor.current) corridor.current.visible = !caveSealed;
    if (moored.current) moored.current.visible = caveSealed;
  }, -1);
  return (
    <group>
      <Sky />
      <DistantRidges />
      <GroveRiver calm={caveSealed} />
      <group>
        <GroveDock />
        <group ref={moored} visible={caveSealed}><MooredBoat /></group>
        <Crags rocks={CAVE_CRAGS} />
        <Crags rocks={SHORE_ROCKS} />
        <Grotto caveSealed={caveSealed} actor={actor} sealProgressRef={sealProgressRef} />
        {GROVE_PEACHES.map(({ position, scale, rotation }, i) => (
          <PeachTree key={i} seed={i * 41 + 37} position={position} scale={scale} rotation={rotation} />
        ))}
        <RidgePines trees={PINES} />
      </group>
      <group ref={south} visible={!caveSealed}>
        <Crags rocks={SOUTH_CRAGS} />
        <RidgePines trees={SOUTH_RIDGE_TREES} />
        <SouthernVegetation />
      </group>
      <GroundCover />
      {!caveSealed && (
        <group ref={corridor}>
          <PeachCorridor />
          {BEND_PEACHES.map(({ position, scale, rotation }, i) => (
            <PeachTree key={i} seed={i * 73 + 509} position={position} scale={scale} rotation={rotation} />
          ))}
          <MorningRays />
        </group>
      )}
      <GrovePetalRain calm={caveSealed} />
    </group>
  );
}
