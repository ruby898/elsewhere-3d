import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Facets, petalGeometry, type Point } from './entranceGeometry';

export interface FishermanMotion {
  speed: number;
  seated?: number;
  swingPose?: number;
  lean?: number;
  lookYaw?: number;
  lookUp?: number;
  grips?: readonly [THREE.Vector3 | null, THREE.Vector3 | null];
  gripWeight?: number;
}

const fabric = new THREE.MeshStandardMaterial({ color: '#526888', roughness: .95, flatShading: true });
const fabricLight = new THREE.MeshStandardMaterial({ color: '#647999', roughness: .96, flatShading: true });
const seam = new THREE.MeshStandardMaterial({ color: '#354964', roughness: .96 });
const trousers = new THREE.MeshStandardMaterial({ color: '#293344', roughness: .96, flatShading: true });
const cuff = new THREE.MeshStandardMaterial({ color: '#3d4b5a', roughness: .95, flatShading: true });
const straw = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .93 });
const strawCord = new THREE.MeshStandardMaterial({ color: '#af9263', roughness: .91 });
const hatMaterial = new THREE.MeshStandardMaterial({ color: '#c5a166', roughness: .90, flatShading: true, side: THREE.DoubleSide });
const hatWeave = new THREE.MeshStandardMaterial({ color: '#967443', roughness: .95 });
const skin = new THREE.MeshStandardMaterial({ color: '#ecc0a0', roughness: .82, flatShading: true });
const ear = new THREE.MeshStandardMaterial({ color: '#e4a588', roughness: .85, flatShading: true });
const cheek = new THREE.MeshStandardMaterial({ color: '#dfa994', roughness: 1 });
const hair = new THREE.MeshStandardMaterial({ color: '#332a28', roughness: .94, flatShading: true });
const mouthMaterial = new THREE.MeshStandardMaterial({ color: '#a47463', roughness: .95 });
const detail = new THREE.MeshStandardMaterial({ color: '#51433d', roughness: .9 });
const sole = new THREE.MeshStandardMaterial({ color: '#735338', roughness: .97, flatShading: true });
const sandal = new THREE.MeshStandardMaterial({ color: '#b79770', roughness: .97, flatShading: true });
function rope(points: Point[], radius: number, segments = 12) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point))), segments, radius, 5, false);
}

function makeCape() {
  const panels = new Facets();
  const colors = ['#c5ae7b', '#d6bd8b', '#c9b27f', '#d8c092', '#c4ad7c', '#cfb788'];
  const point = (angle: number, radius: number, y: number, depth: number): Point =>
    [Math.sin(angle) * radius, y, Math.cos(angle) * depth];
  const leaf = (top: Point, next: Point, left: Point, right: Point, tip: Point, ridge: Point, i: number) => {
    const base = new THREE.Color(colors[i % colors.length]);
    const shoulder = (point: Point, blend: number): Point => [
      THREE.MathUtils.lerp(tip[0], point[0], blend),
      THREE.MathUtils.lerp(tip[1], point[1], blend * .52),
      THREE.MathUtils.lerp(tip[2], point[2], blend),
    ];
    const leftLobe = shoulder(left, .64);
    const rightLobe = shoulder(right, .64);
    panels.triangle(top, ridge, next, base);
    panels.triangle(top, left, ridge, base.clone().multiplyScalar(.93));
    panels.triangle(left, leftLobe, ridge, base.clone().multiplyScalar(.95));
    panels.triangle(leftLobe, tip, ridge, base.clone().multiplyScalar(.965));
    panels.triangle(ridge, tip, rightLobe, base);
    panels.triangle(ridge, rightLobe, right, base.clone().multiplyScalar(1.035));
    panels.triangle(next, ridge, right, base.clone().multiplyScalar(1.025));
  };

  // Rear mantle hugs the torso and wraps evenly over both shoulders,
  // strictly symmetric around Math.PI so it reads square from any 3/4 rear angle.
  const collarCount = 10;
  const collarStep = .205;
  for (let i = 0; i < collarCount; i++) {
    const mid = Math.PI + (i - (collarCount - 1) / 2) * collarStep;
    const a = mid - .128, b = mid + .128;
    leaf(point(a, .165, .054, .14), point(b, .165, .054, .14),
      point(a, .325, -.182, .255), point(b, .325, -.182, .255),
      point(mid, .342, -.246, .275), point(mid, .276, -.10, .235), i);
  }
  for (const side of [-1, 1]) {
    leaf([side * .05, .048, .133], [side * .133, .026, .085],
      [side * .071, -.152, .242], [side * .169, -.12, .21],
      [side * .12, -.22, .23], [side * .115, -.082, .228], side + 2);
  }
  for (let row = 0; row < 4; row++) {
    const count = row % 2 === 0 ? 9 : 8;
    const step = .235;
    for (let i = 0; i < count; i++) {
      const mid = Math.PI + (i - (count - 1) / 2) * step;
      const a = mid - .158;
      const b = mid + .158;
      const y = -.14 - row * .147;
      const width = .315 + row * .018;
      const depth = .275 + row * .026;
      const hemWave = Math.cos((mid - Math.PI) * 5.2) * .012;
      leaf(point(a, width - .038, y + .05, depth - .048),
        point(b, width - .038, y + .05, depth - .048),
        point(a, width, y - .128, depth), point(b, width, y - .128, depth),
        point(mid, width + .012, y - .216 + hemWave, depth + .018),
        point(mid, width, y - .068, depth + .018), i + row * 5);
    }
  }
  return panels.geometry();
}
const capeGeometry = makeCape();
const tieGeometry = rope([[-.088, -.11, .218], [-.036, -.019, .231], [-.010, -.085, .257], [.049, -.029, .245], [.073, -.076, .239], [.019, -.087, .257], [.057, -.177, .246]], .016);

