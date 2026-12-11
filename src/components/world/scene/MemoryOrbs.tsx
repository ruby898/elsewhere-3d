import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Html, Billboard } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SITE_CONFIG } from '../../../config/site';
import type { Locale } from '../../../data/worldData';
import { GROVE_START, groveWalkHeight } from './entranceLayout';

const MEMORIES = [
  { id: 'my-house', zh: '创作者小屋', en: `${SITE_CONFIG.author}'s Cottage`, tint: '#f0bda3' },
  { id: 'fields', zh: '良田', en: 'Fields', tint: '#f0d69b' },
  { id: 'workshop', zh: '田边工坊', en: 'Field Workshop', tint: '#e6c18d' },
  { id: 'study', zh: '溪边书屋', en: 'Lakeside Study', tint: '#b2d9d6' },
  { id: 'bamboo', zh: '竹林茶亭', en: 'Bamboo Pavilion', tint: '#d0dea9' },
  { id: 'pier', zh: '问津渡口', en: 'Ferry Pier', tint: '#c6d6e6' },
] as const;

export type MemoryZone = typeof MEMORIES[number]['id'];
const ORB_X = [-2.62, -2.14, -1.08, .34, 1.40, 1.88];
const ORB_Y = [1.95, 3.30, 4.28, 4.28, 3.30, 1.95];
const SHORE_Y = groveWalkHeight(GROVE_START[0], GROVE_START[2]);
const GLASS_RADIUS = .57;
const HALO_SIZE = 1.90;

export function memoryOrbPosition(target: THREE.Vector3, id: MemoryZone, aspect: number) {
  const i = MEMORIES.findIndex(orb => orb.id === id);
  const compact = 1 - THREE.MathUtils.smoothstep(aspect, .65, 1.28);
  return target.set(GROVE_START[0] + ORB_X[i] * (1 - compact * .18), SHORE_Y + ORB_Y[i] - compact * .26, GROVE_START[2] + .40);
}

const glassVertex = /* glsl */ `
  varying vec3 normalInView;
  varying vec3 toEye;
  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.);
    toEye = -viewPosition.xyz;
    normalInView = normalMatrix * normal;
    gl_Position = projectionMatrix * viewPosition;
  }
`;
const glassFragment = /* glsl */ `
  uniform vec3 tint;
  uniform float focus;
  varying vec3 normalInView;
  varying vec3 toEye;
  void main() {
    vec3 n = normalize(normalInView);
    float fresnel = pow(1. - max(0., dot(n, normalize(toEye))), 2.25);
    float bright = exp(-pow(length((n.xy - vec2(-.38, .44)) * vec2(7.8, 11.)), 3.));
    float reflex = exp(-pow(length((n.xy - vec2(.65, -.42)) * vec2(5.0, 11.0)), 2.));
    vec3 color = mix(tint, vec3(1., .76, .49), fresnel * .86);
    color = mix(color, vec3(1., .98, .85), bright * .98 + reflex * .31);
    gl_FragColor = vec4(color, .095 + fresnel * (.78 + focus * .12) + bright * .86 + reflex * .23);
    #include <colorspace_fragment>
  }
`;
const haloVertex = /* glsl */ `
  varying vec3 viewPoint;
  varying vec3 center;
  varying float scale;
  void main() {
    vec4 point = modelViewMatrix * vec4(position, 1.);
    viewPoint = point.xyz;
    center = modelViewMatrix[3].xyz;
    scale = length(modelViewMatrix[0].xyz);
    gl_Position = projectionMatrix * point;
  }
`;
const haloFragment = /* glsl */ `
  varying vec3 viewPoint;
  varying vec3 center;
  varying float scale;
  uniform vec3 tint;
  uniform float focus;
  void main() {
    // A camera ray tangent to the glass has a closest approach of exactly one radius.
    float d = length(cross(normalize(viewPoint), center)) / (scale * ${HALO_SIZE / 2});
    float edge = d - ${GLASS_RADIUS / (HALO_SIZE / 2)};
    float rim = exp(-edge * edge * 484.);
    float halo = exp(-edge * edge * 64.);
    gl_FragColor = vec4(tint, (.29 * rim + (.13 + focus * .13) * halo));
    #include <colorspace_fragment>
  }
`;

function Block({ position, size, color, rotation = 0 }: {
  position: [number, number, number]; size: [number, number, number]; color: string; rotation?: number;
}) {
  return <mesh position={position} rotation-z={rotation}><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={.91} /></mesh>;
}

