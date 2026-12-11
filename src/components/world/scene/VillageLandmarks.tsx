import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { Locale, ProductStatus } from '../../../data/worldData';
import { BoatHull, RestingOars } from './GroveRiver';
import { Facets, seededRandom, type Point } from './entranceGeometry';
import { VillageCottages, cottageRoof } from './VillageCottages';
import { SpeechBubble } from './CreaturesAndNPCs';
import { VillageFields } from './VillageFields';
import { ancientTree } from './VillageVegetation';
import { box, rock, rod, villageMaterial } from './villageGeometry';
import { DOCK, MILL, PAVILION, PAVILION_STOOLS, STUDY, STUDY_ROTATION, SWING_APPROACH, TREE, WATER_LEVEL, WORKSHOP, WORKSHOP_ROTATION, meadowHeight } from './villageLayout';

export type LandmarkAction =
  | { type: 'my-house' }
  | { type: 'fields'; productId?: string; status?: ProductStatus }
  | { type: 'series'; seriesId: 'product' | 'ai' | 'self-media' }
  | { type: 'sit-pavilion'; stool: number; approach: readonly [number, number] }
  | { type: 'pier' }
  | { type: 'drying-books' }
  | { type: 'knock-door'; position: Point }
  | { type: 'well'; position: Point }
  | { type: 'future-path' }
  | { type: 'swing'; approach: readonly [number, number] };

export interface InWorldBubble {
  text: string;
  position: Point;
}

interface VillageLandmarksProps {
  locale: Locale;
  showLabels: boolean;
  worldBubble: InWorldBubble | null;
  pavilionSeated: boolean;
  ridingSwing: boolean;
  swingPushNonce: number;
  swingAngleRef: RefObject<number>;
  onGroundClick: (point: THREE.Vector3) => void;
  onAction: (action: LandmarkAction) => void;
}

const timber = '#745437';
const trim = '#9b744a';
const stoneColors = ['#909486', '#a3a396', '#8c978b', '#a1a79b', '#7c8d83'];

function Interactive({ children, onClick, position = [0, 0, 0], name }: {
  children: ReactNode; onClick: () => void; position?: Point; name: string;
}) {
  const activate = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta <= 8) onClick();
  };
  return (
    <group name={name} position={position} onClick={activate}>
      {children}
    </group>
  );
}

function FacetedProp({ geometry }: { geometry: THREE.BufferGeometry }) {
  return <mesh geometry={geometry} material={villageMaterial} castShadow receiveShadow />;
}

function signTexture(text: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 128;
  const context = canvas.getContext('2d');
  if (context) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#3a2a1c';
    context.globalAlpha = .92;
    context.font = `600 ${text.length > 8 ? 48 : 58}px "Songti SC", Georgia, serif`;
    context.textAlign = 'center'; context.textBaseline = 'middle';
    context.fillText(text, 256, 66);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function plaqueTexture(title: string, subtitle?: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = subtitle ? 256 : 192;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#cfa973';
    context.fillRect(0, 0, canvas.width, canvas.height);
    // Subtle warm wood grain washes so the board blends organically with low-poly woodwork.
    context.fillStyle = 'rgba(130, 92, 52, 0.08)';
    for (let y = 14; y < canvas.height; y += 26) context.fillRect(0, y, canvas.width, 7);
    context.strokeStyle = '#997344';
    context.lineWidth = 8;
    context.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);
    context.fillStyle = '#3b2819';
    context.textAlign = 'center'; context.textBaseline = 'middle';
    context.font = `600 ${title.length > 13 ? 62 : 76}px "Songti SC", Georgia, serif`;
    context.fillText(title, canvas.width / 2, subtitle ? 102 : 98);
    if (subtitle) {
      context.fillStyle = '#5c4128';
      context.font = `500 ${subtitle.length > 18 ? 36 : 42}px "Songti SC", Georgia, serif`;
      context.fillText(subtitle, canvas.width / 2, 178);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function WoodenPlaque({ title, position, rotation = [0, 0, 0], width = 1.18, height = .26 }: {
  title: string; position: Point; rotation?: Point; width?: number; height?: number;
}) {
  const texture = useMemo(() => plaqueTexture(title), [title]);
  useEffect(() => () => texture.dispose(), [texture]);
  const pegX = width * .34;
  return (
    <group position={position} rotation={rotation}>
      {[-pegX, pegX].map(x => (
        <mesh key={x} position={[x, height * .5 + .065, 0]} castShadow>
          <boxGeometry args={[.055, .15, .055]} />
          <meshStandardMaterial color="#755336" roughness={.95} flatShading />
        </mesh>
      ))}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, height, .072]} />
        <meshStandardMaterial color="#7b583a" roughness={.94} flatShading />
      </mesh>
      <mesh position-z={.038} receiveShadow>
        <planeGeometry args={[width - .08, height - .06]} />
        <meshStandardMaterial map={texture} roughness={.92} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  );
}

