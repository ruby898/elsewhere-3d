import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { COLLECTIBLE_MARKS, type BilingualText, type Locale } from '../../../data/worldData';
import { Facets, type Point } from './entranceGeometry';
import { box, rock, rod, villageMaterial } from './villageGeometry';
import { CHICK_SPOTS, DOG_SPOT, MILL, VILLAGER_SPOTS, groundHeight } from './villageLayout';

interface CreaturesAndNPCsProps {
  outer: boolean;
  cinematic?: boolean;
  locale: Locale;
  collectedIds: string[];
  fishermanPosRef: RefObject<THREE.Vector3>;
  walkTarget: THREE.Vector3 | null;
  onCollectMark: (id: string) => void;
  onAnimalInteract: (animal: 'dog' | 'cat' | 'chick') => void;
}

type VillagerRole = 'elder' | 'child' | 'worker' | 'scholar' | 'sweeper' | 'carrier';
type Animal = Parameters<CreaturesAndNPCsProps['onAnimalInteract']>[0];

const bubblePosition = new THREE.Vector3();

export function SpeechBubble({ y, words }: { y: number; words: string }) {
  return (
    <Html position={[0, y, 0]} center zIndexRange={[11, 10]} style={{ pointerEvents: 'none' }}
      calculatePosition={(object, camera, size) => {
        bubblePosition.setFromMatrixPosition(object.matrixWorld).project(camera);
        const horizontalPadding = Math.min(112, size.width * .32);
        const topPadding = Math.min(42, size.height * .18);
        const bottomPadding = Math.min(58, size.height * .22);
        return [
          THREE.MathUtils.clamp((bubblePosition.x * .5 + .5) * size.width, horizontalPadding, size.width - horizontalPadding),
          THREE.MathUtils.clamp((-bubblePosition.y * .5 + .5) * size.height, topPadding, size.height - bottomPadding),
        ];
      }}>
      <span className="block w-44 max-w-[calc(100vw-24px)] rounded-xl border border-stone-800/10 bg-amber-50/95 px-3 py-2 text-center text-[12px] leading-relaxed text-stone-800 shadow-md">
        {words}
      </span>
    </Html>
  );
}

function activate(action: () => void) {
  return (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta <= 8) action();
  };
}

function dogArt() {
  const dog = new Facets(), tail = new Facets();
  const gold = '#c99254', top = '#bd8048', cream = '#e9cb97';
  rock(dog, [0, .362, -.015], [.217, .206, .399], gold, [.04, 0, .05], true);
  rock(dog, [0, .401, -.26], [.199, .179, .206], top, [0, .26, 0], true);
  rock(dog, [0, .409, .23], [.192, .223, .163], cream, [-.24, 0, 0], true);
  rock(dog, [0, .576, .326], [.175, .163, .24], gold, [.16, 0, .01], true);
  rock(dog, [0, .494, .512], [.113, .084, .113], cream, [-.04, 0, 0], true);
  rock(dog, [0, .508, .602], [.06, .044, .029], '#4d4036');
  for (const side of [-1, 1]) {
    const x = side * .107;
    rock(dog, [x, .602, .467], [.026, .021, .020], '#4a3830');
    rock(dog, [x - side * .005, .608, .481], [.009, .010, .007], '#dfc798');
    const a: Point = [x - .082, .644, .30], b: Point = [x + .083, .642, .306];
    const tip: Point = [x + side * .045, .845, .354], back: Point = [x, .687, .26];
    dog.triangle(a, b, tip, '#ae805f');
    dog.triangle(b, back, tip, '#ae7446');
    dog.triangle(back, a, tip, top);
    for (const z of [-.255, .238]) {
      const joint: Point = [side * .136, .27, z];
      const ankle: Point = [side * .133, .091, z + (z < 0 ? -.058 : .022)];
      rod(dog, joint, ankle, .073, gold, .041, 6);
      rock(dog, [ankle[0], .049, ankle[2] + .027], [.063, .055, .09], cream);
    }
  }
  rod(tail, [0, 0, 0], [0, .113, -.16], .074, top, .059);
  rod(tail, [0, .113, -.16], [.016, .242, -.226], .058, gold, .034);
  rod(tail, [.016, .242, -.226], [.034, .343, -.175], .032, cream, .011);
  return { body: dog.geometry(), tail: tail.geometry() };
}

