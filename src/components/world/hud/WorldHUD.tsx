import React, { useState } from 'react';
import {
  Map as MapIcon,
  RotateCcw,
  Waves,
  Volume2,
  VolumeX,
  BookOpen,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  SkipForward,
} from 'lucide-react';
import {
  COLLECTIBLE_MARKS,
  ZONE_WAYPOINTS,
  type Locale,
  type ZoneId,
} from '../../../data/worldData';

import type { WorldMode } from '../PeachBlossomWorld';
import { SITE_CONFIG } from '../../../config/site';

interface WorldHUDProps {
  mode: WorldMode;
  locale: Locale;
  isMuted: boolean;
  currentZone: ZoneId;
  fishermanCoord: { x: number; z: number };
  collectedIds: string[];
  toastMessage: string | null;
  pavilionSeated: boolean;
  onSkip: () => void;
  onReplay: () => void;
  onShore: () => void;
  onStepOutside: () => void;
  onToggleLocale: () => void;
  onToggleMute: () => void;
  onOpenDirectMode: () => void;
  onOpenCollectibles: () => void;
  onReadTeaNotes: () => void;
  onStand: () => void;
  onTeleport: (zoneId: ZoneId) => void;
}

export const WorldHUD: React.FC<WorldHUDProps> = ({
  mode,
  locale,
  isMuted,
  currentZone,
  fishermanCoord,
  collectedIds,
  toastMessage,
  pavilionSeated,
  onSkip,
  onReplay,
  onShore,
  onStepOutside,
  onToggleMute,
  onOpenDirectMode,
  onOpenCollectibles,
  onReadTeaNotes,
  onStand,
  onTeleport,
}) => {
  const [mapOpen, setMapOpen] = useState(false);

  const zoneInfo = ZONE_WAYPOINTS.find((z) => z.id === currentZone) ?? ZONE_WAYPOINTS[0];

  // Map 3D world coords (x: -30..30, z: -24..46) to 0..100% on 2D minimap
  const playerMapX = Math.max(6, Math.min(94, ((fishermanCoord.x + 30) / 60) * 100));
  const playerMapY = Math.max(8, Math.min(94, ((fishermanCoord.z + 24) / 70) * 100));

  const panelCls = 'border backdrop-blur-md transition-colors';
  const panelStyle: React.CSSProperties = {
    backgroundColor: 'rgba(252, 249, 242, 0.88)',
    color: '#292524',
    borderColor: 'rgba(41, 37, 36, 0.13)',
  };
  const inVillage = mode === 'village';
  const inHouse = mode === 'my-house';
  const pill = `${panelCls} inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium`;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Brand + Current Zone Indicator */}
        {inHouse ? (
          <button type="button" onClick={onStepOutside} style={panelStyle} className={`${pill} pointer-events-auto whitespace-nowrap shadow-sm`}>
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            {locale === 'zh' ? '走出屋子' : 'Step Outside'}
          </button>
        ) : (
          <div className="pointer-events-auto flex flex-col gap-1.5">
            <div style={panelStyle} className={`${panelCls} inline-flex items-center gap-2 rounded-full py-1 pr-3.5 pl-1.5 shadow-sm`}>
              <img
                src={SITE_CONFIG.avatar}
                alt={SITE_CONFIG.author}
                className="size-5 rounded-full border border-black/10 object-cover"
              />
              <span className="font-serif-cn whitespace-nowrap text-sm font-semibold tracking-wide">
                {inVillage ? zoneInfo.name[locale] : SITE_CONFIG.brand}
              </span>
            </div>
          </div>
        )}

        {/* Top-Right: Compact Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          {inVillage && (
            <button
              type="button"
              onClick={onOpenCollectibles}
              style={panelStyle}
              className={`${panelCls} inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium hover:border-[var(--domain-media)]`}
              title={locale === 'zh' ? '处处志之 · 收集进度' : 'Trail Marks Collected'}
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--domain-media)]" />
              <span>
                {locale === 'zh' ? '处处志之' : 'Marks'} {collectedIds.length}/{COLLECTIBLE_MARKS.length}
              </span>
            </button>
          )}

          {!inHouse && <button
            type="button"
            onClick={onOpenDirectMode}
            style={panelStyle}
            className={`${panelCls} inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium hover:border-[var(--accent-action)]`}
          >
            <BookOpen className="h-3.5 w-3.5 text-[var(--accent-action)]" />
            <span>{locale === 'zh' ? '目录' : 'Index'}</span>
          </button>}

          <button
            type="button"
            onClick={onToggleMute}
            style={panelStyle}
            className={`${panelCls} grid size-8 cursor-pointer place-items-center rounded-full transition hover:border-[var(--accent-action)]`}
            title={isMuted ? '开启声音' : '静音'}
            aria-label="Toggle sound"
          >
            {isMuted ? (
              <VolumeX className="h-3.5 w-3.5 opacity-60" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[var(--accent-action)]" />
            )}
          </button>
          {inVillage && <button type="button" className={pill} style={panelStyle} onClick={onShore}>
            <Waves aria-hidden="true" className="h-3.5 w-3.5" />
            {locale === 'zh' ? '回岸边' : 'Shore'}
          </button>}
          {mode === 'opening' ? (
            <button type="button" className={pill} style={panelStyle} onClick={onSkip}>
              <SkipForward aria-hidden="true" className="h-3.5 w-3.5" />
              {locale === 'zh' ? '跳过' : 'Skip'}
            </button>
          ) : mode === 'memory-hub' && (
            <button type="button" className={pill} style={panelStyle} onClick={onReplay}>
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              {locale === 'zh' ? '重温' : 'Replay'}
            </button>
          )}
        </div>
      </div>

      {/* BOTTOM BAR: Toast and Foldable Mini-Map (舆图) */}
      {inVillage && <div className="flex items-end justify-between gap-3">
        {/* Bottom-Center: Dynamic Interaction Toast */}
        <div className="mx-auto max-w-md flex-1 text-center">
          {toastMessage && (
            <div style={panelStyle} className={`${panelCls} pointer-events-auto inline-block rounded-2xl px-4 py-2.5 text-xs font-medium leading-relaxed shadow-lg`}>
              {toastMessage}
            </div>
          )}
          {pavilionSeated && (
            <div style={panelStyle} className={`${panelCls} pointer-events-auto inline-flex items-center gap-1 rounded-full p-1 shadow-lg`}>
              <button type="button" onClick={onReadTeaNotes} className="cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium hover:bg-black/5">
                {locale === 'zh' ? '翻阅茶亭笔记' : 'Read Tea Notes'}
              </button>
              <button type="button" onClick={onStand} className="cursor-pointer rounded-full border border-[var(--border-soft)] px-3 py-1.5 text-xs font-medium hover:bg-black/5">
                {locale === 'zh' ? '起身' : 'Stand Up'}
              </button>
            </div>
          )}
        </div>

        {/* Bottom-Right: Foldable Hand-Drawn Mini-Map (舆图) */}
        <div className="pointer-events-auto">
          <div style={panelStyle} className={`${panelCls} overflow-hidden rounded-2xl shadow-lg`}>
            <button
              type="button"
              onClick={() => setMapOpen((v) => !v)}
              aria-expanded={mapOpen}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-3 py-1.5 text-xs font-medium"
            >
              <span className="inline-flex items-center gap-1.5">
                <MapIcon className="h-3.5 w-3.5 text-[var(--accent-action)]" />
                <span className="font-serif-cn">{locale === 'zh' ? '桃源舆图' : 'Village Map'}</span>
              </span>
              {mapOpen ? <ChevronDown className="h-3.5 w-3.5 opacity-60" /> : <ChevronUp className="h-3.5 w-3.5 opacity-60" />}
            </button>

            {mapOpen && (
              <div className="border-t border-[var(--border-soft)] px-2 pt-1.5 pb-2">
                <div
                  className="relative h-40 w-48 overflow-hidden rounded-xl border border-[var(--border-soft)] bg-[#f3ead8]/90"
                >
                  {/* Decorative branching roads & stream SVG */}
                  <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
                    {/* Winding Stream */}
                    <path
                      d="M 68 6 C 68 33, 68 56, 60 68 C 48 78, 38 76, 30 72 M 48 94 C 48 82, 52 76, 50 72"
                      fill="none"
                      stroke="#7ec2c2"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      opacity="0.7"
                    />
                    {/* Mountain Ridge Line */}
                    <path
                      d="M 6 76 L 43 76 M 57 76 L 94 76"
                      stroke="#7e9985"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    {/* Branching Paths */}
                    <path
                      d="M 50 88 L 50 50 L 46 12 M 50 50 L 18 44 M 50 50 L 68 46 L 78 28 M 68 46 L 80 64 M 68 46 L 88 46 M 50 50 L 32 70"
                      fill="none"
                      stroke="#b89f78"
                      strokeWidth="1.6"
                      strokeDasharray="2.5 2"
                    />
                  </svg>

                  {/* Clickable Zone Teleport Pins */}
                  {ZONE_WAYPOINTS.map((wp) => {
                    const active = wp.id === currentZone;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => onTeleport(wp.id)}
                        style={{ left: `${wp.mapPos.x}%`, top: `${wp.mapPos.y}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer whitespace-nowrap rounded-full px-1.5 py-0.5 text-[9px] font-medium transition hover:scale-110 ${
                          active
                            ? 'bg-[var(--accent-action)] text-white shadow'
                            : 'bg-white/90 text-stone-700 hover:bg-white'
                        }`}
                        title={wp.name[locale]}
                      >
                        {wp.shortTag[locale]}
                      </button>
                    );
                  })}

                  {/* Live Fisherman Position Dot */}
                  <div
                    style={{ left: `${playerMapX}%`, top: `${playerMapY}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <span className="block h-2.5 w-2.5 rounded-full border border-white bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.9)]" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>}
    </div>
  );
};