function Roof({ width = .71, position = [0, .15, 0] }: {
  width?: number; position?: [number, number, number];
}) {
  return (
    <group position={position}>
      {[-1, 1].map(s => (
        <group key={s} rotation-x={s * -.55} position={[0, 0, s * .13]}>
          <Block position={[0, 0, 0]} size={[width, .041, .32]} color="#5c696b" />
          {Array.from({ length: 6 }, (_, i) =>
            <Block key={i} position={[(i - 2.5) * width / 6, .022, 0]} size={[.019, .013, .306]} color="#768486" />,
          )}
        </group>
      ))}
      <Block position={[0, .072, 0]} size={[width * 1.03, .035, .033]} color="#4d5a5d" />
    </group>
  );
}

function LitWindow({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh><planeGeometry args={[.12, .099]} /><meshBasicMaterial color="#edbd78" /></mesh>
      <Block position={[0, 0, .008]} size={[.017, .104, .014]} color="#644632" />
      <Block position={[0, 0, .009]} size={[.128, .013, .014]} color="#644632" />
    </group>
  );
}

function Miniature({ id }: { id: MemoryZone }) {
  const model = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    model.current?.traverse(object => {
      if (object instanceof THREE.Mesh) object.renderOrder = 2;
    });
  }, [id]);

  return (
    <group ref={model} rotation={[.14, -.43, 0]} scale={.93}>
      <mesh position={[0, -.205, 0]} scale={[1.06, 1, .81]}>
        <cylinderGeometry args={[.487, .365, .107, 10]} />
        <meshStandardMaterial color={id === 'pier' || id === 'study' ? '#79b8bc' : '#89a35f'} flatShading />
      </mesh>
      {id === 'my-house' && (
        <>
          {/* Stone plinth, cream walls, timber framing, and a blue-grey tile roof matching the creator cottage. */}
          <Block position={[.03, -.145, -.01]} size={[.54, .045, .40]} color="#8e9185" />
          <Block position={[.03, -.025, -.01]} size={[.50, .23, .36]} color="#ebd7b0" />
          {[-.22, .28].map(x => (
            <Block key={x} position={[x, -.025, .172]} size={[.03, .235, .028]} color="#644632" />
          ))}
          <Block position={[.03, .085, .172]} size={[.53, .026, .03]} color="#644632" />
          {/* Open warm sunlit doorway & twin yellow lanterns */}
          <mesh position={[.03, -.06, .175]}><planeGeometry args={[.11, .165]} /><meshBasicMaterial color="#ffcf78" /></mesh>
          <Block position={[.03, .042, .178]} size={[.145, .036, .022]} color="#735337" />
          {[-.18, .24].map(x => (
            <mesh key={x} position={[x, .025, .205]} scale={[.024, .032, .024]}>
              <sphereGeometry args={[1, 7, 5]} /><meshBasicMaterial color="#f5bd5c" />
            </mesh>
          ))}
          <LitWindow position={[-.11, -.025, .175]} />
          <LitWindow position={[.17, -.025, .175]} />
          <Roof width={.66} position={[.03, .135, -.01]} />
          <Block position={[.17, .23, -.08]} size={[.055, .11, .055]} color="#85887f" />
          {/* Peach tree neatly beside the courtyard */}
          <Block position={[-.34, -.06, -.10]} size={[.045, .24, .045]} color="#6f4e37" rotation={.14} />
          <mesh position={[-.35, .085, -.12]} scale={[.14, .10, .13]}>
            <icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#f2a2b4" flatShading />
          </mesh>
        </>
      )}
      {id === 'fields' && (
        <>
          {/* Terraced rectangular golden rice & green vegetable beds matching actual West Fields */}
          {[
            { pos: [-.17, -.13, .12], size: [.30, .045, .20], rice: true },
            { pos: [.17, -.13, .12], size: [.28, .045, .20], rice: false },
            { pos: [-.15, -.06, -.08], size: [.30, .05, .20], rice: false },
            { pos: [.18, -.06, -.08], size: [.26, .05, .20], rice: true },
            { pos: [0, .01, -.24], size: [.44, .05, .16], rice: true },
          ].map(({ pos, size, rice }, idx) => (
            <group key={idx} position={pos as [number, number, number]}>
              <Block position={[0, 0, 0]} size={size as [number, number, number]} color="#7e6143" />
              <Block position={[0, .026, 0]} size={[size[0] - .035, .026, size[2] - .035]} color={rice ? '#e0be5a' : '#67934c'} />
            </group>
          ))}
          <Block position={[0, -.125, .01]} size={[.64, .015, .04]} color="#7dc2c2" />
        </>
      )}
      {id === 'workshop' && (
        <>
          <Block position={[.02, -.13, .01]} size={[.62, .055, .43]} color="#9e8f72" />
          {[-.25, .28].flatMap(x => [-.15, .15].map(z => (
            <Block key={`${x}:${z}`} position={[x, .015, z]} size={[.035, .31, .035]} color="#69492f" />
          )))}
          <Block position={[.02, .13, -.15]} size={[.58, .035, .035]} color="#765237" />
          <Roof width={.68} position={[.02, .19, 0]} />
          <Block position={[-.10, -.015, .08]} size={[.30, .09, .16]} color="#a87949" />
          <Block position={[.20, -.02, -.08]} size={[.13, .13, .12]} color="#98704b" />
          {[[-.19, .07, -.01], [-.10, .10, .01], [.08, .08, -.03]].map(([x, y, z], index) => (
            <group key={index} position={[x, y, z]} rotation-z={(index - 1) * .12}>
              <Block position={[0, .05, 0]} size={[.018, .24, .018]} color="#956b42" />
              <Block position={[0, .17, 0]} size={[index === 2 ? .15 : .08, .025, .035]} color={index === 1 ? '#6d7774' : '#80613f'} />
            </group>
          ))}
        </>
      )}
      {id === 'study' && (
        <>
          {/* Jade lily-pad pond + open timber lakeside study with blue-grey roof & bookshelves */}
          {[-.31, -.22, -.28].map((x, i) => (
            <mesh key={i} position={[x, -.145, .14 - i * .12]} rotation-x={-Math.PI / 2}>
              <circleGeometry args={[.055, 6]} /><meshStandardMaterial color="#679150" flatShading />
            </mesh>
          ))}
          <Block position={[.07, -.105, 0]} size={[.56, .045, .44]} color="#b08458" />
          <Block position={[.08, .015, -.13]} size={[.44, .21, .048]} color="#7a563b" />
          <Roof width={.60} position={[.07, .155, -.03]} />
          {[-.14, .28].map(x => (
            <Block key={x} position={[x, .005, .13]} size={[.03, .24, .03]} color="#644632" />
          ))}
          {[-.08, -.02, .04, .10, .16, .22].map((x, i) => (
            <Block key={x} position={[x, -.005 + (i % 2) * .02, -.095]} size={[.038, .095 + (i % 2) * .045, .046]} color={['#e9cc94', '#7ea275', '#d98c7a'][i % 3]} />
          ))}
          <Block position={[.07, -.045, .04]} size={[.18, .065, .11]} color="#a7794e" />
        </>
      )}
      {id === 'bamboo' && (
        <>
          {[-.34, -.26, -.18, .15, .24, .32].map((x, i) => (
            <group key={x} position={[x, .04, i % 2 ? -.26 : -.20]} rotation-z={Math.sin(i) * .12}>
              <Block position={[0, .035, 0]} size={[.022, .44 - (i % 2) * .08, .023]} color="#6b8e4e" />
              <Block position={[.045, .096, .016]} rotation={.57} size={[.13, .025, .04]} color="#8fab5e" />
              <Block position={[-.033, .166, 0]} rotation={-.64} size={[.12, .026, .032]} color="#638c51" />
            </group>
          ))}
          <mesh position={[.04, -.12, .05]}>
            <cylinderGeometry args={[.24, .26, .055, 6]} /><meshStandardMaterial color="#9ea59a" flatShading />
          </mesh>
          <mesh position={[.04, -.045, .05]}>
            <cylinderGeometry args={[.068, .052, .085, 6]} /><meshStandardMaterial color="#b4bab0" flatShading />
          </mesh>
          {[[-.12, -.03], [.20, -.03], [-.12, .15], [.20, .15]].map(([x, z]) => (
            <Block key={`${x}:${z}`} position={[x, -.005, z]} size={[.025, .19, .024]} color="#644632" />
          ))}
          <mesh position={[.04, .12, .06]} rotation-y={Math.PI / 6}>
            <coneGeometry args={[.31, .165, 6]} /><meshStandardMaterial color="#586668" flatShading />
          </mesh>
        </>
      )}
      {id === 'pier' && (
        <>
          {[-.29, -.19, -.09, .01].map(z => <Block key={z} position={[-.14, -.095, z]} size={[.44, .041, .086]} color="#b48a58" />)}
          {[-.28, .056].flatMap(x => [-.26, .035].map(z =>
            <Block key={`${x}:${z}`} position={[x, -.087, z]} size={[.047, .159, .047]} color="#6b4d36" />,
          ))}
          <group position={[.17, -.119, .142]} rotation-y={-.68}>
            <mesh scale={[.101, .05, .235]}>
              <sphereGeometry args={[1, 10, 5]} /><meshStandardMaterial color="#8c6547" flatShading />
            </mesh>
            <mesh rotation-x={-Math.PI / 2} scale={[.105, .236, 1]} position={[0, .016, 0]}>
              <ringGeometry args={[.79, 1, 12]} /><meshStandardMaterial color="#dfa975" side={THREE.DoubleSide} />
            </mesh>
            <Block position={[0, .025, -.032]} size={[.165, .018, .045]} color="#c8a471" />
          </group>
          <mesh position={[-.31, .02, -.24]} scale={[.10, .08, .09]}>
            <icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#f5a5b7" flatShading />
          </mesh>
        </>
      )}
    </group>
  );
}

