import { useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { Billboard, Html, OrbitControls } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { HOUSE_ARTIFACTS, type HouseArtifact, type Locale } from '../../../data/worldData';
import { Facets, seededRandom, type Point } from './entranceGeometry';
import { PeachTree } from './EntranceVegetation';
import { box, rock, villageMaterial } from './villageGeometry';
import { BambooSlips, BookChest, CraftBox, InkScroll, OilLamp, Timber, VermilionSeal, WarmWine } from './HouseInteriorFurnishings';

const back = -2.8;
const rightWall = 3.95;
const leftWall = -3.95;
const sill = 1.38;
const lintel = 3.28;
const ceiling = 4.24;
const windowLeft = -3.27;
const windowRight = .28;
const front = 3.42;
const deskHeight = .79;
const wineTableHeight = .58;
const sunWindow = '#fff0cf';

const displays = {
  'bamboo-slips': { at: [.17, deskHeight, .82], marker: [0, .29, .13], Model: BambooSlips },
  'warm-wine': { at: [-2.38, wineTableHeight, .94], marker: [-.15, .80, .07], Model: WarmWine },
  'craft-box': { at: [1.33, .20, -1.49], marker: [-.05, .85, .12], Model: CraftBox },
  'ink-scroll': { at: [2.17, 2.48, back + .16], marker: [.015, .65, .15], Model: InkScroll },
  'book-chest': { at: [2.79, 0, -1.68], marker: [.10, .91, .21], Model: BookChest },
  'oil-lamp': { at: [-.58, sill, -2.55], marker: [.03, .43, .07], Model: OilLamp },
  'vermilion-seal': { at: [-2.59, sill, -2.55], marker: [-.03, .41, .07], Model: VermilionSeal },
} satisfies Record<string, { at: Point; marker: Point; Model: () => ReactNode }>;

function makeRoomGeometry() {
  const timber = new Facets();
  const plaster = new Facets();
  const weave = new Facets();
  const garden = new Facets();
  const random = seededRandom(914);

  const plasterPanel = (point: (u: number, v: number) => Point, columns: number, rows: number) => {
    const base = new THREE.Color('#e8d3b2');
    const vertices = Array.from({ length: rows + 1 }, (_, row) =>
      Array.from({ length: columns + 1 }, (_, col) =>
        point((col + (col % columns ? (random() - .5) * .57 : 0)) / columns,
          (row + (row % rows ? (random() - .5) * .52 : 0)) / rows)));
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const [a, b] = [vertices[row][col], vertices[row][col + 1]];
        const [c, d] = [vertices[row + 1][col + 1], vertices[row + 1][col]];
        plaster.triangle(a, b, c, base.clone().multiplyScalar(.92 + .12 * random()));
        plaster.triangle(a, c, d, base.clone().multiplyScalar(.92 + .12 * random()));
      }
    }
  };
  const backPanel = (x0: number, x1: number, y0: number, y1: number) =>
    plasterPanel((u, v) => [THREE.MathUtils.lerp(x0, x1, u), THREE.MathUtils.lerp(y0, y1, v), back],
      Math.max(2, Math.ceil(x1 - x0)), Math.max(2, Math.ceil(y1 - y0) * 2));
  backPanel(leftWall, windowLeft, 0, ceiling);
  backPanel(windowRight, rightWall, 0, ceiling);
  backPanel(windowLeft, windowRight, 0, sill);
  backPanel(windowLeft, windowRight, lintel, ceiling);
  plasterPanel((u, v) => [rightWall, v * ceiling, back + u * (front - back)], 8, 8);
  plasterPanel((u, v) => [leftWall, v * ceiling, back + (1 - u) * (front - back)], 8, 8);

  box(timber, [0, -.168, (back + front) / 2], [8.17, .25, front - back + .33], '#4a362b');
  const boards = ['#876042', '#89674b', '#a17a56', '#8c694c', '#96704c', '#9e7550', '#76563e'];
  const width = (rightWall - leftWall) / 22;
  for (let i = 0; i < 22; i++) {
    const x = leftWall + (i + .5) * width;
    const split = -1.4 + (i % 5) * .75 + random() * .35;
    for (const [a, b] of [[back, split], [split + .016, front]]) {
      box(timber, [x, -.044, (a + b) / 2], [width - .017, .089, b - a], boards[(i + (a === back ? 0 : 3)) % boards.length]);
      for (let k = 0; k < 7; k++) {
        const z = a + (b - a) * (.12 + random() * .72);
        const seam = .25 + random() * .35;
        box(timber, [x + (random() - .5) * .22, .001, z], [.006, .0015, Math.min(seam, (b - a) * .17)],
          k % 3 ? '#79573e' : '#a7825b');
      }
    }
  }

  const posts = [leftWall, windowLeft - .10, windowRight + .16, 3.07, rightWall];
  posts.forEach(x => box(timber, [x, ceiling / 2, back + .035], [.19, ceiling, .25], '#543b2d'));
  [leftWall, rightWall].forEach(x => {
    for (const z of [-.75, 1.65, front]) {
      box(timber, [x, ceiling / 2, z], [.24, ceiling, .23], '#51392d');
    }
  });
  for (const y of [.18, 3.82]) {
    box(timber, [0, y, back + .072], [8.13, .24, .28], '#5e402c');
    box(timber, [rightWall - .04, y, (back + front) / 2], [.25, .24, front - back], '#51392c');
    box(timber, [leftWall + .04, y, (back + front) / 2], [.25, .24, front - back], '#51392c');
  }
  box(timber, [0, ceiling + .025, (back + front) / 2], [8.13, .13, front - back + .2], '#574331');
  for (let i = 0; i < 11; i++) {
    box(timber, [leftWall + .09 + i * .77, ceiling - .07, (back + front) / 2], [.15, .20, front - back + .3], i % 3 ? '#664931' : '#523c2d');
  }

  const windowX = (windowLeft + windowRight) / 2;
  box(timber, [windowX, sill - .068, back + .12], [3.79, .136, .68], '#9c774f');
  box(timber, [windowX, lintel + .023, back + .03], [3.68, .15, .29], '#715035');
  const mid = (sill + lintel) / 2;
  for (const x of [windowLeft, windowLeft + .56, windowRight - .53, windowRight]) {
    box(timber, [x, mid, back + .015], [.077, lintel - sill, .11], '#8e6341');
  }
  for (const x of [windowLeft + .27, windowRight - .26]) {
    box(timber, [x, mid, back - .006], [.05, lintel - sill, .091], '#a27b52');
    for (const y of [sill + .34, sill + .65, lintel - .33]) {
      box(timber, [x, y, back + .019], [.55, .051, .098], '#9d744d');
    }
  }

  box(weave, [.11, .016, 1.04], [3.36, .024, 2.62], '#c4a375');
  for (let i = 0; i < 58; i++) {
    box(weave, [-1.53 + i * .058, .03, 1.04], [.031, .005, 2.58], i % 5 ? '#ad8b62' : '#d2ae79');
  }
  for (let i = 0; i < 46; i++) {
    box(weave, [.11, .033, -.25 + i * .057], [3.31, .005, .012], i % 2 ? '#b89567' : '#d0af7b');
  }
  for (const x of [-1.547, 1.767]) box(weave, [x, .033, 1.04], [.072, .014, 2.62], '#90704e');
  for (const z of [-.23, 2.31]) box(weave, [.11, .033, z], [3.36, .013, .078], '#8d6b49');

  box(garden, [-1.5, -.18, -6.8], [12, .24, 8], '#9aa070');
  for (let i = 0; i < 31; i++) {
    const x = -5.2 + random() * 8.1, z = -3.8 - random() * 5.1;
    const size = .25 + random() * .56;
    rock(garden, [x, .045 + random() * .34, z], [size, size * .73, size * .84],
      ['#abb77e', '#8f9d6b', '#bec198', '#c4b89e'][i % 4], [random() * .2, random() * 6, 0], true);
  }
  return {
    timber: timber.geometry(), plaster: plaster.geometry(),
    weave: weave.geometry(), garden: garden.geometry(),
  };
}

