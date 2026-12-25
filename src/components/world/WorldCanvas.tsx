import { lazy, Suspense, useEffect, useState, type RefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import type { Vector3 } from 'three';
import type { Locale } from '../../data/worldData';
import type { WorldMode } from './PeachBlossomWorld';
import { WorldEnvironment } from './scene/Environment';
import { WorldErrorBoundary } from './WorldErrorBoundary';
import type { MemoryZone } from './scene/MemoryOrbs';
import type { InWorldBubble, LandmarkAction } from './scene/VillageLandmarks';
import { OPENING_BEATS, type OpeningPlayback } from './openingBeats';

const GroveScene = lazy(() => import('./scene/GroveScene'));
let resolvedVillage: typeof import('./scene/VillageScene').default | null = null;
const loadVillage = () => import('./scene/VillageScene').then(mod => {
  resolvedVillage = mod.default;
  return mod;
});
const VillageScene = lazy(loadVillage);
let resolvedHouse: typeof import('./scene/HouseInteriorScene').default | null = null;
const loadHouseInterior = () => import('./scene/HouseInteriorScene').then(mod => {
  resolvedHouse = mod.default;
  return mod;
});
const HouseInteriorScene = lazy(loadHouseInterior);

interface WorldCanvasProps {
  mode: WorldMode;
  actor: RefObject<Vector3>;
  locale: Locale;
  selected: MemoryZone | null;
  playback: RefObject<OpeningPlayback>;
  presses: RefObject<number>;
  caption: RefObject<HTMLDivElement | null>;
  prelude: RefObject<HTMLDivElement | null>;
  curtain: RefObject<HTMLDivElement | null>;
  walkTarget: Vector3 | null;
  teleportTarget: Vector3 | null;
  collectedIds: string[];
  seatedStool: number | null;
  ridingSwing: boolean;
  swingPushNonce: number;
  worldBubble: InWorldBubble | null;
  onStand: () => void;
  artifactId: string | null;
  houseCardRef: RefObject<HTMLElement | null>;
  onSelectArtifact: (id: string | null) => void;
  onHouseReady: () => void;
  onGroundClick: (point: Vector3) => void;
  onPositionUpdate: (x: number, z: number) => void;
  clearWalkTarget: (arrived?: boolean) => void;
  onTeleportDone: () => void;
  onLeaveVillage: () => void;
  onOpeningComplete: () => void;
  onBeat: (beat: number) => void;
  chooseMemory: (zone: MemoryZone) => void;
  onLandmarkAction: (action: LandmarkAction) => void;
  onCollectMark: (id: string) => void;
  onAnimalInteract: (animal: 'dog' | 'cat' | 'chick') => void;
}

export default function WorldCanvas({
  mode, actor, locale, selected, playback, presses, caption, prelude, curtain, onBeat, chooseMemory,
  seamlessMemory,
  artifactId, houseCardRef, onSelectArtifact, onHouseReady, ...village
}: WorldCanvasProps & { seamlessMemory: boolean }) {
  const [contextLost, setContextLost] = useState(false);
  const openingStage = mode === 'opening' ? OPENING_BEATS[playback.current.beat].stage : undefined;
  const outer = mode === 'memory-hub' || (mode === 'opening' && openingStage === 'outer');
  const inHouse = mode === 'my-house';
  useEffect(() => {
    if (mode === 'opening' || mode === 'memory-hub') {
      void loadVillage().catch(() => {});
    }
    if (mode === 'village') void loadHouseInterior().catch(() => {});
  }, [mode]);
  const ActiveVillage = resolvedVillage ?? VillageScene;
  const ActiveHouse = resolvedHouse ?? HouseInteriorScene;
  return (
    <WorldErrorBoundary>
      <div className="relative h-full w-full">
        <Canvas
          shadows
          dpr={[1, 1.35]}
          camera={{ fov: 44, near: .2, far: 220 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            canvas.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
            canvas.addEventListener('webglcontextrestored', () => {
              setContextLost(false);
            });
          }}
          onPointerMissed={inHouse ? () => onSelectArtifact(null) : undefined}
        >
          <Suspense>
            {inHouse ? (
              <ActiveHouse locale={locale} artifactId={artifactId} cardRef={houseCardRef} onSelect={onSelectArtifact} onReady={onHouseReady} />
            ) : outer ? (
              <>
                <WorldEnvironment outer actor={actor} />
                <GroveScene mode={mode} actor={actor} locale={locale} selected={selected} presses={presses}
                  playback={playback} caption={caption} prelude={prelude} curtain={curtain} onBeat={onBeat}
                  seamlessMemory={seamlessMemory} onComplete={village.onOpeningComplete} chooseMemory={chooseMemory} />
              </>
            ) : mode === 'opening' ? (
              <>
                <WorldEnvironment outer={false} />
                <ActiveVillage actor={actor} locale={locale} {...village}
                  opening={{ playback, presses, caption, curtain, onBeat, onComplete: village.onOpeningComplete }} />
              </>
            ) : (
              <>
                <WorldEnvironment outer={false} />
                <ActiveVillage actor={actor} locale={locale} {...village} />
              </>
            )}
          </Suspense>
        </Canvas>

        {contextLost && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#f7f5f0]/92 px-6 text-center backdrop-blur-sm">
            <div className="max-w-sm rounded-2xl border border-black/10 bg-white p-6 shadow-sm">
              <div className="font-serif-cn text-base font-semibold text-[#1d1c1a]">WebGL 渲染上下文已暂停</div>
              <p className="mt-2 text-xs leading-relaxed text-[#5c5952]">
                设备暂时回收了图形上下文。你可以刷新恢复 3D 场景，或直接访问阅读版页面。
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="cursor-pointer rounded-full bg-[#1d1c1a] px-3.5 py-1.5 text-[#f7f5f0]"
                >
                  刷新恢复
                </button>
                <a href="/products/" className="rounded-full border border-black/12 px-3.5 py-1.5 text-[#1d1c1a]">
                  作品图鉴
                </a>
                <a href="/posts/" className="rounded-full border border-black/12 px-3.5 py-1.5 text-[#1d1c1a]">
                  全部文章
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </WorldErrorBoundary>
  );
}