function catArt() {
  const cat = new Facets(), tail = new Facets();
  const amber = '#c78e59', cinnamon = '#915f43', ivory = '#e7c097';
  rock(cat, [-.06, .187, -.12], [.265, .176, .340], amber, [-.08, -.29, 0], true);
  rock(cat, [-.124, .118, -.30], [.228, .125, .182], '#bc8351', [0, .16, 0], true);
  const xCenter = -.058, yCenter = .184;
  for (let stripe = 0; stripe < 4; stripe++) {
    const z = -.28 + stripe * .104;
    for (let i = 0; i < 8; i++) {
      const angle = -.89 + i * .25;
      const point = (angle: number, offset: number): Point =>
        [xCenter + Math.sin(angle) * (.251 - Math.abs(z + .12) * .31),
          yCenter + Math.cos(angle) * (.176 - Math.abs(z + .12) * .10), z + offset + .043 * Math.sin(angle * 2)];
      cat.quad(point(angle, -.012), point(angle, .013), point(angle + .25, .012),
        point(angle + .25, -.012), cinnamon);
    }
  }
  rock(cat, [.099, .161, .216], [.181, .137, .174], amber, [0, -.16, .27], true);
  rock(cat, [.095, .105, .355], [.104, .059, .06], ivory, [.16, .23, .25]);
  rock(cat, [.11, .122, .396], [.032, .022, .018], '#92685b');
  for (const side of [-1, 1]) {
    const ear = .103 + side * .115;
    const a: Point = [ear - .047, .212, .22], b: Point = [ear + .052, .215, .232];
    const tip: Point = [ear + side * .018, .348 - side * .028, .222], rear: Point = [ear, .243, .154];
    cat.triangle(a, b, tip, '#b77e65'); cat.triangle(b, rear, tip, cinnamon); cat.triangle(rear, a, tip, amber);
    const x = .102 + side * .089;
    rod(cat, [x - .031, .155, .363], [x + .029, .149, .361], .008, '#67483a', .005, 4);
    rock(cat, [side * .118 + .05, .058, .227], [.088, .045, .134], ivory, [0, side * .25, 0], true);
  }
  const curl: Point[] = [[0, 0, 0], [.09, -.013, -.12], [.25, -.010, -.11], [.36, -.013, .041],
    [.376, -.014, .211], [.313, -.018, .334], [.213, -.024, .339]];
  curl.slice(1).forEach((p, i) => rod(tail, curl[i], p, .055 - i * .005, i % 2 ? amber : cinnamon, .05 - i * .005, 7));
  return { body: cat.geometry(), tail: tail.geometry() };
}

function chickArt(hen: boolean) {
  const body = new Facets(), head = new Facets();
  const feather = hen ? '#ad7451' : '#d9ac51';
  const top = hen ? '#c69367' : '#edca71';
  rock(body, [0, .25, .008], [.129, .139, .198], feather, [-.13, 0, -.07], true);
  for (const side of [-1, 1]) {
    rock(body, [side * .111, .244, -.032], [.066, .095, .137], top, [-.22, 0, side * .13], true);
    rod(body, [side * .05, .151, -.017], [side * .052, .047, .021], .015, '#a27548', .012, 5);
    for (const spread of [-1, 0, 1]) rod(body, [side * .052, .047, .021],
      [side * .052 + spread * .031, .021, .064 - Math.abs(spread) * .011], .011, '#af814c', .006, 4);
  }
  rock(body, [0, .328, -.154], [.075, .062, .115], feather, [.57, 0, 0]);
  rock(head, [0, .033, .036], [.104, .104, .109], top, [0, 0, 0], true);
  rod(head, [0, .007, .108], [0, .001, .198], .044, '#b58045', .008, 4);
  for (const side of [-1, 1]) rock(head, [side * .086, .060, .080], [.019, .02, .017], '#483830');
  if (hen) {
    for (let i = 0; i < 3; i++) rock(head, [0, .135 + i % 2 * .019, -.008 + i * .041], [.024, .037, .038], '#af6248');
    rock(head, [0, -.04, .099], [.029, .035, .031], '#974d37');
  }
  return { body: body.geometry(), head: head.geometry() };
}

