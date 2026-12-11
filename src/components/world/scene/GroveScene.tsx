import { useLayoutEffect, useRef, type RefObject } from 'react';
import type { Vector3 } from 'three';
import type { Locale } from '../../../data/worldData';
import { OuterGrove } from './OuterGrove';
import { MemoryOrbs, type MemoryZone } from './MemoryOrbs';
import { OpeningScene } from './OpeningScene';
import type { OpeningPlayback } from '../openingBeats';

interface GroveSceneProps {
  mode: 'opening' | 'memory-hub';
  actor: RefObject<Vector3>;
  locale: Locale;
  selected: MemoryZone | null;
  playback: RefObject<OpeningPlayback>;
  presses: RefObject<number>;
  caption: RefObject<HTMLDivElement | null>;
  prelude: RefObject<HTMLDivElement | null>;
  curtain: RefObject<HTMLDivElement | null>;
  onBeat: (beat: number) => void;
  onComplete: () => void;
  chooseMemory: (zone: MemoryZone) => void;
  seamlessMemory: boolean;
}

export default function GroveScene({
  mode, actor, locale, selected, playback, presses, caption, prelude, curtain, onBeat, onComplete, chooseMemory,
  seamlessMemory,
}: GroveSceneProps) {
  const memory = mode === 'memory-hub';
  const sealProgress = useRef(memory ? 1 : 0);
  useLayoutEffect(() => {
    sealProgress.current = memory ? 1 : 0;
  }, [memory]);
  return (
    <>
      <OuterGrove caveSealed={memory} actor={actor} sealProgressRef={sealProgress} />
      <OpeningScene key={mode} memory={memory} seamlessMemory={seamlessMemory} playback={playback} presses={presses} actor={actor}
        sealProgressRef={sealProgress} caption={caption} prelude={prelude} curtain={curtain} selected={selected}
        onBeat={onBeat} onComplete={onComplete} />
      {memory && <MemoryOrbs locale={locale} choose={chooseMemory} selected={selected} />}
    </>
  );
}