const room = makeRoomGeometry();
const plasterMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });

function LowTable({ x, z, width, depth, height }: { x: number; z: number; width: number; depth: number; height: number }) {
  const legs = width * .37;
  return (
    <group position={[x, 0, z]}>
      <Timber at={[0, height - .062, 0]} size={[width, .124, depth]} color="#ad8053" />
      <Timber at={[0, height - .143, 0]} size={[width - .16, .12, depth - .145]} color="#795337" />
      {[-legs, legs].map(leg => (
        <group key={leg}>
          <Timber at={[leg, height * .41, 0]} size={[.144, height * .79, depth * .68]} turn={.15 * Math.sign(leg)} color="#805739" />
          <Timber at={[leg * 1.09, .08, 0]} size={[.212, .10, depth * .75]} color="#845a3c" />
        </group>
      ))}
      <Timber at={[0, .20, -depth * .27]} size={[legs * 2.18, .068, .076]} color="#6d4a34" />
    </group>
  );
}

function sunbeamGeometry(x: number, y: number, width: number) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    x - width, y + .17, back + .025, x + width, y - .115, back + .025,
    x + 2.2 + width * 1.7, .02, 1.95, x + 2.2 - width * 1.7, .02, 1.95,
  ], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
}

const beams = [
  sunbeamGeometry(-2.43, 2.80, .25),
  sunbeamGeometry(-1.81, 2.91, .30),
  sunbeamGeometry(-1.05, 2.64, .23),
];
const beamMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: `
    varying vec2 beamUv;
    void main() {
      beamUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }
  `,
  fragmentShader: `
    varying vec2 beamUv;
    void main() {
      float crossFade = sin(3.14159 * clamp(beamUv.x, 0., 1.));
      float lengthFade = smoothstep(0., .05, beamUv.y) * (1. - smoothstep(.28, 1., beamUv.y));
      gl_FragColor = vec4(1., .78, .47, crossFade * crossFade * lengthFade * .095);
      #include <colorspace_fragment>
    }
  `,
});