function villagerArt(coat: string, role: VillagerRole, seated = false) {
  const elder = role === 'elder';
  const hatWearer = role === 'worker' || role === 'sweeper' || role === 'carrier';
  const figure = new Facets(), rightArm = new Facets(), leftArm = new Facets();
  const light = elder ? '#d9aa8b' : '#ebba96';
  const pants = elder ? '#65564a' : '#69534a';
  rod(figure, [0, .365, 0], [.015, 1.068, -.026], .308, coat, .219, 7);
  box(figure, [0, .74, .047], [.492, .084, .36], '#807259', [0, .08, -.076]);
  rod(figure, [-.10, 1.037, .155], [.107, .792, .218], .041, '#d7c1a2', .032, 5);
  rod(figure, [.109, 1.043, .147], [.013, .948, .194], .040, '#d7c1a2', .037, 5);
  for (const x of [-.117, .117]) {
    if (seated) {
      rod(figure, [x, .70, 0], [x * 1.08, .61, .28], .09, pants, .075, 6);
      rod(figure, [x * 1.08, .61, .28], [x * 1.05, .29, .31], .076, pants, .058, 6);
      rock(figure, [x * 1.06, .25, .40], [.086, .055, .14], '#624c39', [0, -.13 * Math.sign(x), 0], true);
    } else {
      rod(figure, [x, .485, 0], [x * 1.07, .064, .029], .083, pants, .057, 6);
      rock(figure, [x * 1.09, .056, .092], [.083, .055, .132], '#624c39', [0, -.17 * Math.sign(x), 0], true);
    }
  }
  rod(figure, [.012, 1.039, 0], [.012, 1.144, .008], .089, light, .086, 7);
  rock(figure, [.020, 1.252, .013], [.158, .176, .148], light, [.02, .26, 0], true);
  rock(figure, [.033, 1.235, .151], [.042, .037, .036], '#d3a080', [0, 0, 0], true);
  for (const x of [-.041, .097]) rock(figure, [x, 1.272, .131], [.014, .012, .018], '#554739');
  const hair = elder ? '#c1b8a4' : '#514235';
  rock(figure, [.014, 1.354, -.022], [.161, .111, .151], hair, [-.38, 0, .10], true);
  if (elder) {
    rock(figure, [.026, 1.146, .107], [.09, .075, .064], '#cec5b1', [.21, 0, 0], true);
    rock(figure, [.009, 1.391, -.134], [.082, .081, .084], hair);
  } else if (!hatWearer) {
    rock(figure, [-.086, 1.417, -.10], [.066, .071, .076], hair, [0, 0, .24], true);
    rock(figure, [.106, 1.416, -.091], [.069, .073, .072], hair, [0, 0, -.22], true);
  }
  if (hatWearer) {
    rod(figure, [0, 1.34, -.019], [0, 1.528, -.020], .298, '#bd995e', .043, 12);
    rod(figure, [0, 1.335, -.019], [0, 1.354, -.020], .313, '#a58252', .311, 12);
  }
  if (role === 'carrier') {
    // Neat bundle of firewood sticks strapped across the villager's back.
    for (let i = 0; i < 4; i++) {
      const y = .72 + (i % 2) * .085;
      const z = -.25 - Math.floor(i / 2) * .075;
      rod(figure, [-.26, y, z], [.26, y + .03, z], .038, i % 2 ? '#7f5b3c' : '#96704b', .034, 6);
    }
  }
  for (const [side, arm] of [[-1, leftArm], [1, rightArm]] as const) {
    rod(arm, [0, 0, 0], [side * .067, -.245, .034], .102, coat, .075, 7);
    rod(arm, [side * .067, -.245, .034], [side * .046, -.382, .101], .073, coat, .056, 6);
    rock(arm, [side * .044, -.401, .117], [.059, .064, .050], light, [.15, 0, .06], true);
    if (side > 0 && (role === 'worker' || role === 'sweeper' || (elder && !seated))) {
      const grip: Point = [side * .045, -.403, .124];
      rod(arm, [grip[0] + .019, grip[1] - .44, grip[2] + .059], [grip[0] - .025, grip[1] + .21, grip[2] - .078],
        .024, '#957856', .020);
      if (role === 'worker') {
        box(arm, [grip[0] + .019, grip[1] - .44, grip[2] + .133], [.166, .054, .198], '#788784', [.16, .20, -.09]);
      } else if (role === 'sweeper') {
        // Soft bamboo straw broom head kept cleanly above the lane.
        rod(arm, [grip[0] + .019, grip[1] - .36, grip[2] + .05], [grip[0] + .026, grip[1] - .56, grip[2] + .085],
          .042, '#caa564', .118, 7);
      }
    }
  }
  return { figure: figure.geometry(), left: leftArm.geometry(), right: rightArm.geometry() };
}

