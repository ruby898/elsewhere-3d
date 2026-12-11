import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { OPENING_BEATS, type OpeningPlayback } from '../openingBeats';
import { BoatHull, BoatOar } from './GroveRiver';
import { FishermanModel, type FishermanMotion } from './FishermanModel';
import { memoryOrbPosition, type MemoryZone } from './MemoryOrbs';
import { CAVE_FACE_Z, CAVE_X, GROVE_START, LANDING_Z, STEPS_BEGIN_Z, WATER_LEVEL, bankHeight, groveWalkHeight,
  outerCaveCenter, riverCenter, riverEdge, trailCenter } from './entranceLayout';

const SHORE_Y = groveWalkHeight(GROVE_START[0], GROVE_START[2]);
const SEAT_Y = -.32;
const SEAT_Z = -.16;
const DOCK_X = riverEdge(LANDING_Z, 1) - 1.72;
const north = new THREE.Vector3(0, 0, -1);
const up = new THREE.Vector3(0, 1, 0);
const restRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const liftQuats = [-1, 1].map(side => {
  const dir = new THREE.Vector3(side * .34, .42, .84).normalize();
  return new THREE.Quaternion().setFromUnitVectors(up, dir);
});
const { clamp, lerp, smoothstep, damp } = THREE.MathUtils;
const STREAM_START_Z = 79;
const groveAt = OPENING_BEATS[1].end;
const dockAt = 9.4;
const ashoreAt = 11.4;
const dockDoneAt = 13.75;
const stepsStartAt = 17.0;
const caveAt = OPENING_BEATS[3].end;
const OUTER_TUNNEL_END_Z = CAVE_FACE_Z - 3.35;

const rippleGeometry = new THREE.RingGeometry(.83, 1, 28).rotateX(-Math.PI / 2);
const landingStone = new THREE.IcosahedronGeometry(1, 0);

function baseRiverZ(time: number) {
  if (time < groveAt) {
    return lerp(STREAM_START_Z, 63.31, time / groveAt);
  }
  if (time < dockAt) {
    const t = (time - groveAt) / (dockAt - groveAt);
    return lerp(63.31, 44.35, .84 * t + .16 * smoothstep(t, 0, 1));
  }
  const t = clamp((time - dockAt) / (ashoreAt - dockAt), 0, 1);
  return lerp(44.35, LANDING_Z, 1 - Math.pow(1 - t, 2.35));
}

interface OpeningSceneProps {
  memory: boolean;
  seamlessMemory: boolean;
  playback: RefObject<OpeningPlayback>;
  sealProgressRef: RefObject<number>;
  presses: RefObject<number>;
  actor: RefObject<THREE.Vector3>;
  caption: RefObject<HTMLDivElement | null>;
  prelude: RefObject<HTMLDivElement | null>;
  curtain: RefObject<HTMLDivElement | null>;
  selected: MemoryZone | null;
  onBeat: (beat: number) => void;
  onComplete: () => void;
}