function SiteMarker({ title, subtitle, position, rotationY = 0 }: {
  title: string; subtitle: string; position: Point; rotationY?: number;
}) {
  const texture = useMemo(() => plaqueTexture(title, subtitle), [title, subtitle]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={position} rotation-y={rotationY}>
      {[-.42, .42].map(x => <mesh key={x} position={[x, .41, -.055]} castShadow receiveShadow>
        <boxGeometry args={[.085, .82, .085]} /><meshStandardMaterial color="#876340" roughness={.95} flatShading />
      </mesh>)}
      <group position={[0, .75, 0]} rotation-x={-.08}>
        <mesh castShadow receiveShadow><boxGeometry args={[1.18, .50, .085]} /><meshStandardMaterial color="#825f3d" roughness={.94} flatShading /></mesh>
        <mesh position-z={.045} receiveShadow>
          <planeGeometry args={[1.10, .43]} />
          <meshStandardMaterial map={texture} roughness={.92} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      </group>
    </group>
  );
}

function PathSignLabels({ locale }: { locale: Locale }) {
  const labels = locale === 'zh' ? ['书屋茶亭', '良田工坊', '桃源屋舍'] : ['Study & Tea', 'Fields & Craft', 'North Homes'];
  const textures = useMemo(() => labels.map(signTexture), [locale]);
  useEffect(() => () => textures.forEach(texture => texture.dispose()), [textures]);
  return <>{textures.map((texture, i) => {
    const direction = i === 1 ? -1 : 1;
    return <group key={i} position={[1.79 + direction * .18, 1.18 + i * .278, 4.125]}
      rotation={[0, i * .28, direction * .056]}>
      <mesh position-z={.042} renderOrder={2}>
        <planeGeometry args={[.74, .15]} />
        <meshBasicMaterial map={texture} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>;
  })}</>;
}

