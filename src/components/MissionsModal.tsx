import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Clock,
  Coins,
  Home,
  Play,
  Plus,
  Search,
  Shield,
  Sparkles,
  Star,
  Swords,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ANIME_INSPIRED_LIST,
  ARCHETYPES,
  ARCHETYPE_LIST,
  NEW_BLOOD_LIST,
  MONSTER_LIST,
  NIGHTMARE_LIST,
  ELDRITCH_LIST,
  getFighterReferenceLabel,
  matchesFighterSearch,
} from '../game/archetypes';
import {
  getArchetypeCost,
  getSuggestedSquadForMission,
  loadMissionProgress,
  MissionDifficulty,
  MissionProgressMap,
  MISSIONS,
} from '../game/missions';
import { ArchetypeId, FighterCategory, TEAM_META } from '../game/types';
import { FighterPortrait } from './FighterPortrait';

interface Props {
  onClose: () => void;
  onGoHome: () => void;
  onStartMission: (missionId: string, customSquad: ArchetypeId[]) => void;
}

type DiffFilter = 'all' | MissionDifficulty;
type RosterFilter =
  | 'all'
  | 'anime_inspired'
  | 'new_blood'
  | 'eldritch'
  | 'nightmare'
  | 'monsters'
  | FighterCategory;

const DIFF_FILTERS: { id: DiffFilter; label: string }[] = [
  { id: 'all', label: `All (${MISSIONS.length})` },
  { id: 'Initiate', label: 'Initiate' },
  { id: 'Warrior', label: 'Warrior' },
  { id: 'Champion', label: 'Champion' },
  { id: 'Warlord', label: 'Warlord' },
];

const ROSTER_FILTERS: { id: RosterFilter; label: string }[] = [
  { id: 'all', label: `All (${ARCHETYPE_LIST.length})` },
  { id: 'anime_inspired', label: `Anime-Inspired Originals (${ANIME_INSPIRED_LIST.length})` },
  { id: 'new_blood', label: `New Blood (${NEW_BLOOD_LIST.length})` },
  { id: 'eldritch', label: `Eldritch & Horror (${ELDRITCH_LIST.length})` },
  { id: 'nightmare', label: `Nightmare (${NIGHTMARE_LIST.length})` },
  { id: 'monsters', label: `Monsters (${MONSTER_LIST.length})` },
  { id: 'melee', label: 'Melee' },
  { id: 'ranged', label: 'Ranged' },
  { id: 'magic', label: 'Magic' },
  { id: 'heavy', label: 'Heavy' },
];

function diffAccent(diff: MissionDifficulty): string {
  switch (diff) {
    case 'Initiate':
      return '#4ade80';
    case 'Warrior':
      return '#38bdf8';
    case 'Champion':
      return '#f59e0b';
    case 'Warlord':
      return '#ef4444';
  }
}

