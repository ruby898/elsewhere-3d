import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OPENING_BEATS, VILLAGE_ARRIVAL, type OpeningPlayback } from '../openingBeats';
import { FishermanModel, type FishermanMotion } from './FishermanModel';
import { CAVE, groundHeight, passageCenter, stairHeight } from './villageLayout';

interface VillageOpeningDirectorProps {
  actor: RefObject<THREE.Vector3>;
  playback: RefObject<OpeningPlayback>;
  presses: RefObject<number>;
  caption: RefObject<HTMLDivElement | null>;
  curtain: RefObject<HTMLDivElement | null>;
  onBeat: (beat: number) => void;
  onComplete: () => void;
}

const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;
const startAt = OPENING_BEATS[3].end;
const tunnelWalkEnd = startAt + 2.5;
const pauseEnd = OPENING_BEATS[4].end;
const arrivalAt = OPENING_BEATS[5].end;
const tunnelStartZ = 20.4;
const tunnelCamOffset = 2.15;
const tunnelExitCameraZ = CAVE.mouth + tunnelCamOffset;
const descentAt70 = .88 * .70 + .12 * smoothstep(.70, 0, 1);
const descentZAt70 = lerp(CAVE.mouth, VILLAGE_ARRIVAL[2], descentAt70);
const followCameraZAt70 = descentZAt70 + 4.3;

function smoothDescentY(x: number, z: number) {
  if (z < CAVE.foot) return groundHeight(x, z);
  const ramp = CAVE.rise * clamp((z - CAVE.foot) / (CAVE.mouth - CAVE.foot), 0, 1);
  return lerp(stairHeight(z), ramp, .42);
}