function AncientTree({ ridingSwing, swingPushNonce, swingAngleRef, onSwing }: {
  ridingSwing: boolean; swingPushNonce: number; swingAngleRef: RefObject<number>; onSwing: () => void;
}) {
  const art = useMemo(ancientTree, []);
  const seat = useRef<THREE.Group>(null);
  const amplitude = useRef(.16);
  const push = useRef(0);
  useEffect(() => {
    if (ridingSwing && swingPushNonce > 0) push.current = 1;
  }, [ridingSwing, swingPushNonce]);
  const swing = useMemo(() => {
    const p = new Facets();
    for (const x of [-.31, .31]) rod(p, [x, 0, 0], [x * 1.05, -2.96, .046], .022, '#b19a70', .018, 5);
    for (let i = 0; i < 4; i++) box(p, [0, -2.95, -.129 + i * .115], [.86, .085, .107], i % 2 ? '#a57549' : '#b68652');
    for (const x of [-.28, .28]) box(p, [x, -2.993, .015], [.092, .062, .46], '#86603d');
    return p.geometry();
  }, []);
  useFrame(({ clock }, delta) => {
    push.current = THREE.MathUtils.damp(push.current, 0, .72, Math.min(delta, .05));
    const ridingAmplitude = .42 + push.current * .16;
    amplitude.current = THREE.MathUtils.damp(amplitude.current, ridingSwing ? ridingAmplitude : .16, 3.2, Math.min(delta, .05));
    const angle = Math.sin(clock.elapsedTime * 1.38) * amplitude.current;
    swingAngleRef.current = angle;
    if (seat.current) seat.current.rotation.x = angle;
  });

  return (
    <group name="Ancient tree" position={TREE} scale={1.35}>
      <FacetedProp geometry={art.wood} />
      <FacetedProp geometry={art.leaves} />
      <Interactive name="Rope swing" position={[-1.99, 3.38, .28]} onClick={onSwing}>
        <group ref={seat}>
          <FacetedProp geometry={swing} />
          <mesh position={[0, -2.45, .02]}>
            <boxGeometry args={[1.22, 1.55, .82]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      </Interactive>
    </group>
  );
}

function jars() {
  const facets = new Facets();
  const random = seededRandom(549);
  for (const [x, z, scale] of [[-.55, -.17, 1], [.05, -.4, .84], [.46, .13, 1.12], [-.20, .39, .66]]) {
    const palette = ['#a46a44', '#915835', '#925937', '#ac7049', '#b07852'];
    const profile = [[.15, .01], [.21, .10], [.29, .28], [.27, .44], [.19, .57], [.12, .63], [.138, .67], [.117, .70]];
    const ring = (level: number, i: number): Point => {
      const [radius, y] = profile[level];
      const angle = i / 10 * Math.PI * 2;
      return [x + Math.cos(angle) * radius * scale, y * scale, z + Math.sin(angle) * radius * scale];
    };
    for (let j = 0; j < profile.length - 1; j++) {
      for (let i = 0; i < 10; i++) facets.quad(ring(j, i), ring(j + 1, i), ring(j + 1, i + 1), ring(j, i + 1),
        j >= 5 ? '#85523b' : palette[Math.floor(random() * palette.length)]);
    }
    rock(facets, [x, .683 * scale, z], [.132 * scale, .046, .132 * scale], '#a45b48', [0, .15, 0], true);
    box(facets, [x + .02, .42 * scale, z + .253 * scale], [.126 * scale, .164 * scale, .015], '#c38c5e', [0, .08, .06]);
    rod(facets, [x, .69 * scale, z - .1], [x, .688 * scale, z + .103], .009, '#d2a773', .009, 4);
  }
  return facets.geometry();
}

function bookRack() {
  const facets = new Facets();
  const bamboo = '#a79158';
  for (const x of [-.73, .73]) {
    rod(facets, [x, 0, .39], [x, 1.37, -.16], .047, bamboo);
    rod(facets, [x, 0, -.56], [x, 1.37, -.16], .042, '#907746');
    rod(facets, [x, .47, .23], [x, .47, -.39], .031, bamboo, .028);
  }
  for (let i = 0; i < 8; i++) {
    const at = i / 7;
    rod(facets, [-.84, .64 + at * .67, .127 - at * .262], [.84, .64 + at * .67, .127 - at * .262], .024, bamboo, .022, 5);
  }
  for (let i = 0; i < 4; i++) {
    const x = -.55 + i * .366;
    const y = 1.03 + .067 * Math.sin(i * 2.2);
    box(facets, [x, y, .044], [.238, .04, .40], ['#ac6853', '#877a60', '#86734f', '#77947a'][i], [-1.20, 0, .026]);
    box(facets, [x - .012, y + .017, .066], [.206, .025, .351], '#e4cfa3', [-1.20, 0, .026]);
  }
  return facets.geometry();
}

function well() {
  const facets = new Facets();
  const random = seededRandom(48);
  const radius = .79;
  for (let row = 0; row < 4; row++) {
    const y = row * .178;
    for (let i = 0; i < 13; i++) {
      const angle = (i + row * .49) / 13 * Math.PI * 2;
      const r = radius + (row === 3 ? .048 : 0) + random() * .035;
      box(facets, [Math.sin(angle) * r, y + .102, Math.cos(angle) * r],
        [row === 3 ? .405 : .379, .167, row === 3 ? .292 : .227],
        stoneColors[(i + row) % stoneColors.length], [0, angle, .04 * Math.sin(i * 4)]);
    }
  }
  for (let i = 0; i < 16; i++) {
    const point = (n: number): Point => [Math.sin(n / 16 * Math.PI * 2) * .70, .22, Math.cos(n / 16 * Math.PI * 2) * .70];
    facets.triangle([0, .22, 0], point(i), point(i + 1), i % 2 ? '#587b6f' : '#456f66');
  }
  for (const x of [-.83, .83]) {
    box(facets, [x, 1.12, -.05], [.142, 2.1, .152], timber);
    box(facets, [x, 2.165, -.05], [.208, .09, .188], trim);
  }
  rod(facets, [-.97, 1.81, -.05], [.91, 1.81, -.05], .072, '#896546');
  rod(facets, [.89, 1.81, -.05], [1.02, 1.61, .21], .046, timber);
  rod(facets, [.032, 1.865, .012], [.032, .95, .012], .017, '#a99168', .016, 5);
  rod(facets, [.04, .714, .012], [.04, .912, .012], .123, '#a98153', .162, 8);
  for (const y of [.74, .891]) rod(facets, [.04, y - .01, .012], [.04, y + .014, .012],
    y < .8 ? .137 : .167, '#745e44', y < .8 ? .137 : .167, 8);
  return facets.geometry();
}

function mill() {
  const facets = new Facets();
  rod(facets, [0, -.034, 0], [0, .18, 0], .72, '#879388', .68, 9);
  rod(facets, [0, .16, 0], [0, .49, 0], .51, '#969a89', .48, 10);
  rod(facets, [0, .46, 0], [0, .65, 0], .62, '#898d80', .61, 13);
  rod(facets, [0, .666, 0], [0, .847, 0], .59, '#a4a395', .56, 12);
  for (let i = 0; i < 13; i++) {
    const angle = i * Math.PI * 2 / 13;
    rod(facets, [Math.cos(angle) * .27, .850, Math.sin(angle) * .27],
      [Math.cos(angle + .22) * .52, .850, Math.sin(angle + .22) * .52], .009, '#747e73', .005, 4);
  }
  rod(facets, [-.32, .837, .095], [-.32, 1.044, .101], .032, timber, .03);
  return facets.geometry();
}

function desk(facets: Facets, x: number, z: number, width: number, depth: number, height: number) {
  box(facets, [x, height, z], [width, .091, depth], '#a4794c');
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) box(facets, [x + side * width * .407, height * .52, z + end * depth * .374],
      [.085, height * .89, .086], '#805b3d', [.025 * end, 0, -.02 * side]);
    box(facets, [x, height * .74, z + side * depth * .33], [width * .95, .115, .065], '#8d6442');
  }
}