const hatRings = mergeGeometries([.129, .202, .279, .348, .422, .493, .565, .617].map(r => (
  new THREE.TorusGeometry(r, .0067 + r * .002, 4, 32).rotateX(-Math.PI / 2).translate(0, .314 - r * .47, 0)
)));
const hatRibs = mergeGeometries(Array.from({ length: 20 }, (_, i) => {
  const angle = i * Math.PI * 2 / 20;
  return rope([[Math.sin(angle) * .061, .292, Math.cos(angle) * .061],
    [Math.sin(angle) * .28, .183, Math.cos(angle) * .28],
    [Math.sin(angle) * .619, .028, Math.cos(angle) * .619]], .008, 3);
}));
const brim = new THREE.TorusGeometry(.628, .021, 5, 40).rotateX(-Math.PI / 2).translate(0, .017, 0);
const chinStrap = rope([[-.326, .03, .13], [-.307, -.135, .221], [-.195, -.282, .265],
  [0, -.328, .294], [.195, -.282, .265], [.307, -.135, .221], [.326, .03, .13]], .010, 18);
const smile = rope([[-.059, -.194, .325], [-.027, -.207, .333], [0, -.210, .335], [.030, -.204, .331], [.058, -.188, .324]], .010);
const brow = rope([[-.045, -.002, 0], [-.017, .006, .004], [.031, .006, 0], [.048, -.002, -.002]], .013);
const sandalStrap = rope([[-.073, .005, -.02], [-.042, .046, .061], [0, .058, .127], [.043, .035, .072], [.073, .003, .021]], .012);
const blossom = mergeGeometries(Array.from({ length: 5 }, (_, i) =>
  petalGeometry().scale(.112, .085, .105).rotateY(i * Math.PI * 2 / 5),
));

