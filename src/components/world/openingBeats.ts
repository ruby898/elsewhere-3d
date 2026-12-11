export const GROVE_START = [5.05, 0, 40.8] as const;
export const VILLAGE_ARRIVAL: readonly [number, number, number] = [0, 0, 10.2];

export type OpeningStage = 'outer' | 'village';

export interface OpeningPlayback {
  time: number;
  rate: number;
  beat: number;
  consumed: number;
  advancing: boolean;
  done: boolean;
  stroke: number;
  ready: boolean;
  arrival: number;
}

import { SITE_CONFIG } from '../../config/site';

export const OPENING_BEATS = [
  { act: 0, stage: 'outer', end: 2.6, zh: '沿溪而行，去往一座安静的角落。', en: 'Follow the stream toward a quiet corner.' },
  { act: 1, stage: 'outer', end: 6.6, zh: '绕过水湾，忽逢落英。', en: 'Beyond the bend, blossoms drift.' },
  { act: 2, stage: 'outer', end: 10.6, zh: '林尽处，山有微光。', en: 'Where the grove ends, a faint light waits.' },
  { act: 3, stage: 'outer', end: 20.8, zh: '舍舟，拾级入洞。', en: 'Step ashore, and enter the cleft.' },
  { act: 4, stage: 'village', end: 23.8, zh: '豁然开朗。', en: 'Suddenly, the valley opens wide.' },
  { act: 5, stage: 'village', end: 28.8, zh: `这里是 ${SITE_CONFIG.brand}，请随意走走。`, en: `This is ${SITE_CONFIG.brand}—feel free to wander.` },
] as const satisfies readonly { act: number; stage: OpeningStage; end: number; zh: string; en: string }[];

export const OPENING_DURATION = OPENING_BEATS.at(-1)!.end;

export function createOpeningPlayback(): OpeningPlayback {
  return { time: 0, rate: 1, beat: 0, consumed: 0, advancing: false, done: false, stroke: .6, ready: false, arrival: 0 };
}

export function resetOpeningPlayback(playback: OpeningPlayback) {
  Object.assign(playback, createOpeningPlayback());
}
