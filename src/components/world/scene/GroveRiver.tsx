import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  bankHeight, CORRIDOR_START_Z, GROVE_FAR_EDGE, GROVE_NEAR_EDGE, riverEdge,
  STEPS_BEGIN_Z, trailCenter, WATER_LEVEL,
} from './entranceLayout';
import { Facets, petalGeometry, seededRandom, type Point } from './entranceGeometry';

const BANK_GREEN = ['#648d55', '#749858', '#80a460', '#528f62', '#55936b', '#7da467', '#6c9b67', '#59946b'];
const WATERLINE = ['#545f54', '#68786b', '#607466', '#6a7861', '#819179', '#77907c'];
const TRAIL = ['#80945a', '#8da263', '#97a567', '#849e62', '#a0ab71'];
const bankMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
const woodMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .91, side: THREE.DoubleSide });

function createBank(side: -1 | 1) {
  const random = seededRandom(side + 830);
  const mesh = new Facets();
  const meshRows: Point[][] = [];
  const edgeOffsets = [0, .33, .76, 1.25, 1.85, 2.6, 3.55, 4.65, 5.95, 7.6, 9.7, 12.4, 16, 21, 28, 39, 50];
  for (let row = 0; row < 163; row++) {
    const z = THREE.MathUtils.lerp(GROVE_FAR_EDGE - 5, GROVE_NEAR_EDGE, row / 162);
    meshRows.push(edgeOffsets.map((offset, col) => {
      const pz = z + (col === 0 ? 0 : (random() - .5) * .37);
      const x = riverEdge(pz, side) + side * (offset + (col <= 1 ? 0 : (random() - .5) * .46));
      return [x, bankHeight(x, pz, side) + (col < 3 ? 0 : (random() - .5) * .10), pz];
    }));
  }
  for (let row = 0; row < meshRows.length - 1; row++) {
    for (let col = 0; col < edgeOffsets.length - 1; col++) {
      const a = meshRows[row][col], b = meshRows[row][col + 1];
      const c = meshRows[row + 1][col], d = meshRows[row + 1][col + 1];
      const face = (p: Point, q: Point, r: Point) => {
        const x = (p[0] + q[0] + r[0]) / 3;
        const z = (p[2] + q[2] + r[2]) / 3;
        const nearTrail = side === 1 && z < 45 && z > STEPS_BEGIN_Z && Math.abs(x - trailCenter(z)) < 1.08 + random() * .32;
        const palette = col < 2 ? WATERLINE : nearTrail ? TRAIL : BANK_GREEN;
        mesh.triangle(p, side === 1 ? r : q, side === 1 ? q : r, palette[Math.floor(random() * palette.length)]);
      };
      if ((row + col) % 2) {
        face(a, b, c);
        face(c, b, d);
      } else {
        face(a, b, d);
        face(a, d, c);
      }
    }
  }
  return mesh.geometry();
}

function createStream() {
  const mesh = new Facets();
  const random = seededRandom(3811);
  const rows: { point: Point; uv: [number, number] }[][] = [];
  for (let row = 0; row < 164; row++) {
    const z = THREE.MathUtils.lerp(GROVE_FAR_EDGE - 5, GROVE_NEAR_EDGE + 1, row / 163);
    rows.push(Array.from({ length: 13 }, (_, col) => {
      const u = col / 12;
      const pz = z + (col === 0 || col === 12 ? 0 : (random() - .5) * .40);
      const x = THREE.MathUtils.lerp(riverEdge(pz, -1) - .17, riverEdge(pz, 1) + .17, u);
      return { point: [x, WATER_LEVEL, pz], uv: [u, pz] };
    }));
  }
  for (let row = 0; row < rows.length - 1; row++) {
    for (let col = 0; col < 12; col++) {
      const a = rows[row][col], b = rows[row][col + 1];
      const c = rows[row + 1][col], d = rows[row + 1][col + 1];
      const face = (p: typeof a, q: typeof a, r: typeof a) => {
        const shade = new THREE.Color().setScalar(.69 + random() * .31);
        mesh.triangle(p.point, r.point, q.point, shade, [...p.uv, ...r.uv, ...q.uv]);
      };
      if ((row + col) % 2) {
        face(a, b, c);
        face(c, b, d);
      } else {
        face(a, b, d);
        face(a, d, c);
      }
    }
  }
  return mesh.geometry();
}