function Room({ onBlank }: { onBlank: (event: ThreeEvent<MouseEvent>) => void }) {
  const blossoms = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (blossoms.current) blossoms.current.rotation.z = Math.sin(clock.elapsedTime * 1.28) * .023;
  });
  return (
    <>
      <mesh geometry={room.garden} material={villageMaterial} receiveShadow />
      <mesh position={[-1.6, 2.1, -11.2]}>
        <planeGeometry args={[20, 10]} />
        <meshBasicMaterial color="#dedcc3" />
      </mesh>
      <group ref={blossoms}>
        <PeachTree position={[-2.12, -1.01, -4.92]} seed={391} scale={1.35} rotation={.38} />
        <PeachTree position={[.26, -.82, -6.48]} seed={224} scale={1.25} rotation={2.8} />
      </group>
      <group name="Timber and plaster" onClick={onBlank}>
        <mesh geometry={room.timber} material={villageMaterial} castShadow receiveShadow />
        <mesh geometry={room.plaster} material={plasterMaterial} castShadow receiveShadow />
        <mesh geometry={room.weave} material={villageMaterial} receiveShadow />
        <LowTable x={.23} z={.87} width={2.76} depth={1.38} height={deskHeight} />
        <LowTable x={-2.36} z={1.03} width={1.43} depth={1.12} height={wineTableHeight} />
        <Timber at={[1.33, .10, -1.49]} size={[1.28, .2, .74]} color="#72543e" />
      </group>
      {beams.map(geometry => <mesh key={geometry.uuid} geometry={geometry} material={beamMaterial} renderOrder={3} raycast={() => null} />)}
    </>
  );
}

function Display({ artifact, locale, selected, onSelect, at, marker, children }: {
  artifact: HouseArtifact; locale: Locale; selected: boolean; onSelect: (id: string) => void;
  at: Point; marker: Point; children: ReactNode;
}) {
  const diamond = useRef<THREE.Mesh>(null);
  const label = artifact.name[locale];

  useFrame(({ clock }, delta) => {
    if (!diamond.current) return;
    const time = clock.elapsedTime + at[0];
    diamond.current.position.y = Math.sin(time * 1.95) * .028;
    const size = (selected ? .92 : .81) + Math.sin(time * 2.3) * .08;
    diamond.current.scale.setScalar(THREE.MathUtils.damp(diamond.current.scale.x, size, 11, delta));
  });

  return (
    <group name={artifact.id} position={at} onClick={event => {
      event.stopPropagation();
      if (event.delta <= 8) onSelect(artifact.id);
    }}>
      <group>{children}</group>
      <group position={marker}>
        <mesh>
          <sphereGeometry args={[.126, 8, 6]} />
          <meshBasicMaterial visible={false} />
        </mesh>
        <Billboard>
          <mesh ref={diamond} raycast={() => null}>
            <octahedronGeometry args={[.065, 0]} />
            <meshBasicMaterial color={selected ? '#ffe4a1' : '#e5ae68'} transparent opacity={selected ? .96 : .84} />
          </mesh>
        </Billboard>
        <Html center zIndexRange={[12, 10]} style={{ pointerEvents: 'none' }}>
          <button type="button" className="house-artifact-trigger" aria-label={label} aria-pressed={selected}
            onPointerMove={event => event.stopPropagation()}
            onClick={event => { event.stopPropagation(); onSelect(artifact.id); }} />
        </Html>
      </group>
    </group>
  );
}