export function OpeningScene({ memory, seamlessMemory, playback, sealProgressRef, presses, actor, caption, prelude, curtain, selected, onBeat, onComplete }: OpeningSceneProps) {
  const watercraft = useRef<THREE.Group>(null);
  const sailor = useRef<THREE.Group>(null);
  const walker = useRef<THREE.Group>(null);
  const leftOar = useRef<THREE.Group>(null);
  const rightOar = useRef<THREE.Group>(null);
  const ringMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const motion = useRef<FishermanMotion>({ speed: 0, seated: 1 });
  const walking = useRef<FishermanMotion>({ speed: 0 });
  const memoryCameraReady = useRef(false);
  const frame = useMemo(() => ({
    aim: new THREE.Vector3(), camera: new THREE.Vector3(), look: new THREE.Vector3(), forward: new THREE.Vector3(),
    right: new THREE.Vector3(), viewForward: new THREE.Vector3(), axis: new THREE.Vector3(), pivot: new THREE.Vector3(), grip: new THREE.Vector3(),
    grips: [new THREE.Vector3(), new THREE.Vector3()] as const, rest: new THREE.Vector3(), liftPos: new THREE.Vector3(),
    rowQuat: new THREE.Quaternion(), stowQuat: new THREE.Quaternion(),
    goal: new THREE.Vector3(), character: new THREE.Vector3(), focus: new THREE.Vector3(),
    wet: [false, false], ringCursor: [0, 0], ringAge: [10, 10, 10, 10, 10, 10],
  }), []);

  useFrame(({ camera, clock, viewport }, rawDelta) => {
    if (!walker.current) return;
    const delta = Math.min(rawDelta, .12);
    const now = clock.elapsedTime;
    const play = playback.current;
    const portrait = 1 - smoothstep(viewport.aspect, .65, 1.41);
    if (memory) {
      if (!seamlessMemory) play.arrival += delta;
      if (curtain.current && !seamlessMemory) curtain.current.style.opacity = String(1 - smoothstep(play.arrival, 0, .42));
      walker.current.visible = true;
      walker.current.position.set(GROVE_START[0], SHORE_Y, GROVE_START[2]);
      walker.current.rotation.y = -2.78;
      walking.current.lookYaw = Math.sin(now * .65) * .19 * Math.pow(Math.sin(now * .22), 2);
      actor.current.copy(walker.current.position);
      const narrow = 1 - smoothstep(viewport.aspect, .38, .6);
      const bankPan = (1 - portrait) * (1.1 + .55 * (1 - smoothstep(viewport.aspect, 1.4, 1.75)));
      frame.camera.set(.15 + portrait * 4.40, 3.89 + portrait * .75, 51.42 + portrait * 4.45 + narrow * 1.25);
      frame.aim.set(1.74 + portrait * 3.45 + bankPan - narrow * .32, 3.46 + portrait * .19, 26.3);
      if (selected) {
        memoryOrbPosition(frame.focus, selected, viewport.aspect);
        frame.camera.lerp(frame.focus, .82);
        frame.aim.copy(frame.focus);
      }
      if (seamlessMemory && !memoryCameraReady.current) {
        camera.position.copy(frame.camera);
        frame.look.copy(frame.aim);
        camera.lookAt(frame.look);
        memoryCameraReady.current = true;
        return;
      }
    } else if (watercraft.current && sailor.current && !play.done) {
      if (OPENING_BEATS[play.beat].stage !== 'outer') return;
      if (play.consumed !== presses.current) {
        play.consumed = presses.current;
        play.advancing = true;
      }
      const beat = OPENING_BEATS[play.beat];
      play.rate = damp(play.rate, play.advancing ? clamp((beat.end - play.time) / .72, 3.3, 13) : 1, 9, delta);
      play.time = Math.min(beat.end, play.time + Math.min(rawDelta, .45) * play.rate);
      const t = play.time;
      const beatStart = play.beat === 0 ? 0 : OPENING_BEATS[play.beat - 1].end;
      const local = t - beatStart;
      const secondsToCut = beat.end - t;

      // Scroll-style left/right prelude curtains part immediately from t = 0.
      const reveal = smoothstep(t, .02, 2.05);
      if (prelude.current) {
        prelude.current.style.setProperty('--reveal', reveal.toFixed(4));
        prelude.current.style.visibility = reveal >= .999 ? 'hidden' : 'visible';
      }
      if (caption.current) {
        const fadeIn = play.beat === 0 ? smoothstep(local, .18, .65) : smoothstep(local, .12, .58);
        const fadeOut = smoothstep(secondsToCut, 0, .44);
        caption.current.style.opacity = String(fadeIn * fadeOut);
      }
      if (curtain.current) curtain.current.style.opacity = String(.28 * smoothstep(t, caveAt - .20, caveAt));
      sealProgressRef.current = 0;

      const marvel = smoothstep(t, groveAt + .4, groveAt + 1.5) * (1 - smoothstep(t, groveAt + 2.8, groveAt + 4));
      const stow = smoothstep(t, 9.8, 11.2);
      const docking = smoothstep(t, dockAt, ashoreAt);
      const ashore = t >= ashoreAt;

      // Advance dual-oar cadence and couple boat surge directly to the water-pull stroke.
      const strokeRate = lerp(3.05, 3.55, smoothstep(t, groveAt - .2, groveAt + 2.6));
      play.stroke += delta * strokeRate * (1 - stow) * Math.min(play.rate, 2.2);
      const wave = Math.sin(play.stroke), reach = Math.cos(play.stroke);
      const drive = 1 - stow;
      const surge = .04 * reach * drive * (1 - docking);
      const z = Math.max(LANDING_Z, baseRiverZ(t) + surge);

      const x = lerp(riverCenter(z), DOCK_X, docking);
      const bow = watercraft.current;
      frame.forward.set(riverCenter(z - .16) - riverCenter(z + .16), 0, -.32).normalize();
      frame.forward.x += Math.sin(Math.PI * docking) * .26;
      frame.forward.normalize().lerp(north, smoothstep(docking, .45, 1)).normalize();
      frame.right.set(-frame.forward.z, 0, frame.forward.x);
      bow.position.set(x, WATER_LEVEL + Math.sin(now * 1.8) * (.028 - .014 * docking) + Math.max(0, wave) * .014 * drive, z);
      bow.rotation.set(Math.sin(now * 2.1) * .015 - Math.max(0, wave) * .018 * drive, Math.atan2(frame.forward.x, frame.forward.z), Math.sin(now * 1.5) * .020, 'YXZ');
      sailor.current.position.set(0, SEAT_Y, SEAT_Z);
      sailor.current.visible = !ashore;
      walker.current.visible = ashore;

      motion.current.lean = -reach * .055 * drive;
      motion.current.lookYaw = 0;
      motion.current.lookUp = -.20 * marvel;
      motion.current.grips = frame.grips;
      motion.current.gripWeight = 1 - smoothstep(stow, .14, .34);
      bow.updateMatrixWorld(true);

      const liftPhase = smoothstep(stow, 0, .54);
      const settlePhase = smoothstep(stow, .48, 1);
      for (const [index, ref] of [leftOar, rightOar].entries()) {
        const oar = ref.current;
        if (!oar) continue;
        const side = index * 2 - 1;
        frame.pivot.set(side * .69, .475, .16);
        // Keep grips naturally in front of the fisherman's chest so arms reach forward
        // and bend cleanly without flaring sideways or reaching behind the torso.
        frame.grip.set(side * .29, .57 + .085 * wave * drive, .02 - .085 * reach * drive);
        frame.axis.subVectors(frame.pivot, frame.grip).normalize();
        frame.rowQuat.setFromUnitVectors(up, frame.axis);
        frame.liftPos.set(side * .40, .64, -.30);
        frame.rest.set(side * .34, .355, -1.02);
        // Two-stage stow: lift clear above gunwales first, then lower flat onto benches.
        oar.position.copy(frame.grip).lerp(frame.liftPos, liftPhase).lerp(frame.rest, settlePhase);
        frame.stowQuat.copy(frame.rowQuat).slerp(liftQuats[index], liftPhase).slerp(restRotation, settlePhase);
        oar.quaternion.copy(frame.stowQuat);
        frame.grips[index].copy(oar.position).sub(sailor.current.position);
        frame.goal.set(0, 1.84, 0).applyQuaternion(oar.quaternion).add(oar.position);
        bow.localToWorld(frame.goal);
        const dipping = frame.goal.y < WATER_LEVEL + .023 && drive > .38;
        if (dipping && !frame.wet[index]) {
          const ringIndex = index * 3 + frame.ringCursor[index];
          const ring = ringMeshes.current[ringIndex];
          if (ring) ring.position.set(frame.goal.x, WATER_LEVEL + .028, frame.goal.z);
          frame.ringAge[ringIndex] = 0;
          frame.ringCursor[index] = (frame.ringCursor[index] + 1) % 3;
        }
        frame.wet[index] = dipping;
      }
      ringMeshes.current.forEach((ring, i) => {
        if (!ring) return;
        const age = frame.ringAge[i] += delta;
        ring.visible = age < 1.45;
        ring.scale.set(.18 + age * .53, 1, .13 + age * .38);
        const material = ring.material as THREE.MeshBasicMaterial;
        material.opacity = (1 - smoothstep(age, .09, 1.45)) * .65;
      });

      if (ashore) {
        const inside = smoothstep(t, caveAt - 1.4, caveAt);
        // Three calm, steady segments: (1) step onto dock & cross onto trail,
        // (2) stroll along the flat riverside grass, (3) climb the 10 stone steps unhurriedly into the cave.
        const dockDeckX = riverEdge(LANDING_Z, 1) - .68;
        const shoreTrailX = trailCenter(LANDING_Z);
        const dockPhase = clamp((t - ashoreAt) / (dockDoneAt - ashoreAt), 0, 1);
        const stepOntoDock = smoothstep(dockPhase, 0, .38);
        const crossDock = smoothstep(dockPhase, .28, 1);
        const flatPhase = clamp((t - dockDoneAt) / (stepsStartAt - dockDoneAt), 0, 1);
        const stairPhase = clamp((t - stepsStartAt) / (caveAt - stepsStartAt), 0, 1);
        const walkZ = t <= dockDoneAt
          ? LANDING_Z
          : t <= stepsStartAt
            ? lerp(LANDING_Z, STEPS_BEGIN_Z, .88 * flatPhase + .12 * smoothstep(flatPhase, 0, 1))
            : lerp(STEPS_BEGIN_Z, OUTER_TUNNEL_END_Z, .90 * stairPhase + .10 * smoothstep(stairPhase, 0, 1));
        const dockWalkX = lerp(lerp(DOCK_X, dockDeckX, stepOntoDock), shoreTrailX, crossDock);
        const trailX = trailCenter(walkZ);
        const caveBend = 1 - smoothstep(walkZ, CAVE_FACE_Z - .10, CAVE_FACE_Z + .38);
        const centeredWalkX = lerp(trailX, outerCaveCenter(walkZ), caveBend);
        const walkX = t <= dockDoneAt
          ? dockWalkX
          : lerp(dockWalkX, centeredWalkX, smoothstep(t, dockDoneAt, dockDoneAt + .65));
        const dockTopY = .42;
        const onDockY = lerp(WATER_LEVEL + .30, dockTopY, stepOntoDock) + Math.sin(Math.PI * stepOntoDock) * .16;
        const groundY = groveWalkHeight(walkX, walkZ);
        const targetY = dockPhase < .38
          ? onDockY
          : t <= dockDoneAt
            ? lerp(dockTopY, Math.max(dockTopY, groundY), smoothstep(dockPhase, .55, 1))
            : groundY;
        const smoothY = walker.current.visible && t > dockDoneAt
          ? damp(walker.current.position.y, targetY, 15, delta)
          : targetY;
        frame.character.set(walkX, smoothY, walkZ);
        const pace = Math.hypot(frame.character.x - walker.current.position.x,
          frame.character.z - walker.current.position.z) / Math.max(.001, delta);
        walking.current.speed = damp(walking.current.speed, Math.min(2.6, pace), 8, delta);
        walking.current.lookUp = -.12 * smoothstep(stairPhase, .55, .85) * (1 - inside);
        walker.current.position.copy(frame.character);
        const caveSlope = (outerCaveCenter(walkZ + .12) - outerCaveCenter(walkZ - .12)) / .24;
        walker.current.rotation.y = lerp(Math.PI * .5, Math.PI, smoothstep(t, dockDoneAt - .35, dockDoneAt + .45))
          + Math.sin(walkZ * .66) * .07 * smoothstep(t, dockDoneAt, dockDoneAt + 1.0) * (1 - inside)
          + Math.atan(caveSlope) * inside;
        actor.current.copy(walker.current.position);
      } else {
        actor.current.copy(bow.position);
      }

      const introLift = 1 - smoothstep(t, 0, OPENING_BEATS[0].end);
      const corridor = smoothstep(t, groveAt + .2, groveAt + 2) * (1 - smoothstep(t, dockAt - .8, dockAt + .4));
      const depth = 5.95 + introLift * 2.6 + corridor * .48 + portrait * 1.24;
      const behind = z + depth;
      frame.camera.set(riverCenter(behind) - .78 + portrait * .28, 2.02 + introLift * 1.28 + corridor * .18, behind);
      const offset = Math.atan(.34 * Math.min(2.0, viewport.aspect) * Math.tan(THREE.MathUtils.degToRad(22)));
      frame.viewForward.copy(bow.position).sub(frame.camera);
      frame.viewForward.y = 0;
      frame.viewForward.normalize().applyAxisAngle(up, offset * (1 - portrait * .27) * (1 - introLift * .45));
      frame.aim.copy(frame.camera).addScaledVector(frame.viewForward, 13.5);
      frame.aim.y = .78 + introLift * .45 + corridor * .36;

      // Position docking wide camera cleanly at the north archway exit so corridor branches never occlude.
      const wide = smoothstep(t, dockAt + .15, ashoreAt);
      if (wide > 0) {
        frame.goal.set(-.35 + portrait * 1.75, 3.12 + portrait * .45, 45.9 + portrait * 2.1);
        frame.camera.lerp(frame.goal, wide);
        frame.goal.set(1.55 + portrait * 1.9, 2.58, 25.8);
        frame.aim.lerp(frame.goal, wide);
      }
      if (ashore) {
        const follow = smoothstep(t, ashoreAt, stepsStartAt);
        const onSteps = smoothstep(t, stepsStartAt - 1.2, stepsStartAt + 1.8);
        const pos = walker.current.position;
        const sideOffset = lerp(-2.9 + portrait * 1.1, -.65 + portrait * .35, onSteps);
        const backOffset = lerp(6.9 + portrait * 1.8, 4.6 + portrait * 1.0, onSteps);
        const liftOffset = lerp(2.75, 1.95, onSteps);
        frame.goal.set(pos.x + sideOffset, pos.y + liftOffset, pos.z + backOffset);
        frame.camera.lerp(frame.goal, follow);
        frame.goal.set(lerp(pos.x, CAVE_X, .65), lerp(pos.y + 1.36, 4.55, .70), lerp(pos.z - 3, 23.7, .57));
        frame.aim.lerp(frame.goal, follow);

        // Settle directly into the same shoulder-level tunnel framing used by the village director.
        const caveEntry = smoothstep(t, stepsStartAt + 1.1, caveAt);
        if (caveEntry > 0) {
          const camZ = pos.z + 2.15;
          frame.goal.set(outerCaveCenter(camZ), pos.y + 1.15, camZ);
          frame.camera.lerp(frame.goal, caveEntry);
          frame.goal.set(outerCaveCenter(pos.z - 2.2), pos.y + .92, pos.z - 2.2);
          frame.aim.lerp(frame.goal, caveEntry);
        }
      }
      if (t >= beat.end) {
        play.advancing = false;
        play.rate = 1;
        if (play.beat === OPENING_BEATS.length - 1) {
          play.done = true;
          onComplete();
        } else {
          play.beat++;
          onBeat(play.beat);
        }
      }
    } else {
      return;
    }

    if (!play.ready) {
      camera.position.copy(frame.camera);
      frame.look.copy(frame.aim);
      play.ready = true;
    } else {
      camera.position.lerp(frame.camera, 1 - Math.exp(-(selected ? 3.7 : 7.2) * delta));
      frame.look.lerp(frame.aim, 1 - Math.exp(-(selected ? 3.7 : 6.0) * delta));
    }
    camera.lookAt(frame.look);
  }, -2);

  return (
    <group>
      {!memory && <>
        <group name="Opening boat" ref={watercraft} position={[riverCenter(STREAM_START_Z), WATER_LEVEL, STREAM_START_Z]} rotation-y={Math.PI}>
          <BoatHull />
          <group ref={sailor} position={[0, SEAT_Y, SEAT_Z]}>
            <FishermanModel motion={motion} />
          </group>
          <BoatOar oar={leftOar} />
          <BoatOar oar={rightOar} />
        </group>
        <mesh geometry={landingStone} position={[riverEdge(LANDING_Z, 1) + .26, bankHeight(riverEdge(LANDING_Z, 1), LANDING_Z, 1), LANDING_Z]}
          scale={[.65, .51, .72]} rotation={[.17, .41, .16]} receiveShadow>
          <meshStandardMaterial color="#81936d" flatShading />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} ref={element => { ringMeshes.current[i] = element; }} geometry={rippleGeometry} visible={false} raycast={() => null}>
            <meshBasicMaterial color="#d9fff1" transparent depthWrite={false} />
          </mesh>
        ))}
      </>}
      <group name="Shore fisherman" ref={walker} visible={memory} scale={memory ? 1 : .78} position={[GROVE_START[0], SHORE_Y, GROVE_START[2]]} rotation-y={-2.78}>
        <FishermanModel motion={walking} />
      </group>
    </group>
  );
}