export const MissionsModal: React.FC<Props> = ({
  onClose,
  onGoHome,
  onStartMission,
}) => {
  const [filter, setFilter] = useState<DiffFilter>('all');
  const [progress] = useState<MissionProgressMap>(() => loadMissionProgress());
  const [selectedMissionId, setSelectedMissionId] = useState<string | null>(null);
  const [draftSquads, setDraftSquads] = useState<Record<string, ArchetypeId[]>>({});
  const [rosterFilter, setRosterFilter] = useState<RosterFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const completedCount = useMemo(
    () => MISSIONS.filter((m) => progress[m.id]?.completed).length,
    [progress]
  );

  const totalStars = useMemo(
    () => MISSIONS.reduce((sum, m) => sum + (progress[m.id]?.stars ?? 0), 0),
    [progress]
  );

  const filteredMissions = useMemo(() => {
    if (filter === 'all') return MISSIONS;
    return MISSIONS.filter((m) => m.difficulty === filter);
  }, [filter]);

  const selectedMission = useMemo(
    () => MISSIONS.find((m) => m.id === selectedMissionId) ?? null,
    [selectedMissionId]
  );

  const currentSquad: ArchetypeId[] = useMemo(() => {
    if (!selectedMission) return [];
    return draftSquads[selectedMission.id] ?? [];
  }, [selectedMission, draftSquads]);

  const spentGold = useMemo(
    () => currentSquad.reduce((sum, id) => sum + getArchetypeCost(id), 0),
    [currentSquad]
  );

  const remainingGold = selectedMission ? Math.max(0, selectedMission.budget - spentGold) : 0;

  const filteredRoster = useMemo(() => {
    let base = ARCHETYPE_LIST;
    if (rosterFilter === 'anime_inspired') base = ANIME_INSPIRED_LIST;
    else if (rosterFilter === 'new_blood') base = NEW_BLOOD_LIST;
    else if (rosterFilter === 'eldritch') base = ELDRITCH_LIST;
    else if (rosterFilter === 'nightmare') base = NIGHTMARE_LIST;
    else if (rosterFilter === 'monsters') base = MONSTER_LIST;
    else if (rosterFilter !== 'all') {
      base = ARCHETYPE_LIST.filter(
        (a) =>
          !a.isMonster &&
          !a.isNightmare &&
          !a.isNewBlood &&
          !a.isEldritch &&
          !a.isAnimeInspired &&
          a.category === rosterFilter
      );
    }
    const q = searchQuery.trim();
    if (q) {
      base = base.filter((a) => matchesFighterSearch(a, q));
    }
    return [...base].sort((a, b) => getArchetypeCost(a.id) - getArchetypeCost(b.id));
  }, [rosterFilter, searchQuery]);

  const addFighterToSquad = (archetypeId: ArchetypeId) => {
    if (!selectedMission) return;
    const cost = getArchetypeCost(archetypeId);
    if (spentGold + cost > selectedMission.budget) return;
    if (currentSquad.length >= 10) return;
    setDraftSquads((prev) => ({
      ...prev,
      [selectedMission.id]: [...(prev[selectedMission.id] ?? []), archetypeId],
    }));
  };

  const removeFighterAt = (index: number) => {
    if (!selectedMission) return;
    setDraftSquads((prev) => {
      const list = [...(prev[selectedMission.id] ?? [])];
      list.splice(index, 1);
      return { ...prev, [selectedMission.id]: list };
    });
  };

  const clearSquad = () => {
    if (!selectedMission) return;
    setDraftSquads((prev) => ({ ...prev, [selectedMission.id]: [] }));
  };

  const applySuggestedSquad = () => {
    if (!selectedMission) return;
    setDraftSquads((prev) => ({
      ...prev,
      [selectedMission.id]: getSuggestedSquadForMission(selectedMission),
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Fight Missions Campaign"
      data-testid="missions-modal"
    >
      <div className="w-full max-w-6xl h-[94dvh] sm:h-[91dvh] max-h-[840px] bg-[#10131b] border border-white/15 rounded-md shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-white/10 bg-[#0b0e15]">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            {selectedMission ? (
              <button
                type="button"
                onClick={() => setSelectedMissionId(null)}
                className="flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 bg-[#171b24] hover:bg-[#212735] text-stone-200 border border-white/15 rounded text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft size={13} />
                <span>All Battles</span>
              </button>
            ) : (
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded bg-amber-500/15 border border-amber-500/35 flex items-center justify-center shrink-0">
                <Swords size={16} className="text-amber-400" />
              </div>
            )}

            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-extrabold tracking-wide text-stone-100 leading-none truncate">
                {selectedMission
                  ? `BATTLE ${String(selectedMission.number).padStart(2, '0')} · ${selectedMission.title.toUpperCase()}`
                  : 'FIGHT MISSIONS & SQUAD DRAFT'}
              </h2>
              <p className="text-[11px] sm:text-xs text-stone-400 mt-0.5 truncate hidden sm:block">
                {selectedMission
                  ? 'Pick your exact fighters within the gold limit to face the enemy lineup'
                  : 'Choose a battle, draft your own squad with a currency budget, and fight'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-3 text-xs font-mono-num mr-1">
              <span className="flex items-center gap-1.5 text-stone-200 font-bold">
                <Award size={14} className="text-emerald-400" />
                {completedCount}/{MISSIONS.length} Cleared
              </span>
              <span className="text-stone-600">·</span>
              <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                <Star size={14} className="fill-amber-400 text-amber-400" />
                {totalStars}/{MISSIONS.length * 3} Stars
              </span>
            </div>

            <button
              type="button"
              onClick={onGoHome}
              data-testid="missions-home-btn"
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#171b24] hover:bg-[#232938] text-stone-200 border border-white/15 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Home size={13} />
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Missions"
              data-testid="close-missions-btn"
              className="p-1.5 text-stone-400 hover:text-white bg-white/5 hover:bg-white/10 rounded cursor-pointer shrink-0"
            >
              <X size={16} />
            </button>
          </div>
        </header>

        {/* VIEW 1: MISSION SELECT LIST */}
        {!selectedMission ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#0d1018] border-b border-white/10">
              <div className="flex items-center gap-1 bg-[#080a0f] p-0.5 rounded border border-white/10 overflow-x-auto max-w-full dock-scroll">
                {DIFF_FILTERS.map((df) => (
                  <button
                    key={df.id}
                    type="button"
                    onClick={() => setFilter(df.id)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      filter === df.id
                        ? 'bg-amber-500 text-stone-950 font-bold'
                        : 'text-stone-400 hover:text-stone-100'
                    }`}
                  >
                    {df.label}
                  </button>
                ))}
              </div>

              <span className="text-[11px] sm:text-xs text-stone-400">
                Select any battle to inspect enemies and draft your custom squad within the Gold cap
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3 content-start">
              {filteredMissions.map((m) => {
                const entry = progress[m.id];
                const stars = entry?.stars ?? 0;
                const featuredDef = ARCHETYPES[m.featuredAvatarArchetype];
                const enemies = m.units.filter((u) => u.team !== 'crimson');
                const accent = diffAccent(m.difficulty);

                return (
                  <article
                    key={m.id}
                    data-testid={`mission-card-${m.id}`}
                    className={`bg-[#141822] border rounded-md p-3.5 flex flex-col gap-2.5 transition-colors ${
                      entry?.completed
                        ? 'border-emerald-500/35 hover:border-emerald-400/60'
                        : 'border-white/10 hover:border-amber-400/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <FighterPortrait
                          archetypeId={featuredDef.id}
                          size={48}
                          className="rounded border border-white/15"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] font-mono-num font-bold">
                            <span className="text-stone-400">
                              BATTLE {String(m.number).padStart(2, '0')}
                            </span>
                            <span className="text-stone-600">·</span>
                            <span style={{ color: accent }}>{m.difficulty.toUpperCase()}</span>
                            <span className="text-stone-600">·</span>
                            <span className="text-stone-300">{m.modeLabel}</span>
                          </div>
                          <h3 className="font-display text-xl font-bold text-stone-100 leading-tight truncate mt-0.5">
                            {m.title}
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
                                s <= stars
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-stone-700'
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

                    <p className="text-xs text-stone-300 leading-relaxed">{m.description}</p>

                    <div className="bg-[#0c0f16] border border-white/8 rounded px-2.5 py-1.5 text-[11px] text-amber-200/95 flex items-center gap-2">
                      <Shield size={12} className="text-amber-400 shrink-0" />
                      <span className="truncate">{m.objective}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5 mt-auto">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num text-stone-400">
                        <span className="flex items-center gap-1 text-stone-200 font-semibold">
                          <Users size={12} className="text-red-400" />
                          vs {enemies.length} Enemies{m.ffa ? ' · FFA' : ''}
                        </span>
                        <span>·</span>
                        <span className="flex items-center gap-1 text-amber-300 font-bold">
                          <Coins size={12} />
                          {m.budget}g Limit
                        </span>
                      </div>

                      <button
                        type="button"
                        data-testid={`launch-mission-${m.id}`}
                        onClick={() => setSelectedMissionId(m.id)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 active:translate-y-0.5 text-stone-950 font-bold text-xs rounded transition-all cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Swords size={12} />
                        <span>Select &amp; Draft</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          /* VIEW 2: BATTLE BRIEF + CURRENCY-LIMITED SQUAD DRAFT */
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto lg:overflow-hidden">
            {/* Top Split Summary: Enemy Lineup + Your Squad & Budget */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-2.5 p-2.5 sm:p-3 bg-[#0d1018] border-b border-white/10 shrink-0">
              {/* Opposing Battle Units */}
              <div className="sm:col-span-5 bg-[#141822] border border-white/10 rounded-md p-2 sm:p-2.5 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-red-400">
                    Enemies ({selectedMission.units.filter((u) => u.team !== 'crimson').length})
                  </span>
                  <span
                    className="text-[11px] font-mono-num font-bold"
                    style={{ color: diffAccent(selectedMission.difficulty) }}
                  >
                    {selectedMission.difficulty}
                  </span>
                </div>

                <div className="flex lg:flex-wrap gap-1.5 overflow-x-auto lg:max-h-24 lg:overflow-y-auto dock-scroll pb-0.5">
                  {selectedMission.units
                    .filter((u) => u.team !== 'crimson')
                    .map((u, idx) => {
                      const enemyDef = ARCHETYPES[u.archetypeId];
                      const effHp = Math.round(enemyDef.maxHp * (u.hpMultiplier ?? 1));
                      return (
                        <div
                          key={`${u.archetypeId}-${idx}`}
                          className="flex items-center gap-1.5 bg-[#0a0d14] border rounded px-2 py-1 shrink-0"
                          style={{ borderColor: `${TEAM_META[u.team].color}55` }}
                        >
                          <FighterPortrait
                            archetypeId={enemyDef.id}
                            size={24}
                            className="rounded border border-white/10"
                          />
                          <div className="min-w-0 leading-tight">
                            <div className="text-[11px] font-bold text-stone-100 whitespace-nowrap">
                              {enemyDef.name}
                            </div>
                            <div className="text-[10px] font-mono-num text-stone-400 whitespace-nowrap">
                              {effHp} HP{u.isBoss ? ' · BOSS' : ''}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Your Drafted Squad + Gold Cap */}
              <div className="sm:col-span-7 bg-[#141822] border border-amber-500/30 rounded-md p-2 sm:p-2.5 flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      Your Crimson Squad ({currentSquad.length}/10)
                    </span>
                    <div className="flex items-center gap-1.5 font-mono-num text-xs font-bold text-stone-100">
                      <Coins size={14} className="text-amber-400" />
                      <span className="text-amber-300">{remainingGold}g</span>
                      <span className="text-stone-500">left</span>
                      <span className="text-stone-600">·</span>
                      <span className="text-stone-300">
                        {spentGold}g / {selectedMission.budget}g
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={applySuggestedSquad}
                      className="flex items-center gap-1 px-2 py-1 bg-[#1b202c] hover:bg-[#252c3c] text-sky-300 border border-sky-500/30 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles size={11} />
                      <span>Suggested</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearSquad}
                      disabled={currentSquad.length === 0}
                      className="flex items-center gap-1 px-2 py-1 bg-[#1b202c] hover:bg-red-500/20 disabled:opacity-40 text-stone-300 border border-white/10 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 size={11} />
                      <span>Clear</span>
                    </button>
                    <button
                      type="button"
                      data-testid={`start-drafted-mission-${selectedMission.id}`}
                      disabled={currentSquad.length === 0}
                      onClick={() => onStartMission(selectedMission.id, currentSquad)}
                      className="flex items-center gap-1.5 px-3.5 py-1 bg-amber-500 hover:bg-amber-400 disabled:bg-stone-700 disabled:text-stone-400 text-stone-950 font-bold text-xs rounded transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play size={12} className="fill-current" />
                      <span>Start Battle</span>
                    </button>
                  </div>
                </div>

                {/* Budget Progress Bar */}
                <div className="h-1.5 w-full bg-[#090b10] rounded-xs overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-amber-400 transition-all duration-150"
                    style={{
                      width: `${Math.min(100, (spentGold / Math.max(1, selectedMission.budget)) * 100)}%`,
                    }}
                  />
                </div>

                {/* Drafted Squad Tray */}
                {currentSquad.length === 0 ? (
                  <div className="py-1.5 px-2.5 border border-dashed border-white/15 rounded bg-[#0a0d14]/70 text-[11px] text-stone-400">
                    Squad empty — tap fighters below to recruit within {selectedMission.budget}g.
                  </div>
                ) : (
                  <div className="flex lg:flex-wrap gap-1.5 overflow-x-auto lg:max-h-20 lg:overflow-y-auto dock-scroll pb-0.5">
                    {currentSquad.map((id, idx) => {
                      const def = ARCHETYPES[id];
                      const cost = getArchetypeCost(id);
                      return (
                        <button
                          key={`${id}-${idx}`}
                          type="button"
                          onClick={() => removeFighterAt(idx)}
                          title={`Click to remove ${def.name} (+${cost}g)`}
                          className="group flex items-center gap-1.5 bg-[#0b0e16] hover:bg-red-950/50 border border-amber-500/40 hover:border-red-400/70 rounded px-2 py-1 cursor-pointer transition-colors shrink-0"
                        >
                          <FighterPortrait
                            archetypeId={id}
                            size={24}
                            className="rounded border border-white/10"
                          />
                          <span className="text-[11px] font-bold text-stone-100 whitespace-nowrap">
                            {def.name}
                          </span>
                          <span className="text-[10px] font-mono-num text-amber-300">
                            {cost}g
                          </span>
                          <X
                            size={11}
                            className="text-stone-500 group-hover:text-red-300 shrink-0"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Roster Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#0b0e15] border-b border-white/10 shrink-0">
              <div className="flex items-center gap-1 overflow-x-auto max-w-full dock-scroll pb-0.5">
                {ROSTER_FILTERS.map((rf) => (
                  <button
                    key={rf.id}
                    type="button"
                    onClick={() => setRosterFilter(rf.id)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      rosterFilter === rf.id
                        ? 'bg-amber-500 text-stone-950 font-bold'
                        : 'bg-[#141822] text-stone-300 hover:text-white border border-white/10'
                    }`}
                  >
                    {rf.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-auto">
                <Search
                  size={13}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search fighter or reference..."
                  className="pl-7 pr-2.5 py-1 bg-[#141822] border border-white/15 rounded text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400/60 w-full sm:w-48"
                />
              </div>
            </div>

            {/* Recruitable Roster Grid */}
            <div className="lg:flex-1 lg:overflow-y-auto min-h-[260px] p-3 sm:p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 content-start">
              {filteredRoster.map((def) => {
                const cost = getArchetypeCost(def.id);
                const affordable = spentGold + cost <= selectedMission.budget && currentSquad.length < 10;
                const countInSquad = currentSquad.filter((id) => id === def.id).length;

                return (
                  <button
                    key={def.id}
                    type="button"
                    disabled={!affordable}
                    onClick={() => addFighterToSquad(def.id)}
                    data-testid={`draft-unit-${def.id}`}
                    className={`flex items-center justify-between gap-2.5 p-2 rounded-md border text-left transition-all ${
                      affordable
                        ? 'bg-[#141822] hover:bg-[#1a2030] border-white/12 hover:border-amber-400/60 cursor-pointer'
                        : 'bg-[#0e1118] border-white/5 opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FighterPortrait
                        archetypeId={def.id}
                        size={38}
                        className="rounded border border-white/15"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-stone-100 truncate">
                            {def.name}
                          </span>
                          {countInSquad > 0 && (
                            <span className="text-[10px] font-mono-num font-bold text-emerald-300">
                              ×{countInSquad}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-stone-400 truncate">
                          {def.role}
                        </div>
                        <div className="text-[10px] font-mono-num text-stone-300 mt-0.5">
                          {def.maxHp} HP · {def.basicCombo.length} Hit · {def.specials.length} Arts
                        </div>
                        <div
                          className={`text-[9px] truncate ${
                            def.inspiredBy ? 'text-amber-300/90' : 'text-stone-500'
                          }`}
                        >
                          {getFighterReferenceLabel(def)}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`text-xs font-mono-num font-extrabold ${
                          affordable ? 'text-amber-300' : 'text-red-400'
                        }`}
                      >
                        {cost}g
                      </span>
                      <span
                        className={`flex items-center gap-0.5 text-[10px] font-bold ${
                          affordable ? 'text-emerald-300' : 'text-stone-500'
                        }`}
                      >
                        <Plus size={10} />
                        Add
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