function Villager({ id, position, turn, scale = 1, coat, role, words, active, interactive = true, seated = false, seat = 'wood', onSpeak }: {
  id: string; position: Point; turn: number; scale?: number; coat: string; role: VillagerRole; words: string;
  active: boolean; interactive?: boolean; seated?: boolean; seat?: 'wood' | 'stone'; onSpeak: (id: string, position: Point) => void;
}) {
  const elder = role === 'elder', worker = role === 'worker', sweeper = role === 'sweeper';
  const art = useMemo(() => villagerArt(coat, role, seated), [coat, role, seated]);
  const left = useRef<THREE.Mesh>(null), right = useRef<THREE.Mesh>(null), body = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!body.current || !left.current || !right.current) return;
    const time = clock.elapsedTime + position[0] * .71;
    body.current.position.y = (seated ? -.22 : 0) + Math.sin(time * 1.28) * (seated ? .008 : 0);
    body.current.rotation.z = Math.sin(time * (worker ? 1.92 : 1.32)) * (seated ? .018 : elder || sweeper ? .035 : .075);
    body.current.rotation.x = seated ? .035 + Math.sin(time * 1.28) * .012
      : worker ? .15 + Math.sin(time * 1.79) * .13 : sweeper ? .06 + Math.sin(time * 1.45) * .03 : Math.sin(time * 1.65) * .04;
    left.current.rotation.x = Math.sin(time * 1.65) * (seated ? .07 : elder ? .11 : .20);
    right.current.rotation.x = seated ? -.23 - Math.sin(time * 1.4) * .055
      : worker ? -.51 + Math.cos(time * 1.79) * .29
        : sweeper ? -.24 + Math.sin(time * 1.7) * .10 : -.15 - Math.sin(time * 1.65) * .095;
    right.current.rotation.z = sweeper ? Math.sin(time * 1.7) * .18 : 0;
  });
  return (
    <group position={position} rotation-y={turn} scale={scale}
      onClick={interactive === false ? undefined : activate(() => onSpeak(id, position))}>
      {seated && (seat === 'stone' ? (
        <mesh position={[0, .19, -.08]} castShadow receiveShadow>
          <cylinderGeometry args={[.34, .39, .38, 8]} />
          <meshStandardMaterial color="#8f9588" roughness={.96} flatShading />
        </mesh>
      ) : (
        <group position={[0, .19, -.08]}>
          <mesh castShadow receiveShadow><boxGeometry args={[.62, .13, .48]} /><meshStandardMaterial color="#98704a" roughness={.96} /></mesh>
          {[-.23, .23].map(x => <mesh key={x} position={[x, -.18, 0]} castShadow>
            <boxGeometry args={[.09, .36, .35]} /><meshStandardMaterial color="#765238" roughness={.98} />
          </mesh>)}
        </group>
      ))}
      <group ref={body}>
        <mesh geometry={art.figure} material={villageMaterial} castShadow />
        <mesh ref={left} position={[-.185, .966, -.01]} geometry={art.left} material={villageMaterial} />
        <mesh ref={right} position={[.185, .966, -.01]} geometry={art.right} material={villageMaterial} />
      </group>
      {active && <SpeechBubble y={seated ? 1.62 : 1.92} words={words} />}
    </group>
  );
}