const WATER_VERTEX = /* glsl */ `
  varying vec2 stream;
  varying vec3 surface;
  varying float facet;
  uniform float time;
  attribute vec3 color;

  void main() {
    stream = uv;
    facet = color.r;
    vec3 p = position;
    p.y += .028 * sin(p.z * 1.85 - time * 2.0 + sin(p.x * 1.35))
      + .018 * cos(p.x * 2.4 + p.z * 1.25 - time * 1.55);
    surface = p;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }
`;

const WATER_FRAGMENT = /* glsl */ `
  varying vec2 stream;
  varying vec3 surface;
  varying float facet;
  uniform float time;

  void main() {
    float edge = min(stream.x, 1. - stream.x);
    float deep = smoothstep(.02, .36, edge);
    vec3 shallow = vec3(.23, .54, .45);
    vec3 channel = vec3(.12, .50, .57);
    float lightStripe = 1. - smoothstep(.04, .54, abs(stream.x - (.52 + .12 * sin(surface.z * .26))));
    vec3 sky = vec3(.60, .83, .85);

    // Real-time animated low-poly facet shimmer (no frozen checkerboard tiles, no white dashes)
    vec3 faceN = normalize(cross(dFdx(surface), dFdy(surface)));
    if (faceN.y < 0.) faceN = -faceN;
    float sunDot = dot(faceN, normalize(vec3(-.26, .91, .31)));
    float facetLift = clamp((sunDot - .87) * 1.2, -.075, .095);
    float crestGlint = pow(max(0., dot(faceN, normalize(vec3(-.20, .94, .26)))), 22.);

    vec3 color = mix(shallow, channel, deep);
    color = mix(color, sky, (.14 + .24 * lightStripe) * (.55 + facetLift * 3.2));
    color *= 1. + facetLift * .85;

    vec3 crest = vec3(.80, .93, .93);
    color = mix(color, crest, crestGlint * (.14 + .22 * lightStripe));

    float shadow = exp(-pow((surface.x - 1.2) * .73, 2.) - pow((surface.z - 40.2) * .63, 2.));
    color *= 1. - .40 * shadow;

    float canopy = smoothstep(43., 47., surface.z) * (1. - smoothstep(62., 66., surface.z));
    float dapple = .43 + .57 * sin(surface.z * 1.8 - surface.x * 1.34) * cos(surface.x * 2.1 + surface.z * .67);
    color *= 1. - canopy * (.14 + dapple * .24);
    color += canopy * smoothstep(.42, .94, 1. - dapple) * vec3(.14, .095, .035);

    float glint = exp(-pow((stream.x - .90) * 9., 2.) - pow((surface.z - 29.) * .18, 2.));
    color = mix(color, vec3(.89, .62, .30), glint * .08 * (crestGlint + .25));

    // Gentle shoreline foam hugging both banks
    float strand = abs(edge - (.036 + .010 * sin(surface.z * 2.2 - time * 1.6)));
    float foam = (1. - smoothstep(.004, .018, strand)) * .52;
    color = mix(color, crest, foam);
    color *= .74 + .26 * smoothstep(0., .026, edge);
    gl_FragColor = vec4(color, 1.);
    #include <colorspace_fragment>
  }
`;