function shed(study: boolean) {
  const floor = new Facets();
  const structure = new Facets();
  const props = new Facets();
  const width = study ? 2.18 : 1.69, depth = study ? 1.58 : 1.39;
  box(floor, [0, .104, 0], [width * 2.04, .201, depth * 2.02], '#a79e83');
  for (let i = 0; i < (study ? 16 : 12); i++) {
    const n = study ? 16 : 12;
    const a = (i - (n - 1) * .5) * width * 2 / n;
    box(floor, [a, .23, 0], [width * 2 / n - .014, .092, depth * 2.02], i % 3 ? '#a68057' : '#b08b60');
  }
  for (const x of [-width * .92, width * .92]) {
    for (const z of [-depth * .91, depth * .91]) {
      box(structure, [x, .28, z], [.31, .20, .323], '#878c7d');
      box(structure, [x, 1.325, z], [.169, 2.13, .169], timber);
      const side = Math.sign(x);
      rod(structure, [x, 1.77, z], [x - side * .49, 2.23, z], .058, timber, .064);
    }
    box(structure, [x, 2.201, 0], [.172, .179, depth * 1.90], '#826044');
  }
  for (const z of [-depth * .91, depth * .91]) box(structure, [0, 2.223, z], [width * 2.04, .187, .182], timber);
  cottageRoof(structure, width * 1.12, depth * 1.16, 2.385, study ? 3.52 : 3.20, !study);

  if (study) {
    box(props, [0, 1.13, -depth * .77], [3.68, 1.67, .085], '#a58360');
    const palette = ['#915a42', '#917947', '#537d6b', '#71604f', '#ab744d', '#b79561', '#a38d71'];
    const random = seededRandom(582);
    for (const x of [-1.78, -.60, .58, 1.76]) box(props, [x, 1.125, -1.064], [.11, 1.72, .40], '#805d40');
    for (const y of [.511, .975, 1.438, 1.921]) {
      box(props, [0, y, -1.045], [3.65, .080, .47], '#8f6746');
      if (y > 1.8) continue;
      for (let i = 0; i < 24; i++) {
        const x = (i - 11.5) * .139;
        if (i % 8 === 0 || random() < .10) continue;
        const h = .20 + random() * .161;
        box(props, [x, y + .043 + h / 2, -1.0 + random() * .054], [.083 + random() * .043, h, .244],
          palette[(i + Math.round(y * 20)) % palette.length], [0, 0, (random() - .5) * .19]);
      }
    }
    desk(props, .63, .33, 1.55, .67, .90);
    desk(props, .38, 1.02, .62, .34, .48);
    for (const x of [.26, .63]) box(props, [x, .95, .22], [.32, .039, .31], '#e4cf9e', [0, (x - .41) * .42, .041]);
    rod(props, [1.14, .945, .52], [1.14, 1.057, .52], .063, '#718a78', .079, 8);
  } else {
    desk(props, -.56, .14, 1.50, .61, .94);
    for (const [x, z, size] of [[-.93, .16, .18], [-.25, .29, .14], [-.54, .02, .23]]) {
      rock(props, [x, .995, z], [size, .071, size], '#b79458', [0, .4, 0], true);
    }
    // Wooden tool rack along the rear edge holding recognizable farm tools (hoe, spade, wooden rake).
    for (const rx of [.28, 1.36]) box(props, [rx, .62, -1.16], [.075, .72, .075], '#7a593c');
    box(props, [.82, .94, -1.14], [1.18, .068, .072], '#8d6844');
    // Iron hoe
    rod(props, [.48, .28, -.88], [.48, 1.38, -1.13], .025, '#9b7347', .022);
    box(props, [.48, 1.35, -1.00], [.22, .042, .25], '#5d6b6e', [.24, 0, 0]);
    // Iron spade
    rod(props, [.82, .52, -.94], [.82, 1.40, -1.14], .025, '#a2794c', .022);
    box(props, [.82, .41, -.91], [.23, .26, .036], '#6e7c7e', [-.22, 0, 0]);
    box(props, [.82, 1.42, -1.14], [.14, .038, .038], '#84603e');
    // Wooden rake
    rod(props, [1.16, .28, -.88], [1.16, 1.36, -1.13], .025, '#966e43', .022);
    box(props, [1.16, 1.35, -1.11], [.40, .052, .052], '#84603e');
    for (let t = -2; t <= 2; t++) {
      rod(props, [1.16 + t * .085, 1.34, -1.10], [1.16 + t * .085, 1.24, -.98], .014, '#7a5738', .009, 4);
    }
    const crateColor = '#9f7850';
    box(props, [1.06, .413, .5], [.66, .37, .57], crateColor);
    for (const y of [.298, .393, .488]) box(props, [1.06, y, .793], [.654, .075, .038], '#ad8857');
  }
  return { floor: floor.geometry(), structure: structure.geometry(), props: props.geometry() };
}