function blossom() {
  const facets = new Facets();
  for (let i = 0; i < 5; i++) {
    const angle = i / 5 * Math.PI * 2;
    const point = (x: number, y: number, z: number): Point => [
      x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle), z,
    ];
    const heart = point(0, .045, .002), split = point(.004, .282, .092);
    const rim = [[-.113, .176], [-.113, .292], [-.052, .354], [0, .318], [.047, .354], [.109, .288], [.105, .18]];
    for (let edge = 0; edge < rim.length - 1; edge++) {
      const a = point(...rim[edge] as [number, number], .026);
      const b = point(...rim[edge + 1] as [number, number], .037);
      facets.triangle(split, a, b, edge % 2 ? '#ed93a1' : '#ffc3c8');
    }
    facets.triangle(heart, point(-.113, .176, .026), split, '#e28a99');
    facets.triangle(heart, split, point(.105, .18, .037), '#ffb7bd');
  }
  rock(facets, [0, 0, .06], [.082, .082, .047], '#fff1cb', [0, .08, 0], true);
  return facets.geometry();
}

const blossomLight = new THREE.MeshStandardMaterial({
  vertexColors: true, emissive: '#ee7b97', emissiveIntensity: .39, side: THREE.DoubleSide, roughness: .66,
});

function BlossomMark({ position, collect, geometry }: {
  position: Point; collect: () => void; geometry: THREE.BufferGeometry;
}) {
  const mark = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!mark.current) return;
    const time = clock.elapsedTime + position[0] * .43;
    mark.current.rotation.y = time * .91;
    mark.current.rotation.z = Math.sin(time * 1.29) * .13;
    mark.current.position.y = position[1] + Math.sin(time * 1.66) * .071;
  });
  return <mesh ref={mark} position={position} geometry={geometry} material={blossomLight} onClick={activate(collect)} />;
}

const villagers = [
  [-1.75, 2.52, .85, .67, '#8a6256', 'child',
    { zh: '秋千再高点，能看见屋脊炊烟！', en: 'Swing higher to see the chimney smoke!' }],
  [-3.82, .32, 1.04, .68, '#ab8b59', 'child',
    { zh: '埋颗桃核在树下，明年再来看。', en: 'Burying a peach pit here for next year.' }],
  [3.96, 1.42, -.89, 1.03, '#748d8a', 'elder',
    { zh: '石阶窄，走到这树荫下才好歇脚。', en: 'Narrow steps—nice to rest under this shade.' }],
  [-10.63, -13.56, .83, .97, '#889168', 'elder',
    { zh: '邻舍酒坛刚揭封，隔墙都闻见了。', en: 'The neighbor opened a wine jar—smells great!' }],
  [-1.48, -12.45, .45, .95, '#ac795c', 'sweeper',
    { zh: '路刚扫过，挂灯笼那间就是屋子。', en: 'Just swept the lane—the lantern marks the house.' }],
  [-6.8, -21.3, 1.52, .92, '#826e8a', 'carrier',
    { zh: '上坡送担柴，石坎比看着高些。', en: 'Carrying firewood up—steep stone steps.' }],
  [2.9, -26.9, -.12, .64, '#bc8b64', 'child',
    { zh: '我家在第三排屋顶，数得清吗？', en: 'My home is in the third row of roofs!' }],
  [10.1, -27.5, -.69, .98, '#94916f', 'elder',
    { zh: '高处最早见日头，天天来坐会儿。', en: 'This upper yard catches the morning sun.' }],
  [-17.85, -4.92, .08, .95, '#7c8790', 'worker',
    { zh: '田埂刚放水，稻苗旁的泥还软。', en: 'Just watered the paddy—mud is still soft.' }],
  [-22.35, -.04, .05, .94, '#8f7c5c', 'worker',
    { zh: '菜叶有虫眼，午后去工坊借竹筛。', en: 'Checking the greens—off to the workshop soon.' }],
  [17.55, 4.88, -.75, .97, '#83916d', 'elder',
    { zh: '水过木桥就静了，只听见桥板响。', en: 'The stream hushes past the creaking bridge.' }],
  [20.5, -9.2, .17, .96, '#586f78', 'scholar',
    { zh: '书架上的纸还潮，先压住迎风那册。', en: 'The drying pages are damp—weighing them down.' }],
  [10.1, 6.2, 1.25, .94, '#a68069', 'scholar',
    { zh: '桥下倒映的云，走得比我还快。', en: 'Clouds in the water drift faster than me.' }],
  [18.7, -5.7, -1.28, .65, '#b77c77', 'child',
    { zh: '荷叶下冒泡了，是小鱼在吐气！', en: 'Bubbles under the lotus—the koi are breathing!' }],
  [20.1, 7.1, .36, .99, '#748876', 'elder',
    { zh: '茶亭水正滚，过来歇会儿喝盏茶。', en: 'Kettle is boiling—come sit for a cup of tea.' }],
  [-8.1, 10.4, -1.04, 1, '#7d7976', 'scholar',
    { zh: '小舟采莲用，出山走南边窄石阶。', en: 'Skiff for lotus; south steps lead back out.' }],
] as const satisfies readonly (readonly [number, number, number, number, string, VillagerRole, BilingualText])[];