function RoomCamera({ onReady }: { onReady: () => void }) {
  const camera = useThree(state => state.camera) as THREE.PerspectiveCamera;
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const initialTarget = useMemo(() => new THREE.Vector3(-.1, 1.55, -.5), []);
  const initialEye = useMemo(() => new THREE.Vector3(-.45, 2.8, 6.25), []);

  useLayoutEffect(() => {
    const previousFov = camera.fov;
    return () => {
      camera.fov = previousFov;
      camera.updateProjectionMatrix();
    };
  }, [camera]);

  useLayoutEffect(() => {
    camera.position.copy(initialEye);
    camera.fov = 44;
    camera.updateProjectionMatrix();
    controls.current?.target.copy(initialTarget);
    controls.current?.update();
    onReady();
  }, [camera, initialEye, initialTarget, onReady]);
  return <>
    <OrbitControls ref={controls} enablePan={false} enableDamping dampingFactor={.08}
      minDistance={3.2} maxDistance={7.6} minAzimuthAngle={-.52} maxAzimuthAngle={.46}
      minPolarAngle={.86} maxPolarAngle={1.5} target={[-.1, 1.55, -.5]} />
    <RoomCameraBounds />
  </>;
}

function RoomCameraBounds() {
  const camera = useThree(state => state.camera);
  useFrame(() => {
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, leftWall + .28, rightWall - .28);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, .34, ceiling - .22);
    camera.position.z = Math.max(back + .3, camera.position.z);
  });
  return null;
}

function ArtifactCardAnchor({ artifactId, cardRef }: {
  artifactId: string | null; cardRef: RefObject<HTMLElement | null>;
}) {
  const { camera, size } = useThree();
  const projected = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const el = cardRef.current;
    if (!el || !artifactId) return;
    const compact = size.width < 800 || size.width / size.height < 1.23;
    if (compact) {
      el.style.left = '';
      el.style.top = '';
      el.style.right = '';
      el.style.transform = '';
      return;
    }
    const display = displays[artifactId as keyof typeof displays];
    if (!display) return;
    projected.set(display.at[0], display.at[1] + display.marker[1] * .45, display.at[2]).project(camera);
    const px = (projected.x * .5 + .5) * size.width;
    const py = (-projected.y * .5 + .5) * size.height;
    const cardW = el.offsetWidth || 352;
    const cardH = el.offsetHeight || 260;
    const gap = 64;
    const placeRight = px < size.width * .52;
    const rawLeft = placeRight ? px + gap : px - cardW - gap;
    const left = THREE.MathUtils.clamp(rawLeft, 20, Math.max(20, size.width - cardW - 20));
    const top = THREE.MathUtils.clamp(py - cardH * .5, 76, Math.max(76, size.height - cardH - 20));
    el.style.right = 'auto';
    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
    el.style.transform = 'none';
  });
  return null;
}

export default function HouseInteriorScene({ locale, artifactId, cardRef, onSelect, onReady }: {
  locale: Locale; artifactId: string | null; cardRef: RefObject<HTMLElement | null>;
  onSelect: (id: string | null) => void; onReady: () => void;
}) {
  const onBlank = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta <= 8) onSelect(null);
  };
  return (
    <>
      <color attach="background" args={['#48382e']} />
      <hemisphereLight args={['#fff3dc', '#ac8a72', 1.66]} />
      <directionalLight position={[-3.5, 5.9, -6.15]} color={sunWindow} intensity={2.65} castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-near={.4} shadow-camera-far={19} shadow-camera-left={-5} shadow-camera-right={5}
        shadow-camera-top={5} shadow-camera-bottom={-5} shadow-normalBias={.018} shadow-bias={-.00014} />
      <directionalLight position={[.6, 3.4, 6]} color="#ffead4" intensity={.53} />
      <RoomCamera onReady={onReady} />
      <ArtifactCardAnchor artifactId={artifactId} cardRef={cardRef} />
      <Room onBlank={onBlank} />
      {HOUSE_ARTIFACTS.map(artifact => {
        const { at, marker, Model } = displays[artifact.id as keyof typeof displays];
        return (
          <Display key={artifact.id} artifact={artifact} locale={locale} selected={artifact.id === artifactId}
            at={at} marker={marker} onSelect={onSelect}><Model /></Display>
        );
      })}
    </>
  );
}