function MemoryOrb({ memory, locale, choose, selected }: {
  memory: typeof MEMORIES[number]; locale: Locale; choose: (zone: MemoryZone) => void; selected: MemoryZone | null;
}) {
  const orb = useRef<THREE.Group>(null);
  const entrance = useRef(0);
  const focus = useRef(0);
  const [active, setActive] = useState(false);
  const index = MEMORIES.indexOf(memory);
  const glass = useMemo(() => ({ tint: { value: new THREE.Color(memory.tint) }, focus: { value: 0 } }), [memory]);
  const halo = useMemo(() => ({ tint: { value: new THREE.Color('#ffc590') }, focus: { value: 0 } }), []);

  useFrame(({ clock, viewport }, delta) => {
    if (!orb.current) return;
    entrance.current += Math.min(delta, .05);
    focus.current = THREE.MathUtils.damp(focus.current, active || selected === memory.id ? 1 : 0, 7, delta);
    glass.focus.value = halo.focus.value = focus.current;
    const appear = THREE.MathUtils.smoothstep(entrance.current, index * .055, .68 + index * .055);
    memoryOrbPosition(orb.current.position, memory.id, viewport.aspect);
    orb.current.position.y += Math.sin(clock.elapsedTime * 1.4 + index * 1.27) * .079 - (1 - appear) * .31;
    const compact = .83 + .17 * THREE.MathUtils.smoothstep(viewport.aspect, .65, 1.35);
    orb.current.scale.setScalar(Math.max(.001, appear * compact * (1 + focus.current * .13)));
  });

  return (
    <group ref={orb} scale={.001}>
      <Billboard>
        <mesh position-z={0} renderOrder={1} raycast={() => null}>
          <planeGeometry args={[HALO_SIZE, HALO_SIZE]} />
          <shaderMaterial uniforms={halo} vertexShader={haloVertex} fragmentShader={haloFragment}
            transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh renderOrder={2} scale={[.431, .331, .24]} position-z={-.19} raycast={() => null}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshBasicMaterial color={memory.tint} transparent opacity={.16} depthWrite={false} />
        </mesh>
        <Miniature id={memory.id} />
        <mesh renderOrder={3} raycast={() => null}>
          <sphereGeometry args={[GLASS_RADIUS, 32, 20]} />
          <shaderMaterial vertexShader={glassVertex} fragmentShader={glassFragment} uniforms={glass} transparent depthWrite={false} />
        </mesh>
        <Html center style={{ pointerEvents: 'none' }} zIndexRange={[12, 11]}>
          <button type="button" className="memory-orb-button" aria-label={memory[locale]} disabled={selected !== null}
            onPointerEnter={() => setActive(true)} onPointerLeave={() => setActive(false)}
            onFocus={() => setActive(true)} onBlur={() => setActive(false)} onClick={() => choose(memory.id)}>
            <span>{memory[locale]}</span>
          </button>
        </Html>
      </Billboard>
    </group>
  );
}

export function MemoryOrbs({ locale, choose, selected }: {
  locale: Locale; choose: (zone: MemoryZone) => void; selected: MemoryZone | null;
}) {
  return (
    <group>
      {MEMORIES.map(memory => <MemoryOrb key={memory.id} memory={memory} locale={locale} choose={choose} selected={selected} />)}
    </group>
  );
}