export function createFishParts() {
  const body = new Facets();
  const tail = new Facets();
  // Smooth closed low-poly koi body along +Z (nose at +0.26, peduncle at -0.18).
  const rings: { z: number; rx: number; ry: number; color: [string, string] }[] = [
    { z: .24, rx: .032, ry: .024, color: ['#f59e56', '#f7b979'] },
    { z: .14, rx: .082, ry: .062, color: ['#ef6c48', '#f6ba76'] },
    { z: .01, rx: .094, ry: .070, color: ['#f7f0df', '#f4a862'] },
    { z: -.10, rx: .062, ry: .052, color: ['#ec6a45', '#f5b672'] },
    { z: -.19, rx: .024, ry: .028, color: ['#f39652', '#f7c587'] },
  ];
  const nose: Point = [0, .004, .28];
  const sides = 6;
  const ringPoints = rings.map(({ z, rx, ry }) =>
    Array.from({ length: sides }, (_, i): Point => {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 6;
      return [Math.cos(a) * rx, Math.sin(a) * ry, z];
    }),
  );
  // Nose cap
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    body.triangle(nose, ringPoints[0][next], ringPoints[0][i], rings[0].color[i % 2]);
  }
  // Body segments
  for (let r = 0; r < ringPoints.length - 1; r++) {
    const a = ringPoints[r], b = ringPoints[r + 1];
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      const topSide = a[i][1] >= 0 || b[i][1] >= 0;
      const col = topSide ? rings[r + 1].color[i % 2] : '#f8e6c6';
      body.quad(a[i], a[next], b[next], b[i], col);
    }
  }
  // Dorsal fin ridge on top
  const d0: Point = [0, .062, .06], d1: Point = [0, .118, -.03], d2: Point = [0, .048, -.12];
  body.triangle(d0, d1, d2, '#f9c78b');
  body.triangle(d0, d2, d1, '#f4a464');
  // Pectoral side fins (double-sided)
  for (const s of [-1, 1]) {
    const rootF: Point = [s * .076, -.010, .09];
    const rootB: Point = [s * .074, -.016, .00];
    const tip: Point = [s * .175, -.026, -.045];
    body.triangle(rootF, tip, rootB, '#f7d29d');
    body.triangle(rootF, rootB, tip, '#f2b778');
  }
  // Animated forked tail fin centered at local origin (mounted at z = -0.18).
  const baseT: Point = [0, .024, 0];
  const baseB: Point = [0, -.024, 0];
  const topTip: Point = [0, .092, -.17];
  const notch: Point = [0, .004, -.105];
  const botTip: Point = [0, -.082, -.17];
  tail.triangle(baseT, topTip, notch, '#f49a5a');
  tail.triangle(baseT, notch, topTip, '#f7ba7d');
  tail.triangle(baseT, notch, baseB, '#f7ba7d');
  tail.triangle(baseT, baseB, notch, '#f49a5a');
  tail.triangle(baseB, notch, botTip, '#f49a5a');
  tail.triangle(baseB, botTip, notch, '#f7ba7d');
  return { body: body.geometry(), tail: tail.geometry() };
}

export const fishEyeMat = new THREE.MeshBasicMaterial({ color: '#1f2326' });
export const fishShadowGeo = new THREE.CircleGeometry(.21, 10).rotateX(-Math.PI / 2);
export const fishShadowMat = new THREE.MeshBasicMaterial({ color: '#1b5d5e', transparent: true, opacity: .24, depthWrite: false });

const STREAM_FISH = [
  { z0: 76.5, span: 11, lane: -.24, speed: .10, phase: .4, scale: 1.05, color: '#ffffff' },
  { z0: 73.0, span: 9, lane: .20, speed: .12, phase: 2.1, scale: .88, color: '#ffe8d2' },
  { z0: 67.8, span: 10, lane: -.18, speed: .09, phase: 3.7, scale: .96, color: '#ffd9c0' },
  { z0: 60.8, span: 12, lane: .24, speed: .11, phase: 1.2, scale: 1.02, color: '#ffffff' },
  { z0: 54.5, span: 11, lane: -.26, speed: .10, phase: 4.9, scale: .92, color: '#ffe4c9' },
  { z0: 48.2, span: 9, lane: .16, speed: .12, phase: 2.8, scale: .98, color: '#ffffff' },
  { z0: 41.0, span: 8, lane: -.18, speed: .09, phase: .9, scale: 1.04, color: '#ffe8d2' },
  { z0: 36.8, span: 7, lane: .12, speed: .11, phase: 4.2, scale: .90, color: '#ffd9c0' },
];