function octagonalPavilion() {
  const floor = new Facets();
  const structure = new Facets();
  const table = new Facets();
  const random = seededRandom(812);
  rod(floor, [0, -.025, 0], [0, .146, 0], 2.09, '#939b8d', 2.02, 8);
  rod(floor, [0, .14, 0], [0, .291, 0], 1.97, '#aab09e', 1.90, 8);
  const edge = (angle: number, radius: number, height: number): Point => [
    Math.sin(angle) * radius, height, Math.cos(angle) * radius,
  ];
  const roof: [number, number][] = [[.06, 3.73], [.63, 3.43], [1.23, 3.02], [1.94, 2.68], [2.22, 2.69]];
  for (let i = 0; i < 8; i++) {
    const angle = (i + .5) * Math.PI * .25;
    const next = angle + Math.PI * .25;
    const [x, , z] = edge(angle, 1.66, 0);
    box(structure, [x, 1.43, z], [.153, 2.22, .156], timber);
    box(structure, [x, .411, z], [.24, .21, .24], '#8e9689');
    rod(structure, edge(angle, 1.66, 2.39), edge(next, 1.66, 2.39), .073, '#96714b');
    if (i !== 3 && i !== 4 && i !== 5) {
      for (const y of [.84, 1.08]) rod(structure, edge(angle, 1.655, y), edge(next, 1.655, y), .045, '#a07a51');
    }
    for (let row = 0; row < roof.length - 1; row++) {
      const [r0, y0] = roof[row], [r1, y1] = roof[row + 1];
      const a = edge(angle, r0, y0), b = edge(angle, r1, y1);
      const c = edge(next, r1, y1), d = edge(next, r0, y0);
      const fill = (p: Point, q: Point, t: number, lift = 0): Point =>
        [THREE.MathUtils.lerp(p[0], q[0], t), THREE.MathUtils.lerp(p[1], q[1], t) + lift, THREE.MathUtils.lerp(p[2], q[2], t)];
      const palette = ['#526665', '#617774', '#6b7c77', '#5d706c', '#758281'];
      for (let tile = 0; tile < 7; tile++) {
        const start = tile / 7, end = (tile + 1) / 7, mid = start + .043;
        structure.quad(fill(a, d, start), fill(b, c, start), fill(b, c, mid, .027), fill(a, d, mid, .04), palette[(tile + row) % 5]);
        structure.quad(fill(a, d, mid, .04), fill(b, c, mid, .027), fill(b, c, end), fill(a, d, end),
          palette[Math.floor(random() * palette.length)]);
      }
      rod(structure, a, b, .058, '#4d615f', .059);
    }
  }
  rod(structure, [0, 3.67, 0], [0, 3.95, 0], .15, '#59685e', .036, 8);
  rod(table, [0, .3, 0], [0, .82, 0], .18, '#a4a18e', .24, 7);
  rod(table, [0, .80, 0], [0, .941, 0], .58, '#aeac96', .56, 9);
  for (const angle of [1.6, 3.58, 5.56]) {
    const [x, , z] = edge(angle, .95, 0);
    rod(floor, [x, .28, z], [x, .58, z], .163, '#989b8c', .202, 8);
  }
  const turquoise = '#8fa48e';
  rod(table, [.10, .94, -.07], [.10, 1.12, -.07], .121, turquoise, .102, 8);
  rock(table, [.10, 1.135, -.07], [.10, .042, .097], '#708a76', [0, 0, 0], true);
  rod(table, [.19, 1.018, -.07], [.287, 1.09, -.04], .033, turquoise, .023);
  for (const [x, z] of [[-.28, .15], [.24, .29], [-.23, -.31]]) rod(table, [x, .941, z], [x, 1.008, z], .049, '#b5c0a0', .067, 8);
  return { floor: floor.geometry(), structure: structure.geometry(), table: table.geometry() };
}

