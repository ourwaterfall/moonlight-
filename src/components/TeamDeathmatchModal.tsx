import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Home, Play, Search, Shuffle, Swords, Trash2, X } from 'lucide-react';
import {
  ANIME_INSPIRED_LIST,
  ARCHETYPES,
  ARCHETYPE_LIST,
  ELDRITCH_LIST,
  MONSTER_LIST,
  NEW_BLOOD_LIST,
  NIGHTMARE_LIST,
  getFighterReferenceLabel,
  matchesFighterSearch,
} from '../game/archetypes';
import { getFighterAiProfile } from '../game/aiProfiles';
import { MAX_TDM_TEAM_SIZE } from '../game/teamDeathmatch';
import { ArchetypeId, FighterCategory, TEAM_META } from '../game/types';
import { FighterPortrait } from './FighterPortrait';

interface Props {
  initialPlayerRoster?: ArchetypeId[];
  initialEnemyRoster?: ArchetypeId[];
  onClose: () => void;
  onGoHome: () => void;
  onStartTeamDeathmatch: (playerRoster: ArchetypeId[], enemyRoster: ArchetypeId[]) => void;
}

type RosterFilter =
  | 'all'
  | 'anime_inspired'
  | 'new_blood'
  | 'eldritch'
  | 'nightmare'
  | 'monsters'
  | FighterCategory;

const ROSTER_FILTERS: { id: RosterFilter; label: string }[] = [
  { id: 'all', label: `All (${ARCHETYPE_LIST.length})` },
  { id: 'anime_inspired', label: `Anime-Inspired (${ANIME_INSPIRED_LIST.length})` },
  { id: 'new_blood', label: `New Blood (${NEW_BLOOD_LIST.length})` },
  { id: 'eldritch', label: `Eldritch (${ELDRITCH_LIST.length})` },
  { id: 'nightmare', label: `Nightmare (${NIGHTMARE_LIST.length})` },
  { id: 'monsters', label: `Monsters (${MONSTER_LIST.length})` },
  { id: 'melee', label: 'Melee' },
  { id: 'ranged', label: 'Ranged' },
  { id: 'magic', label: 'Magic' },
  { id: 'heavy', label: 'Heavy' },
];

function pickRandomTeam(count = MAX_TDM_TEAM_SIZE, exclude: ArchetypeId[] = []): ArchetypeId[] {
  const pool = ARCHETYPE_LIST.filter((a) => !exclude.includes(a.id));
  const source = pool.length >= count ? pool : ARCHETYPE_LIST;
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count).map((a) => a.id);
}