export function GroveRiver({ calm }: { calm: boolean }) {
  const left = useMemo(() => createBank(-1), []);
  const right = useMemo(() => createBank(1), []);
  const stream = useMemo(createStream, []);
  const fishParts = useMemo(createFishParts, []);
  const petals = useRef<THREE.InstancedMesh>(null);
  const fishGroups = useRef<(THREE.Group | null)[]>([]);
  const fishTails = useRef<(THREE.Mesh | null)[]>([]);
  const floatPetal = useMemo(petalGeometry, []);
  const transform = useMemo(() => new THREE.Object3D(), []);
  const uniforms = useMemo(() => ({ time: { value: 0 } }), []);
  const water = useMemo(() => new THREE.ShaderMaterial({
    uniforms, vertexShader: WATER_VERTEX, fragmentShader: WATER_FRAGMENT,
  }), [uniforms]);
  const floats = useMemo(() => {
    const random = seededRandom(491);
    if (calm) {
      return Array.from({ length: 56 }, () => ({
        start: random(),
        band: 'north' as const,
        u: .10 + random() * .80,
        phase: random() * 6.28,
        size: .075 + random() * .095,
      }));
    }
    return Array.from({ length: 280 }, (_, i) => ({
      start: random(),
      band: i < 55 ? ('downstream' as const) : i < 230 ? ('corridor' as const) : ('north' as const),
      u: .08 + random() * .84,
      phase: random() * 6.28,
      size: .08 + random() * .115,
    }));
  }, [calm]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    uniforms.time.value = t;
    water.uniformsNeedUpdate = true;
    STREAM_FISH.forEach((f, idx) => {
      const fish = fishGroups.current[idx];
      if (!fish) return;
      const cycle = t * f.speed + f.phase;
      const z = f.z0 + Math.sin(cycle) * (f.span * .5);
      const dz = Math.cos(cycle) * (f.span * .5) * f.speed;
      const u = .5 + f.lane + Math.sin(t * .65 + f.phase * 1.7) * .11;
      const x = THREE.MathUtils.lerp(riverEdge(z, -1) + .55, riverEdge(z, 1) - .55, u);
      const nextZ = z + (dz >= 0 ? .22 : -.22);
      const nextX = THREE.MathUtils.lerp(riverEdge(nextZ, -1) + .55, riverEdge(nextZ, 1) - .55, u);
      const wag = Math.sin(t * 8.5 + f.phase * 2.1);
      fish.position.set(x, WATER_LEVEL + .046 + Math.sin(t * 2.2 + f.phase) * .010, z);
      fish.rotation.y = Math.atan2(nextX - x, nextZ - z) + wag * .09;
      const tail = fishTails.current[idx];
      if (tail) tail.rotation.y = -wag * .46;
    });
    if (!petals.current) return;
    floats.forEach((p, i) => {
      const zMin = p.band === 'downstream' ? CORRIDOR_START_Z - 2 : p.band === 'corridor' ? 43 : 22;
      const span = p.band === 'downstream' ? 19 : p.band === 'corridor' ? CORRIDOR_START_Z - 42.5 : 22;
      const progress = (p.start + t * (.42 + p.u * .20) / span) % 1;
      const z = zMin + progress * span;
      const x = THREE.MathUtils.lerp(riverEdge(z, -1), riverEdge(z, 1), p.u + Math.sin(t * .9 + p.phase) * .018);
      transform.position.set(x, WATER_LEVEL + .036 + Math.sin(z * 1.9 - t * 2.2 + Math.sin(x * 1.6)) * .018, z);
      const tailFade = p.band === 'downstream' ? 1 - THREE.MathUtils.smoothstep(progress, .35, 1) : 1;
      const fade = THREE.MathUtils.smoothstep(progress, 0, .06) * (1 - THREE.MathUtils.smoothstep(progress, .92, 1)) * tailFade;
      const size = p.size * fade * (p.band === 'corridor' ? .82 : 1);
      transform.scale.set(size, size * .65, size);
      transform.rotation.set(.1 * Math.sin(t + p.phase), p.phase + t * .18, 0);
      transform.updateMatrix();
      petals.current?.setMatrixAt(i, transform.matrix);
    });
    petals.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <mesh geometry={left} material={bankMaterial} receiveShadow />
      <mesh geometry={right} material={bankMaterial} receiveShadow />
      <mesh geometry={stream} material={water} />
      {STREAM_FISH.map((f, idx) => (
        <group
          key={idx}
          ref={el => { fishGroups.current[idx] = el; }}
          scale={[f.scale, f.scale * .76, f.scale]}
        >
          <mesh geometry={fishParts.body} raycast={() => null}>
            <meshStandardMaterial color={f.color} vertexColors roughness={.48} flatShading />
          </mesh>
          <mesh
            ref={el => { fishTails.current[idx] = el; }}
            position={[0, 0, -.18]}
            geometry={fishParts.tail}
            raycast={() => null}
          >
            <meshStandardMaterial color={f.color} vertexColors roughness={.5} flatShading side={THREE.DoubleSide} />
          </mesh>
          {[-1, 1].map(s => (
            <mesh key={s} position={[s * .055, .022, .185]} material={fishEyeMat} raycast={() => null}>
              <sphereGeometry args={[.013, 6, 5]} />
            </mesh>
          ))}
          <mesh position={[0, -.032, .02]} scale={[.75, 1, 1.35]} geometry={fishShadowGeo} material={fishShadowMat} raycast={() => null} />
        </group>
      ))}
      <instancedMesh key={calm ? 'calm-float' : 'open-float'} ref={petals} args={[floatPetal, undefined, floats.length]} frustumCulled={false}>
        <meshStandardMaterial color="#f8b0c1" vertexColors side={THREE.DoubleSide} roughness={.92} />
      </instancedMesh>
    </group>
  );
}

