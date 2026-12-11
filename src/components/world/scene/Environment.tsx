import React, { useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface EnvironmentProps {
  outer: boolean;
  actor?: RefObject<THREE.Vector3>;
}

// Distant layered low-poly mountains framing the inner valley
const MOUNTAIN_PEAKS: { pos: [number, number, number]; scale: [number, number, number]; rot: number; tint: string }[] = [
  // Far north backdrop behind cottages
  { pos: [-30, 11, -57], scale: [18, 22, 16], rot: 0.4, tint: '#6f9c82' },
  { pos: [-6, 14, -63], scale: [22, 28, 18], rot: 1.1, tint: '#5f8b76' },
  { pos: [20, 12, -59], scale: [20, 24, 17], rot: 0.7, tint: '#699781' },
  { pos: [48, 10, -46], scale: [18, 20, 16], rot: 1.8, tint: '#79a48c' },
  // West ridge
  { pos: [-54, 9, -20], scale: [16, 18, 18], rot: 0.2, tint: '#749f86' },
  { pos: [-56, 8, 8], scale: [17, 17, 16], rot: 1.3, tint: '#658f79' },
  { pos: [-46, 10, 36], scale: [18, 20, 16], rot: 0.9, tint: '#5c8772' },
  // East ridge
  { pos: [56, 10, -14], scale: [18, 20, 18], rot: 2.1, tint: '#6d9a82' },
  { pos: [58, 9, 14], scale: [17, 18, 17], rot: 0.5, tint: '#5f8a74' },
  { pos: [46, 11, 38], scale: [19, 22, 16], rot: 1.6, tint: '#55806c' },
  // Distant misty mountains visible from entrance painting
  { pos: [-24, 15, -72], scale: [28, 30, 20], rot: 0.8, tint: '#95bca8' },
  { pos: [14, 17, -76], scale: [30, 34, 22], rot: 1.9, tint: '#8ab3a0' },
  { pos: [-46, 14, -58], scale: [24, 26, 20], rot: 0.3, tint: '#9bc0ad' },
  { pos: [48, 13, -60], scale: [24, 25, 20], rot: 2.4, tint: '#92b8a5' },
];

const COOL_SUN = new THREE.Color('#e9f5ef');
const GROVE_SUN = new THREE.Color('#fff1d6');
const PEACH_SUN = new THREE.Color('#ffd1a0');
const COOL_FOG = new THREE.Color('#dcece4');
const GROVE_FOG = new THREE.Color('#e6efe9');
const PEACH_FOG = new THREE.Color('#fae6d2');

const DAY_SKY = new THREE.Color('#ddeee9');

export const WorldEnvironment: React.FC<EnvironmentProps> = ({ outer, actor }) => {
  const { scene } = useThree();
  const sunLight = useRef<THREE.DirectionalLight>(null);
  const hemiLight = useRef<THREE.HemisphereLight>(null);
  const daylight = useRef(new THREE.Vector2());
  const sunTarget = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, delta) => {
    if (!(scene.background instanceof THREE.Color) || !scene.background.equals(DAY_SKY)) {
      scene.background = DAY_SKY;
    }
    const z = actor?.current.z ?? 0;
    const x = actor?.current.x ?? 0;
    const cool = outer ? THREE.MathUtils.smoothstep(z, 64, 74) : 0;
    const warm = outer ? THREE.MathUtils.smoothstep(z, 42, 50) * (1 - THREE.MathUtils.smoothstep(z, 63, 69)) : 0;
    daylight.current.x = THREE.MathUtils.damp(daylight.current.x, cool, 3.8, delta);
    daylight.current.y = THREE.MathUtils.damp(daylight.current.y, warm, 3.8, delta);
    const { x: blue, y: peach } = daylight.current;
    const focusX = outer ? Math.round(x * 2) / 2 : 0;
    const focusZ = outer ? Math.round((z - 4.5) * 2) / 2 : 0;
    sunTarget.position.set(focusX, 0, focusZ);
    sunTarget.updateMatrixWorld();

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(GROVE_FOG).lerp(COOL_FOG, blue).lerp(PEACH_FOG, peach * .63);
      scene.fog.density = outer ? .0058 + blue * .011 + peach * .002 : .0060;
    }
    if (sunLight.current) {
      sunLight.current.color.copy(GROVE_SUN).lerp(COOL_SUN, blue).lerp(PEACH_SUN, peach * .82);
      sunLight.current.intensity = outer ? 2.09 - blue * .23 + peach * .54 : 1.95;
      sunLight.current.position.set(focusX + (outer ? -17 : 28), outer ? 28 : 36, focusZ + (outer ? 14 : 24));
    }
    if (hemiLight.current) hemiLight.current.intensity = outer ? 1.04 + blue * .15 - peach * .12 : .9;
  });

  return (
    <>
      <color attach="background" args={['#ddeee9']} />
      <fogExp2 attach="fog" args={['#e6efe9', 0.0060]} />

      <ambientLight intensity={outer ? .30 : .42} color="#fff7ea" />
      <hemisphereLight ref={hemiLight} args={['#e2f4ff', '#7ca07a', 0.9]} />
      <directionalLight
        ref={sunLight}
        target={sunTarget}
        position={[28, 36, 24]}
        intensity={1.95}
        color="#fff1d6"
        castShadow
        shadow-mapSize-width={outer ? 1024 : 2048}
        shadow-mapSize-height={outer ? 1024 : 2048}
        shadow-camera-near={5}
        shadow-camera-far={130}
        shadow-camera-left={outer ? -20 : -45}
        shadow-camera-right={outer ? 20 : 45}
        shadow-camera-top={outer ? 20 : 45}
        shadow-camera-bottom={outer ? -20 : -45}
        shadow-bias={-0.0004}
      />

      {!outer && (
        <group>
          {MOUNTAIN_PEAKS.map((m, i) => (
            <mesh key={i} position={m.pos} rotation={[0, m.rot, 0]} receiveShadow>
              <coneGeometry args={[m.scale[0], m.scale[1], 6]} />
              <meshStandardMaterial color={m.tint} flatShading roughness={0.95} metalness={0.0} />
            </mesh>
          ))}
        </group>
      )}
    </>
  );
};