function dock() {
  const facets = new Facets();
  const random = seededRandom(627);
  for (let i = 0; i < 14; i++) {
    const z = DOCK[2] - 1.51 + i * .218;
    const tint = ['#b48958', '#a77d50', '#bd9561', '#a87850'][i % 4];
    box(facets, [DOCK[0] + (random() - .5) * .07, DOCK[1] - .051, z], [2.24 + random() * .08, .105, .205], tint);
  }
  for (const x of [DOCK[0] - .88, DOCK[0] + .88]) {
    box(facets, [x, DOCK[1] - .16, DOCK[2] - .04], [.139, .12, 3.04], '#806247');
    for (const z of [11.82, 13.06, 14.43]) {
      rod(facets, [x, -.58, z], [x - .025, .59, z], .098, '#806147', .085);
      rod(facets, [x - .024, .432, z], [x - .025, .463, z], .100, '#bd9b6a', .098, 6);
    }
  }
  return facets.geometry();
}

function Pier({ click }: { click: () => void }) {
  const boat = useRef<THREE.Group>(null);
  const deck = useMemo(dock, []);
  const cord = useMemo(() => {
    const rope = new Facets();
    const points: Point[] = [[-8.77, .472, 14.43], [-8.65, .493, 14.35], [-8.54, .625, 14.31], [-8.45, .84, 14.29]];
    points.slice(1).forEach((point, i) => rod(rope, points[i], point, .019, '#b99a6b', .019, 5));
    return rope.geometry();
  }, []);
  useFrame(({ clock }) => {
    if (!boat.current) return;
    boat.current.position.y = WATER_LEVEL + .008 + Math.sin(clock.elapsedTime * 1.13) * .021;
    boat.current.rotation.z = Math.sin(clock.elapsedTime * 1.18) * .019;
  });
  return (
    <Interactive onClick={click} name="Ferry Pier">
      <FacetedProp geometry={deck} />
      <FacetedProp geometry={cord} />
      <group ref={boat} position={[-7.3, WATER_LEVEL, 15.75]} rotation-y={.67}>
        <BoatHull />
        <RestingOars />
      </group>
    </Interactive>
  );
}

function pathSigns() {
  const facets = new Facets();
  rod(facets, [1.82, -.028, 4.09], [1.77, 1.99, 4.05], .079, '#896d4e', .059, 6);
  for (let i = 0; i < 3; i++) {
    const direction = i === 1 ? -1 : 1;
    const y = 1.18 + i * .278;
    box(facets, [1.79 + direction * .18, y, 4.125], [.79, .182, .065],
      ['#a98151', '#b18e5a', '#a47b4e'][i], [0, i * .28, direction * .056]);
  }
  return facets.geometry();
}

