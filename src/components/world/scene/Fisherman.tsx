import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { FishermanModel, type FishermanMotion } from './FishermanModel';
import { VILLAGE_ARRIVAL } from '../openingBeats';
import { CAVE, HOUSE, PAVILION, PAVILION_STOOLS, SWING_APPROACH, SWING_LENGTH, SWING_PIVOT, canWalk, canalHopHeight, groundHeight, meadowHeight, passageCenter, snapOutOfCanal, stairHeight, stairWidth } from './villageLayout';
import { villageRoute, waypointFacing } from './villageNavigation';

interface FishermanProps {
  fishermanPosRef: RefObject<THREE.Vector3>;
  walkTarget: THREE.Vector3 | null;
  clearWalkTarget: (arrived?: boolean) => void;
  teleportTarget: THREE.Vector3 | null;
  seatedStool: number | null;
  ridingSwing: boolean;
  swingAngleRef: RefObject<number>;
  onStand: () => void;
  onTeleportDone: () => void;
  onPositionUpdate: (x: number, z: number) => void;
  onLeaveVillage: () => void;
}

const WALK_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);

export function Fisherman({
  fishermanPosRef, walkTarget, clearWalkTarget, teleportTarget, onTeleportDone,
  seatedStool, ridingSwing, swingAngleRef, onStand, onPositionUpdate, onLeaveVillage,
}: FishermanProps) {
  const model = useRef<THREE.Group>(null);
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const motion = useRef<FishermanMotion>({ speed: 0 });
  const keys = useRef(new Set<string>());
  const facing = useRef(Math.PI);
  const route = useRef<THREE.Vector3[]>([]);
  const lastTarget = useRef<THREE.Vector3 | null>(null);
  const leaving = useRef(false);
  const reportTime = useRef(0);
  const seatGlide = useRef(false);
  const reportedPosition = useRef(new THREE.Vector2());
  const nextLook = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());
  const step = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());
  const { camera } = useThree();

  const wasSwinging = useRef(false);
  const swingBlend = useRef(0);
  const swingGrips = useRef<readonly [THREE.Vector3, THREE.Vector3]>([
    new THREE.Vector3(-.558, 1.05, -.185),
    new THREE.Vector3(.558, 1.05, -.185),
  ]);

  useEffect(() => {
    seatGlide.current = seatedStool !== null || ridingSwing;
    if (ridingSwing) swingBlend.current = 0;
  }, [seatedStool, ridingSwing]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!WALK_KEYS.has(e.code) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,button,[contenteditable=true]')) return;
      e.preventDefault();
      if (seatedStool !== null || ridingSwing) onStand();
      keys.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => { keys.current.delete(e.code); };
    const onBlur = () => { keys.current.clear(); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [onStand, seatedStool, ridingSwing]);

  useFrame(({ clock }, rawDelta) => {
    if (!model.current) return;
    const delta = Math.min(rawDelta, .055);
    const pos = model.current.position;
    motion.current.seated = seatedStool !== null || ridingSwing ? 1 : 0;
    motion.current.swingPose = ridingSwing ? 1 : 0;
    if (!ridingSwing) {
      motion.current.gripWeight = 0;
      model.current.rotation.x = THREE.MathUtils.damp(model.current.rotation.x, 0, 12, delta);
      if (wasSwinging.current) {
        wasSwinging.current = false;
        pos.set(SWING_APPROACH[0], groundHeight(SWING_APPROACH[0], SWING_APPROACH[2]), SWING_APPROACH[2]);
        fishermanPosRef.current.copy(pos);
      }
    }
    if (teleportTarget) {
      const { x, z } = teleportTarget;
      const y = groundHeight(x, z);
      const angle = waypointFacing(x, z);
      pos.set(x, y, z);
      facing.current = model.current.rotation.y = angle;
      motion.current.speed = 0;
      leaving.current = false;
      route.current = [];
      lastTarget.current = null;
      fishermanPosRef.current.copy(pos);
      const atHouseDoor = Math.hypot(x + 2.1, z + 14.1) < .5;
      const atCaveArrival = Math.hypot(x - VILLAGE_ARRIVAL[0], z - VILLAGE_ARRIVAL[2]) < .35;
      if (atCaveArrival) {
        facing.current = model.current.rotation.y = Math.PI;
        camera.position.set(-2.4, 4.65, 16.3);
        controls.current?.target.set(0, 1.25, 10.2);
      } else if (atHouseDoor) {
        camera.position.set(x - 2.6, y + 4.8, z + 5.6);
        controls.current?.target.set(HOUSE[0], 1.4, -15.6);
      } else {
        camera.position.set(x - Math.sin(angle) * 9.6 - Math.cos(angle) * 3.6,
          y + 7.8, z - Math.cos(angle) * 9.6 + Math.sin(angle) * 3.6);
        controls.current?.target.set(x, y + 1.25, z);
      }
      controls.current?.update();
      reportedPosition.current.set(x, z);
      onPositionUpdate(x, z);
      onTeleportDone();
      return;
    }

    if (ridingSwing) {
      wasSwinging.current = true;
      swingBlend.current = Math.min(1, swingBlend.current + delta * 4.5);
      const angle = swingAngleRef.current;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      // Smoothly step onto the swinging wooden seat, then stay locked to the pendulum arc.
      const seatTopY = SWING_PIVOT[1] - SWING_LENGTH * cos;
      const seatTopZ = SWING_PIVOT[2] - SWING_LENGTH * sin;
      const hipOffset = .335;
      const forward = .16;
      const targetX = SWING_PIVOT[0];
      const targetY = seatTopY - hipOffset * cos - forward * sin;
      const targetZ = seatTopZ - hipOffset * sin + forward * cos;
      if (swingBlend.current < 1) {
        const k = 1 - Math.exp(-14 * delta);
        pos.set(THREE.MathUtils.lerp(pos.x, targetX, k), THREE.MathUtils.lerp(pos.y, targetY, k), THREE.MathUtils.lerp(pos.z, targetZ, k));
        model.current.rotation.y += Math.atan2(Math.sin(-model.current.rotation.y), Math.cos(-model.current.rotation.y)) * k;
        model.current.rotation.x = THREE.MathUtils.lerp(model.current.rotation.x, angle, k);
      } else {
        pos.set(targetX, targetY, targetZ);
        model.current.rotation.set(angle, 0, 0);
      }
      motion.current.speed = 0;
      motion.current.grips = swingGrips.current;
      motion.current.gripWeight = swingBlend.current;
      fishermanPosRef.current.copy(pos);
      if (controls.current && seatGlide.current) {
        nextLook.current.set(SWING_PIVOT[0], 1.15, SWING_PIVOT[2]);
        step.current.copy(nextLook.current).sub(controls.current.target).multiplyScalar(1 - Math.exp(-3.8 * delta));
        controls.current.target.add(step.current);
        const swingCam = direction.current.set(SWING_PIVOT[0] - 4.3, 2.35, SWING_PIVOT[2] + 4.2);
        camera.position.lerp(swingCam, 1 - Math.exp(-3.2 * delta));
        controls.current.update();
        if (camera.position.distanceTo(swingCam) < .05) seatGlide.current = false;
      }
      return;
    }

    if (seatedStool !== null) {
      const seat = PAVILION_STOOLS[seatedStool];
      const outX = seat[0] - PAVILION[0];
      const outZ = seat[2] - PAVILION[2];
      const outLen = Math.hypot(outX, outZ) || 1;
      const sitX = seat[0] + (outX / outLen) * .04;
      const sitZ = seat[2] + (outZ / outLen) * .04;
      pos.x = THREE.MathUtils.damp(pos.x, sitX, 8, delta);
      pos.y = THREE.MathUtils.damp(pos.y, .195, 8, delta);
      pos.z = THREE.MathUtils.damp(pos.z, sitZ, 8, delta);
      const seatFacing = Math.atan2(PAVILION[0] - seat[0], PAVILION[2] - seat[2]);
      model.current.rotation.y += Math.atan2(Math.sin(seatFacing - model.current.rotation.y), Math.cos(seatFacing - model.current.rotation.y)) * (1 - Math.exp(-8 * delta));
      motion.current.speed = 0;
      fishermanPosRef.current.copy(pos);
      if (controls.current && seatGlide.current) {
        nextLook.current.set(PAVILION[0], 1.05, PAVILION[2]);
        step.current.copy(nextLook.current).sub(controls.current.target).multiplyScalar(1 - Math.exp(-3.8 * delta));
        controls.current.target.add(step.current);
        const cozy = direction.current.set(PAVILION[0] - 4.4, 2.35, PAVILION[2] - 2.6);
        camera.position.lerp(cozy, 1 - Math.exp(-3.2 * delta));
        controls.current.update();
        if (camera.position.distanceTo(cozy) < .04) seatGlide.current = false;
      }
      return;
    }

    if (leaving.current) {
      // Keep strolling gently deeper into the south cave while the warm mist curtain fades out.
      pos.z = Math.min(CAVE.end - .4, pos.z + 1.35 * delta);
      pos.x = THREE.MathUtils.damp(pos.x, passageCenter(pos.z), 6, delta);
      pos.y = THREE.MathUtils.damp(pos.y, CAVE.rise, 12, delta);
      motion.current.speed = 1.35;
      facing.current = 0;
      const exitAngle = facing.current - model.current.rotation.y;
      model.current.rotation.y += Math.atan2(Math.sin(exitAngle), Math.cos(exitAngle)) * (1 - Math.exp(-8 * delta));
      fishermanPosRef.current.copy(pos);
      if (controls.current) {
        const tgt = controls.current.target;
        nextLook.current.set(pos.x, pos.y + 1.25, pos.z);
        step.current.copy(nextLook.current).sub(tgt).multiplyScalar(1 - Math.exp(-4.5 * delta));
        tgt.add(step.current);
        camera.position.add(step.current);
        controls.current.update();
      }
      return;
    }

    const input = keys.current;
    const inputX = Number(input.has('KeyD') || input.has('ArrowRight')) - Number(input.has('KeyA') || input.has('ArrowLeft'));
    const inputZ = Number(input.has('KeyS') || input.has('ArrowDown')) - Number(input.has('KeyW') || input.has('ArrowUp'));
    const keyboard = inputX !== 0 || inputZ !== 0;
    const previousX = pos.x, previousZ = pos.z;
    const onExitStairs = pos.z >= CAVE.foot - .3 && Math.abs(pos.x) < stairWidth(pos.z) + .25;
    const maxSpeed = onExitStairs ? (pos.z >= CAVE.mouth ? 1.45 : 1.9) : 5.2;
    const pace = THREE.MathUtils.damp(motion.current.speed, keyboard || walkTarget ? maxSpeed : 0, 10, delta);
    const distance = Math.max(.48, pace) * delta;

    if (keyboard) {
      if (walkTarget) {
        route.current = [];
        lastTarget.current = null;
        clearWalkTarget(false);
      }
      camera.getWorldDirection(direction.current);
      direction.current.y = 0;
      direction.current.normalize();
      right.current.set(-direction.current.z, 0, direction.current.x);
      step.current.set(0, 0, 0).addScaledVector(direction.current, -inputZ)
        .addScaledVector(right.current, inputX).normalize().multiplyScalar(distance);
      const nextX = pos.x + step.current.x, nextZ = pos.z + step.current.z;
      if (canWalk(nextX, nextZ)) pos.add(step.current);
      else if (canWalk(nextX, pos.z)) pos.x = nextX;
      else if (canWalk(pos.x, nextZ)) pos.z = nextZ;
    } else if (walkTarget) {
      if (walkTarget !== lastTarget.current) {
        const [tx, tz] = snapOutOfCanal(walkTarget.x, walkTarget.z);
        walkTarget.set(tx, 0, tz);
        route.current = villageRoute(pos, walkTarget);
        lastTarget.current = walkTarget;
      }
      const next = route.current[0];
      if (next) {
        step.current.set(next.x - pos.x, 0, next.z - pos.z);
        const move = step.current.length() <= distance ? step.current : step.current.setLength(distance);
        const nextX = pos.x + move.x, nextZ = pos.z + move.z;
        if (canWalk(nextX, nextZ)) {
          pos.set(nextX, pos.y, nextZ);
          if (Math.hypot(next.x - pos.x, next.z - pos.z) <= .06) route.current.shift();
        } else if (Math.abs(move.x) > .002 && canWalk(nextX, pos.z)) {
          pos.x = nextX;
        } else if (Math.abs(move.z) > .002 && canWalk(pos.x, nextZ)) {
          pos.z = nextZ;
        } else {
          route.current = [];
        }
      }
      if (!route.current.length) {
        const arrived = Math.hypot(pos.x - walkTarget.x, pos.z - walkTarget.z) < 1.55;
        clearWalkTarget(arrived);
      }
    }

    const dx = pos.x - previousX, dz = pos.z - previousZ;
    const moved = Math.hypot(dx, dz);
    if (moved > .001) {
      facing.current = Math.atan2(dx, dz);
    } else if (!keyboard && !walkTarget) {
      const [dryX, dryZ] = snapOutOfCanal(pos.x, pos.z);
      if (dryX !== pos.x || dryZ !== pos.z) {
        pos.x = THREE.MathUtils.damp(pos.x, dryX, 10, delta);
        pos.z = THREE.MathUtils.damp(pos.z, dryZ, 10, delta);
      }
    }
    motion.current.speed = moved / Math.max(.001, delta);
    const angle = facing.current - model.current.rotation.y;
    model.current.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-11 * delta));

    const toeLead = onExitStairs ? .15 * Math.max(0, Math.cos(facing.current)) : 0;
    const baseY = onExitStairs
      ? Math.max(groundHeight(pos.x, pos.z), stairHeight(pos.z + toeLead))
      : groundHeight(pos.x, pos.z);
    const targetY = baseY + (onExitStairs ? 0 : canalHopHeight(pos.x, pos.z));
    pos.y = THREE.MathUtils.damp(pos.y, targetY, targetY > pos.y ? 52 : 20, delta);
    fishermanPosRef.current.copy(pos);

    if (!leaving.current && pos.z >= CAVE.exit && Math.abs(pos.x) < 1.8) {
      leaving.current = true;
      onLeaveVillage();
      return;
    }

    if (controls.current) {
      const tgt = controls.current.target;
      nextLook.current.set(pos.x, pos.y + 1.25, pos.z);
      step.current.copy(nextLook.current).sub(tgt).multiplyScalar(1 - Math.exp(-4.5 * delta));
      tgt.add(step.current);
      camera.position.add(step.current);
      controls.current.update();
      // Keep camera calmly elevated above rising hillsides/cliffs without ever jerking zoom distance.
      const floorY = Math.max(groundHeight(camera.position.x, camera.position.z), meadowHeight(camera.position.x, camera.position.z));
      const ridgeFloor = camera.position.z > 16.35 && Math.abs(camera.position.x) < 14
        ? CAVE.rise + 4.2 * THREE.MathUtils.smoothstep(camera.position.z, 16.35, 18.2) : -Infinity;
      const minY = Math.max(floorY + 1.05, ridgeFloor);
      if (camera.position.y < minY) {
        camera.position.y = THREE.MathUtils.damp(camera.position.y, minY, 10, delta);
        camera.lookAt(tgt);
      }
    }

    const { x: oldX, y: oldZ } = reportedPosition.current;
    if (clock.elapsedTime - reportTime.current > .13 && Math.hypot(pos.x - oldX, pos.z - oldZ) > .024) {
      reportTime.current = clock.elapsedTime;
      reportedPosition.current.set(pos.x, pos.z);
      onPositionUpdate(pos.x, pos.z);
    }
  });

  return (
    <>
      <OrbitControls ref={controls} enablePan={false} minDistance={7.0} maxDistance={18.5}
        minPolarAngle={.26} maxPolarAngle={Math.PI / 2 - .08} enableDamping dampingFactor={.08}
        onStart={() => { seatGlide.current = false; }} />
      <group ref={model} name="Fisherman" rotation-y={Math.PI}>
        <group scale={.78}><FishermanModel motion={motion} /></group>
      </group>
    </>
  );
}
