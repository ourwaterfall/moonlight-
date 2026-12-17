import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Coins,
  Droplet,
  Eye,
  EyeOff,
  Hand,
  Home,
  Maximize2,
  MessageSquare,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getUnitCost } from '../game/bossBattles';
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
  ArchetypeId,
  FighterActionState,
  FighterCategory,
  HudSnapshot,
  STATUS_META,
  TEAM_META,
  TeamId,
  ToolMode,
} from '../game/types';
import { FighterPortrait } from './FighterPortrait';

export type PresetId =
  | 'duel'
  | 'clash'
  | 'legends_5v5'
  | 'shadow_court'
  | 'nightmare_legion'
  | 'chaos'
  | 'ffa_brawl'
  | 'titan_raid'
  | 'champion_uprising'
  | 'monster_horde'
  | 'boss_monsters';

interface Props {
  hud: HudSnapshot;
  selectedTeam: TeamId;
  selectedArchetype: ArchetypeId;
  toolMode: ToolMode;
  muted: boolean;
  onSelectTeam: (t: TeamId) => void;
  onSelectArchetype: (a: ArchetypeId) => void;
  onSelectTool: (m: ToolMode) => void;
  onToggleSimPause: () => void;
  onChangeTimeScale: (scale: number) => void;
  onLoadPreset: (preset: PresetId) => void;
  onToggleMatchMode: () => void;
  onToggleFfaMode: () => void;
  onToggleGore: () => void;
  onToggleSpeech: () => void;
  onToggleArenaTheme: () => void;
  onClearArena: () => void;
  onToggleMute: () => void;
  onOpenPauseMenu: () => void;
  onOpenCodex: (archetypeId?: ArchetypeId) => void;
  onOpenMissions: () => void;
  onAbandonMission: () => void;
  onOpenBossBattles: () => void;
  onAbandonBossBattle: () => void;
  onOpenTeamDeathmatch: () => void;
  onAbandonTeamDeathmatch: () => void;
  onBeginBossFight: () => void;
  onRefundBossUnit: () => void;
  onClearBossTeam: () => void;
  onGoHome: () => void;
  onTriggerSpecial: (fighterId: number, idx: number) => void;
  onTriggerEvolution: (fighterId: number) => void;
  onCloseInspector: () => void;
  rosterOpen: boolean;
  onSetRosterOpen: (open: boolean) => void;
}

const TEAM_IDS: TeamId[] = ['crimson', 'azure', 'emerald', 'amber'];
const SPEED_OPTIONS = [0.25, 0.5, 1, 2];

type CategoryFilter =
  | 'all'
  | 'anime_inspired'
  | 'new_blood'
  | 'eldritch'
  | 'nightmare'
  | 'monsters'
  | FighterCategory;

const CATEGORY_TABS: { id: CategoryFilter; label: string; groupTitle: string }[] = [
  { id: 'all', label: 'All', groupTitle: 'All Entities' },
  { id: 'anime_inspired', label: 'Anime-Inspired Originals', groupTitle: 'Anime-Inspired Originals' },
  { id: 'new_blood', label: 'New Blood', groupTitle: 'New Blood Legends' },
  { id: 'eldritch', label: 'Eldritch', groupTitle: 'Eldritch & Horror' },
  { id: 'nightmare', label: 'Nightmare', groupTitle: 'Nightmare Horror Entities' },
  { id: 'monsters', label: 'Monsters', groupTitle: 'Apex Monsters & Beasts' },
  { id: 'melee', label: 'Melee', groupTitle: 'Melee Duelists' },
  { id: 'ranged', label: 'Ranged', groupTitle: 'Ranged & Tinkers' },
  { id: 'magic', label: 'Magic', groupTitle: 'Mages & Mystics' },
  { id: 'heavy', label: 'Heavy', groupTitle: 'Heavy Juggernauts' },
];

function formatInjuryLabel(hp: number, maxHp: number): string | null {
  const ratio = hp / Math.max(1, maxHp);
  if (ratio <= 0) return null;
  if (ratio <= 0.25) return 'Critical';
  if (ratio <= 0.5) return 'Bloodied';
  if (ratio <= 0.76) return 'Wounded';
  return null;
}

function formatActionLabel(action: FighterActionState): string {
  switch (action) {
    case 'advance':
      return 'Advancing';
    case 'retreat':
      return 'Retreating';
    case 'evade':
      return 'Evading';
    case 'beg':
      return 'Begging Mercy';
    case 'getup':
      return 'Getting Up';
    case 'block':
      return 'Blocking';
    case 'parry_flash':
      return 'Parrying';
    case 'basic_windup':
    case 'basic_active':
      return 'Combo Strike';
    case 'special_windup':
    case 'special_active':
      return 'Special Art';
    case 'grab_hold':
      return 'Grappling';
    case 'grab_throw':
      return 'Throwing';
    case 'air_slam':
      return 'Air Slam';
    case 'taunt':
      return 'Taunting';
    case 'charge':
      return 'Charging Aura';
    case 'ragdoll':
      return 'Ragdoll';
    case 'dead':
      return 'Defeated';
    default:
      return 'Ready';
  }
}

function getCategoryCounts(): Record<CategoryFilter, number> {
  const counts: Record<CategoryFilter, number> = {
    all: ARCHETYPE_LIST.length,
    anime_inspired: ANIME_INSPIRED_LIST.length,
    new_blood: NEW_BLOOD_LIST.length,
    eldritch: ELDRITCH_LIST.length,
    nightmare: NIGHTMARE_LIST.length,
    monsters: MONSTER_LIST.length,
    basic: 0,
    melee: 0,
    ranged: 0,
    magic: 0,
    heavy: 0,
  };
  for (const a of ARCHETYPE_LIST) {
    if (!a.isMonster && !a.isNightmare && !a.isNewBlood && !a.isEldritch && !a.isAnimeInspired) {
      counts[a.category] += 1;
    }
  }
  return counts;
}

function filterArchetypes(categoryFilter: CategoryFilter, queryText: string) {
  let base = ARCHETYPE_LIST;
  if (categoryFilter === 'anime_inspired') base = ANIME_INSPIRED_LIST;
  else if (categoryFilter === 'new_blood') base = NEW_BLOOD_LIST;
  else if (categoryFilter === 'eldritch') base = ELDRITCH_LIST;
  else if (categoryFilter === 'nightmare') base = NIGHTMARE_LIST;
  else if (categoryFilter === 'monsters') base = MONSTER_LIST;
  else if (categoryFilter !== 'all') {
    base = ARCHETYPE_LIST.filter(
      (a) =>
        !a.isMonster &&
        !a.isNightmare &&
        !a.isNewBlood &&
        !a.isEldritch &&
        !a.isAnimeInspired &&
        a.category === categoryFilter
    );
  }
  const q = queryText.trim();
  if (!q) return base;
  return base.filter((a) => matchesFighterSearch(a, q));
}