function futureTrail() {
  const facets = new Facets();
  const random = seededRandom(721);
  for (let i = 0; i < 27; i++) {
    const x = 25.42 + i * .304, z = -.84 - (i / 26) ** 1.17 * 4.75;
    const side = (random() - .5) * .52;
    rock(facets, [x, meadowHeight(x, z + side) + .052, z + side], [.25 + random() * .24, .051, .18 + random() * .16],
      stoneColors[i % stoneColors.length], [0, random() * 6.28, 0], true);
  }
  for (const [x, z, s] of [[26.62, -.22, .57], [26.99, -.14, .39], [27.04, -.36, .24]]) {
    rock(facets, [x, s * .29, z], [s * .57, s * .55, s * .46], '#909d85', [.08, .57, -.15], true);
  }
  return facets.geometry();
}

function DeskDiamondCue({ position, phase = 0 }: { position: Point; phase?: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = clock.elapsedTime + phase;
    mesh.current.position.y = position[1] + Math.sin(t * 2.05) * .045;
    mesh.current.rotation.y = t * 1.1;
  });
  return (
    <mesh ref={mesh} position={position}>
      <octahedronGeometry args={[.095, 0]} />
      <meshStandardMaterial color="#f0c373" emissive="#d99a32" emissiveIntensity={.45} roughness={.48} />
    </mesh>
  );
}

function TeaSteam() {
  const steam = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    steam.current?.children.forEach((child, index) => {
      const phase = (clock.elapsedTime * .28 + index / 4) % 1;
      child.position.set(.1 + Math.sin(phase * 7 + index) * .035, 1.22 + phase * .72, -.07);
      child.scale.setScalar(.35 + phase * .7);
      (child as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.opacity = Math.sin(phase * Math.PI) * .22;
    });
  });
  return <group ref={steam}>{Array.from({ length: 4 }, (_, i) => <mesh key={i}>
    <sphereGeometry args={[.055, 6, 5]} /><meshBasicMaterial color="#ffe6bd" transparent depthWrite={false} />
  </mesh>)}</group>;
}

