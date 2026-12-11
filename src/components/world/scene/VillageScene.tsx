import { useRef, type RefObject } from 'react';
import type { Vector3 } from 'three';
import type { Locale } from '../../../data/worldData';
import { CreaturesAndNPCs } from './CreaturesAndNPCs';
import { Fisherman } from './Fisherman';
import { ParticlesAndAtmosphere } from './ParticlesAndAtmosphere';
import { TerrainAndPaths } from './TerrainAndPaths';
import { VillageLandmarks, type InWorldBubble, type LandmarkAction } from './VillageLandmarks';
import { VillageVegetation } from './VillageVegetation';
import type { OpeningPlayback } from '../openingBeats';
import { VillageOpeningDirector } from './VillageOpeningDirector';

interface VillageSceneProps {
  actor: RefObject<Vector3>;
  locale: Locale;
  walkTarget: Vector3 | null;
  teleportTarget: Vector3 | null;
  collectedIds: string[];
  seatedStool: number | null;
  ridingSwing: boolean;
  swingPushNonce: number;
  worldBubble: InWorldBubble | null;
  onStand: () => void;
  onGroundClick: (point: Vector3) => void;
  onPositionUpdate: (x: number, z: number) => void;
  clearWalkTarget: (arrived?: boolean) => void;
  onTeleportDone: () => void;
  onLeaveVillage: () => void;
  onLandmarkAction: (action: LandmarkAction) => void;
  onCollectMark: (id: string) => void;
  onAnimalInteract: (animal: 'dog' | 'cat' | 'chick') => void;
  opening?: {
    playback: RefObject<OpeningPlayback>;
    presses: RefObject<number>;
    caption: RefObject<HTMLDivElement | null>;
    curtain: RefObject<HTMLDivElement | null>;
    onBeat: (beat: number) => void;
    onComplete: () => void;
  };
}

export default function VillageScene({
  actor, locale, walkTarget, teleportTarget, collectedIds, seatedStool, ridingSwing, swingPushNonce, worldBubble,
  onStand, onGroundClick, onPositionUpdate,
  clearWalkTarget, onTeleportDone, onLeaveVillage, onLandmarkAction, onCollectMark, onAnimalInteract,
  opening,
}: VillageSceneProps) {
  const swingAngleRef = useRef(0);
  const cinematic = opening !== undefined;
  const ignoreGround = () => {};
  const ignoreAction = () => {};
  return (
    <>
      <ambientLight color="#fff0d7" intensity={.14} />
      <TerrainAndPaths walkTarget={cinematic ? null : walkTarget} onGroundClick={cinematic ? ignoreGround : onGroundClick} />
      <VillageVegetation />
      <VillageLandmarks locale={locale} showLabels={!cinematic} worldBubble={cinematic ? null : worldBubble}
        pavilionSeated={!cinematic && seatedStool !== null} ridingSwing={ridingSwing} swingPushNonce={swingPushNonce} swingAngleRef={swingAngleRef}
        onGroundClick={cinematic ? ignoreGround : onGroundClick} onAction={cinematic ? ignoreAction : onLandmarkAction} />
      {!cinematic && <Fisherman fishermanPosRef={actor} walkTarget={walkTarget} clearWalkTarget={clearWalkTarget}
        teleportTarget={teleportTarget} onTeleportDone={onTeleportDone}
        seatedStool={seatedStool} ridingSwing={ridingSwing} swingAngleRef={swingAngleRef}
        onStand={onStand} onPositionUpdate={onPositionUpdate} onLeaveVillage={onLeaveVillage} />}
      <ParticlesAndAtmosphere fishermanPosRef={actor} />
      <CreaturesAndNPCs outer={false} cinematic={cinematic} locale={locale} collectedIds={collectedIds} fishermanPosRef={actor}
        walkTarget={cinematic ? null : walkTarget} onCollectMark={cinematic ? ignoreAction : onCollectMark}
        onAnimalInteract={cinematic ? ignoreAction : onAnimalInteract} />
      {opening && <VillageOpeningDirector actor={actor} {...opening} />}
    </>
  );
}
