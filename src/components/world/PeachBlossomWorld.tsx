import { lazy, startTransition, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { Vector3 as Position } from 'three';
import { loadThreeCore } from './threeCore';
import {
  COLLECTIBLE_MARKS,
  DRYING_BOOK_QUOTES,
  KNOCK_DOOR_REPLIES,
  ZONE_WAYPOINTS,
  type Locale,
  type WorldArticle,
  type ZoneId,
} from '../../data/worldData';
import { soundscape } from './audio/soundscape';
import type { MemoryZone } from './scene/MemoryOrbs';
import { createOpeningPlayback, GROVE_START, OPENING_BEATS, resetOpeningPlayback, VILLAGE_ARRIVAL } from './openingBeats';
import type { InWorldBubble, LandmarkAction } from './scene/VillageLandmarks';
import { WorldHUD } from './hud/WorldHUD';
import { HouseReadingCard, Overlays, type ActiveOverlay } from './hud/Overlays';

function inferZoneFromPosition(x: number, z: number): ZoneId {
  if (z > 20.5) return 'entrance';
  if (z < -11 && x > -12 && x < 12) return 'my-house';
  if (Math.hypot(x + 12.2, z - 2.4) < 4.4) return 'workshop';
  if (x < -11 && z < 8) return 'fields';
  if (x > 14 && z < -3) return 'study';
  if (x > 14 && z >= 3) return 'bamboo';
  if (x > 22 && z >= -4 && z <= 3) return 'future-path';
  if (x < -2 && z > 8) return 'pier';
  return 'hub';
}

export type WorldMode = 'opening' | 'memory-hub' | 'village' | 'my-house';
const WorldCanvas = lazy(() => import('./WorldCanvas'));
const openingKey = 'elsewhere-opening-seen';

function initialMode(): WorldMode {
  try {
    return typeof window !== 'undefined' && localStorage.getItem(openingKey) === '1' ? 'memory-hub' : 'opening';
  } catch {
    return 'opening';
  }
}

function World({ Vector3, articles }: { Vector3: typeof Position; articles: WorldArticle[] }) {
  const [mode, setMode] = useState<WorldMode>(initialMode);
  const [beat, setBeat] = useState(0);
  const [seamlessMemory, setSeamlessMemory] = useState(false);
  const [selected, setSelected] = useState<MemoryZone | null>(null);
  const [traveling, setTraveling] = useState(false);
  const [exitingVillage, setExitingVillage] = useState(false);
  const travelTimer = useRef<number | null>(null);
  const presses = useRef(0);
  const openingPlayback = useRef(createOpeningPlayback());
  const audioStarted = useRef(false);
  const caption = useRef<HTMLDivElement>(null);
  const prelude = useRef<HTMLDivElement>(null);
  const curtain = useRef<HTMLDivElement>(null);
  const locale: Locale = 'zh';
  const [isMuted, setIsMuted] = useState(false);
  const [currentZone, setCurrentZone] = useState<ZoneId>('entrance');
  const [fishermanCoord, setFishermanCoord] = useState<{ x: number; z: number }>({ x: GROVE_START[0], z: GROVE_START[2] });
  const [walkTarget, setWalkTarget] = useState<Position | null>(null);
  const [teleportTarget, setTeleportTarget] = useState<Position | null>(null);
  const [overlay, setOverlay] = useState<ActiveOverlay>(null);
  const [artifactId, setArtifactId] = useState<string | null>(null);
  const [seatedStool, setSeatedStool] = useState<number | null>(null);
  const [ridingSwing, setRidingSwing] = useState(false);
  const [swingPushNonce, setSwingPushNonce] = useState(0);
  const [collectedIds, setCollectedIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [worldBubble, setWorldBubble] = useState<InWorldBubble | null>(null);

  const fishermanPosRef = useRef(new Vector3(...GROVE_START));
  const pendingSitRef = useRef<{ type: 'swing' } | { type: 'pavilion'; stool: number } | { type: 'house' } | null>(null);
  const houseCardRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const worldBubbleTimerRef = useRef<number | null>(null);
  const quoteIndexRef = useRef(0);
  const knockIndexRef = useRef(0);

  const handleBeat = useCallback((nextBeat: number) => {
    startTransition(() => setBeat(nextBeat));
  }, []);

  const showToast = useCallback((msg: string, duration = 4200) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), duration);
  }, []);

  const showWorldBubble = useCallback((bubble: InWorldBubble, duration = 4500) => {
    setWorldBubble(bubble);
    if (worldBubbleTimerRef.current !== null) window.clearTimeout(worldBubbleTimerRef.current);
    worldBubbleTimerRef.current = window.setTimeout(() => {
      worldBubbleTimerRef.current = null;
      setWorldBubble(null);
    }, duration);
  }, []);

  // Hydrate saved collected marks.
  useEffect(() => {
    try {
      const savedMarks = localStorage.getItem('elsewhere-marks');
      if (savedMarks) {
        const parsed = JSON.parse(savedMarks);
        if (Array.isArray(parsed)) setCollectedIds(parsed);
      }
    } catch {
      // Ignore storage failures
    }
    return () => {
      if (travelTimer.current !== null) window.clearTimeout(travelTimer.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (worldBubbleTimerRef.current !== null) window.clearTimeout(worldBubbleTimerRef.current);
      soundscape.dispose();
    };
  }, []);

  // Activate gentle ambient audio on first pointer interaction
  const ensureAudioStarted = useCallback(() => {
    if (!isMuted) {
      soundscape.startAmbient();
      audioStarted.current = true;
    }
  }, [isMuted]);

  const enterMemoryHub = useCallback(() => {
    if (travelTimer.current !== null) window.clearTimeout(travelTimer.current);
    travelTimer.current = null;
    setSelected(null);
    setTraveling(false);
    setExitingVillage(false);
    setSeatedStool(null);
    setRidingSwing(false);
    setWalkTarget(null);
    setTeleportTarget(null);
    setToastMessage(null);
    setWorldBubble(null);
    setCurrentZone('entrance');
    setSeamlessMemory(false);
    openingPlayback.current.arrival = 0;
    setMode('memory-hub');
    try {
      localStorage.setItem(openingKey, '1');
    } catch {
      // The scene still works with storage disabled.
    }
  }, []);

  const leaveVillageToShore = useCallback(() => {
    if (travelTimer.current !== null) return;
    setExitingVillage(true);
    setWalkTarget(null);
    setToastMessage(null);
    setWorldBubble(null);
    travelTimer.current = window.setTimeout(() => {
      travelTimer.current = null;
      enterMemoryHub();
    }, 280);
  }, [enterMemoryHub]);

  const completeOpening = useCallback(() => {
    setSelected(null);
    setTraveling(false);
    pendingSitRef.current = null;
    setSeatedStool(null);
    setRidingSwing(false);
    setWalkTarget(null);
    setSeamlessMemory(false);
    setCurrentZone('hub');
    setTeleportTarget(new Vector3(...VILLAGE_ARRIVAL));
    setMode('village');
    try {
      localStorage.setItem(openingKey, '1');
    } catch {
      // The seamless handoff still works with storage disabled.
    }
  }, [Vector3]);

  const replayOpening = useCallback(() => {
    ensureAudioStarted();
    if (travelTimer.current !== null) window.clearTimeout(travelTimer.current);
    travelTimer.current = null;
    setTraveling(false);
    setExitingVillage(false);
    presses.current = 0;
    resetOpeningPlayback(openingPlayback.current);
    setBeat(0);
    setSeamlessMemory(false);
    setSelected(null);
    setCurrentZone('entrance');
    setSeatedStool(null);
    setRidingSwing(false);
    setWalkTarget(null);
    setTeleportTarget(null);
    setToastMessage(null);
    setWorldBubble(null);
    setMode('opening');
  }, [ensureAudioStarted]);

  const handleGroundClick = useCallback((point: Position) => {
    ensureAudioStarted();
    soundscape.playStepClick();
    pendingSitRef.current = null;
    setSeatedStool(null);
    setRidingSwing(false);
    setWalkTarget(new Vector3(point.x, 0, point.z));
  }, [Vector3, ensureAudioStarted]);

  const travelThroughHouseDoor = useCallback((destination: 'my-house' | 'village') => {
    soundscape.playChime();
    pendingSitRef.current = null;
    setSeatedStool(null);
    setRidingSwing(false);
    setWalkTarget(null);
    setToastMessage(null);
    setArtifactId(null);
    if (destination === 'village') setTeleportTarget(new Vector3(-2.2, 0, -14.2));
    setMode(destination);
  }, [Vector3]);

  const handleWalkTargetCleared = useCallback((arrived?: boolean) => {
    setWalkTarget(null);
    const pending = pendingSitRef.current;
    pendingSitRef.current = null;
    if (!arrived || !pending) return;
    if (pending.type === 'house') {
      travelThroughHouseDoor('my-house');
      return;
    }
    soundscape.playChime();
    if (pending.type === 'swing') {
      setSeatedStool(null);
      setRidingSwing(true);
    } else {
      setRidingSwing(false);
      setSeatedStool(pending.stool);
    }
  }, [travelThroughHouseDoor]);

  const handlePositionUpdate = useCallback((x: number, z: number) => {
    setFishermanCoord({ x, z });
    setWorldBubble(current => current && Math.hypot(x - current.position[0], z - current.position[2]) > 8 ? null : current);
    const nextZone = inferZoneFromPosition(x, z);
    setCurrentZone((prev) => (prev === nextZone ? prev : nextZone));
  }, []);

  const handleTeleport = useCallback(
    (zoneId: ZoneId) => {
      ensureAudioStarted();
      if (zoneId === 'entrance') {
        enterMemoryHub();
        return;
      }
      const wp = ZONE_WAYPOINTS.find((w) => w.id === zoneId);
      if (!wp) return;
      soundscape.playChime();
      pendingSitRef.current = null;
      setSeatedStool(null);
      setRidingSwing(false);
      setWalkTarget(null);
      setTeleportTarget(new Vector3(...wp.position));
      setCurrentZone(zoneId);
      setMode('village');
      showToast(
        locale === 'zh' ? `已来到「${wp.name.zh}」` : `Arrived at ${wp.name.en}`,
        2800,
      );
    },
    [Vector3, ensureAudioStarted, enterMemoryHub, locale, showToast],
  );

  const chooseMemory = useCallback((zone: MemoryZone) => {
    if (travelTimer.current !== null) return;
    ensureAudioStarted();
    soundscape.playChime();
    setSelected(zone);
    setTraveling(true);
    travelTimer.current = window.setTimeout(() => {
      travelTimer.current = null;
      const waypoint = ZONE_WAYPOINTS.find(({ id }) => id === zone)!;
      setTeleportTarget(new Vector3(...waypoint.position));
      setCurrentZone(zone);
      setWalkTarget(null);
      setMode('village');
      setSelected(null);
    }, 300);
  }, [Vector3, ensureAudioStarted]);

  const revealDestination = useCallback(() => setTraveling(false), []);

  const handleLandmarkAction = useCallback(
    (action: LandmarkAction) => {
      ensureAudioStarted();
      switch (action.type) {
        case 'my-house': {
          const [ax, az] = [-2.2, -14.75];
          const dist = Math.hypot(fishermanPosRef.current.x - ax, fishermanPosRef.current.z - az);
          if (dist <= 1.5) {
            travelThroughHouseDoor('my-house');
          } else {
            pendingSitRef.current = { type: 'house' };
            setSeatedStool(null);
            setRidingSwing(false);
            setToastMessage(null);
            soundscape.playStepClick();
            setWalkTarget(new Vector3(ax, 0, az));
          }
          break;
        }
        case 'fields':
          soundscape.playChime();
          setOverlay({ kind: 'fields', productId: action.productId, status: action.status });
          break;
        case 'series':
          soundscape.playChime();
          setOverlay({ kind: 'series', seriesId: action.seriesId });
          break;
        case 'sit-pavilion': {
          const [ax, az] = action.approach;
          const dist = Math.hypot(fishermanPosRef.current.x - ax, fishermanPosRef.current.z - az);
          if (dist <= 1.2) {
            pendingSitRef.current = null;
            setWalkTarget(null);
            setRidingSwing(false);
            setSeatedStool(action.stool);
            soundscape.playChime();
          } else {
            pendingSitRef.current = { type: 'pavilion', stool: action.stool };
            setSeatedStool(null);
            setRidingSwing(false);
            soundscape.playStepClick();
            setWalkTarget(new Vector3(ax, 0, az));
          }
          break;
        }
        case 'pier':
          soundscape.playChime();
          setOverlay({ kind: 'direct', tab: 'about', scrollToContact: true });
          break;
        case 'drying-books': {
          soundscape.playChime();
          const q = DRYING_BOOK_QUOTES[quoteIndexRef.current % DRYING_BOOK_QUOTES.length];
          quoteIndexRef.current += 1;
          showToast(q[locale], 5500);
          break;
        }
        case 'knock-door': {
          soundscape.playWoodKnock();
          setToastMessage(null);
          const reply = KNOCK_DOOR_REPLIES[knockIndexRef.current % KNOCK_DOOR_REPLIES.length];
          knockIndexRef.current += 1;
          showWorldBubble({ text: reply[locale], position: action.position });
          break;
        }
        case 'well':
          soundscape.playChime();
          setToastMessage(null);
          showWorldBubble(
            {
              text:
                locale === 'zh'
                  ? '古井微漾，水面映出天光云影，井声清脆。'
                  : 'Clear water ripples softly in the ancient well.',
              position: action.position,
            },
            4200,
          );
          break;
        case 'future-path':
          soundscape.playChime();
          showToast(
            locale === 'zh'
              ? '🌿 林深幽径：沿着青石向林深处延伸，留待日后安放新的文字与篇章。'
              : '🌿 Deepwood Trail: Stepping stones winding deeper into the woods—saved for future chapters.',
            4800,
          );
          break;
        case 'swing': {
          if (ridingSwing) {
            soundscape.playChime();
            setSwingPushNonce(value => value + 1);
            break;
          }
          const [ax, az] = action.approach;
          const dist = Math.hypot(fishermanPosRef.current.x - ax, fishermanPosRef.current.z - az);
          setToastMessage(null);
          if (dist <= 1.25) {
            pendingSitRef.current = null;
            setWalkTarget(null);
            setSeatedStool(null);
            soundscape.playChime();
            setRidingSwing(true);
          } else {
            pendingSitRef.current = { type: 'swing' };
            setSeatedStool(null);
            setRidingSwing(false);
            soundscape.playStepClick();
            setWalkTarget(new Vector3(ax, 0, az));
          }
          break;
        }
      }
    },
    [Vector3, ensureAudioStarted, locale, ridingSwing, showToast, showWorldBubble, travelThroughHouseDoor],
  );

  const handleAnimalInteract = useCallback(
    (animal: 'dog' | 'cat' | 'chick') => {
      ensureAudioStarted();
      if (animal === 'dog') {
        soundscape.playDogBark();
      } else if (animal === 'cat') {
        soundscape.playCatMeow();
      } else {
        soundscape.playChickCluck();
      }
    },
    [ensureAudioStarted],
  );

  const handleCollectMark = useCallback(
    (id: string) => {
      if (collectedIds.includes(id)) return;
      ensureAudioStarted();
      soundscape.playChime();
      const next = [...collectedIds, id];
      setCollectedIds(next);
      try {
        localStorage.setItem('elsewhere-marks', JSON.stringify(next));
      } catch {
        // Ignore
      }
      const mark = COLLECTIBLE_MARKS.find((m) => m.id === id);
      if (mark) {
        showToast(
          locale === 'zh'
            ? `🌸 处处志之：发现「${mark.title.zh}」（${next.length}/${COLLECTIBLE_MARKS.length}）`
            : `🌸 Found "${mark.title.en}" (${next.length}/${COLLECTIBLE_MARKS.length})`,
          4800,
        );
      }
    },
    [collectedIds, ensureAudioStarted, locale, showToast],
  );

  return (
    <div
      className="world-frame relative h-full w-full select-none"
      data-world-mode={mode}
      data-story-beat={mode === 'opening' ? beat : undefined}
      data-story-stage={mode === 'opening' ? OPENING_BEATS[beat].stage : undefined}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="absolute inset-0" onClick={mode === 'opening' ? () => { ensureAudioStarted(); presses.current++; } : undefined}>
        <Suspense>
          <WorldCanvas mode={mode} actor={fishermanPosRef} locale={locale} selected={selected}
            playback={openingPlayback} presses={presses} caption={caption} prelude={prelude} curtain={curtain}
            seamlessMemory={seamlessMemory}
            walkTarget={walkTarget} teleportTarget={teleportTarget} collectedIds={collectedIds}
            seatedStool={seatedStool} ridingSwing={ridingSwing} swingPushNonce={swingPushNonce} worldBubble={worldBubble}
            onStand={() => { pendingSitRef.current = null; setSeatedStool(null); setRidingSwing(false); }}
            artifactId={artifactId} houseCardRef={houseCardRef} onSelectArtifact={setArtifactId} onHouseReady={revealDestination}
            onGroundClick={handleGroundClick} onPositionUpdate={handlePositionUpdate}
            clearWalkTarget={handleWalkTargetCleared}
            onTeleportDone={() => {
              setTeleportTarget(null);
              if (traveling) revealDestination();
            }}
            onLeaveVillage={leaveVillageToShore} onOpeningComplete={completeOpening} onBeat={handleBeat} chooseMemory={chooseMemory}
            onLandmarkAction={handleLandmarkAction} onCollectMark={handleCollectMark} onAnimalInteract={handleAnimalInteract} />
        </Suspense>
      </div>

      {mode === 'opening' && (
        <>
          <div className="story-prelude" ref={prelude}>
            <div className="story-prelude-panel story-prelude-left" />
            <div className="story-prelude-panel story-prelude-right" />
          </div>
          <div className="story-caption" ref={caption}>
            <p lang={locale}>{OPENING_BEATS[beat][locale]}</p>
          </div>
          <div className="story-curtain" ref={curtain} />
        </>
      )}
      {mode === 'memory-hub' && !seamlessMemory && <div className="shore-arrival" ref={curtain} />}
      <div className={`memory-transition${exitingVillage ? ' village-exit-active' : traveling && mode !== 'my-house' ? ' memory-transition-active' : ''}`} />

      <WorldHUD
        mode={mode}
        locale={locale}
        isMuted={isMuted}
        currentZone={currentZone}
        fishermanCoord={fishermanCoord}
        collectedIds={collectedIds}
        toastMessage={toastMessage}
        onSkip={() => { ensureAudioStarted(); enterMemoryHub(); }}
        onReplay={replayOpening}
        onShore={enterMemoryHub}
        onStepOutside={() => travelThroughHouseDoor('village')}
        onToggleLocale={() => {}}
        onToggleMute={() => {
          const next = !isMuted;
          setIsMuted(next);
          soundscape.setMuted(next);
          if (!next) {
            soundscape.startAmbient();
            audioStarted.current = true;
          }
        }}
        onOpenDirectMode={() => setOverlay({ kind: 'direct' })}
        onOpenCollectibles={() => setOverlay({ kind: 'collectibles' })}
        pavilionSeated={seatedStool !== null}
        onReadTeaNotes={() => setOverlay({ kind: 'series', seriesId: 'self-media' })}
        onStand={() => { setSeatedStool(null); setRidingSwing(false); }}
        onTeleport={handleTeleport}
      />

      {mode === 'my-house' && artifactId && !traveling && (
        <HouseReadingCard locale={locale} artifactId={artifactId} cardRef={houseCardRef} onSelect={setArtifactId} />
      )}

      <Overlays
        overlay={overlay}
        locale={locale}
        articles={articles}
        collectedIds={collectedIds}
        onClose={() => setOverlay(null)}
        onOpenOverlay={(next) => setOverlay(next)}
      />
    </div>
  );
}

const Navigation = lazy(async () => {
  const { Vector3 } = await loadThreeCore();
  return { default: ({ articles }: { articles: WorldArticle[] }) => <World Vector3={Vector3} articles={articles} /> };
});

export default function PeachBlossomWorld({ articles = [] }: { articles?: WorldArticle[] }) {
  return <Suspense><Navigation articles={articles} /></Suspense>;
}