function FishermanHead({ hat, head }: { hat: RefObject<THREE.Group | null>; head: RefObject<THREE.Group | null> }) {
  return (
    <group ref={head} position={[0, 1.51, .025]} scale={.8}>
      <mesh position={[0, -.072, -.065]} scale={[.343, .369, .318]} material={hair} castShadow>
        <sphereGeometry args={[1, 16, 11]} />
      </mesh>
      <mesh position={[0, -.101, .008]} scale={[.312, .337, .306]} material={skin} castShadow receiveShadow>
        <sphereGeometry args={[1, 18, 12]} />
      </mesh>
      {[-1, 1].map(side => (
        <group key={side}>
          <mesh position={[side * .313, -.114, .009]} scale={[.060, .085, .055]} material={ear} rotation-z={side * -.15}>
            <sphereGeometry args={[1, 9, 6]} />
          </mesh>
          <mesh position={[side * .277, .003, .110]} rotation-z={side * -.19} scale={[.052, .111, .10]} material={hair}>
            <sphereGeometry args={[1, 7, 6]} />
          </mesh>
          <mesh position={[side * .105, -.087, .296]} scale={[.024, .045, .015]} material={detail} rotation-y={side * .27}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
          <mesh position={[side * .111, -.005, .285]} geometry={brow} material={detail} rotation-y={side * .32} />
          <mesh position={[side * .194, -.158, .243]} scale={[.051, .026, .009]} material={cheek} rotation-y={side * .60}>
            <sphereGeometry args={[1, 12, 8]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -.132, .305]} scale={[.035, .046, .038]} rotation={[.2, .1, .2]} material={skin}>
        <icosahedronGeometry args={[1, 0]} />
      </mesh>
      <mesh geometry={smile} material={mouthMaterial} position={[0, .002, -.021]} />
      <mesh geometry={chinStrap} material={strawCord} position={[0, -.082, -.075]} scale={[1, 1.01, 1.18]} />
      <group ref={hat} position={[0, .151, -.043]} rotation={[-.045, 0, 0]}>
        <mesh material={hatMaterial} castShadow receiveShadow position={[0, .143, 0]}>
          <cylinderGeometry args={[.047, .637, .30, 36, 1]} />
        </mesh>
        <mesh material={hatWeave} geometry={hatRibs} />
        <mesh material={hatWeave} geometry={hatRings} />
        <mesh material={hatMaterial} geometry={brim} castShadow />
        <mesh position={[0, .33, 0]} material={hatMaterial} castShadow>
          <cylinderGeometry args={[.055, .06, .096, 9]} />
        </mesh>
        <group position={[-.376, .132, .289]} rotation={[-.30, 0, .29]}>
          <mesh geometry={blossom} castShadow>
            <meshStandardMaterial color="#f4a3b3" vertexColors side={THREE.DoubleSide} roughness={.94} />
          </mesh>
          <mesh position={[0, .012, 0]}>
            <sphereGeometry args={[.024, 7, 5]} />
            <meshStandardMaterial color="#ffe2a9" roughness={.88} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

interface LimbRefs {
  upper: RefObject<THREE.Group | null>;
  lower: RefObject<THREE.Group | null>;
  tip: RefObject<THREE.Group | null>;
}

function FishermanArm({ side, refs }: { side: -1 | 1; refs: LimbRefs }) {
  return (
    <group ref={refs.upper} position={[side * .26, 1.128, .004]}>
      <mesh position={[0, -.088, 0]} scale={[.11, .164, .116]} material={side === 1 ? fabric : fabricLight} castShadow>
        <sphereGeometry args={[1, 9, 7]} />
      </mesh>
      <group ref={refs.lower} position={[0, -.176, .001]}>
        <mesh position={[0, -.082, 0]} scale={[.106, .135, .112]} material={fabric} castShadow>
          <sphereGeometry args={[1, 9, 6]} />
        </mesh>
        <mesh position={[0, -.143, .006]} material={cuff} castShadow>
          <cylinderGeometry args={[.090, .076, .053, 9]} />
        </mesh>
        <group ref={refs.tip} position={[0, -.192, .018]}>
          <mesh scale={[.071, .079, .067]} material={skin} castShadow>
            <sphereGeometry args={[1, 9, 6]} />
          </mesh>
          <mesh position={[-side * .046, .013, .04]} scale={[.037, .044, .04]} material={skin}>
            <sphereGeometry args={[1, 8, 5]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function FishermanLeg({ side, refs }: { side: -1 | 1; refs: LimbRefs }) {
  return (
    <group ref={refs.upper} position={[side * .135, .598, 0]}>
      <mesh position={[0, -.115, 0]} scale={[.127, .186, .135]} material={trousers} castShadow>
        <sphereGeometry args={[1, 9, 7]} />
      </mesh>
      <group ref={refs.lower} position={[0, -.255, .008]}>
        <mesh position={[0, -.095, 0]} scale={[.102, .145, .108]} material={trousers} castShadow>
          <sphereGeometry args={[1, 9, 6]} />
        </mesh>
        <mesh position={[0, -.175, 0]} material={cuff}>
          <cylinderGeometry args={[.085, .070, .080, 8]} />
        </mesh>
        <group ref={refs.tip} position={[0, -.246, .005]}>
          <mesh position={[0, .004, .054]} scale={[.082, .059, .143]} material={skin} castShadow>
            <sphereGeometry args={[1, 12, 7]} />
          </mesh>
          <mesh position={[0, -.051, .055]} scale={[.085, .026, .146]} material={sole} castShadow>
            <sphereGeometry args={[1, 12, 6]} />
          </mesh>
          <mesh geometry={sandalStrap} material={sandal} />
          <mesh geometry={sandalStrap} material={sandal} position={[0, -.008, -.064]} scale={[1, .69, .63]} />
        </group>
      </group>
    </group>
  );
}

export function FishermanModel({ motion }: { motion: RefObject<FishermanMotion> }) {
  const torso = useRef<THREE.Group>(null);
  const hips = useRef<THREE.Group>(null);
  const cape = useRef<THREE.Group>(null);
  const hat = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const arm = useMemo(() => ({
    hand: new THREE.Vector3(), axis: new THREE.Vector3(), bend: new THREE.Vector3(),
    elbow: new THREE.Vector3(), down: new THREE.Vector3(0, -1, 0),
    inverse: new THREE.Quaternion(), upper: new THREE.Quaternion(), lower: new THREE.Quaternion(),
  }), []);
  const leftArmUpper = useRef<THREE.Group>(null), leftArmLower = useRef<THREE.Group>(null), leftArmHand = useRef<THREE.Group>(null);
  const rightArmUpper = useRef<THREE.Group>(null), rightArmLower = useRef<THREE.Group>(null), rightArmHand = useRef<THREE.Group>(null);
  const leftLegUpper = useRef<THREE.Group>(null), leftLegLower = useRef<THREE.Group>(null), leftLegFoot = useRef<THREE.Group>(null);
  const rightLegUpper = useRef<THREE.Group>(null), rightLegLower = useRef<THREE.Group>(null), rightLegFoot = useRef<THREE.Group>(null);
  const walkWeight = useRef(0);
  const stride = useRef(0);
  const collar = useMemo(() => rope([[.14, 1.198, .19], [.051, 1.095, .229], [-.069, .971, .244], [-.223, .851, .19]], .026), []);
  const belt = useMemo(() => rope([[-.216, .825, .119], [-.12, .825, .208], [0, .823, .231], [.14, .823, .20], [.232, .819, .098]], .028), []);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, .05);
    const { speed, seated = 0, swingPose = 0, lean = 0, lookYaw = 0, lookUp = 0, grips, gripWeight = 1 } = motion.current;
    walkWeight.current = THREE.MathUtils.damp(walkWeight.current, Math.min(1, speed / 2.2), speed > .1 ? 10 : 8.5, delta);
    const w = walkWeight.current;
    if (speed > .02 || w > .025) stride.current += (3.8 + speed * 2.47) * delta;
    const phase = stride.current;
    const sway = Math.sin(phase);
    const lift = Math.abs(sway);
    const breath = Math.sin(clock.elapsedTime * 2.15);

    if (torso.current) {
      torso.current.position.y = w * (.019 + lift * .033) + breath * .009;
      torso.current.rotation.set(w * .075 + lean, -w * sway * .075, sway * w * .038);
    }
    if (hips.current) {
      hips.current.rotation.y = sway * w * .083;
      hips.current.position.y = w * lift * .021;
    }
    if (hat.current) hat.current.rotation.set(-.045 - w * lift * .042, 0, sway * w * .055 + breath * .005);
    head.current?.rotation.set(lookUp, lookYaw, lookYaw * .09);
    if (cape.current) {
      cape.current.rotation.set(-w * (.019 + lift * .016) + breath * .006, -sway * w * .008, sway * w * .006);
      cape.current.scale.y = 1 - seated * .21;
    }

    const swingLeg = (upper: THREE.Group | null, lower: THREE.Group | null, tip: THREE.Group | null, cycle: number) => {
      const swing = Math.sin(cycle);
      const lift = Math.max(0, Math.cos(cycle));
      if (upper) {
        upper.position.y = .598 + w * lift * .075;
        upper.rotation.x = -swing * w * .62 - lift * w * .073 - seated * 1.48;
      }
      if (lower) lower.rotation.x = w * lift * .62 + seated * (1.45 - swingPose * .48);
      if (tip) tip.rotation.x = (swing * .36 - lift * .68) * w;
    };
    swingLeg(leftLegUpper.current, leftLegLower.current, leftLegFoot.current, phase);
    swingLeg(rightLegUpper.current, rightLegLower.current, rightLegFoot.current, phase + Math.PI);

    function poseArm(side: -1 | 1, upper: THREE.Group | null, lower: THREE.Group | null, hand: THREE.Group | null) {
      if (!upper || !lower || !hand || !torso.current) return;
      upper.rotation.set(-.10 - side * sway * w * .45, 0, side * (.25 + w * .044));
      lower.rotation.set(-.13 - Math.max(0, side * sway) * w * .16, 0, 0);
      lower.position.z = .001;
      hand.position.z = .018;
      hand.rotation.set(.02, 0, 0);
      const grip = grips?.[side === -1 ? 0 : 1];
      if (!grip || gripWeight <= 0) return;

      // Solve the elbow in the torso's frame so the fist and the oar
      // share an anchor even while the torso leans and the hull pitches.
      arm.inverse.copy(torso.current.quaternion).invert();
      arm.hand.copy(grip).divideScalar(.95).sub(torso.current.position).applyQuaternion(arm.inverse);
      arm.axis.copy(arm.hand).sub(upper.position);
      const upperLength = .176, lowerLength = .192;
      const distance = THREE.MathUtils.clamp(arm.axis.length(), .04, upperLength + lowerLength - .001);
      arm.axis.normalize();
      const along = (upperLength ** 2 - lowerLength ** 2 + distance ** 2) / (2 * distance);
      // Point elbows naturally downward and backward beside the ribs rather than flaring sideways.
      arm.bend.set(side * .42, -.72, -.78).addScaledVector(arm.axis, -arm.bend.dot(arm.axis)).normalize();
      arm.elbow.copy(arm.axis).multiplyScalar(along)
        .addScaledVector(arm.bend, Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2)));
      arm.upper.setFromUnitVectors(arm.down, arm.bend.copy(arm.elbow).normalize());
      arm.axis.multiplyScalar(distance).sub(arm.elbow).normalize();
      arm.lower.setFromUnitVectors(arm.down, arm.axis).premultiply(arm.inverse.copy(arm.upper).invert());
      upper.quaternion.slerp(arm.upper, gripWeight);
      lower.position.z *= 1 - gripWeight;
      lower.quaternion.slerp(arm.lower, gripWeight);
      hand.position.z *= 1 - gripWeight;
    }
    poseArm(-1, leftArmUpper.current, leftArmLower.current, leftArmHand.current);
    poseArm(1, rightArmUpper.current, rightArmLower.current, rightArmHand.current);
  }, -1);

  return (
    <group scale={.95}>
      <group ref={hips}>
        <FishermanLeg side={-1} refs={{ upper: leftLegUpper, lower: leftLegLower, tip: leftLegFoot }} />
        <FishermanLeg side={1} refs={{ upper: rightLegUpper, lower: rightLegLower, tip: rightLegFoot }} />
      </group>
      <group ref={torso}>
        <mesh position={[0, 1.004, 0]} scale={[1, 1, .76]} material={fabricLight} castShadow receiveShadow>
          <cylinderGeometry args={[.245, .278, .40, 10]} />
        </mesh>
        <mesh position={[0, .690, 0]} scale={[1, 1, .75]} material={fabric} castShadow receiveShadow>
          <cylinderGeometry args={[.262, .347, .29, 10]} />
        </mesh>
        <mesh position={[0, .828, 0]} scale={[1, 1, .76]} material={seam} castShadow>
          <cylinderGeometry args={[.274, .280, .063, 10]} />
        </mesh>
        <mesh geometry={belt} material={seam} />
        <mesh geometry={collar} material={seam} />
        <mesh position={[0, 1.218, .005]} material={skin} castShadow>
          <cylinderGeometry args={[.107, .118, .144, 10]} />
        </mesh>
        <FishermanArm side={-1} refs={{ upper: leftArmUpper, lower: leftArmLower, tip: leftArmHand }} />
        <FishermanArm side={1} refs={{ upper: rightArmUpper, lower: rightArmLower, tip: rightArmHand }} />
        <group ref={cape} position={[0, 1.232, .013]}>
          <mesh geometry={capeGeometry} material={straw} castShadow receiveShadow />
          <mesh geometry={tieGeometry} material={strawCord} castShadow />
          <mesh position={[.009, -.078, .257]} material={strawCord}>
            <sphereGeometry args={[.031, 7, 5]} />
          </mesh>
        </group>
        <FishermanHead hat={hat} head={head} />
      </group>
    </group>
  );
}