const animalLines: Record<Animal, BilingualText> = {
  dog: { zh: '汪汪！摇着尾巴向你打招呼。', en: 'Woof! A wagging tail says hello.' },
  cat: { zh: '喵～石磨上晒太阳真舒服。', en: 'Meow… This sun-warmed millstone is lovely.' },
  chick: { zh: '咯咯！扑棱着翅膀跑开两步。', en: 'Cluck! A flutter of wings and a quick hop away.' },
};

const seatedVillagers = new Set([2, 3, 7, 10]);

export function CreaturesAndNPCs({ outer, cinematic = false, locale, collectedIds, fishermanPosRef, walkTarget, onCollectMark, onAnimalInteract }: CreaturesAndNPCsProps) {
  const art = useMemo(() => ({ dog: dogArt(), cat: catArt(), chick: chickArt(false), hen: chickArt(true), flower: blossom() }), []);
  const dog = useRef<THREE.Group>(null), tail = useRef<THREE.Mesh>(null);
  const cat = useRef<THREE.Group>(null), catTail = useRef<THREE.Mesh>(null);
  const chicks = useRef<(THREE.Group | null)[]>([]), heads = useRef<(THREE.Mesh | null)[]>([]);
  const mood = useRef({ dog: 0, cat: 0 });
  const chickMoods = useRef([0, 0, 0, 0, 0]);
  const [activeBubble, setActiveBubble] = useState<string | null>(null);
  const bubbleOrigin = useRef(new THREE.Vector2());
  const lastWalkTarget = useRef<THREE.Vector3 | null>(walkTarget);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (bubbleTimer.current) clearTimeout(bubbleTimer.current); }, []);
  const awarded = useRef(new Set<string>());
  const marks = outer ? [] : COLLECTIBLE_MARKS.filter(mark => !collectedIds.includes(mark.id));
  const collect = (id: string) => {
    if (awarded.current.has(id)) return;
    awarded.current.add(id);
    onCollectMark(id);
  };
  const openBubble = (id: string, x: number, z: number) => {
    if (Math.hypot(fishermanPosRef.current.x - x, fishermanPosRef.current.z - z) > 11.5) return false;
    bubbleOrigin.current.set(fishermanPosRef.current.x, fishermanPosRef.current.z);
    setActiveBubble(id);
    if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    bubbleTimer.current = setTimeout(() => setActiveBubble(null), 3600);
    return true;
  };
  const react = (animal: Animal, source: 'dog' | 'cat' | number, x: number, z: number) => {
    const id = typeof source === 'number' ? `chick-${source}` : source;
    if (!openBubble(id, x, z)) return;
    if (animal === 'chick' && typeof source === 'number') chickMoods.current[source] = performance.now() + 1850;
    else mood.current[animal as 'dog' | 'cat'] = performance.now() + 1850;
    onAnimalInteract(animal);
  };

  useFrame(({ clock }) => {
    const t = clock.elapsedTime, now = performance.now();
    if (activeBubble && Math.hypot(fishermanPosRef.current.x - bubbleOrigin.current.x,
      fishermanPosRef.current.z - bubbleOrigin.current.y) > .25) setActiveBubble(null);
    if (lastWalkTarget.current !== walkTarget) {
      lastWalkTarget.current = walkTarget;
      if (activeBubble) setActiveBubble(null);
    }
    const excited = now < mood.current.dog;
    const dogBaseY = groundHeight(DOG_SPOT[0], DOG_SPOT[1]);
    if (dog.current) dog.current.position.y = dogBaseY + (excited ? Math.max(0, Math.sin(t * 14)) * .17 : Math.pow(Math.sin(t * 1.66), 2) * .013);
    if (tail.current) tail.current.rotation.y = Math.sin(t * (excited ? 18 : 6)) * (excited ? .53 : .34);
    if (cat.current) {
      const stretch = Math.max(0, (mood.current.cat - now) / 1850);
      cat.current.scale.set(1 + stretch * .10, 1 + Math.sin(t * 2.4) * .024 + stretch * .13, 1 + stretch * .12);
    }
    if (catTail.current) catTail.current.rotation.y = Math.sin(t * 1.61) * .09;
    chicks.current.forEach((chick, i) => {
      const jumping = now < chickMoods.current[i];
      if (chick) chick.position.y = jumping ? Math.max(0, Math.sin(t * 15 + i)) * .17 : 0;
      const head = heads.current[i];
      if (head) head.rotation.x = jumping ? -.19 : Math.max(0, Math.sin(t * 4.65 + i * 1.9)) ** 3 * .95;
    });
    for (const { id, position } of marks) {
      if (Math.hypot(fishermanPosRef.current.x - position[0], fishermanPosRef.current.z - position[2]) < 1.24) collect(id);
    }
  });

  return (
    <group name="Village animals and villagers">
      {!outer && (
        <>
          <group ref={dog} position={[DOG_SPOT[0], groundHeight(DOG_SPOT[0], DOG_SPOT[1]), DOG_SPOT[1]]} rotation-y={.71}
            onClick={cinematic ? undefined : activate(() => react('dog', 'dog', DOG_SPOT[0], DOG_SPOT[1]))}>
            <mesh geometry={art.dog.body} material={villageMaterial} castShadow />
            <mesh ref={tail} position={[0, .430, -.324]} geometry={art.dog.tail} material={villageMaterial} />
            {!cinematic && activeBubble === 'dog' && <SpeechBubble y={1.16} words={animalLines.dog[locale]} />}
          </group>
          <group ref={cat} position={[MILL[0], .851, MILL[2]]} rotation-y={.76}
            onClick={cinematic ? undefined : activate(() => react('cat', 'cat', MILL[0], MILL[2]))}>
            <mesh geometry={art.cat.body} material={villageMaterial} castShadow />
            <mesh ref={catTail} position={[-.18, .102, -.237]} geometry={art.cat.tail} material={villageMaterial} />
            {!cinematic && activeBubble === 'cat' && <SpeechBubble y={.7} words={animalLines.cat[locale]} />}
          </group>
          {CHICK_SPOTS.map(([x, z, turn, scale], i) => {
            const bird = i === 0 ? art.hen : art.chick;
            return (
              <group key={x} position={[x, groundHeight(x, z), z]} rotation-y={turn} scale={scale}
                onClick={cinematic ? undefined : activate(() => react('chick', i, x, z))}>
                <group ref={node => { chicks.current[i] = node; }}>
                  <mesh geometry={bird.body} material={villageMaterial} castShadow />
                  <mesh ref={node => { heads.current[i] = node; }} position={[0, .365, .130]} geometry={bird.head} material={villageMaterial} />
                  {!cinematic && activeBubble === `chick-${i}` && <SpeechBubble y={i === 0 ? .96 : .8} words={animalLines.chick[locale]} />}
                </group>
              </group>
            );
          })}
          {villagers.map(([, , turn, size, coat, role, words], index) => {
            const [x, z] = VILLAGER_SPOTS[index];
            return <Villager key={`villager-${index}`} id={`villager-${index}`} position={[x, groundHeight(x, z), z]} turn={turn} scale={size}
              coat={coat} role={role} words={words[locale]} active={!cinematic && activeBubble === `villager-${index}`}
              interactive={!cinematic}
              seated={seatedVillagers.has(index)} seat={index === 2 || index === 10 ? 'stone' : 'wood'}
              onSpeak={(id, [targetX, , targetZ]) => { openBubble(id, targetX, targetZ); }} />;
          })}
        </>
      )}
      {marks.map(({ id, position: [x, y, z] }) => (
        <BlossomMark key={id} position={[x, outer ? y : Math.max(y, groundHeight(x, z) + .38), z]}
          geometry={art.flower} collect={() => collect(id)} />
      ))}
    </group>
  );
}