export const TeamDeathmatchModal: React.FC<Props> = ({
  initialPlayerRoster,
  initialEnemyRoster,
  onClose,
  onGoHome,
  onStartTeamDeathmatch,
}) => {
  const [playerTeam, setPlayerTeam] = useState<ArchetypeId[]>(() =>
    initialPlayerRoster && initialPlayerRoster.length > 0
      ? initialPlayerRoster.slice(0, MAX_TDM_TEAM_SIZE)
      : ['aurel_vane', 'ronin', 'paladin']
  );
  const [enemyTeam, setEnemyTeam] = useState<ArchetypeId[]>(() =>
    initialEnemyRoster && initialEnemyRoster.length > 0
      ? initialEnemyRoster.slice(0, MAX_TDM_TEAM_SIZE)
      : ['veyran_korr', 'umbra', 'titan']
  );
  const [activeDraftSide, setActiveDraftSide] = useState<'crimson' | 'azure'>('crimson');
  const [rosterFilter, setRosterFilter] = useState<RosterFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRoster = useMemo(() => {
    let base = ARCHETYPE_LIST;
    if (rosterFilter === 'anime_inspired') base = ANIME_INSPIRED_LIST;
    else if (rosterFilter === 'new_blood') base = NEW_BLOOD_LIST;
    else if (rosterFilter === 'eldritch') base = ELDRITCH_LIST;
    else if (rosterFilter === 'nightmare') base = NIGHTMARE_LIST;
    else if (rosterFilter === 'monsters') {
      base = ARCHETYPE_LIST.filter((a) => a.isMonster && !a.isNightmare && !a.isEldritch);
    } else if (rosterFilter !== 'all') {
      base = ARCHETYPE_LIST.filter(
        (a) => !a.isMonster && !a.isNightmare && !a.isNewBlood && !a.isEldritch && !a.isAnimeInspired && a.category === rosterFilter
      );
    }
    const q = searchQuery.trim();
    if (!q) return base;
    return base.filter((a) => matchesFighterSearch(a, q));
  }, [rosterFilter, searchQuery]);

  const handleAddFighter = (id: ArchetypeId) => {
    if (activeDraftSide === 'crimson') {
      if (playerTeam.length >= MAX_TDM_TEAM_SIZE) {
        setPlayerTeam((prev) => [...prev.slice(0, MAX_TDM_TEAM_SIZE - 1), id]);
      } else {
        setPlayerTeam((prev) => [...prev, id]);
      }
    } else {
      if (enemyTeam.length >= MAX_TDM_TEAM_SIZE) {
        setEnemyTeam((prev) => [...prev.slice(0, MAX_TDM_TEAM_SIZE - 1), id]);
      } else {
        setEnemyTeam((prev) => [...prev, id]);
      }
    }
  };

  const handleRemoveSlot = (side: 'crimson' | 'azure', index: number) => {
    if (side === 'crimson') {
      setPlayerTeam((prev) => prev.filter((_, i) => i !== index));
    } else {
      setEnemyTeam((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleMoveSlot = (side: 'crimson' | 'azure', index: number, dir: -1 | 1) => {
    const swap = (arr: ArchetypeId[]) => {
      const target = index + dir;
      if (target < 0 || target >= arr.length) return arr;
      const copy = [...arr];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    };
    if (side === 'crimson') setPlayerTeam(swap);
    else setEnemyTeam(swap);
  };

  const canStart = playerTeam.length > 0 && enemyTeam.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Team Deathmatch Squad Draft"
      data-testid="tdm-modal"
      className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-2.5 sm:p-5"
    >
      <div className="w-full max-w-6xl h-[93dvh] sm:h-[88dvh] max-h-[820px] bg-[#10131b] border border-white/15 rounded-md shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-[#0c0f16] shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-wide text-stone-100 leading-none">
              TEAM DEATHMATCH · 1-AT-A-TIME RELAY
            </h2>
            <p className="text-xs text-stone-400 mt-1">
              Pick up to 3 fighters for Your Team and up to 3 fighters for Opponents. Only 1 fighter per side battles at a time — when KO&apos;d, the next contender enters.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onGoHome}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/8 hover:bg-white/15 text-stone-200 rounded text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Home size={13} />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Team Deathmatch"
              className="p-1.5 bg-white/8 hover:bg-white/15 text-stone-300 hover:text-white rounded cursor-pointer shrink-0"
            >
              <X size={16} />
            </button>
          </div>
        </header>

        {/* Main 2-Column Draft Studio */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Left Column: Team Lineups (Your Team vs Opponents) */}
          <div className="lg:w-[410px] shrink-0 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#0d1018] p-3.5 sm:p-4 flex flex-col gap-3.5 overflow-y-auto">
            {/* Active Draft Target Switch */}
            <div className="flex items-center gap-1.5 p-1 bg-[#090b10] border border-white/10 rounded">
              <button
                type="button"
                data-testid="tdm-target-crimson"
                onClick={() => setActiveDraftSide('crimson')}
                className={`flex-1 py-1.5 px-2.5 rounded-xs text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeDraftSide === 'crimson'
                    ? 'bg-red-600 text-white'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                Draft: Your Team ({playerTeam.length}/3)
              </button>
              <button
                type="button"
                data-testid="tdm-target-azure"
                onClick={() => setActiveDraftSide('azure')}
                className={`flex-1 py-1.5 px-2.5 rounded-xs text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeDraftSide === 'azure'
                    ? 'bg-sky-600 text-white'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                Draft: Opponents ({enemyTeam.length}/3)
              </button>
            </div>

            {/* Your Team Slots */}
            <section
              onClick={() => setActiveDraftSide('crimson')}
              className={`p-3 rounded border transition-colors cursor-pointer ${
                activeDraftSide === 'crimson'
                  ? 'bg-[#171216] border-red-500/60'
                  : 'bg-[#12151f] border-white/10 hover:border-red-500/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: TEAM_META.crimson.color }} />
                  <h3 className="font-display text-sm font-bold uppercase tracking-wide text-red-200">
                    Your Team ({playerTeam.length}/{MAX_TDM_TEAM_SIZE})
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPlayerTeam(pickRandomTeam(MAX_TDM_TEAM_SIZE));
                    }}
                    className="flex items-center gap-1 px-2 py-0.5 bg-white/8 hover:bg-white/15 text-stone-200 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Shuffle size={11} />
                    <span>Random</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPlayerTeam([]);
                    }}
                    className="p-1 bg-white/6 hover:bg-red-500/25 text-stone-400 hover:text-red-200 rounded cursor-pointer"
                    aria-label="Clear Your Team"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                {[0, 1, 2].map((slotIdx) => {
                  const id = playerTeam[slotIdx];
                  const def = id ? ARCHETYPES[id] : null;
                  const roleLabel = slotIdx === 0 ? '1st · Lead' : slotIdx === 1 ? '2nd · Reserve' : '3rd · Anchor';
                  return (
                    <div
                      key={`player-slot-${slotIdx}`}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#0c0e14] border border-white/10 min-h-[46px]"
                    >
                      {def ? (
                        <>
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono-num text-[10px] text-red-300 font-bold w-4 shrink-0">
                              #{slotIdx + 1}
                            </span>
                            <FighterPortrait archetypeId={def.id} size={28} className="rounded-xs border border-red-400/40 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-stone-100 truncate">{def.name}</div>
                              <div className="text-[10px] font-mono-num text-stone-400 truncate">
                                {roleLabel} · {def.maxHp} HP · {def.basicDamage} ATK
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              disabled={slotIdx === 0}
                              onClick={() => handleMoveSlot('crimson', slotIdx, -1)}
                              className="p-1 text-stone-400 hover:text-white disabled:opacity-25 cursor-pointer"
                              aria-label="Move fighter earlier"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={slotIdx >= playerTeam.length - 1}
                              onClick={() => handleMoveSlot('crimson', slotIdx, 1)}
                              className="p-1 text-stone-400 hover:text-white disabled:opacity-25 cursor-pointer"
                              aria-label="Move fighter later"
                            >
                              <ArrowDown size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveSlot('crimson', slotIdx)}
                              className="p-1 text-stone-400 hover:text-red-400 cursor-pointer"
                              aria-label={`Remove ${def.name}`}
                            >
                              <X size={13} />
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center justify-between w-full text-[11px] text-stone-500">
                          <span>#{slotIdx + 1} · {roleLabel}</span>
                          <span>Click a fighter →</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Opponent Team Slots */}
            <section
              onClick={() => setActiveDraftSide('azure')}
              className={`p-3 rounded border transition-colors cursor-pointer ${
                activeDraftSide === 'azure'
                  ? 'bg-[#101620] border-sky-500/60'
                  : 'bg-[#12151f] border-white/10 hover:border-sky-500/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: TEAM_META.azure.color }} />
                  <h3 className="font-display text-sm font-bold uppercase tracking-wide text-sky-200">
                    Opponent Team ({enemyTeam.length}/{MAX_TDM_TEAM_SIZE})
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="tdm-random-enemy"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEnemyTeam(pickRandomTeam(MAX_TDM_TEAM_SIZE, playerTeam));
                    }}
                    className="flex items-center gap-1 px-2 py-0.5 bg-white/8 hover:bg-white/15 text-stone-200 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Shuffle size={11} />
                    <span>Random</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEnemyTeam([]);
                    }}
                    className="p-1 bg-white/6 hover:bg-red-500/25 text-stone-400 hover:text-red-200 rounded cursor-pointer"
                    aria-label="Clear Opponent Team"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                {[0, 1, 2].map((slotIdx) => {
                  const id = enemyTeam[slotIdx];
                  const def = id ? ARCHETYPES[id] : null;
                  const roleLabel = slotIdx === 0 ? '1st · Lead' : slotIdx === 1 ? '2nd · Reserve' : '3rd · Anchor';
                  return (
                    <div
                      key={`enemy-slot-${slotIdx}`}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#0c0e14] border border-white/10 min-h-[46px]"
                    >
                      {def ? (
                        <>
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono-num text-[10px] text-sky-300 font-bold w-4 shrink-0">
                              #{slotIdx + 1}
                            </span>
                            <FighterPortrait archetypeId={def.id} size={28} className="rounded-xs border border-sky-400/40 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-stone-100 truncate">{def.name}</div>
                              <div className="text-[10px] font-mono-num text-stone-400 truncate">
                                {roleLabel} · {def.maxHp} HP · {def.basicDamage} ATK
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              disabled={slotIdx === 0}
                              onClick={() => handleMoveSlot('azure', slotIdx, -1)}
                              className="p-1 text-stone-400 hover:text-white disabled:opacity-25 cursor-pointer"
                              aria-label="Move opponent earlier"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={slotIdx >= enemyTeam.length - 1}
                              onClick={() => handleMoveSlot('azure', slotIdx, 1)}
                              className="p-1 text-stone-400 hover:text-white disabled:opacity-25 cursor-pointer"
                              aria-label="Move opponent later"
                            >
                              <ArrowDown size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveSlot('azure', slotIdx)}
                              className="p-1 text-stone-400 hover:text-red-400 cursor-pointer"
                              aria-label={`Remove opponent ${def.name}`}
                            >
                              <X size={13} />
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center justify-between w-full text-[11px] text-stone-500">
                          <span>#{slotIdx + 1} · {roleLabel}</span>
                          <span>Click a fighter →</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Launch Actions */}
            <div className="mt-auto pt-1 flex flex-col gap-2">
              <button
                type="button"
                data-testid="tdm-start-btn"
                disabled={!canStart}
                onClick={() => onStartTeamDeathmatch(playerTeam, enemyTeam)}
                className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-stone-950 font-display text-base font-extrabold tracking-wide rounded flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Play size={16} className="fill-stone-950" />
                <span>
                  Start {playerTeam.length}v{enemyTeam.length} Team Deathmatch
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = pickRandomTeam(MAX_TDM_TEAM_SIZE);
                  setPlayerTeam(p);
                  setEnemyTeam(pickRandomTeam(MAX_TDM_TEAM_SIZE, p));
                }}
                className="w-full py-1.5 px-3 bg-[#171b24] hover:bg-[#1f2533] text-stone-200 border border-white/10 text-xs font-semibold rounded flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Swords size={13} />
                <span>Shuffle Both 3v3 Lineups</span>
              </button>
            </div>
          </div>

          {/* Right Column: Full Roster Picker */}
          <div className="flex-1 min-h-0 flex flex-col p-3.5 sm:p-4 gap-2.5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="text-xs font-semibold text-stone-300">
                Adding to:{' '}
                <span className={activeDraftSide === 'crimson' ? 'text-red-400 font-bold' : 'text-sky-400 font-bold'}>
                  {activeDraftSide === 'crimson' ? 'Your Team (Crimson)' : 'Opponent Team (Azure)'}
                </span>
              </div>
              <div className="relative w-full sm:w-64">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search fighters or references..."
                  className="w-full pl-8 pr-2.5 py-1.5 bg-[#090b10] border border-white/15 rounded text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="flex items-center gap-1 bg-[#090b10] p-1 rounded border border-white/10 overflow-x-auto dock-scroll shrink-0">
              {ROSTER_FILTERS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRosterFilter(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    rosterFilter === tab.id ? 'bg-amber-500 text-stone-950 font-bold' : 'text-stone-400 hover:text-stone-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2 content-start">
              {filteredRoster.map((arch) => {
                const ai = getFighterAiProfile(arch.id);
                const playerCount = playerTeam.filter((id) => id === arch.id).length;
                const enemyCount = enemyTeam.filter((id) => id === arch.id).length;
                return (
                  <button
                    key={arch.id}
                    type="button"
                    data-testid={`tdm-pick-${arch.id}`}
                    onClick={() => handleAddFighter(arch.id)}
                    className="flex items-start gap-2.5 p-2 rounded bg-[#141822] hover:bg-[#1c2231] border border-white/10 hover:border-amber-400/60 text-left transition-colors cursor-pointer"
                  >
                    <FighterPortrait archetypeId={arch.id} size={38} className="rounded-xs border border-white/15 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-stone-100 leading-tight line-clamp-2 break-words">{arch.shortName ?? arch.name}</span>
                        {(playerCount > 0 || enemyCount > 0) && (
                          <span className="text-[10px] font-mono-num font-bold text-amber-300 shrink-0">
                            {playerCount > 0 ? `P×${playerCount}` : ''}{playerCount > 0 && enemyCount > 0 ? ' ' : ''}{enemyCount > 0 ? `E×${enemyCount}` : ''}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono-num text-stone-400 truncate mt-0.5">
                        {arch.maxHp}HP · {arch.basicDamage}ATK · IQ {Math.round(ai.intelligence * 100)}
                      </div>
                      <div className={`text-[9px] truncate mt-0.5 ${arch.inspiredBy ? 'text-amber-300/85' : 'text-stone-500'}`}>
                        {getFighterReferenceLabel(arch)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
