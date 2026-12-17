import React, { Component, ErrorInfo, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { BossBattlesModal } from './components/BossBattlesModal';
import { CharacterInfoModal } from './components/CharacterInfoModal';
import { PauseModal, VictoryModal } from './components/GameModals';
import { BottomSpawnerDock, HudOverlay, PresetId } from './components/HudOverlay';
import { MissionsModal } from './components/MissionsModal';
import { TeamDeathmatchModal } from './components/TeamDeathmatchModal';
import { TitleScreen } from './components/TitleScreen';
import { ARCHETYPE_LIST } from './game/archetypes';
import { SandboxEngine } from './game/engine';
import { CrashLogModal } from './components/CrashLogModal';
import { consumeCrashToast, recordCrash } from './game/crashLog';
import { loadArena, loadSettings, SavedArena, saveArena, saveSettings } from './game/persist';
import { sound } from './game/sound';
import { ArchetypeId, GamePhase, HudSnapshot, TeamId, ToolMode } from './game/types';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class ArenaErrorBoundary extends Component<{ children: ReactNode; onRecover?: () => void }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Error captured cleanly by UI boundary so simulation does not loop-crash; kept in the persistent crash log
    recordCrash('boundary', error, `${error?.stack ?? ''}\n${info?.componentStack ?? ''}`);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-dvh w-screen bg-[#0b0d12] text-stone-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#121621] border border-red-500/40 rounded-lg p-6 shadow-2xl flex flex-col gap-3">
            <h1 className="font-display text-2xl font-bold text-amber-300">Arena Recovered</h1>
            <p className="text-sm text-stone-300">
              A temporary visual glitch interrupted the UI ({this.state.errorMessage}).
            </p>
            <button
              type="button"
              onClick={() => {
                this.props.onRecover?.();
                this.setState({ hasError: false, errorMessage: '' });
              }}
              className="self-start px-4 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm rounded cursor-pointer"
            >
              Reset Arena
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const INITIAL_HUD: HudSnapshot = {
  totalFighters: 0,
  aliveFighters: 0,
  teams: [
    { team: 'crimson', aliveCount: 0, totalHp: 0, maxHp: 0, kills: 0 },
    { team: 'azure', aliveCount: 0, totalHp: 0, maxHp: 0, kills: 0 },
    { team: 'emerald', aliveCount: 0, totalHp: 0, maxHp: 0, kills: 0 },
    { team: 'amber', aliveCount: 0, totalHp: 0, maxHp: 0, kills: 0 },
  ],
  simPaused: false,
  timeScale: 1,
  matchMode: false,
  ffaMode: false,
  goreEnabled: true,
  speechEnabled: true,
  autoEvolve: false,
  arenaTheme: 'studio',
  winnerTeam: null,
  winnerName: null,
  totalKills: 0,
  inspected: null,
  missionId: null,
  missionTitle: null,
  missionObjective: null,
  missionReinforcementArchetype: null,
  missionReinforcementsLeft: 0,
  missionVictory: null,
  missionElapsed: 0,
  missionStars: 0,
  bossBattleId: null,
  bossBattleTitle: null,
  bossBattleDifficulty: null,
  bossBattleStarted: false,
  bossUnitsUsed: 0,
  bossUnitsMax: 0,
  bossBudgetSpent: 0,
  bossBudgetTotal: 0,
  bossTotalHp: 0,
  bossTotalMaxHp: 0,
  bossVictory: null,
  teamDeathmatch: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SandboxEngine | null>(null);
  const lastPresetRef = useRef<PresetId>('clash');

  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedTeam, setSelectedTeam] = useState<TeamId>('crimson');
  const [selectedArchetype, setSelectedArchetype] = useState<ArchetypeId>('ren_aldarae');
  const [toolMode, setToolMode] = useState<ToolMode>('spawn');
  const [muted, setMuted] = useState(false);
  const [codexArchetype, setCodexArchetype] = useState<ArchetypeId | null>(null);
  const lastTdmRostersRef = useRef<{ player: ArchetypeId[]; enemy: ArchetypeId[] } | null>(null);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [bossesOpen, setBossesOpen] = useState(false);
  const [tdmOpen, setTdmOpen] = useState(false);
  const [rosterOpen, setRosterOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(true);
  const [arenaFault, setArenaFault] = useState(false);
  const [crashLogOpen, setCrashLogOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; restore?: SavedArena } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((text: string, restore?: SavedArena, ms = 6000) => {
    setToast({ text, restore });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), ms);
  }, []);

  useEffect(() => {
    engineRef.current?.setModalSuspended(missionsOpen || bossesOpen || tdmOpen || codexArchetype !== null);
  }, [missionsOpen, bossesOpen, tdmOpen, codexArchetype]);

  // Mount Canvas2D Engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new SandboxEngine(
      canvas,
      (snap) => setHud(snap),
      (nextPhase) => setPhase(nextPhase)
    );
    engineRef.current = engine;
    engine.onFault = () => setArenaFault(true);
    engine.onNotice = (text) => showToast(text, undefined, 3500);
    engine.setDockCollapsed(true);

    // Restore saved settings (survive a killed tab)
    const saved = loadSettings();
    if (typeof saved.muted === 'boolean') {
      sound.muted = saved.muted;
      setMuted(saved.muted);
    }
    if (typeof saved.gore === 'boolean') engine.goreEnabled = saved.gore;
    if (typeof saved.speech === 'boolean') engine.speechEnabled = saved.speech;
    if (typeof saved.autoEvolve === 'boolean') engine.autoEvolve = saved.autoEvolve;
    if (typeof saved.timeScale === 'number' && Number.isFinite(saved.timeScale) && saved.timeScale > 0 && saved.timeScale <= 3) engine.timeScale = saved.timeScale;
    if (saved.arenaTheme === 'studio' || saved.arenaTheme === 'colosseum') engine.setArenaTheme(saved.arenaTheme);
    if (saved.team) {
      engine.selectedTeam = saved.team;
      setSelectedTeam(saved.team);
    }
    if (saved.archetype && ARCHETYPE_LIST.some((a) => a.id === saved.archetype)) {
      engine.selectedArchetype = saved.archetype;
      setSelectedArchetype(saved.archetype);
    }
    engine.startLoop();

    // One-time notice after a reload that followed a crash, offering the last arena back
    const crashMsg = consumeCrashToast();
    if (crashMsg) {
      const last = loadArena();
      showToast(crashMsg, last ?? undefined, 12000);
    }

    // Keep the sandbox lineup saved so a tab kill can restore it (cheap: every 5s and when the tab hides)
    const saveNow = () => {
      try {
        const snap = engine.getArenaSnapshot();
        if (snap) saveArena(snap);
      } catch {
        /* never let saving break the game */
      }
    };
    const saveTimer = window.setInterval(saveNow, 5000);
    const onHide = () => {
      if (document.visibilityState === 'hidden') saveNow();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', saveNow);

    // Check ?autostart=1
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.enterArena('skirmish', false);
    } else {
      document.body.dataset.state = 'title';
    }

    return () => {
      window.clearInterval(saveTimer);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', saveNow);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      engine.destroy();
      engineRef.current = null;
    };
  }, [showToast]);

  // Persist settings whenever they change (skip the first pass, which still holds pre-load defaults)
  const settingsPassRef = useRef(0);
  useEffect(() => {
    if (settingsPassRef.current++ === 0) return;
    saveSettings({ muted, gore: hud.goreEnabled, speech: hud.speechEnabled, autoEvolve: hud.autoEvolve, timeScale: hud.timeScale, arenaTheme: hud.arenaTheme, team: selectedTeam, archetype: selectedArchetype });
  }, [muted, hud.goreEnabled, hud.speechEnabled, hud.autoEvolve, hud.timeScale, hud.arenaTheme, selectedTeam, selectedArchetype]);

  const handleStart = useCallback(
    (preset: 'skirmish' | 'duel' | 'empty' | 'legends_5v5' = 'skirmish') => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setMissionsOpen(false);
      if (preset === 'legends_5v5') {
        lastPresetRef.current = preset;
        engineRef.current?.enterArena('empty');
        engineRef.current?.loadPreset(preset, false);
        return;
      }
      if (preset === 'duel') lastPresetRef.current = 'duel';
      else if (preset === 'skirmish') lastPresetRef.current = 'clash';
      engineRef.current?.enterArena(preset);
    },
    []
  );

  const handleStartMission = useCallback((missionId: string, customSquad?: ArchetypeId[]) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setMissionsOpen(false);
    setBossesOpen(false);
    setCodexArchetype(null);
    engineRef.current?.startMission(missionId, true, customSquad);
  }, []);

  const handleStartBossBattle = useCallback((bossBattleId: string) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setMissionsOpen(false);
    setBossesOpen(false);
    setCodexArchetype(null);
    setSelectedTeam('crimson');
    setToolMode('spawn');
    engineRef.current?.startBossBattle(bossBattleId, true);
  }, []);

  const handleStartTeamDeathmatch = useCallback(
    (playerTeam: ArchetypeId[], enemyTeam: ArchetypeId[]) => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      lastTdmRostersRef.current = { player: [...playerTeam], enemy: [...enemyTeam] };
      setTdmOpen(false);
      setMissionsOpen(false);
      setBossesOpen(false);
      setCodexArchetype(null);
      setSelectedTeam('crimson');
      setToolMode('spawn');
      engineRef.current?.startTeamDeathmatch(playerTeam, enemyTeam, true);
    },
    []
  );

  const handleGoHome = useCallback(() => {
    const eng = engineRef.current;
    setMissionsOpen(false);
    setBossesOpen(false);
    setTdmOpen(false);
    setCodexArchetype(null);
    if (!eng) return;
    eng.clearMissionState();
    eng.setPhase('title');
    eng.seedDemoShowcase();
  }, []);

  const handleAbandonMission = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.clearMissionState();
    eng.matchMode = false;
    eng.ffaMode = false;
    eng.winnerTeam = null;
    eng.winnerName = null;
    setMissionsOpen(true);
  }, []);

  const handleAbandonBossBattle = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.clearMissionState();
    eng.matchMode = false;
    eng.ffaMode = false;
    eng.winnerTeam = null;
    eng.winnerName = null;
    setBossesOpen(true);
  }, []);

  const handleAbandonTeamDeathmatch = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.clearMissionState();
    eng.matchMode = false;
    eng.ffaMode = false;
    eng.winnerTeam = null;
    eng.winnerName = null;
    setTdmOpen(true);
  }, []);

  const handleBeginBossFight = useCallback(() => {
    engineRef.current?.beginBossFight();
  }, []);

  const handleRefundBossUnit = useCallback(() => {
    engineRef.current?.refundLastBossUnit();
  }, []);

  const handleClearBossTeam = useCallback(() => {
    engineRef.current?.clearBossTeam();
  }, []);

  const handleSelectTeam = useCallback((team: TeamId) => {
    setSelectedTeam(team);
    if (engineRef.current) engineRef.current.selectedTeam = team;
  }, []);

  const handleSelectArchetype = useCallback((arch: ArchetypeId) => {
    setSelectedArchetype(arch);
    if (engineRef.current) engineRef.current.selectedArchetype = arch;
  }, []);

  const handleSelectTool = useCallback((mode: ToolMode) => {
    setToolMode(mode);
    if (engineRef.current) engineRef.current.toolMode = mode;
  }, []);

  const handleToggleSimPause = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (eng.activeBossBattleId && !eng.bossBattleStarted && eng.simPaused) {
      eng.beginBossFight();
      return;
    }
    eng.setSimPaused(!eng.simPaused);
    setHud((prev) => ({ ...prev, simPaused: eng.simPaused }));
  }, []);

  const handleChangeTimeScale = useCallback((scale: number) => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.timeScale = scale;
    setHud((prev) => ({ ...prev, timeScale: scale }));
  }, []);

  const handleLoadPreset = useCallback((preset: PresetId) => {
    lastPresetRef.current = preset;
    engineRef.current?.loadPreset(preset);
  }, []);

  const handleToggleMatchMode = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.matchMode = !eng.matchMode;
    eng.winnerTeam = null;
    eng.winnerName = null;
    setHud((prev) => ({ ...prev, matchMode: eng.matchMode, winnerTeam: null, winnerName: null }));
  }, []);

  const handleToggleFfaMode = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.ffaMode = !eng.ffaMode;
    eng.winnerTeam = null;
    eng.winnerName = null;
    setHud((prev) => ({ ...prev, ffaMode: eng.ffaMode, winnerTeam: null, winnerName: null }));
  }, []);

  const handleToggleGore = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.goreEnabled = !eng.goreEnabled;
    setHud((prev) => ({ ...prev, goreEnabled: eng.goreEnabled }));
  }, []);

  const handleToggleSpeech = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.speechEnabled = !eng.speechEnabled;
    setHud((prev) => ({ ...prev, speechEnabled: eng.speechEnabled }));
  }, []);

  const handleToggleAutoEvolve = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.autoEvolve = !eng.autoEvolve;
    setHud((prev) => ({ ...prev, autoEvolve: eng.autoEvolve }));
  }, []);

  const handleToggleArenaTheme = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const next = eng.arenaTheme === 'studio' ? 'colosseum' : 'studio';
    eng.setArenaTheme(next);
    setHud((prev) => ({ ...prev, arenaTheme: next }));
  }, []);

  const handleClearArena = useCallback(() => {
    engineRef.current?.clearArena();
  }, []);

  const handleToggleMute = useCallback(() => {
    sound.muted = !sound.muted;
    setMuted(sound.muted);
  }, []);

  const handleOpenPauseMenu = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (eng.phase === 'playing') {
      eng.setPhase('paused');
    } else if (eng.phase === 'paused') {
      eng.setPhase('playing');
    }
  }, []);

  const handleTriggerSpecial = useCallback((fighterId: number, idx: number) => {
    engineRef.current?.triggerSpecialManually(fighterId, idx);
  }, []);

  const handleTriggerEvolution = useCallback((fighterId: number) => {
    engineRef.current?.triggerEvolutionManually(fighterId);
  }, []);

  const handleToggleDockCollapsed = useCallback(() => {
    setDockCollapsed((prev) => {
      const next = !prev;
      engineRef.current?.setDockCollapsed(next);
      return next;
    });
  }, []);

  const handleOpenRoster = useCallback(() => {
    setRosterOpen(true);
  }, []);

  const handleCloseInspector = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.inspectedFighterId = null;
    }
    setHud((prev) => ({ ...prev, inspected: null }));
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;

      if (e.key === 'Escape') {
        if (rosterOpen) {
          setRosterOpen(false);
          return;
        }
        if (missionsOpen) {
          setMissionsOpen(false);
          return;
        }
        if (bossesOpen) {
          setBossesOpen(false);
          return;
        }
        if (tdmOpen) {
          setTdmOpen(false);
          return;
        }
        if (codexArchetype !== null) {
          setCodexArchetype(null);
          return;
        }
      }

      if (rosterOpen || missionsOpen || bossesOpen || tdmOpen || codexArchetype !== null) return;

      if (eng.phase === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStart('skirmish');
        }
        return;
      }

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (eng.phase === 'playing') {
          eng.setPhase('paused');
        } else if (eng.phase === 'paused') {
          eng.setPhase('playing');
        }
        return;
      }

      if (eng.phase !== 'playing') return;

      if (e.key === ' ') {
        e.preventDefault();
        handleToggleSimPause();
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      } else if (e.key.toLowerCase() === 'r') {
        if (eng.isTeamDeathmatchActive) {
          eng.restartTeamDeathmatch();
        } else if (eng.activeBossBattleId) {
          eng.startBossBattle(eng.activeBossBattleId, false);
        } else if (eng.activeMissionId) {
          eng.startMission(eng.activeMissionId, false);
        } else {
          eng.loadPreset(lastPresetRef.current);
        }
      } else if (e.key >= '1' && e.key <= '8') {
        const idx = Number(e.key) - 1;
        const arch = ARCHETYPE_LIST[idx];
        if (arch) {
          handleSelectArchetype(arch.id);
          handleSelectTool('spawn');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleStart,
    handleToggleSimPause,
    handleToggleMute,
    handleSelectArchetype,
    handleSelectTool,
    codexArchetype,
    missionsOpen,
    bossesOpen,
    tdmOpen,
    rosterOpen,
  ]);

  return (
    <ArenaErrorBoundary onRecover={() => engineRef.current?.clearArena()}>
      <main className="h-dvh w-screen flex flex-col overflow-hidden bg-[#0b0d12]">
        {/* Top Arena Viewport: strictly above BottomSpawnerDock */}
        <div className="flex-1 min-h-0 relative overflow-hidden">
          <canvas
            ref={canvasRef}
            data-testid="arena-canvas"
            onContextMenu={(e) => e.preventDefault()}
            onPointerMove={(e) => engineRef.current?.onPointerMove(e.clientX, e.clientY)}
            onPointerDown={(e) => engineRef.current?.onPointerDown(e.clientX, e.clientY, e.button)}
            onPointerUp={() => engineRef.current?.onPointerUp()}
            onPointerLeave={() => engineRef.current?.onPointerLeave()}
            className="block w-full h-full cursor-crosshair touch-none"
          />

          {arenaFault && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
              <div className="max-w-sm w-full bg-[#121621] border border-amber-500/40 rounded-lg p-5 flex flex-col gap-3 text-stone-100">
                <h2 className="font-display text-xl font-bold text-amber-300">Arena paused after an error</h2>
                <p className="text-sm text-stone-300">The arena stopped itself instead of reloading the page. Recover to clear the arena and keep playing.</p>
                <button
                  type="button"
                  onClick={() => {
                    setArenaFault(false);
                    engineRef.current?.recoverFromFault();
                  }}
                  className="self-start px-4 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm rounded cursor-pointer"
                >
                  Recover arena
                </button>
              </div>
            </div>
          )}

          {toast && (
            <div role="status" data-testid="app-toast" className="absolute left-1/2 -translate-x-1/2 bottom-3 z-50 max-w-[92vw] w-[26rem] bg-[#121621]/95 border border-amber-500/40 rounded-lg px-3 py-2 text-xs text-stone-100 shadow-xl flex items-center gap-2">
              <span className="flex-1">{toast.text}</span>
              {toast.restore && (
                <button
                  type="button"
                  onClick={() => {
                    const snap = toast.restore!;
                    setToast(null);
                    engineRef.current?.restoreArenaSnapshot(snap);
                  }}
                  className="shrink-0 px-2 py-1 bg-amber-500 text-stone-950 font-bold rounded cursor-pointer"
                >
                  Restore arena
                </button>
              )}
              <button type="button" aria-label="Dismiss" onClick={() => setToast(null)} className="shrink-0 px-1.5 text-stone-400 hover:text-white cursor-pointer">
                ✕
              </button>
            </div>
          )}

          {phase === 'title' && (
            <TitleScreen
              onStart={handleStart}
              onOpenMissions={() => setMissionsOpen(true)}
              onOpenBossBattles={() => setBossesOpen(true)}
              onOpenTeamDeathmatch={() => setTdmOpen(true)}
              onOpenCodex={(id) => setCodexArchetype(id ?? 'ren_aldarae')}
              onOpenCrashLog={() => setCrashLogOpen(true)}
            />
          )}

          {phase !== 'title' && (
            <HudOverlay
              hud={hud}
              selectedTeam={selectedTeam}
              selectedArchetype={selectedArchetype}
              toolMode={toolMode}
              muted={muted}
              onSelectTeam={handleSelectTeam}
              onSelectArchetype={handleSelectArchetype}
              onSelectTool={handleSelectTool}
              onToggleSimPause={handleToggleSimPause}
              onChangeTimeScale={handleChangeTimeScale}
              onLoadPreset={handleLoadPreset}
              onToggleMatchMode={handleToggleMatchMode}
              onToggleFfaMode={handleToggleFfaMode}
              onToggleGore={handleToggleGore}
              onToggleSpeech={handleToggleSpeech}
              onToggleAutoEvolve={handleToggleAutoEvolve}
              onToggleArenaTheme={handleToggleArenaTheme}
              onClearArena={handleClearArena}
              onToggleMute={handleToggleMute}
              onOpenPauseMenu={handleOpenPauseMenu}
              onOpenCodex={(id) => setCodexArchetype(id ?? selectedArchetype)}
              onOpenMissions={() => setMissionsOpen(true)}
              onAbandonMission={handleAbandonMission}
              onOpenBossBattles={() => setBossesOpen(true)}
              onAbandonBossBattle={handleAbandonBossBattle}
              onOpenTeamDeathmatch={() => setTdmOpen(true)}
              onAbandonTeamDeathmatch={handleAbandonTeamDeathmatch}
              onBeginBossFight={handleBeginBossFight}
              onRefundBossUnit={handleRefundBossUnit}
              onClearBossTeam={handleClearBossTeam}
              onGoHome={handleGoHome}
              onTriggerSpecial={handleTriggerSpecial}
              onTriggerEvolution={handleTriggerEvolution}
              onCloseInspector={handleCloseInspector}
              rosterOpen={rosterOpen}
              onSetRosterOpen={setRosterOpen}
              onOpenCrashLog={() => setCrashLogOpen(true)}
            />
          )}
        </div>

        {/* Docked Bottom Fighters Spawner Menu: never overlaps canvas */}
        {phase !== 'title' && (
          <div className="shrink-0 relative z-20">
            <BottomSpawnerDock
              bossBattleId={hud.bossBattleId}
              bossUnitsUsed={hud.bossUnitsUsed}
              bossUnitsMax={hud.bossUnitsMax}
              bossBudgetSpent={hud.bossBudgetSpent}
              bossBudgetTotal={hud.bossBudgetTotal}
              selectedTeam={selectedTeam}
              selectedArchetype={selectedArchetype}
              toolMode={toolMode}
              dockCollapsed={dockCollapsed}
              onToggleDockCollapsed={handleToggleDockCollapsed}
              onSelectTeam={handleSelectTeam}
              onSelectArchetype={handleSelectArchetype}
              onSelectTool={handleSelectTool}
              onOpenRoster={handleOpenRoster}
            />
          </div>
        )}

      {missionsOpen && (
        <MissionsModal
          onClose={() => setMissionsOpen(false)}
          onGoHome={handleGoHome}
          onStartMission={handleStartMission}
        />
      )}

      {bossesOpen && (
        <BossBattlesModal
          onClose={() => setBossesOpen(false)}
          onGoHome={handleGoHome}
          onStartBossBattle={handleStartBossBattle}
        />
      )}

      {tdmOpen && (
        <TeamDeathmatchModal
          initialPlayerRoster={lastTdmRostersRef.current?.player}
          initialEnemyRoster={lastTdmRostersRef.current?.enemy}
          onClose={() => setTdmOpen(false)}
          onGoHome={handleGoHome}
          onStartTeamDeathmatch={handleStartTeamDeathmatch}
        />
      )}

      {codexArchetype !== null && (
        <CharacterInfoModal
          initialArchetypeId={codexArchetype}
          onClose={() => setCodexArchetype(null)}
          onSelectToSpawn={(id) => {
            handleSelectArchetype(id);
            handleSelectTool('spawn');
            setCodexArchetype(null);
            if (phase === 'title' && engineRef.current) {
              engineRef.current.enterArena('empty');
              const b = engineRef.current.getBounds();
              engineRef.current.spawnFighter(id, 'crimson', (b.left + b.right) * 0.5, b.floorY - 90, 1);
            }
          }}
        />
      )}

      {crashLogOpen && <CrashLogModal onClose={() => setCrashLogOpen(false)} />}

      {phase === 'paused' && (
        <PauseModal
          onResume={() => engineRef.current?.setPhase('playing')}
          onRestart={() => {
            const eng = engineRef.current;
            if (!eng) return;
            if (eng.isTeamDeathmatchActive) {
              eng.restartTeamDeathmatch();
            } else if (eng.activeBossBattleId) {
              eng.startBossBattle(eng.activeBossBattleId);
            } else if (eng.activeMissionId) {
              eng.startMission(eng.activeMissionId);
            } else {
              eng.setPhase('playing');
              eng.loadPreset(lastPresetRef.current);
            }
          }}
          onOpenMissions={() => {
            engineRef.current?.setPhase('playing');
            setMissionsOpen(true);
          }}
          onOpenBossBattles={() => {
            engineRef.current?.setPhase('playing');
            setBossesOpen(true);
          }}
          onOpenTeamDeathmatch={() => {
            engineRef.current?.setPhase('playing');
            setTdmOpen(true);
          }}
          onResetEmpty={() => {
            engineRef.current?.clearArena();
            engineRef.current?.setPhase('playing');
          }}
          onTitle={handleGoHome}
        />
      )}

      {phase === 'gameover' && (
        <VictoryModal
          hud={hud}
          onRematch={() => {
            const eng = engineRef.current;
            if (!eng) return;
            if (eng.isTeamDeathmatchActive) {
              eng.restartTeamDeathmatch();
            } else if (eng.activeBossBattleId) {
              eng.startBossBattle(eng.activeBossBattleId);
            } else if (eng.activeMissionId) {
              eng.startMission(eng.activeMissionId);
            } else {
              eng.setPhase('playing');
              eng.loadPreset(lastPresetRef.current);
            }
          }}
          onContinueSandbox={() => {
            if (engineRef.current) {
              engineRef.current.clearMissionState();
              engineRef.current.matchMode = false;
              engineRef.current.winnerTeam = null;
              engineRef.current.winnerName = null;
              engineRef.current.setPhase('playing');
            }
          }}
          onOpenMissions={() => setMissionsOpen(true)}
          onOpenBossBattles={() => setBossesOpen(true)}
          onOpenTeamDeathmatch={() => setTdmOpen(true)}
          onNextMission={handleStartMission}
          onNextBossBattle={handleStartBossBattle}
          onTitle={handleGoHome}
        />
      )}
      </main>
    </ArenaErrorBoundary>
  );
}
