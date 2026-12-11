import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { soundscape } from '../audio/soundscape';
import { Facets, seededRandom, type Point } from './entranceGeometry';
import { createFishParts, fishEyeMat, fishShadowGeo, fishShadowMat } from './GroveRiver';
import { rock, rod, villageMaterial } from './villageGeometry';
import { WATER_LEVEL, shoreDistance } from './villageLayout';

const vertex = /* glsl */ `
  #include <fog_pars_vertex>
  uniform float time;
  attribute float depth;
  attribute float facet;
  varying vec3 waterPoint;
  varying vec3 wavePos;
  varying float shallows;
  void main() {
    waterPoint = position;
    shallows = depth;
    vec3 point = position;
    point.y += sin(point.z * 1.9 - time * 1.35 + sin(point.x * 1.1)) * 0.026
      + cos(point.x * 2.1 + point.z * 1.15 - time * 1.05) * .018;
    wavePos = point;
    vec4 mvPosition = modelViewMatrix * vec4(point, 1.);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragment = /* glsl */ `
  #include <fog_pars_fragment>
  uniform float time;
  varying vec3 waterPoint;
  varying vec3 wavePos;
  varying float shallows;

  void main() {
    if (shallows < -.25) discard;
    vec2 p = waterPoint.xz;
    float deep = smoothstep(.03, 2.6, shallows);
    float pool = max(0., 1. - length((p - vec2(12.8, -10.6)) / vec2(5., 5.8)));

    // Real-time animated low-poly facet normal from the waving triangle surface
    vec3 faceN = normalize(cross(dFdx(wavePos), dFdy(wavePos)));
    if (faceN.y < 0.) faceN = -faceN;
    float sunDot = dot(faceN, normalize(vec3(.30, .91, .28)));
    // Soft, gentle dynamic facet shimmer (+-6%) instead of harsh static checkerboard tiles
    float facetLift = clamp((sunDot - .88) * 1.15, -.075, .085);
    float crestGlint = pow(max(0., dot(faceN, normalize(vec3(.24, .94, .24)))), 26.) * .16;

    vec3 color = mix(vec3(.34, .64, .51), vec3(.081, .46, .51), deep);
    color = mix(color, vec3(.46, .68, .71), pool * .45);
    color *= 1. + facetLift;
    color += vec3(.65, .82, .82) * crestGlint * (.7 + pool * .5);

    // Soft shoreline foam line hugging shallow banks
    float edgeWave = .045 * sin(p.x * 1.7 + p.y * 1.4 - time * 1.2);
    float shoreFoam = (1. - smoothstep(.0, .18, shallows + edgeWave)) * .32;
    color = mix(color, vec3(.80, .92, .91), shoreFoam);

    gl_FragColor = vec4(color, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

function surface() {
  const random = seededRandom(885);
  const positions: number[] = [], depths: number[] = [], facets: number[] = [];
  const grid: Point[][] = Array.from({ length: 96 }, (_, j) => (
    Array.from({ length: 71 }, (_, i) => [
      -18 + i * .55 + (random() - .5) * .3, WATER_LEVEL, -24 + j * .55 + (random() - .5) * .3,
    ])
  ));
  for (let iz = 0; iz < grid.length - 1; iz++) {
    for (let ix = 0; ix < grid[iz].length - 1; ix++) {
      const a = grid[iz][ix], b = grid[iz + 1][ix], c = grid[iz + 1][ix + 1], d = grid[iz][ix + 1];
      for (const triangle of [[a, b, c], [a, c, d]]) {
        const depth = triangle.map(([x, , z]) => -shoreDistance(x, z));
        if (Math.max(...depth) < -.30) continue;
        positions.push(...triangle.flat());
        depths.push(...depth);
        const shade = random();
        facets.push(shade, shade, shade);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('depth', new THREE.Float32BufferAttribute(depths, 1));
  geometry.setAttribute('facet', new THREE.Float32BufferAttribute(facets, 1));
  return geometry;
}

function lilyPads() {
  const facets = new Facets();
  const random = seededRandom(785);
  const colors = ['#598453', '#6e984b', '#728e44', '#719f58', '#84a35a'];
  const patches: [number, number, number][] = [[15.45, -11.6, 25], [9.54, -7.8, 13], [13.6, -14.6, 12], [-12.6, 16.8, 14]];
  for (const [cx, cz, count] of patches) {
    for (let i = 0; i < count; i++) {
      const x = cx + (random() - .5) * 3.5, z = cz + (random() - .5) * 2.6;
      if (shoreDistance(x, z) > -.38) continue;
      const radius = .075 + random() * .19, rotation = random() * Math.PI * 2;
      const center: Point = [x, WATER_LEVEL + .041, z];
      for (let facet = 0; facet < 8; facet++) {
        const at = (n: number): Point => [x + Math.cos(rotation + n * .72) * radius, WATER_LEVEL + .031,
          z + Math.sin(rotation + n * .72) * radius];
        facets.triangle(center, at(facet + 1), at(facet), colors[(facet + i) % colors.length]);
      }
      if (i % 7 === 0) {
        rod(facets, [x, WATER_LEVEL, z], [x, .32, z], .016, '#66834a', .009, 4);
        rock(facets, [x, .332, z], [.092, .042, .083], '#f4bec0');
      }
    }
  }
  return facets.geometry();
}

const POND_FISH = [
  { cx: 11.4, cz: -10.8, rx: 2.3, rz: 2.6, speed: .24, phase: .2, scale: 1.08, color: '#ffffff', dir: 1 },
  { cx: 12.6, cz: -10.4, rx: 1.9, rz: 2.2, speed: .28, phase: 2.1, scale: .92, color: '#ffe4c9', dir: -1 },
  { cx: 11.8, cz: -12.2, rx: 2.1, rz: 1.8, speed: .22, phase: 4.0, scale: 1.0, color: '#ffd9c0', dir: 1 },
  { cx: 10.6, cz: -9.8, rx: 1.6, rz: 2.1, speed: .26, phase: 1.1, scale: .88, color: '#ffffff', dir: -1 },
  { cx: 13.4, cz: -11.5, rx: 1.5, rz: 2.0, speed: .25, phase: 3.3, scale: .95, color: '#ffe8d2', dir: 1 },
  { cx: 11.9, cz: -8.6, rx: 1.8, rz: 1.5, speed: .29, phase: 5.1, scale: .86, color: '#ffd9c0', dir: -1 },
  { cx: 12.3, cz: -13.1, rx: 1.6, rz: 1.4, speed: .23, phase: 2.7, scale: .94, color: '#ffffff', dir: 1 },
  { cx: 10.2, cz: -11.9, rx: 1.4, rz: 1.8, speed: .27, phase: .8, scale: .9, color: '#ffe4c9', dir: -1 },
];

interface Bubble {
  active: boolean;
  age: number;
  delay: number;
  life: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  phase: number;
}

const BUBBLE_POOL = 24;

export function VillageWater() {
  const water = useMemo(surface, []);
  const pads = useMemo(lilyPads, []);
  const fishParts = useMemo(createFishParts, []);
  const bubbleGeo = useMemo(() => new THREE.SphereGeometry(1, 8, 7), []);
  const fishGroups = useRef<(THREE.Group | null)[]>([]);
  const fishTails = useRef<(THREE.Mesh | null)[]>([]);
  const fishExcited = useRef<number[]>(POND_FISH.map(() => 0));
  const bubbleMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const bubbles = useRef<Bubble[]>(
    Array.from({ length: BUBBLE_POOL }, () => ({
      active: false, age: 0, delay: 0, life: 1.4, x: 0, y: -10, z: 0, vx: 0, vy: .7, vz: 0, size: .05, phase: 0,
    })),
  );
  const nextBubble = useRef(0);
  const uniforms = useMemo(() => THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 } }]), []);

  const blowBubbles = (idx: number, event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta > 8) return;
    const fish = fishGroups.current[idx];
    if (!fish) return;
    fishExcited.current[idx] = 1;
    soundscape.playBubble();
    const heading = fish.rotation.y;
    const mouthX = fish.position.x + Math.sin(heading) * .26 * POND_FISH[idx].scale;
    const mouthZ = fish.position.z + Math.cos(heading) * .26 * POND_FISH[idx].scale;
    const count = 4;
    for (let i = 0; i < count; i++) {
      const slot = bubbles.current[nextBubble.current % BUBBLE_POOL];
      nextBubble.current += 1;
      slot.active = true;
      slot.age = 0;
      slot.delay = i * .18;
      slot.life = 1.05 + i * .12 + Math.random() * .2;
      const spreadAngle = (i - 1.5) * .9 + (Math.random() - .5) * .35;
      slot.x = mouthX + Math.cos(spreadAngle) * .045 * i;
      slot.y = WATER_LEVEL + .09;
      slot.z = mouthZ + Math.sin(spreadAngle) * .045 * i;
      slot.vx = Math.cos(spreadAngle) * .12;
      slot.vy = .54 + i * .06 + Math.random() * .08;
      slot.vz = Math.sin(spreadAngle) * .12;
      slot.size = .028 + i * .006 + Math.random() * .006;
      slot.phase = i * 1.7 + Math.random();
    }
  };

  useFrame(({ clock }, rawDelta) => {
    const t = clock.elapsedTime;
    const delta = Math.min(rawDelta, .055);
    uniforms.time.value = t;
    POND_FISH.forEach((f, idx) => {
      const fish = fishGroups.current[idx];
      if (!fish) return;
      const excited = Math.max(0, fishExcited.current[idx] - delta * 1.2);
      fishExcited.current[idx] = excited;
      const a = t * f.speed * f.dir + f.phase;
      const x = f.cx + Math.cos(a) * f.rx + Math.sin(a * 2) * .35;
      const z = f.cz + Math.sin(a) * f.rz;
      const dx = (-Math.sin(a) * f.rx + Math.cos(a * 2) * .7) * f.dir;
      const dz = Math.cos(a) * f.rz * f.dir;
      const wag = Math.sin(t * (7.8 + excited * 7.5) + f.phase * 2.3);
      const bob = Math.sin(excited * Math.PI) * .07;
      fish.position.set(x, WATER_LEVEL + .044 + bob + Math.sin(t * 2.1 + f.phase) * .009, z);
      fish.rotation.y = Math.atan2(dx, dz) + wag * (.09 + excited * .1);
      const tail = fishTails.current[idx];
      if (tail) tail.rotation.y = -wag * (.44 + excited * .24);
    });

    bubbles.current.forEach((b, idx) => {
      const mesh = bubbleMeshes.current[idx];
      if (!mesh) return;
      if (!b.active) {
        mesh.visible = false;
        return;
      }
      b.age += delta;
      if (b.age < b.delay) {
        mesh.visible = false;
        return;
      }
      const elapsed = b.age - b.delay;
      const u = elapsed / b.life;
      if (u >= 1) {
        b.active = false;
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const sway = Math.sin(elapsed * 5.2 + b.phase) * .06;
      mesh.position.set(
        b.x + b.vx * elapsed + sway,
        b.y + b.vy * elapsed,
        b.z + b.vz * elapsed + Math.cos(elapsed * 4.4 + b.phase) * .05,
      );
      const pop = u < .16 ? u / .16 : u > .88 ? 1 + (u - .88) * 1.4 : 1;
      const s = b.size * pop;
      mesh.scale.set(s, s * (1 + Math.sin(elapsed * 8 + b.phase) * .08), s);
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = u > .82 ? Math.max(0, (1 - u) / .18) * .9 : .9;
    });
  });

  return (
    <>
      <mesh geometry={water} name="Village pond and stream">
        <shaderMaterial fog uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} />
      </mesh>
      <mesh geometry={pads} material={villageMaterial} receiveShadow />
      {POND_FISH.map((f, idx) => (
        <group key={idx} ref={el => { fishGroups.current[idx] = el; }} scale={[f.scale, f.scale * .76, f.scale]}>
          <mesh geometry={fishParts.body} raycast={() => null}>
            <meshStandardMaterial color={f.color} vertexColors roughness={.48} flatShading />
          </mesh>
          <mesh ref={el => { fishTails.current[idx] = el; }} position={[0, 0, -.21]} geometry={fishParts.tail} raycast={() => null}>
            <meshStandardMaterial color={f.color} vertexColors roughness={.52} flatShading side={THREE.DoubleSide} />
          </mesh>
          {[-.044, .044].map(ex => (
            <mesh key={ex} position={[ex, .022, .165]} material={fishEyeMat} raycast={() => null}>
              <sphereGeometry args={[.013, 5, 4]} />
            </mesh>
          ))}
          <mesh position={[0, -.036, -.02]} scale={[.72, 1, 1.55]} geometry={fishShadowGeo} material={fishShadowMat} raycast={() => null} />
          <mesh name={`Pond koi ${idx + 1}`} position={[0, .10, 0]} onClick={event => blowBubbles(idx, event)}>
            <boxGeometry args={[.72, .45, 1.05]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: BUBBLE_POOL }, (_, idx) => (
        <mesh key={idx} ref={el => { bubbleMeshes.current[idx] = el; }} geometry={bubbleGeo} visible={false} raycast={() => null}>
          <meshStandardMaterial color="#ffffff" emissive="#c2f0ff" emissiveIntensity={.72} roughness={.1} metalness={.06} transparent opacity={.9} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}