export const HudOverlay: React.FC<Props> = ({
  hud,
  selectedTeam,
  selectedArchetype,
  toolMode,
  muted,
  onSelectTeam,
  onSelectArchetype,
  onSelectTool,
  onToggleSimPause,
  onChangeTimeScale,
  onLoadPreset,
  onToggleMatchMode,
  onToggleFfaMode,
  onToggleGore,
  onToggleSpeech,
  onToggleArenaTheme,
  onClearArena,
  onToggleMute,
  onOpenPauseMenu,
  onOpenCodex,
  onOpenMissions,
  onAbandonMission,
  onOpenBossBattles,
  onAbandonBossBattle,
  onOpenTeamDeathmatch,
  onAbandonTeamDeathmatch,
  onBeginBossFight,
  onRefundBossUnit,
  onClearBossTeam,
  onGoHome,
  onTriggerSpecial,
  onTriggerEvolution,
  onCloseInspector,
  rosterOpen,
  onSetRosterOpen,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [rosterSearch, setRosterSearch] = useState('');
  const [hudHidden, setHudHidden] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const cycleTimeScale = () => {
    const idx = SPEED_OPTIONS.indexOf(hud.timeScale);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    onChangeTimeScale(next);
  };

  React.useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  const activeTeams = hud.teams.filter((t) => t.aliveCount > 0 || t.kills > 0);
  const inspected = hud.inspected;
  const inspectedDef = inspected ? ARCHETYPES[inspected.archetypeId] : null;
  const injuryStatus = inspected ? formatInjuryLabel(inspected.hp, inspected.maxHp) : null;
  const reinforceDef = hud.missionReinforcementArchetype
    ? ARCHETYPES[hud.missionReinforcementArchetype]
    : null;

  const categoryCounts = useMemo(() => getCategoryCounts(), []);

  const filteredArchetypes = useMemo(
    () => filterArchetypes(categoryFilter, rosterSearch),
    [categoryFilter, rosterSearch]
  );

  if (hudHidden) {
    return (
      <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleSimPause}
          data-testid="sim-pause-btn"
          aria-label={hud.simPaused ? 'Resume Simulation' : 'Pause Simulation'}
          className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold border border-white/15 shadow-md cursor-pointer ${
            hud.simPaused
              ? 'bg-amber-500 text-stone-950'
              : 'bg-[#10131b]/85 text-stone-100 hover:bg-[#181d29]'
          }`}
        >
          {hud.simPaused ? <Play size={12} /> : <Pause size={12} />}
        </button>
        <button
          type="button"
          onClick={() => setHudHidden(false)}
          aria-label="Show HUD"
          title="Show HUD"
          className="flex items-center gap-1 px-2.5 py-1 bg-[#10131b]/85 hover:bg-[#181d29] text-amber-300 border border-amber-400/35 rounded text-xs font-semibold shadow-md cursor-pointer"
        >
          <Eye size={13} />
          <span>HUD</span>
        </button>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-1.5 sm:p-2 gap-1 sm:gap-1.5">
      {/* TOP PERIMETER BAR + OPTIONAL MISSION BANNER */}
      <div className="flex flex-col gap-1 min-w-0 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-1 sm:gap-1.5 min-w-0">
          {/* Left Cluster: Live Team Counters (Compact on phones/landscape) */}
          <div className="pointer-events-auto flex items-center gap-1.5 px-2 py-1 bg-[#10131b]/92 border border-white/10 rounded-md shadow-md max-w-full min-w-0">
            <div className="flex items-center gap-1 shrink-0">
              <Swords size={12} className="text-amber-400 lg:hidden" aria-hidden="true" />
              <span className="hidden lg:inline font-display text-xs xl:text-sm font-bold tracking-wide text-stone-200 whitespace-nowrap">
                FIGHTERS
              </span>
              <span
                className="font-mono-num text-xs font-bold text-amber-400"
                data-testid="alive-count"
              >
                {hud.aliveFighters}
              </span>
            </div>

            <div className="h-3.5 w-px bg-white/10 shrink-0" aria-hidden="true" />

            <div className="flex items-center gap-1.5 lg:gap-2 overflow-x-auto min-w-0 dock-scroll">
              {activeTeams.length === 0 ? (
                <span className="text-[11px] text-stone-400 whitespace-nowrap">
                  Tap arena to spawn
                </span>
              ) : (
                activeTeams.map((t) => {
                  const meta = TEAM_META[t.team];
                  return (
                    <div
                      key={t.team}
                      className="flex items-center gap-1 text-[11px] whitespace-nowrap shrink-0"
                    >
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ backgroundColor: meta.color }}
                        aria-hidden="true"
                      />
                      <span className="hidden lg:inline font-semibold text-stone-200">{meta.label}</span>
                      <span className="font-mono-num font-bold text-stone-100">
                        {t.aliveCount}
                      </span>
                      <span className="hidden xl:inline text-stone-400 font-mono-num">
                        {Math.round(t.totalHp)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Cluster: Single-row compact controls on landscape/desktop, tight 2-row on narrow portrait */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1 px-1.5 py-1 bg-[#10131b]/92 border border-white/10 rounded-md shadow-md max-w-full min-w-0">
            <button
              type="button"
              onClick={onToggleSimPause}
              data-testid="sim-pause-btn"
              aria-label={hud.simPaused ? 'Resume Simulation' : 'Pause Simulation'}
              title="Pause / Resume to place fighters [Space]"
              className={`flex items-center gap-1 px-1.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                hud.simPaused
                  ? 'bg-amber-500 text-stone-950 ring-1 ring-amber-300'
                  : 'bg-white/10 text-stone-100 hover:bg-white/15'
              }`}
            >
              {hud.simPaused ? <Play size={12} /> : <Pause size={12} />}
              <span className="hidden sm:inline">{hud.simPaused ? 'Resume' : 'Pause'}</span>
            </button>

            {/* Compact Speed Cycle on < xl, Full 4-button Speed Strip on xl+ */}
            <button
              type="button"
              onClick={cycleTimeScale}
              aria-label={`Simulation speed ${hud.timeScale}x, click to cycle`}
              title="Cycle simulation speed"
              className="xl:hidden px-1.5 py-1 bg-[#090b10] border border-white/15 text-amber-400 rounded text-[11px] font-mono-num font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              {hud.timeScale}x
            </button>

            <div className="hidden xl:flex items-center bg-[#090b10] rounded p-0.5 border border-white/10 shrink-0">
              {SPEED_OPTIONS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onChangeTimeScale(spd)}
                  aria-label={`Set speed ${spd}x`}
                  className={`px-1.5 py-0.5 text-[11px] font-mono-num font-bold rounded-xs transition-colors cursor-pointer whitespace-nowrap ${
                    hud.timeScale === spd
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-stone-400 hover:text-stone-100'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleFfaMode}
              data-testid="ffa-toggle-btn"
              aria-label={hud.ffaMode ? 'Switch to Team Combat' : 'Switch to Free For All'}
              title="Free-For-All: Every fighter attacks everyone"
              className={`px-1.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                hud.ffaMode
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50'
                  : 'bg-white/5 text-stone-300 hover:bg-white/10'
              }`}
            >
              {hud.ffaMode ? 'FFA' : 'Teams'}
            </button>

            <button
              type="button"
              onClick={onToggleMatchMode}
              aria-label={hud.matchMode ? 'Switch to Endless Sandbox' : 'Switch to Match Victory Mode'}
              className={`px-1.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                hud.matchMode
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                  : 'bg-white/5 text-stone-300 hover:bg-white/10'
              }`}
            >
              {hud.matchMode ? 'Match' : 'Sandbox'}
            </button>

            <button
              type="button"
              onClick={onToggleGore}
              aria-label={hud.goreEnabled ? 'Disable blood and gore' : 'Enable blood and gore'}
              title="Toggle Blood & Gore"
              className={`flex items-center gap-1 px-1.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                hud.goreEnabled
                  ? 'bg-red-500/20 text-red-300 border border-red-500/35'
                  : 'bg-white/5 text-stone-400 hover:bg-white/10'
              }`}
            >
              <Droplet size={12} />
              <span className="hidden xl:inline">Gore</span>
            </button>

            <button
              type="button"
              onClick={onToggleSpeech}
              aria-label={hud.speechEnabled ? 'Disable fighter chat' : 'Enable fighter chat'}
              title="Toggle Fighter Chat & Mercy Pleas"
              className={`flex items-center gap-1 px-1.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                hud.speechEnabled
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/35'
                  : 'bg-white/5 text-stone-400 hover:bg-white/10'
              }`}
            >
              <MessageSquare size={12} />
              <span className="hidden xl:inline">Chat</span>
            </button>

            <button
              type="button"
              onClick={onToggleArenaTheme}
              aria-label="Toggle Arena Backdrop Theme"
              title="Switch Arena Backdrop: Colosseum / Studio"
              className={`px-1.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                hud.arenaTheme === 'studio'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/45'
                  : 'bg-white/5 text-stone-300 hover:bg-white/10'
              }`}
            >
              {hud.arenaTheme === 'studio' ? 'Studio' : 'Arena'}
            </button>

            <select
              aria-label="Load battle preset"
              defaultValue=""
              onChange={(e) => {
                const val = e.target.value as PresetId | '';
                if (val) {
                  onLoadPreset(val);
                  e.target.value = '';
                }
              }}
              className="w-[74px] xl:w-[96px] px-1 py-1 bg-[#171b24] text-stone-100 border border-white/15 rounded text-[11px] font-semibold cursor-pointer shrink-0"
            >
              <option value="" disabled>
                Presets...
              </option>
              <option value="duel">1v1 Ronin vs Rime</option>
              <option value="clash">3v3 Faction Clash</option>
              <option value="shadow_court">New Blood 3v3</option>
              <option value="legends_5v5">Legends 5v5</option>
              <option value="nightmare_legion">Nightmare Legion 4v4</option>
              <option value="monster_horde">Monster Horde vs Champions</option>
              <option value="boss_monsters">Apex Boss Monsters Clash</option>
              <option value="champion_uprising">Champions vs Emperor Vharos</option>
              <option value="titan_raid">Titan Boss Raid</option>
              <option value="chaos">4-Team Chaos Brawl</option>
              <option value="ffa_brawl">8-Fighter Free-For-All</option>
            </select>

            <button
              type="button"
              onClick={onOpenMissions}
              aria-label="Open Fight Missions"
              data-testid="hud-missions-btn"
              title="Fight Missions Campaign (16 Matches)"
              className="flex items-center gap-1 px-1.5 py-1 bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/35 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trophy size={12} />
              <span>Missions</span>
            </button>

            <button
              type="button"
              onClick={onOpenTeamDeathmatch}
              aria-label="Open Team Deathmatch"
              data-testid="hud-tdm-btn"
              title="Team Deathmatch — Pick 3v3 1-at-a-Time Relay Elimination"
              className="flex items-center gap-1 px-1.5 py-1 bg-cyan-500/18 hover:bg-cyan-500/32 text-cyan-200 border border-cyan-500/45 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Swords size={12} />
              <span>TDM</span>
            </button>

            <button
              type="button"
              onClick={onOpenBossBattles}
              aria-label="Open Boss Battles"
              data-testid="hud-bosses-btn"
              title="Boss Battles — Spawn Your Team With Limits"
              className="flex items-center gap-1 px-1.5 py-1 bg-red-500/18 hover:bg-red-500/35 text-red-200 border border-red-500/45 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Skull size={12} />
              <span>Bosses</span>
            </button>

            <button
              type="button"
              onClick={() => onSetRosterOpen(true)}
              aria-label="Open Fighter Roster Picker"
              data-testid="hud-fighters-btn"
              title="Pick Fighters & Roster"
              className="flex items-center gap-1 px-1.5 py-1 bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-500/40 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Users size={12} />
              <span>Roster</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCodex(selectedArchetype)}
              aria-label="Open Fighter and Monster Info Codex"
              data-testid="codex-btn"
              title="Fighter & Monster Info Codex"
              className="flex items-center gap-1 px-1.5 py-1 bg-amber-500/15 hover:bg-amber-500/30 text-amber-200 border border-amber-500/35 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen size={12} />
              <span>Codex</span>
            </button>

            <button
              type="button"
              onClick={onClearArena}
              aria-label="Reset All"
              data-testid="reset-all-btn"
              title="Reset All (Clear Arena Empty)"
              className="flex items-center gap-1 px-1.5 py-1 bg-red-500/15 hover:bg-red-500/30 text-red-200 border border-red-500/35 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 size={12} />
              <span className="hidden xl:inline">Reset</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute [M]' : 'Mute [M]'}
              className="p-1 bg-white/5 hover:bg-white/15 text-stone-200 rounded transition-colors cursor-pointer shrink-0"
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                toggleFullscreen();
              }}
              aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
              title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
              className="p-1 bg-white/5 hover:bg-white/15 text-stone-200 rounded transition-colors cursor-pointer shrink-0"
            >
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onGoHome();
              }}
              aria-label="Go Home"
              data-testid="hud-home-btn"
              title="Go Home"
              className="flex items-center gap-1 px-1.5 py-1 bg-white/8 hover:bg-white/15 text-stone-100 border border-white/10 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Home size={12} />
              <span className="hidden sm:inline">Home</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenPauseMenu();
              }}
              aria-label="Open Pause Menu"
              title="Menu [Esc]"
              className="p-1 bg-white/5 hover:bg-white/15 text-stone-200 rounded transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw size={13} />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setHudHidden(true);
              }}
              aria-label="Hide HUD"
              title="Hide HUD for Clean Battle View"
              className="p-1 bg-white/5 hover:bg-white/15 text-stone-300 hover:text-amber-300 rounded transition-colors cursor-pointer shrink-0"
            >
              <EyeOff size={13} />
            </button>
          </div>
        </div>

        {/* Active Fight Mission Objective Banner */}
        {hud.missionId && (
          <div
            data-testid="active-mission-banner"
            className="pointer-events-auto self-center flex flex-wrap items-center justify-center gap-1.5 sm:gap-3 px-2.5 sm:px-3 py-1 sm:py-1.5 bg-[#10131b]/95 border border-amber-500/40 rounded-md shadow-lg text-[11px] sm:text-xs max-w-full"
          >
            <div className="flex items-center gap-1.5 text-amber-300 font-bold whitespace-nowrap">
              <Shield size={12} />
              <span className="font-display text-xs sm:text-sm tracking-wide uppercase">
                {hud.missionTitle}
              </span>
            </div>
            <span className="text-stone-600 hidden sm:inline">·</span>
            <span className="text-stone-200 truncate max-w-full sm:max-w-md">{hud.missionObjective}</span>
            <span className="text-stone-600 hidden sm:inline">·</span>
            <span className="font-mono-num text-amber-200 font-semibold whitespace-nowrap">
              {hud.missionReinforcementsLeft > 0 && reinforceDef
                ? `Reinforcements: ${hud.missionReinforcementsLeft} ${reinforceDef.name}`
                : 'No Reinforcements'}
            </span>
            <span className="font-mono-num text-stone-400 whitespace-nowrap">
              {hud.missionElapsed.toFixed(1)}s
            </span>
            <button
              type="button"
              onClick={onAbandonMission}
              className="px-2 py-0.5 bg-white/8 hover:bg-red-500/25 text-stone-300 hover:text-red-200 rounded-xs text-[11px] font-semibold transition-colors cursor-pointer"
            >
              Exit Mission
            </button>
          </div>
        )}

        {/* Active Boss Battle Banner & Team Limits */}
        {hud.bossBattleId && (
          <div
            data-testid="active-boss-banner"
            className="pointer-events-auto self-center w-full max-w-4xl flex flex-col gap-1 px-2.5 sm:px-3 py-1.5 bg-[#120d12]/95 border border-red-500/45 rounded-md shadow-xl text-[11px] sm:text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Skull size={13} className="text-red-400 shrink-0" />
                <span className="font-display text-xs sm:text-sm font-bold tracking-wide uppercase text-amber-300 truncate">
                  {hud.bossBattleTitle}
                </span>
                {hud.bossBattleDifficulty && (
                  <span className="hidden sm:inline text-[11px] font-mono-num text-red-300">
                    · {hud.bossBattleDifficulty}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 font-mono-num font-bold text-sky-300 text-[11px]">
                  <Users size={11} />
                  Team {hud.bossUnitsUsed}/{hud.bossUnitsMax}
                </span>
                <span className="text-stone-600" aria-hidden="true">·</span>
                <span className="flex items-center gap-1 font-mono-num font-bold text-amber-300 text-[11px]">
                  <Coins size={11} />
                  {Math.max(0, hud.bossBudgetTotal - hud.bossBudgetSpent)}g left
                </span>

                {!hud.bossBattleStarted ? (
                  <>
                    <button
                      type="button"
                      onClick={onRefundBossUnit}
                      disabled={hud.bossUnitsUsed === 0}
                      title="Undo last spawned fighter"
                      className="flex items-center gap-1 px-2 py-0.5 bg-white/8 hover:bg-white/15 disabled:opacity-40 text-stone-200 rounded text-[11px] font-semibold cursor-pointer"
                    >
                      <Undo2 size={11} />
                      <span>Undo</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClearBossTeam}
                      disabled={hud.bossUnitsUsed === 0}
                      className="px-2 py-0.5 bg-white/8 hover:bg-red-500/25 disabled:opacity-40 text-stone-200 rounded text-[11px] font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      data-testid="begin-boss-fight-btn"
                      onClick={onBeginBossFight}
                      className={`flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-extrabold uppercase tracking-wide transition-colors cursor-pointer ${
                        hud.bossUnitsUsed > 0
                          ? 'bg-amber-500 hover:bg-amber-400 text-stone-950 shadow-md'
                          : 'bg-stone-700 text-stone-300'
                      }`}
                    >
                      <Play size={11} className="fill-current" />
                      <span>Fight Boss!</span>
                    </button>
                  </>
                ) : (
                  <span className="font-mono-num text-stone-300 font-semibold">
                    {hud.missionElapsed.toFixed(1)}s
                  </span>
                )}

                <button
                  type="button"
                  onClick={onAbandonBossBattle}
                  className="px-2 py-0.5 bg-white/8 hover:bg-red-500/25 text-stone-300 hover:text-red-200 rounded text-[11px] font-semibold cursor-pointer"
                >
                  Exit Boss
                </button>
              </div>
            </div>

            {/* Combined Boss Health Bar */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono-num font-bold text-red-300 uppercase shrink-0">
                Boss HP
              </span>
              <div className="flex-1 h-2 bg-black/75 rounded-xs overflow-hidden border border-red-500/35">
                <div
                  className="h-full bg-gradient-to-r from-red-600 via-red-500 to-amber-500 transition-all duration-150"
                  style={{
                    width: `${
                      hud.bossTotalMaxHp > 0
                        ? Math.max(0, Math.min(100, (hud.bossTotalHp / hud.bossTotalMaxHp) * 100))
                        : 0
                    }%`,
                  }}
                />
              </div>
              <span className="text-[10px] font-mono-num font-bold text-stone-200 shrink-0">
                {hud.bossTotalHp.toLocaleString()} / {hud.bossTotalMaxHp.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        {/* Active Team Deathmatch 1-at-a-Time Relay Banner */}
        {hud.teamDeathmatch?.active && (
          <div
            data-testid="active-tdm-banner"
            className="pointer-events-auto self-center w-full max-w-4xl flex flex-col gap-1 px-2.5 sm:px-3 py-1.5 bg-[#0e141f]/95 border border-cyan-500/40 rounded-md shadow-xl text-[11px] sm:text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Swords size={13} className="text-cyan-300 shrink-0" />
                <span className="font-display text-xs sm:text-sm font-bold tracking-wide uppercase text-cyan-200">
                  Team Deathmatch · Round {hud.teamDeathmatch.roundNumber}
                </span>
                <span className="text-[10px] text-stone-400 hidden sm:inline">
                  1v1 Relay Elimination
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-stone-300 font-semibold">
                  {hud.teamDeathmatch.elapsed.toFixed(1)}s
                </span>
                <button
                  type="button"
                  onClick={onOpenTeamDeathmatch}
                  className="px-2 py-0.5 bg-white/8 hover:bg-cyan-500/25 text-cyan-200 rounded text-[11px] font-semibold cursor-pointer"
                >
                  Edit Teams
                </button>
                <button
                  type="button"
                  onClick={onAbandonTeamDeathmatch}
                  className="px-2 py-0.5 bg-white/8 hover:bg-red-500/25 text-stone-300 hover:text-red-200 rounded text-[11px] font-semibold cursor-pointer"
                >
                  Exit TDM
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {/* Crimson Player Relay Slots */}
              <div className="flex items-center gap-1 bg-black/35 border border-red-500/25 rounded px-1.5 py-1 overflow-x-auto dock-scroll">
                <span className="text-[10px] font-bold text-red-400 uppercase shrink-0 mr-0.5">
                  You
                </span>
                {hud.teamDeathmatch.playerTeam.map((slot, idx) => {
                  const def = ARCHETYPES[slot.archetypeId];
                  const pct = slot.maxHp > 0 ? Math.max(0, Math.min(100, (slot.hp / slot.maxHp) * 100)) : 0;
                  return (
                    <div
                      key={`${slot.archetypeId}-${idx}`}
                      className={`flex-1 min-w-[92px] flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                        slot.status === 'active'
                          ? 'bg-red-500/18 border-red-400/70'
                          : slot.status === 'ko'
                            ? 'bg-black/40 border-white/5 opacity-45'
                            : 'bg-[#131824] border-white/10'
                      }`}
                    >
                      <FighterPortrait archetypeId={slot.archetypeId} size={18} className="rounded-xs shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 text-[10px] leading-tight">
                          <span className={`truncate font-bold ${slot.status === 'ko' ? 'line-through text-stone-500' : 'text-stone-100'}`}>
                            {def.name}
                          </span>
                          <span className="font-mono-num text-[9px] text-stone-400 shrink-0">
                            {slot.status === 'ko' ? 'KO' : slot.status === 'active' ? `${Math.round(pct)}%` : `#${idx + 1}`}
                          </span>
                        </div>
                        <div className="w-full h-1 bg-black/70 rounded-xs overflow-hidden mt-0.5">
                          <div
                            className={`h-full transition-all duration-100 ${slot.status === 'ko' ? 'bg-stone-600' : 'bg-red-500'}`}
                            style={{ width: `${slot.status === 'ko' ? 0 : slot.status === 'queued' ? 100 : pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Azure Opponent Relay Slots */}
              <div className="flex items-center gap-1 bg-black/35 border border-sky-500/25 rounded px-1.5 py-1 overflow-x-auto dock-scroll">
                <span className="text-[10px] font-bold text-sky-400 uppercase shrink-0 mr-0.5">
                  Foe
                </span>
                {hud.teamDeathmatch.enemyTeam.map((slot, idx) => {
                  const def = ARCHETYPES[slot.archetypeId];
                  const pct = slot.maxHp > 0 ? Math.max(0, Math.min(100, (slot.hp / slot.maxHp) * 100)) : 0;
                  return (
                    <div
                      key={`${slot.archetypeId}-${idx}`}
                      className={`flex-1 min-w-[92px] flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                        slot.status === 'active'
                          ? 'bg-sky-500/18 border-sky-400/70'
                          : slot.status === 'ko'
                            ? 'bg-black/40 border-white/5 opacity-45'
                            : 'bg-[#131824] border-white/10'
                      }`}
                    >
                      <FighterPortrait archetypeId={slot.archetypeId} size={18} className="rounded-xs shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 text-[10px] leading-tight">
                          <span className={`truncate font-bold ${slot.status === 'ko' ? 'line-through text-stone-500' : 'text-stone-100'}`}>
                            {def.name}
                          </span>
                          <span className="font-mono-num text-[9px] text-stone-400 shrink-0">
                            {slot.status === 'ko' ? 'KO' : slot.status === 'active' ? `${Math.round(pct)}%` : `#${idx + 1}`}
                          </span>
                        </div>
                        <div className="w-full h-1 bg-black/70 rounded-xs overflow-hidden mt-0.5">
                          <div
                            className={`h-full transition-all duration-100 ${slot.status === 'ko' ? 'bg-stone-600' : 'bg-sky-500'}`}
                            style={{ width: `${slot.status === 'ko' ? 0 : slot.status === 'queued' ? 100 : pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MIDDLE AREA: Clear Arena Center + Optional Right Inspector Drawer */}
      <div className="flex-1 flex items-start justify-end overflow-hidden pointer-events-none relative min-h-0">
        {inspected && inspectedDef && (
          <aside
            aria-label="Fighter Inspector"
            className="pointer-events-auto w-full sm:w-76 bg-[#10131b]/95 border border-white/12 rounded-md p-2.5 sm:p-3.5 shadow-xl flex flex-col gap-2.5 max-h-full overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <FighterPortrait
                  archetypeId={inspected.archetypeId}
                  size={36}
                  className="rounded border border-amber-400/50"
                />
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold leading-tight text-stone-100 truncate">
                    {inspected.evolutionName || inspectedDef.name}
                  </h2>
                  <p className="text-xs text-stone-400 truncate">
                    {TEAM_META[inspected.team].label} · {formatActionLabel(inspected.action)}
                    {injuryStatus ? ` · ${injuryStatus}` : ''}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono-num mt-0.5">
                    <span className="text-cyan-300">
                      IQ {Math.round(inspected.intelligence * 100)} · Reflex {Math.round(inspected.reactionTime * 1000)}ms
                    </span>
                    {inspected.injurySeverity > 0 && (
                      <span className="text-rose-400 font-bold">
                        -{Math.round((1 - inspected.injuryPowerMult) * 100)}% Power
                      </span>
                    )}
                  </div>
                  <p
                    data-testid="inspector-reference-label"
                    className={`text-[10px] truncate mt-0.5 ${
                      inspectedDef.inspiredBy ? 'text-amber-300/95 font-medium' : 'text-stone-400'
                    }`}
                  >
                    {getFighterReferenceLabel(inspectedDef)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseInspector}
                aria-label="Close fighter inspector"
                className="p-1 text-stone-400 hover:text-stone-100 rounded cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-stone-400 font-semibold">Health</span>
                <span className="font-mono-num font-bold text-stone-100">
                  {inspected.hp} / {inspected.maxHp}
                </span>
              </div>
              <div className="w-full h-2 bg-black/60 rounded-xs overflow-hidden">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, (inspected.hp / Math.max(1, inspected.maxHp)) * 100))}%`,
                    backgroundColor: TEAM_META[inspected.team].color,
                  }}
                />
              </div>

              {/* Guard, Super & Flight Meters */}
              <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 mt-2">
                <div>
                  <div className="flex items-center justify-between text-[10px] mb-0.5">
                    <span className="text-stone-400">Guard</span>
                    <span className="font-mono-num font-bold text-sky-300">
                      {Math.round(inspected.guardMeter)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-black/60 rounded-xs overflow-hidden">
                    <div
                      className="h-full transition-all duration-100"
                      style={{
                        width: `${Math.max(0, Math.min(100, inspected.guardMeter))}%`,
                        backgroundColor: inspected.guardMeter <= 0 ? '#ef4444' : '#38bdf8',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[10px] mb-0.5">
                    <span className="text-stone-400">Breaker</span>
                    <span
                      className={`font-mono-num font-bold ${
                        inspected.superMeter >= 100 ? 'text-amber-300' : 'text-stone-300'
                      }`}
                    >
                      {inspected.superMeter >= 100 ? 'READY' : `${Math.round(inspected.superMeter)}%`}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-black/60 rounded-xs overflow-hidden">
                    <div
                      className="h-full transition-all duration-100"
                      style={{
                        width: `${Math.max(0, Math.min(100, inspected.superMeter))}%`,
                        backgroundColor: inspected.superMeter >= 100 ? '#fbbf24' : '#d97706',
                      }}
                    />
                  </div>
                </div>

                {(inspectedDef.canFly || inspected.flightEnergy < 99) && (
                  <div>
                    <div className="flex items-center justify-between text-[10px] mb-0.5">
                      <span className="text-stone-400">Flight</span>
                      <span className="font-mono-num font-bold text-cyan-300">
                        {Math.round(inspected.flightEnergy)}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-black/60 rounded-xs overflow-hidden">
                      <div
                        className="h-full transition-all duration-100 bg-cyan-400"
                        style={{
                          width: `${Math.max(0, Math.min(100, inspected.flightEnergy))}%`,
                        }}
                      />
                    </div>
                  </div>
                )}


              </div>

              {/* Multi-Stage Evolution Tracker */}
              {inspected.maxEvolutionStage > 0 && (
                <div className="mt-2.5 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                    <span className="font-semibold text-amber-300 truncate">
                      Stage {inspected.evolutionStage + 1}/{inspected.maxEvolutionStage + 1}
                      {inspected.nextEvolutionName ? ` · Next: ${inspected.nextEvolutionName}` : ' · Final Form'}
                    </span>
                    {inspected.nextEvolutionName && (
                      <button
                        type="button"
                        disabled={inspected.action === 'dead'}
                        onClick={() => onTriggerEvolution(inspected.id)}
                        className="px-2 py-0.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-stone-950 font-bold rounded-xs text-[10px] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Evolve Now
                      </button>
                    )}
                  </div>
                  {inspected.nextEvolutionName && (
                    <div className="w-full h-1.5 bg-black/60 rounded-xs overflow-hidden">
                      <div
                        className="h-full transition-all duration-150 bg-gradient-to-r from-amber-500 to-yellow-300"
                        style={{ width: `${Math.max(0, Math.min(100, inspected.evolutionXp))}%` }}
                      />
                    </div>
                  )}
                  {inspected.evolutionPerks.length > 0 && (
                    <div className="mt-1 flex flex-col gap-0.5 text-[10px] text-amber-200/85">
                      {inspected.evolutionPerks.map((perk, idx) => (
                        <span key={idx} className="truncate">· {perk}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400 font-mono-num">
                <div className="flex items-center gap-2">
                  <span>Kills: {inspected.kills}</span>
                  <span>·</span>
                  <span>DMG: {inspected.damageDealt}</span>
                  {inspected.comboCount >= 2 && (
                    <>
                      <span>·</span>
                      <span className="text-amber-300 font-bold">{inspected.comboCount}x</span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCodex(inspected.archetypeId)}
                  className="flex items-center gap-1 text-[11px] font-sans font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                >
                  <BookOpen size={11} />
                  <span>Ability Info</span>
                </button>
              </div>

              {inspected.statuses.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono-num font-bold">
                  {inspected.statuses.map((stId, idx) => {
                    const meta = STATUS_META[stId];
                    return (
                      <React.Fragment key={stId}>
                        {idx > 0 && <span className="text-stone-600" aria-hidden="true">·</span>}
                        <span style={{ color: meta.color }}>{meta.label}</span>
                      </React.Fragment>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="h-px bg-white/10" aria-hidden="true" />

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs text-stone-400">
                <span className="font-semibold text-stone-200">
                  Special Arts ({inspected.unlockedSpecials.length})
                </span>
                <span>Click to cast</span>
              </div>

              {inspected.unlockedSpecials.map((sp, idx) => {
                const cd = inspected.specialCooldowns[idx] ?? 0;
                const maxCd = inspected.specialMaxCooldowns[idx] || sp.cooldown || 1;
                const ready = cd <= 0.05 && inspected.action !== 'dead';
                return (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={inspected.action === 'dead'}
                    onClick={() => onTriggerSpecial(inspected.id, idx)}
                    className="relative overflow-hidden text-left px-2.5 py-1.5 bg-[#171b24] hover:bg-[#1e2430] disabled:opacity-50 border border-white/10 rounded transition-colors cursor-pointer"
                  >
                    {!ready && cd > 0 && (
                      <div
                        className="absolute inset-y-0 left-0 bg-white/5 pointer-events-none"
                        style={{ width: `${Math.min(100, (cd / maxCd) * 100)}%` }}
                      />
                    )}
                    <div className="relative flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-stone-100 flex items-center gap-1.5 truncate">
                        <Sparkles size={12} style={{ color: sp.accentColor }} />
                        {sp.name}
                      </span>
                      <span className="font-mono-num text-[11px] font-bold text-stone-400 shrink-0">
                        {ready ? 'READY' : `${cd.toFixed(1)}s`}
                      </span>
                    </div>
                    <p className="relative text-[11px] text-stone-400 mt-0.5 truncate">
                      {sp.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

      </div>

      {/* EXPANDABLE FULL ROSTER PICKER MODAL */}
      {rosterOpen && (
        <div
          aria-label="Full Fighter Roster"
          className="pointer-events-auto fixed inset-2 sm:inset-4 bg-[#10131b]/98 border border-amber-400/30 rounded-md p-2.5 sm:p-3.5 shadow-2xl flex flex-col gap-2 overflow-hidden z-40"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0 shrink-0">
            <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
              <span className="font-display text-sm sm:text-base font-bold tracking-wide text-stone-100 shrink-0">
                PICK FIGHTER ({filteredArchetypes.length})
              </span>
              <div className="relative flex-1 min-w-[140px] max-w-[240px]">
                <Search
                  size={13}
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none"
                />
                <input
                  type="text"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Search fighters or references..."
                  className="w-full pl-7 pr-2 py-1 bg-[#090b10] border border-white/15 rounded text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSetRosterOpen(false)}
              aria-label="Close Roster"
              className="p-1.5 text-stone-300 hover:text-white bg-white/8 hover:bg-white/15 rounded cursor-pointer shrink-0"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex items-center gap-1 bg-[#090b10] p-1 rounded border border-white/10 overflow-x-auto max-w-full dock-scroll shrink-0">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  categoryFilter === tab.id
                    ? 'bg-amber-500 text-stone-950 font-bold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {tab.label} ({categoryCounts[tab.id]})
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3 min-h-0">
            {CATEGORY_TABS.filter(
              (tab) => tab.id !== 'all' && (categoryFilter === 'all' || categoryFilter === tab.id)
            ).map((cat) => {
              const items =
                cat.id === 'anime_inspired'
                  ? filteredArchetypes.filter((a) => !!a.isAnimeInspired)
                  : cat.id === 'new_blood'
                    ? filteredArchetypes.filter((a) => !!a.isNewBlood)
                    : cat.id === 'eldritch'
                      ? filteredArchetypes.filter((a) => !!a.isEldritch)
                      : cat.id === 'nightmare'
                        ? filteredArchetypes.filter((a) => !!a.isNightmare)
                        : cat.id === 'monsters'
                          ? filteredArchetypes.filter((a) => !!a.isMonster && !a.isNightmare && !a.isEldritch)
                          : filteredArchetypes.filter(
                              (a) =>
                                !a.isMonster &&
                                !a.isNightmare &&
                                !a.isNewBlood &&
                                !a.isEldritch &&
                                !a.isAnimeInspired &&
                                a.category === cat.id
                            );
              if (items.length === 0) return null;
              return (
                <section key={cat.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between border-b border-white/8 pb-1">
                    <h3
                      className={`font-display text-xs font-bold tracking-wider uppercase ${
                        cat.id === 'nightmare'
                          ? 'text-rose-400'
                          : cat.id === 'eldritch'
                            ? 'text-fuchsia-400'
                            : cat.id === 'anime_inspired'
                              ? 'text-cyan-300'
                              : 'text-amber-400'
                      }`}
                    >
                      {cat.groupTitle}
                    </h3>
                    <span className="font-mono-num text-[11px] text-stone-500">
                      {items.length} entities
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
                    {items.map((arch) => {
                      const active = selectedArchetype === arch.id && toolMode === 'spawn';
                      const refLabel = getFighterReferenceLabel(arch);
                      return (
                        <button
                          key={arch.id}
                          type="button"
                          onClick={() => {
                            onSelectArchetype(arch.id);
                            if (toolMode !== 'spawn') onSelectTool('spawn');
                            onSetRosterOpen(false);
                          }}
                          className={`flex items-center gap-2 px-2 py-2 rounded border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1c2230] border-amber-400 text-stone-100'
                              : 'bg-[#151923] border-white/10 text-stone-300 hover:border-white/30 hover:text-white'
                          }`}
                        >
                          <FighterPortrait
                            archetypeId={arch.id}
                            size={32}
                            className="rounded-xs border border-white/15 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold truncate">{arch.name}</div>
                            <div className="text-[10px] text-stone-400 font-mono-num truncate">
                              {arch.maxHp}HP · {arch.specials.length}Sp
                            </div>
                            <div
                              className={`text-[9px] truncate ${
                                arch.inspiredBy ? 'text-amber-300/90' : 'text-stone-500'
                              }`}
                            >
                              {refLabel}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export interface BottomSpawnerDockProps {
  bossBattleId: string | null;
  bossUnitsUsed: number;
  bossUnitsMax: number;
  bossBudgetSpent: number;
  bossBudgetTotal: number;
  selectedTeam: TeamId;
  selectedArchetype: ArchetypeId;
  toolMode: ToolMode;
  dockCollapsed: boolean;
  onToggleDockCollapsed: () => void;
  onSelectTeam: (t: TeamId) => void;
  onSelectArchetype: (a: ArchetypeId) => void;
  onSelectTool: (m: ToolMode) => void;
  onOpenRoster: () => void;
}

export const BottomSpawnerDock: React.FC<BottomSpawnerDockProps> = React.memo(({
  bossBattleId,
  bossUnitsUsed,
  bossUnitsMax,
  bossBudgetSpent,
  bossBudgetTotal,
  selectedTeam,
  selectedArchetype,
  toolMode,
  dockCollapsed,
  onToggleDockCollapsed,
  onSelectTeam,
  onSelectArchetype,
  onSelectTool,
  onOpenRoster,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const categoryCounts = useMemo(() => getCategoryCounts(), []);
  const filteredArchetypes = useMemo(
    () => filterArchetypes(categoryFilter, searchQuery),
    [categoryFilter, searchQuery]
  );

  const activeArchetypeDef = ARCHETYPES[selectedArchetype];
  const inBossMode = bossBattleId !== null;
  const bossGoldLeft = bossBudgetTotal - bossBudgetSpent;

  if (dockCollapsed) {
    return (
      <section
        aria-label="Fighters Spawner Bar"
        className="w-full bg-[#10131b] border-t border-white/15 px-2.5 py-1 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-xs shrink-0"
            style={{ backgroundColor: TEAM_META[inBossMode ? 'crimson' : selectedTeam].color }}
            aria-hidden="true"
          />
          {activeArchetypeDef && (
            <button
              type="button"
              onClick={onToggleDockCollapsed}
              className="flex items-center gap-1.5 text-xs font-bold text-stone-100 hover:text-amber-300 cursor-pointer whitespace-nowrap min-w-0"
            >
              <FighterPortrait
                archetypeId={activeArchetypeDef.id}
                size={20}
                className="rounded-xs border border-white/15"
              />
              <span className="truncate max-w-[160px]">{activeArchetypeDef.name}</span>
            </button>
          )}
          <span className="text-xs text-stone-400 hidden sm:inline">
            · {toolMode.charAt(0).toUpperCase() + toolMode.slice(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleDockCollapsed}
          aria-label="Expand Fighters Dock"
          className="flex items-center gap-1 px-2.5 py-0.5 bg-amber-500 hover:bg-amber-400 text-stone-950 rounded text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
        >
          <ChevronUp size={13} />
          <span>Show Fighters</span>
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="Fighters Spawner Menu"
      className="w-full bg-[#10131b] border-t border-white/15 px-2 py-1 flex flex-col gap-1"
    >
      {/* Ultra-compact Single Control Strip: Title · Team · Tool · Search · Expand/Collapse */}
      <div className="flex flex-wrap items-center justify-between gap-1 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          <span className="font-display text-[11px] font-bold tracking-wide text-stone-200 uppercase whitespace-nowrap shrink-0">
            Fighters ({filteredArchetypes.length})
          </span>

          {inBossMode ? (
            <span className="flex items-center gap-1 text-[11px] font-bold text-red-300 whitespace-nowrap shrink-0">
              <span
                className="w-2 h-2 rounded-xs shrink-0"
                style={{ backgroundColor: TEAM_META.crimson.color }}
                aria-hidden="true"
              />
              <span>Your Squad ({bossUnitsUsed}/{bossUnitsMax})</span>
            </span>
          ) : (
            <div className="flex items-center gap-0.5 bg-[#090b10] p-0.5 rounded border border-white/10 shrink-0">
              {TEAM_IDS.map((teamId) => {
                const meta = TEAM_META[teamId];
                const active = selectedTeam === teamId;
                return (
                  <button
                    key={teamId}
                    type="button"
                    onClick={() => onSelectTeam(teamId)}
                    aria-label={`Select ${meta.label} team`}
                    className={`flex items-center gap-1 px-1.5 py-0 rounded-xs text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active ? 'bg-white/15 text-white' : 'text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: meta.color }}
                      aria-hidden="true"
                    />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-0.5 bg-[#090b10] p-0.5 rounded border border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => onSelectTool('spawn')}
              className={`flex items-center gap-1 px-1.5 py-0 rounded-xs text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                toolMode === 'spawn' ? 'bg-amber-500 text-stone-950 font-bold' : 'text-stone-400 hover:text-stone-100'
              }`}
            >
              <Swords size={10} />
              <span>Spawn</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTool('grab')}
              className={`flex items-center gap-1 px-1.5 py-0 rounded-xs text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                toolMode === 'grab' ? 'bg-amber-500 text-stone-950 font-bold' : 'text-stone-400 hover:text-stone-100'
              }`}
            >
              <Hand size={10} />
              <span>Grab</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTool('inspect')}
              className={`flex items-center gap-1 px-1.5 py-0 rounded-xs text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                toolMode === 'inspect' ? 'bg-amber-500 text-stone-950 font-bold' : 'text-stone-400 hover:text-stone-100'
              }`}
            >
              <Search size={10} />
              <span>Inspect</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div className="relative w-28 sm:w-36">
            <Search
              size={11}
              className="absolute left-1.5 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name / ref..."
              aria-label="Filter fighters by name or reference"
              className="w-full pl-5 pr-1.5 py-0 bg-[#090b10] border border-white/15 rounded text-[10px] text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400 h-5"
            />
          </div>
          <button
            type="button"
            onClick={onOpenRoster}
            title="Expand Fullscreen Picker"
            aria-label="Expand Fullscreen Picker"
            className="p-0.5 bg-[#1b2232] hover:bg-[#252e42] border border-amber-400/25 text-amber-300 rounded text-xs cursor-pointer shrink-0"
          >
            <Maximize2 size={11} />
          </button>
          <button
            type="button"
            onClick={onToggleDockCollapsed}
            aria-label="Minimize Dock"
            title="Minimize Dock"
            className="p-0.5 bg-white/5 hover:bg-white/15 text-stone-300 rounded cursor-pointer shrink-0"
          >
            <ChevronDown size={12} />
          </button>
        </div>
      </div>

      {/* Slim Category Filter Strip */}
      <div className="flex items-center gap-0.5 bg-[#090b10] px-1 py-0.5 rounded border border-white/10 overflow-x-auto dock-scroll shrink-0">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategoryFilter(tab.id)}
            className={`px-1.5 py-0 text-[10px] font-semibold rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 leading-4 ${
              categoryFilter === tab.id
                ? 'bg-amber-500 text-stone-950 font-bold'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            {tab.label} ({categoryCounts[tab.id]})
          </button>
        ))}
      </div>

      {/* Compact Shorter Scrollable Character Grid */}
      <div
        data-testid="bottom-character-grid"
        className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12 gap-1 overflow-y-auto dock-scroll shrink-0 max-h-[50px] sm:max-h-[56px] pr-0.5"
      >
        {filteredArchetypes.length === 0 ? (
          <div className="col-span-full py-1.5 text-center text-[11px] text-stone-400">
            No fighters match &ldquo;{searchQuery}&rdquo;
          </div>
        ) : (
          filteredArchetypes.map((arch) => {
            const active = selectedArchetype === arch.id && toolMode === 'spawn';
            const cost = inBossMode ? getUnitCost(arch.id) : 0;
            const canAfford =
              !inBossMode ||
              (bossUnitsUsed < bossUnitsMax && cost <= bossGoldLeft);
            return (
              <button
                key={arch.id}
                type="button"
                onClick={() => {
                  onSelectArchetype(arch.id);
                  if (toolMode !== 'spawn') onSelectTool('spawn');
                }}
                aria-label={`Select ${arch.name} (${arch.role})`}
                title={`${arch.name} — ${arch.role} · ${getFighterReferenceLabel(arch)} · ${arch.maxHp} HP · ${arch.specials.length} Specials${
                  inBossMode ? ` · ${cost}g` : ''
                }`}
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded border text-left transition-colors cursor-pointer min-w-0 ${
                  active
                    ? 'bg-[#1f2738] border-amber-400 text-stone-100 shadow-sm'
                    : canAfford
                      ? 'bg-[#141822] border-white/10 text-stone-300 hover:border-white/30 hover:text-white'
                      : 'bg-[#0e1118] border-white/5 text-stone-500 opacity-55'
                }`}
              >
                <FighterPortrait
                  archetypeId={arch.id}
                  size={20}
                  className="rounded-xs border border-white/15 shrink-0"
                />
                <div className="min-w-0 flex-1 leading-none">
                  <div className="text-[10px] font-bold truncate">{arch.name}</div>
                  <div className="text-[9px] font-mono-num truncate flex items-center gap-0.5 mt-0.5">
                    <span className="text-stone-400">{arch.maxHp}HP</span>
                    {inBossMode && (
                      <span className={canAfford ? 'text-amber-300 font-bold' : 'text-red-400 font-bold'}>
                        · {cost}g
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
});