const HULL_WIDTHS = [.045, .29, .53, .69, .73, .69, .53, .29, .045];
function hullRing(tier: number, side: number, i: number): Point {
  const t = i / (HULL_WIDTHS.length - 1);
  const upward = Math.pow(Math.abs(t * 2 - 1), 3);
  const y = [-.25, -.06, .20, .37, .42][tier] + upward * (.17 + tier * .035);
  const w = HULL_WIDTHS[i] * [.63, .77, .93, 1, 1.02][tier];
  return [side * w, y, (t - .5) * 3.78];
}

function createHull() {
  const wood = new Facets();
  const exterior = ['#785234', '#97653e', '#b6834d', '#d4a86c'];
  const interior = ['#593b29', '#6f4b31', '#9c6b42', '#d5a669'];
  for (const direction of [-1, 1]) {
    for (let tier = 0; tier < 4; tier++) {
      for (let i = 0; i < HULL_WIDTHS.length - 1; i++) {
        const a = hullRing(tier, direction, i);
        const b = hullRing(tier, direction, i + 1);
        const c = hullRing(tier + 1, direction, i + 1);
        const d = hullRing(tier + 1, direction, i);
        if (direction > 0) wood.quad(a, d, c, b, exterior[tier]);
        else wood.quad(a, b, c, d, exterior[tier]);
        if (tier === 3) continue;
        a[0] -= .065 * direction;
        b[0] -= .065 * direction;
        c[0] -= .065 * direction;
        d[0] -= .065 * direction;
        if (direction > 0) wood.quad(a, b, c, d, interior[tier]);
        else wood.quad(a, d, c, b, interior[tier]);
      }
    }
  }
  for (let i = 0; i < HULL_WIDTHS.length - 1; i++) {
    wood.quad(hullRing(0, -1, i), hullRing(0, -1, i + 1), hullRing(0, 1, i + 1), hullRing(0, 1, i), '#715139');
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < HULL_WIDTHS.length - 1; i++) {
      const a = hullRing(4, side, i);
      const b = hullRing(4, side, i + 1);
      wood.quad(a, b, [b[0] - side * .084, b[1] - .036, b[2]], [a[0] - side * .084, a[1] - .036, a[2]], '#d8b47d');
    }
  }
  return wood.geometry();
}

const oarWood = new THREE.MeshStandardMaterial({ color: '#b7814d', roughness: .9, flatShading: true });
const oarEdge = new THREE.MeshStandardMaterial({ color: '#d2a273', roughness: .88, flatShading: true });
const shaft = new THREE.CylinderGeometry(.028, .034, 1.65, 7).translate(0, .675, 0);
const bladeOutline = new THREE.Shape();
bladeOutline.moveTo(-.037, 1.37);
bladeOutline.lineTo(-.117, 1.55);
bladeOutline.lineTo(-.143, 1.95);
bladeOutline.lineTo(-.083, 2.04);
bladeOutline.lineTo(.075, 2.04);
bladeOutline.lineTo(.143, 1.97);
bladeOutline.lineTo(.121, 1.58);
bladeOutline.lineTo(.037, 1.37);
const blade = new THREE.ExtrudeGeometry(bladeOutline, {
  depth: .028, bevelThickness: .012, bevelSize: .013, bevelSegments: 1, steps: 1,
}).translate(0, 0, -.014);