export function VillageLandmarks({
  locale, showLabels, worldBubble, pavilionSeated, ridingSwing, swingPushNonce, swingAngleRef, onGroundClick, onAction,
}: VillageLandmarksProps) {
  const items = useMemo(() => ({
    jars: jars(), books: bookRack(), mill: mill(), well: well(), study: shed(true),
    workshop: shed(false), pavilion: octagonalPavilion(), future: futureTrail(), sign: pathSigns(),
  }), []);
  const act = (action: LandmarkAction) => () => onAction(action);

  return (
    <group name="Village landmarks">
      <AncientTree ridingSwing={ridingSwing} swingPushNonce={swingPushNonce} swingAngleRef={swingAngleRef}
        onSwing={act({ type: 'swing', approach: [SWING_APPROACH[0], SWING_APPROACH[2]] })} />
      <FacetedProp geometry={items.sign} />
      <PathSignLabels locale={locale} />
      <VillageCottages locale={locale} showDoorCue={showLabels} onHouse={act({ type: 'my-house' })}
        onKnock={position => onAction({ type: 'knock-door', position })} />
      <group name="Neighbor’s wine jars" position={[-6.35, 0, -15.35]}>
        <FacetedProp geometry={items.jars} />
      </group>
      <group name="Bamboo book rack" position={[.81, 0, -14.07]}>
        <FacetedProp geometry={items.books} />
      </group>
      <Interactive name="Stone well" position={[3.74, 0, -11.50]} onClick={act({ type: 'well', position: [3.74, 2.55, -11.50] })}>
        <FacetedProp geometry={items.well} />
      </Interactive>
      <group name="Stone mill" position={MILL}><FacetedProp geometry={items.mill} /></group>

      <VillageFields onPlot={selection => onAction({ type: 'fields', ...selection })} />
      <Interactive name="Fields site marker" onClick={act({ type: 'fields' })}>
        <SiteMarker title={locale === 'zh' ? '良田' : 'Fields'} subtitle={locale === 'zh' ? '作品图鉴' : 'Works'}
          position={[-15.75, meadowHeight(-15.75, -1.35), -1.35]} rotationY={Math.PI * .42} />
      </Interactive>
      <group name="West Field Workshop" position={WORKSHOP} rotation-y={WORKSHOP_ROTATION}>
        <mesh geometry={items.workshop.floor} material={villageMaterial} castShadow receiveShadow
          onClick={event => {
            event.stopPropagation();
            if (event.delta <= 8) onGroundClick(event.point);
          }} />
        <Interactive name="West Field Workshop Structure" onClick={act({ type: 'series', seriesId: 'product' })}>
          <mesh geometry={items.workshop.structure} material={villageMaterial} castShadow receiveShadow />
          <WoodenPlaque title={locale === 'zh' ? '田边工坊' : 'Field Workshop'} position={[0, 1.98, 1.265]} width={1.16} height={.26} />
        </Interactive>
        <Interactive name="West Field Workshop Bench" onClick={act({ type: 'series', seriesId: 'product' })}>
          <FacetedProp geometry={items.workshop.props} />
          {showLabels && <DeskDiamondCue position={[-.56, 1.46, .14]} phase={0} />}
        </Interactive>
      </group>

      <group name="Lakeside Study" position={STUDY} rotation-y={STUDY_ROTATION}>
        <mesh geometry={items.study.floor} material={villageMaterial} castShadow receiveShadow
          onClick={event => {
            event.stopPropagation();
            if (event.delta <= 8) onGroundClick(event.point);
          }} />
        <Interactive name="Lakeside Study Structure" onClick={act({ type: 'series', seriesId: 'ai' })}>
          <mesh geometry={items.study.structure} material={villageMaterial} castShadow receiveShadow />
          <WoodenPlaque title={locale === 'zh' ? '溪边书屋' : 'Lakeside Study'} position={[0, 1.98, 1.438]} width={1.26} height={.26} />
        </Interactive>
        <Interactive name="Lakeside Study Shelf" onClick={act({ type: 'series', seriesId: 'ai' })}>
          <FacetedProp geometry={items.study.props} />
          {showLabels && <DeskDiamondCue position={[.46, 1.44, .24]} phase={1.9} />}
        </Interactive>
      </group>
      <group name="Bamboo Tea Pavilion" position={PAVILION}>
        <mesh geometry={items.pavilion.floor} material={villageMaterial} castShadow receiveShadow
          onClick={event => {
            event.stopPropagation();
            if (event.delta <= 8) onGroundClick(event.point);
          }} />
        <Interactive name="Bamboo Tea Pavilion Structure" onClick={act({ type: 'series', seriesId: 'self-media' })}>
          <mesh geometry={items.pavilion.structure} material={villageMaterial} castShadow receiveShadow />
          <WoodenPlaque title={locale === 'zh' ? '竹林茶亭' : 'Bamboo Pavilion'} position={[-1.535, 2.15, 0]}
            rotation={[0, -Math.PI / 2, 0]} width={.96} height={.25} />
        </Interactive>
        <Interactive name="Bamboo Tea Pavilion Table" onClick={act({ type: 'series', seriesId: 'self-media' })}>
          <FacetedProp geometry={items.pavilion.table} />
          {showLabels && <DeskDiamondCue position={[0, 1.54, 0]} phase={3.7} />}
          <mesh position={[0, .74, 0]}>
            <cylinderGeometry args={[.64, .64, .88, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </Interactive>
        {pavilionSeated && <TeaSteam />}
        {PAVILION_STOOLS.map(([x, , z], index) => {
          const dx = x - PAVILION[0], dz = z - PAVILION[2], len = Math.hypot(dx, dz) || 1;
          const approach: readonly [number, number] = [x + (dx / len) * .24, z + (dz / len) * .24];
          return <mesh key={index}
            position={[dx, .52, dz]}
            onClick={event => { event.stopPropagation(); if (event.delta <= 8) onAction({ type: 'sit-pavilion', stool: index, approach }); }}>
            <cylinderGeometry args={[.44, .44, .62, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>;
        })}
      </group>
      <Interactive name="Deepwood Trail" onClick={act({ type: 'future-path' })}>
        <FacetedProp geometry={items.future} />
        <SiteMarker title={locale === 'zh' ? '林深幽径' : 'Deepwood Trail'} subtitle={locale === 'zh' ? '青石入林' : 'Into the woods'}
          position={[26.15, meadowHeight(26.15, -2.55), -2.55]} rotationY={-Math.PI * .34} />
      </Interactive>
      <Pier click={act({ type: 'pier' })} />
      <Interactive name="Ferry Pier site marker" onClick={act({ type: 'pier' })}>
        <SiteMarker title={locale === 'zh' ? '问津渡口' : 'Ferry Pier'} subtitle={locale === 'zh' ? '联系交流' : 'Contact'}
          position={[-7.35, meadowHeight(-7.35, 10.35), 10.35]} rotationY={Math.PI * .76} />
      </Interactive>
      {worldBubble && <group position={worldBubble.position}><SpeechBubble y={0} words={worldBubble.text} /></group>}
    </group>
  );
}
