import React, { useMemo, useState } from 'react';
import {
  Award,
  Clock,
  Coins,
  Flame,
  Home,
  Skull,
  Star,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { ARCHETYPES } from '../game/archetypes';
import {
  BOSS_BATTLES,
  BossDifficulty,
  BossProgressMap,
  loadBossProgress,
} from '../game/bossBattles';
import { FighterPortrait } from './FighterPortrait';

interface Props {
  onClose: () => void;
  onGoHome: () => void;
  onStartBossBattle: (bossBattleId: string) => void;
}

type DiffFilter = 'all' | BossDifficulty;

const DIFF_FILTERS: { id: DiffFilter; label: string }[] = [
  { id: 'all', label: `All (${BOSS_BATTLES.length})` },
  { id: 'Challenger', label: 'Challenger' },
  { id: 'Overlord', label: 'Overlord' },
  { id: 'Cataclysm', label: 'Cataclysm' },
  { id: 'Apocalypse', label: 'Apocalypse' },
];

function diffColor(d: BossDifficulty): string {
  switch (d) {
    case 'Challenger':
      return '#38bdf8';
    case 'Overlord':
      return '#f59e0b';
    case 'Cataclysm':
      return '#fb7185';
    case 'Apocalypse':
      return '#ef4444';
  }
}

export const BossBattlesModal: React.FC<Props> = ({
  onClose,
  onGoHome,
  onStartBossBattle,
}) => {
  const [filter, setFilter] = useState<DiffFilter>('all');
  const [progress] = useState<BossProgressMap>(() => loadBossProgress());

  const clearedCount = useMemo(
    () => BOSS_BATTLES.filter((b) => progress[b.id]?.completed).length,
    [progress]
  );

  const totalStars = useMemo(
    () => BOSS_BATTLES.reduce((sum, b) => sum + (progress[b.id]?.stars ?? 0), 0),
    [progress]
  );

  const filtered = useMemo(() => {
    if (filter === 'all') return BOSS_BATTLES;
    return BOSS_BATTLES.filter((b) => b.difficulty === filter);
  }, [filter]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Boss Battles"
      data-testid="boss-battles-modal"
    >
      <div className="w-full max-w-6xl h-[94dvh] sm:h-[90dvh] max-h-[840px] bg-[#10131b] border border-red-500/30 rounded-md shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-white/10 bg-[#0b0e15] shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-8 h-8 rounded bg-red-500/20 border border-red-500/45 flex items-center justify-center shrink-0">
              <Skull size={17} className="text-red-400" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-extrabold tracking-wide text-stone-100 leading-none truncate">
                BOSS BATTLES · TEAM RAID ARENA
              </h2>
              <p className="text-[11px] sm:text-xs text-stone-400 mt-0.5 truncate hidden sm:block">
                Enter the pit, spawn your own Crimson team within unit &amp; gold limits, and crush empowered Bosses
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-3 text-xs font-mono-num mr-1">
              <span className="flex items-center gap-1.5 text-stone-200 font-bold">
                <Award size={14} className="text-emerald-400" />
                {clearedCount}/{BOSS_BATTLES.length} Slain
              </span>
              <span className="text-stone-600">·</span>
              <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                <Star size={14} className="fill-amber-400 text-amber-400" />
                {totalStars}/{BOSS_BATTLES.length * 3} Stars
              </span>
            </div>

            <button
              type="button"
              onClick={onGoHome}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#171b24] hover:bg-[#232938] text-stone-200 border border-white/15 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Home size={13} />
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Boss Battles"
              className="p-1.5 text-stone-400 hover:text-white bg-white/5 hover:bg-white/10 rounded cursor-pointer shrink-0"
            >
              <X size={16} />
            </button>
          </div>
        </header>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#0d1018] border-b border-white/10 shrink-0">
          <div className="flex items-center gap-1 bg-[#080a0f] p-0.5 rounded border border-white/10 overflow-x-auto max-w-full dock-scroll">
            {DIFF_FILTERS.map((df) => (
              <button
                key={df.id}
                type="button"
                onClick={() => setFilter(df.id)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === df.id
                    ? 'bg-red-500 text-white font-bold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {df.label}
              </button>
            ))}
          </div>

          <span className="text-[11px] sm:text-xs text-stone-400">
            Spawn fighters directly on the arena with the bottom selector up to each raid&apos;s limits
          </span>
        </div>

        {/* Boss Cards Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3 content-start">
          {filtered.map((b) => {
            const entry = progress[b.id];
            const stars = entry?.stars ?? 0;
            const accent = diffColor(b.difficulty);
            const totalBossHp = b.bosses.reduce((sum, u) => {
              const def = ARCHETYPES[u.archetypeId];
              return sum + Math.round(def.maxHp * u.hpMultiplier);
            }, 0);

            return (
              <article
                key={b.id}
                data-testid={`boss-card-${b.id}`}
                className={`bg-[#141822] border rounded-md p-3.5 flex flex-col gap-2.5 transition-colors ${
                  entry?.completed
                    ? 'border-emerald-500/35 hover:border-emerald-400/60'
                    : 'border-red-500/20 hover:border-red-400/60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <FighterPortrait
                      archetypeId={b.featuredBossArchetype}
                      size={52}
                      className="rounded border border-red-500/40 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono-num font-bold flex-wrap">
                        <span className="text-stone-400">
                          BOSS {String(b.number).padStart(2, '0')}
                        </span>
                        <span className="text-stone-600">·</span>
                        <span style={{ color: accent }}>{b.difficulty.toUpperCase()}</span>
                        <span className="text-stone-600">·</span>
                        <span className="text-stone-300">{b.subtitle}</span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-stone-100 leading-tight truncate mt-0.5">
                        {b.title}
                      </h3>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          size={14}
                          className={
                            s <= stars ? 'fill-amber-400 text-amber-400' : 'text-stone-700'
                          }
                        />
                      ))}
                    </div>
                    {entry?.completed && (
                      <span className="flex items-center gap-1 text-[10px] font-mono-num text-emerald-300">
                        <Clock size={10} />
                        {entry.bestTimeSec.toFixed(1)}s
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-stone-300 leading-relaxed">{b.description}</p>

                {/* Boss Enemy Lineup Strip */}
                <div className="flex items-center gap-1.5 overflow-x-auto dock-scroll pb-0.5">
                  {b.bosses.map((spec, idx) => {
                    const def = ARCHETYPES[spec.archetypeId];
                    const hp = Math.round(def.maxHp * spec.hpMultiplier);
                    const dmgPct = Math.round((spec.damageMultiplier - 1) * 100);
                    return (
                      <div
                        key={`${spec.archetypeId}-${idx}`}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded border shrink-0 ${
                          spec.isBoss
                            ? 'bg-[#1c1216] border-amber-400/45'
                            : 'bg-[#0b0e16] border-white/10'
                        }`}
                      >
                        <FighterPortrait
                          archetypeId={def.id}
                          size={24}
                          className="rounded-xs border border-white/15 shrink-0"
                        />
                        <div className="leading-tight">
                          <div className="text-[11px] font-bold text-stone-100 whitespace-nowrap flex items-center gap-1">
                            {spec.isBoss && <Flame size={10} className="text-amber-400" />}
                            <span>{def.name}</span>
                          </div>
                          <div className="text-[10px] font-mono-num text-stone-400 whitespace-nowrap">
                            {hp} HP{dmgPct > 0 ? ` · +${dmgPct}% DMG` : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Footer: Limits + Enter Boss Arena */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 mt-auto">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
                    <span className="flex items-center gap-1 text-red-300 font-bold">
                      <Skull size={12} />
                      {totalBossHp.toLocaleString()} Boss HP
                    </span>
                    <span className="text-stone-600">·</span>
                    <span className="flex items-center gap-1 text-sky-300 font-bold">
                      <Users size={12} />
                      Max {b.maxUnits} Fighters
                    </span>
                    <span className="text-stone-600">·</span>
                    <span className="flex items-center gap-1 text-amber-300 font-bold">
                      <Coins size={12} />
                      {b.budget}g Limit
                    </span>
                  </div>

                  <button
                    type="button"
                    data-testid={`launch-boss-${b.id}`}
                    onClick={() => onStartBossBattle(b.id)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-red-600 hover:bg-red-500 active:translate-y-0.5 text-white font-bold text-xs rounded transition-all cursor-pointer shrink-0 whitespace-nowrap shadow-md"
                  >
                    <Swords size={12} />
                    <span>Enter Boss Arena</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