export function BoatOar({ oar }: { oar?: React.Ref<THREE.Group> }) {
  return (
    <group ref={oar}>
      <mesh geometry={shaft} material={oarWood} castShadow />
      <mesh geometry={blade} material={oarEdge} castShadow />
    </group>
  );
}

export function BoatHull() {
  const hull = useMemo(createHull, []);
  return (
    <>
      <mesh geometry={hull} material={woodMaterial} castShadow receiveShadow />
      {[-.94, -.10, .80].map((z, i) => (
        <mesh key={z} position={[0, .227, z]} castShadow receiveShadow>
          <boxGeometry args={[i === 1 ? 1.33 : 1.04, .08, .24]} />
          <meshStandardMaterial color={i === 1 ? '#bb8b55' : '#b88552'} roughness={.90} />
        </mesh>
      ))}
      {[-.83, -.40, .45, .87].map(z => (
        <mesh key={z} position={[0, -.14, z]} receiveShadow>
          <boxGeometry args={[1.01, .045, .09]} />
          <meshStandardMaterial color="#aa7b51" roughness={.9} />
        </mesh>
      ))}
      {[-.69, .69].map(x => (
        <mesh key={x} position={[x, .471, .16]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[.057, .019, 5, 9, Math.PI * 1.62]} />
          <meshStandardMaterial color="#684b32" />
        </mesh>
      ))}
    </>
  );
}

export function RestingOars() {
  return (
    <>
      {[-.34, .34].map(x => (
        <group key={x} position={[x, .355, -1.02]} rotation={[Math.PI / 2, 0, 0]}>
          <BoatOar />
        </group>
      ))}
    </>
  );
}

export function GroveDock() {
  const dockZ = 39.8;
  const dockX = riverEdge(dockZ, 1) + .16;
  return (
    <group position={[dockX, .27, dockZ]} rotation-y={-.11}>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[(i - 3.5) * .268, .09 + (i % 3) * .008, 0]} castShadow receiveShadow>
          <boxGeometry args={[.249, .12, 1.26 + Math.sin(i * 2.7) * .055]} />
          <meshStandardMaterial color={['#a57a4f', '#ba8e5b', '#c29b66'][i % 3]} roughness={.96} />
        </mesh>
      ))}
      {[-.51, .51].map(z => (
        <mesh key={z} position={[0, -.015, z]} castShadow>
          <boxGeometry args={[2.18, .135, .15]} />
          <meshStandardMaterial color="#785639" />
        </mesh>
      ))}
      {[-.93, .91].flatMap(x => [-.39, .39].map(z => (
        <mesh key={`${x},${z}`} position={[x, -.20, z]} castShadow receiveShadow>
          <cylinderGeometry args={[.087, .105, 1.08, 6]} />
          <meshStandardMaterial color="#765537" flatShading />
        </mesh>
      )))}
    </group>
  );
}

export function MooredBoat() {
  const dockZ = 39.8;
  const dockX = riverEdge(dockZ, 1) + .16;
  const boatZ = 40.15;
  const boatX = riverEdge(dockZ, 1) - 1.72;
  const boat = useRef<THREE.Group>(null);
  const rope = useMemo(() => {
    const end = new THREE.Vector3(boatX + .73, WATER_LEVEL + .39, boatZ + .42);
    const start = new THREE.Vector3(dockX - .99, .40, dockZ + .29);
    const sag = start.clone().lerp(end, .52);
    sag.y -= .16;
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([start, sag, end]), 10, .018, 5, false);
  }, [boatX, boatZ, dockX, dockZ]);
  useFrame(({ clock }) => {
    if (!boat.current) return;
    boat.current.position.y = WATER_LEVEL + Math.sin(clock.elapsedTime * 1.35) * .021;
    boat.current.rotation.z = Math.sin(clock.elapsedTime * 1.1) * .017;
  });
  return (
    <>
      <group ref={boat} position={[boatX, WATER_LEVEL, boatZ]} rotation-y={Math.PI - .11}>
        <BoatHull />
        <RestingOars />
      </group>
      <mesh geometry={rope}><meshStandardMaterial color="#997a53" roughness={1} /></mesh>
    </>
  );
}
