import React, { useMemo } from 'react';
import { BookOpen, Flame, Play, Skull, Swords, Trophy } from 'lucide-react';
import { ANIME_INSPIRED_LIST, ARCHETYPE_LIST, ASCENDED_LIST, ELDRITCH_LIST, CREATURE_LIST } from '../game/archetypes';
import { RarityBadge } from './RarityBadge';
import { BOSS_BATTLES, loadBossProgress } from '../game/bossBattles';
import { loadMissionProgress, MISSIONS } from '../game/missions';
import { ArchetypeId, STATUS_EFFECT_LIST } from '../game/types';
import { FighterPortrait } from './FighterPortrait';

interface Props {
  onStart: (preset: 'skirmish' | 'duel' | 'empty' | 'legends_5v5') => void;
  onOpenMissions: () => void;
  onOpenBossBattles: () => void;
  onOpenTeamDeathmatch: () => void;
  onOpenCodex: (archetypeId?: ArchetypeId) => void;
  onOpenCrashLog?: () => void;
}

export const TitleScreen: React.FC<Props> = ({
  onStart,
  onOpenMissions,
  onOpenBossBattles,
  onOpenTeamDeathmatch,
  onOpenCodex,
  onOpenCrashLog,
}) => {
  const progress = useMemo(() => loadMissionProgress(), []);
  const completedMissions = useMemo(
    () => MISSIONS.filter((m) => progress[m.id]?.completed).length,
    [progress]
  );
  const bossProgress = useMemo(() => loadBossProgress(), []);
  const clearedBosses = useMemo(
    () => BOSS_BATTLES.filter((b) => bossProgress[b.id]?.completed).length,
    [bossProgress]
  );

  // Showcase the Ascended and the strongest creatures, all with procedural portraits
  const featuredLegends = useMemo(() => {
    return [...ASCENDED_LIST.slice(0, 6), ...CREATURE_LIST.slice(-6)].slice(0, 12);
  }, []);

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col items-center justify-between px-3 sm:px-8 py-3 sm:py-5 pointer-events-none overflow-y-auto h-dvh"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, rgba(9, 11, 16, 0.56) 0%, rgba(9, 11, 16, 0.85) 70%, rgba(6, 8, 12, 0.95) 100%)',
      }}
    >
      {/* Top Header Strip */}
      <div className="w-full max-w-5xl flex flex-wrap items-center justify-center sm:justify-between gap-1.5 text-[11px] sm:text-xs font-mono-num text-stone-300/90 pointer-events-auto shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-amber-500 rotate-45 inline-block" aria-hidden="true" />
          <span className="tracking-widest uppercase text-stone-200 font-bold">
            Verlet Ragdoll Arena
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-stone-300">
          <span>{ARCHETYPE_LIST.length - CREATURE_LIST.length} Fighters</span>
          <span className="text-stone-600">·</span>
          <span className="text-lime-300 font-bold">{CREATURE_LIST.length} Creatures</span>
          <span className="text-stone-600">·</span>
          <span className="text-cyan-300 font-bold">{ANIME_INSPIRED_LIST.length} Anime-Style Originals</span>
          <span className="text-stone-600">·</span>
          <span className="text-yellow-300 font-bold">{ASCENDED_LIST.length} Ascended</span>
          <span className="text-stone-600">·</span>
          <span className="text-fuchsia-300 font-bold">{ELDRITCH_LIST.length} Eldritch &amp; Horror</span>
          <span className="text-stone-600">·</span>
          <span>{MISSIONS.length} Missions</span>
          <span className="text-stone-600 hidden sm:inline">·</span>
          <span className="hidden sm:inline text-sky-300">{STATUS_EFFECT_LIST.length} Effects</span>
        </div>
      </div>

      {/* Center Command Stage */}
      <div className="flex flex-col items-center text-center max-w-4xl w-full pointer-events-auto my-auto py-2">
        {/* Custom Forged Crest & Wordmark Lockup */}
        <svg
          width="58"
          height="44"
          viewBox="0 0 84 64"
          fill="none"
          aria-hidden="true"
          className="mb-1.5 drop-shadow-[0_4px_18px_rgba(245,158,11,0.35)]"
        >
          <path
            d="M18 52L48 12L53 16L23 56L18 52Z"
            fill="#e2e8f0"
            stroke="#090b10"
            strokeWidth="2.5"
          />
          <path
            d="M66 52L36 12L31 16L61 56L66 52Z"
            fill="#f59e0b"
            stroke="#090b10"
            strokeWidth="2.5"
          />
          <path
            d="M42 8L54 15V28C54 37.5 48.8 44 42 47C35.2 44 30 37.5 30 28V15L42 8Z"
            fill="#141822"
            stroke="#f59e0b"
            strokeWidth="2.5"
          />
          <path d="M42 16V37M35 25H49" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
        </svg>

        <h1
          className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-stone-100 leading-none"
          style={{
            textShadow: '0 6px 28px rgba(0, 0, 0, 0.92), 0 2px 0 #090b10',
          }}
        >
          BRAWL<span className="text-amber-400">FORGE</span>
        </h1>

        <p
          className="mt-2 text-xs sm:text-sm text-stone-200 max-w-xl font-medium"
          style={{ textShadow: '0 2px 8px rgba(0,0,0,0.95)' }}
        >
          Command {ARCHETYPE_LIST.length} original warriors, nightmares and apex beasts, each with a unique combo, signature specials, a super-meter ultimate and a finisher, across {MISSIONS.length} fight missions.
        </p>

        {/* Primary Command Actions */}
        <div className="mt-3.5 sm:mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={() => onStart('skirmish')}
            className="flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 bg-amber-500 hover:bg-amber-400 active:translate-y-0.5 text-stone-950 font-display text-base sm:text-lg font-extrabold tracking-wide rounded border border-amber-300/70 shadow-lg transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Play size={16} className="fill-stone-950" />
            <span>Enter Sandbox</span>
          </button>

          <button
            type="button"
            data-testid="title-tdm-btn"
            onClick={onOpenTeamDeathmatch}
            className="flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 bg-[#111d29] hover:bg-[#192b3d] text-cyan-100 border border-cyan-400/55 font-display text-base sm:text-lg font-bold tracking-wide rounded shadow-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Swords size={15} className="text-cyan-300" />
            <span>Team Deathmatch</span>
            <span className="font-mono-num text-xs text-cyan-300 font-bold ml-0.5">
              3v3
            </span>
          </button>

          <button
            type="button"
            data-testid="title-missions-btn"
            onClick={onOpenMissions}
            className="flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 bg-[#171d2a] hover:bg-[#20283a] text-stone-100 border border-amber-400/45 font-display text-base sm:text-lg font-bold tracking-wide rounded shadow-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trophy size={15} className="text-amber-400" />
            <span>Fight Missions</span>
            <span className="font-mono-num text-xs text-amber-300 font-bold ml-0.5">
              {completedMissions}/{MISSIONS.length}
            </span>
          </button>

          <button
            type="button"
            data-testid="title-bosses-btn"
            onClick={onOpenBossBattles}
            className="flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 bg-[#201216] hover:bg-[#2d171d] text-red-100 border border-red-500/55 font-display text-base sm:text-lg font-bold tracking-wide rounded shadow-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Skull size={15} className="text-red-400" />
            <span>Boss Battles</span>
            <span className="font-mono-num text-xs text-red-300 font-bold ml-0.5">
              {clearedBosses}/{BOSS_BATTLES.length}
            </span>
          </button>

          <button
            type="button"
            data-testid="title-legends-btn"
            onClick={() => onStart('legends_5v5')}
            className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 bg-[#1c1318] hover:bg-[#2a1920] text-red-100 border border-red-500/45 font-semibold text-xs sm:text-sm rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Flame size={14} className="text-red-400" />
            <span>Ascended 5v5</span>
          </button>

          <button
            type="button"
            data-testid="title-codex-btn"
            onClick={() => onOpenCodex('ren_aldarae')}
            className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 bg-[#141822] hover:bg-[#1d2332] text-stone-200 border border-white/15 font-semibold text-xs sm:text-sm rounded transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen size={14} className="text-sky-400" />
            <span>Fighter Codex</span>
          </button>
        </div>

        {/* Featured legends showcase (12 cards in 2 compact rows) */}
        <div className="mt-4 sm:mt-5 w-full max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs mb-1.5 px-0.5">
            <span className="font-display text-xs sm:text-sm font-bold tracking-wider uppercase text-amber-400 flex items-center gap-1.5">
              <Swords size={13} />
              The Ascended &amp; Mythic Creatures
            </span>
            <button
              type="button"
              onClick={() => onOpenCodex('vael_oruun')}
              className="text-stone-300 hover:text-amber-300 text-[11px] font-semibold cursor-pointer"
            >
              Inspect all {ARCHETYPE_LIST.length} fighters &amp; creatures in Codex →
            </button>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
            {featuredLegends.map((fighter) => (
              <button
                key={fighter.id}
                type="button"
                data-testid={`title-avatar-${fighter.id}`}
                onClick={() => onOpenCodex(fighter.id)}
                className="group bg-[#10131c]/95 hover:bg-[#181e2c] border border-white/12 hover:border-amber-400/70 rounded p-1 flex flex-col items-start text-left transition-all cursor-pointer shadow-md"
              >
                <div className="w-full aspect-[5/4] rounded-xs overflow-hidden bg-[#090b10] border border-white/10 relative">
                  <FighterPortrait
                    archetypeId={fighter.id}
                    size={140}
                    className="!w-full !h-full group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <div className="mt-1 w-full min-w-0 px-0.5">
                  <div className="font-display text-xs font-bold text-stone-100 leading-tight truncate group-hover:text-amber-300 transition-colors">
                    {fighter.name}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-stone-400 truncate leading-tight">
                    <RarityBadge def={fighter} />
                    <span className="truncate">{fighter.title}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Flat borderless bottom control hint */}
      <div
        className="text-xs text-stone-300/90 font-medium tracking-wide text-center shrink-0"
        style={{ textShadow: '0 2px 6px rgba(0,0,0,0.95)' }}
      >
        Click Arena to Spawn · Right-Click or Grab to Fling · Space Pause · Enter to Start
        {onOpenCrashLog && (
          <button type="button" onClick={onOpenCrashLog} className="ml-2 underline text-stone-400 hover:text-amber-300 cursor-pointer">
            Crash log
          </button>
        )}
      </div>
    </div>
  );
};