export function VillageOpeningDirector({
  actor, playback, presses, caption, curtain, onBeat, onComplete,
}: VillageOpeningDirectorProps) {
  const { camera } = useThree();
  const fisherman = useRef<THREE.Group>(null);
  const motion = useRef<FishermanMotion>({ speed: 0 });
  const lastPosition = useRef(new THREE.Vector3(passageCenter(tunnelStartZ), CAVE.rise, tunnelStartZ));
  const arrivalCamera = useMemo(() => new THREE.Vector3(-2.4, 4.65, 16.3), []);
  const arrivalAim = useMemo(() => new THREE.Vector3(0, 1.25, 10.2), []);
  const frame = useMemo(() => ({
    position: new THREE.Vector3(), camera: new THREE.Vector3(), aim: new THREE.Vector3(),
    look: new THREE.Vector3(), tunnelAim: new THREE.Vector3(),
  }), []);

  useLayoutEffect(() => {
    const startCamZ = tunnelStartZ + tunnelCamOffset;
    camera.position.set(passageCenter(startCamZ), CAVE.rise + 1.15, startCamZ);
    camera.lookAt(passageCenter(tunnelStartZ - 2.2), CAVE.rise + .92, tunnelStartZ - 2.2);
  }, [camera]);

  useFrame(({ camera }, rawDelta) => {
    if (!fisherman.current) return;
    const delta = Math.min(rawDelta, .12);
    const play = playback.current;
    if (play.consumed !== presses.current) {
      play.consumed = presses.current;
      play.advancing = true;
    }
    const beat = OPENING_BEATS[play.beat];
    play.rate = damp(play.rate, play.advancing ? clamp((beat.end - play.time) / .72, 3.3, 13) : 1, 9, delta);
    play.time = Math.min(beat.end, play.time + Math.min(rawDelta, .45) * play.rate);
    const t = play.time;
    const beatStart = play.beat > 0 ? OPENING_BEATS[play.beat - 1].end : 0;
    const beatLocal = t - beatStart;
    const beatRemaining = beat.end - t;
    const stageLocal = t - startAt;
    if (caption.current) caption.current.style.opacity = String(
      smoothstep(beatLocal, .12, .52) * smoothstep(beatRemaining, 0, .38),
    );
    if (curtain.current) curtain.current.style.opacity = String(.28 * (1 - smoothstep(stageLocal, 0, .28)));

    if (t <= tunnelWalkEnd) {
      const p = clamp((t - startAt) / (tunnelWalkEnd - startAt), 0, 1);
      const z = lerp(tunnelStartZ, CAVE.mouth, .10 * smoothstep(p, 0, 1) + .90 * p);
      const cameraPath = .18 * smoothstep(p, 0, 1) + .82 * p;
      const cameraZ = lerp(tunnelStartZ + tunnelCamOffset, tunnelExitCameraZ, cameraPath);
      const aimZ = lerp(tunnelStartZ - 2.2, CAVE.mouth - 2.2, cameraPath);
      frame.position.set(passageCenter(z), CAVE.rise, z);
      frame.camera.set(passageCenter(cameraZ), CAVE.rise + 1.15, cameraZ);
      frame.aim.set(aimZ <= CAVE.mouth ? 0 : passageCenter(aimZ), CAVE.rise + .92, aimZ);
      motion.current.lean = 0;
      motion.current.lookUp = 0;
    } else if (t <= pauseEnd) {
      // Hold both fisherman and camera completely steady for 0.5s at the cave mouth ("豁然开朗。").
      frame.position.set(passageCenter(CAVE.mouth), CAVE.rise, CAVE.mouth);
      frame.camera.set(passageCenter(tunnelExitCameraZ), CAVE.rise + 1.15, tunnelExitCameraZ);
      frame.aim.set(0, CAVE.rise + .92, CAVE.mouth - 2.2);
      motion.current.lean = 0;
      motion.current.lookUp = 0;
    } else {
      const linear = clamp((t - pauseEnd) / (arrivalAt - pauseEnd), 0, 1);
      const p = .86 * linear + .14 * smoothstep(linear, 0, 1);
      const z = lerp(CAVE.mouth, VILLAGE_ARRIVAL[2], p);
      const x = lerp(passageCenter(CAVE.mouth), VILLAGE_ARRIVAL[0], p);
      const targetY = smoothDescentY(x, z);
      const y = damp(lastPosition.current.y, targetY, 7.5, delta);
      frame.position.set(x, y, z);

      const cameraAdvance = smoothstep(linear, .14, .70);
      const cameraZ = lerp(tunnelExitCameraZ, followCameraZAt70, cameraAdvance);
      const cameraOutside = 1 - smoothstep(cameraZ, CAVE.mouth + .10, CAVE.mouth + 1.55);
      const vista = smoothstep(linear, .04, .60);
      const settle = smoothstep(linear, .70, 1);
      frame.camera.set(
        lerp(passageCenter(tunnelExitCameraZ), x - 1.48, cameraOutside),
        lerp(CAVE.rise + 1.15, Math.max(CAVE.rise + 1.15, y + 2.75), cameraOutside),
        cameraZ,
      );
      frame.tunnelAim.set(0, CAVE.rise + .92, CAVE.mouth - 2.2);
      frame.aim.set(x + .18, y + .35, z - 4.8);
      frame.aim.lerp(frame.tunnelAim, 1 - vista);
      frame.camera.lerp(arrivalCamera, settle);
      frame.aim.lerp(arrivalAim, settle);
      motion.current.lean = .055 * (1 - settle);
      motion.current.lookUp = 0;
    }

    const stairFloor = frame.camera.z >= 10.6 && frame.camera.z <= CAVE.mouth + .2
      ? stairHeight(frame.camera.z) : -Infinity;
    const floor = Math.max(groundHeight(frame.camera.x, frame.camera.z), stairFloor);
    const cameraOutside = 1 - smoothstep(frame.camera.z, CAVE.mouth + .15, CAVE.mouth + 2.15);
    frame.camera.y = Math.max(frame.camera.y, floor + lerp(1.15, 1.55, cameraOutside));
    fisherman.current.position.copy(frame.position);
    fisherman.current.rotation.y = Math.PI;
    actor.current.copy(frame.position);
    const horizontalPace = Math.hypot(
      frame.position.x - lastPosition.current.x,
      frame.position.z - lastPosition.current.z,
    ) / Math.max(.001, delta);
    motion.current.speed = damp(motion.current.speed, Math.min(2.1, horizontalPace * 1.15), 9, delta);
    lastPosition.current.copy(frame.position);

    camera.position.copy(frame.camera);
    frame.look.copy(frame.aim);
    camera.lookAt(frame.look);

    if (t >= beat.end) {
      play.advancing = false;
      play.rate = 1;
      if (play.beat < OPENING_BEATS.length - 1) {
        play.beat += 1;
        onBeat(play.beat);
      } else if (!play.done) {
        play.done = true;
        onComplete();
      }
    }
  }, -2);

  return (
    <>
      <pointLight position={[0, CAVE.rise + 1.35, 19.6]} color="#ffcb7a" intensity={5.2} distance={8.5} decay={2} />
      <pointLight position={[passageCenter(21.8), CAVE.rise + 1.2, 21.8]} color="#d99a55" intensity={2.8} distance={6.5} decay={2} />
      <group ref={fisherman} scale={.78} position={[passageCenter(tunnelStartZ), CAVE.rise, tunnelStartZ]}>
        <FishermanModel motion={motion} />
      </group>
    </>
  );
}
