import React from 'react';
import { Home, Star } from 'lucide-react';
import { ARCHETYPES } from '../game/archetypes';
import { BOSS_BATTLES } from '../game/bossBattles';
import { MISSIONS } from '../game/missions';
import { HudSnapshot, TEAM_META } from '../game/types';
import { FighterPortrait } from './FighterPortrait';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenMissions: () => void;
  onOpenBossBattles: () => void;
  onOpenTeamDeathmatch?: () => void;
  onResetEmpty: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onOpenMissions,
  onOpenBossBattles,
  onOpenTeamDeathmatch,
  onResetEmpty,
  onTitle,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4"
    >
      <div className="w-full max-w-sm max-h-[90dvh] overflow-y-auto bg-[#121620] border border-white/15 rounded-md p-4 sm:p-6 shadow-2xl flex flex-col gap-4 sm:gap-5">
        <div>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-stone-100">
            ARENA PAUSED
          </h2>
          <p className="text-sm text-stone-400 mt-1">
            Simulation suspended. Resume combat, switch missions, or reset the arena.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm rounded transition-colors cursor-pointer"
          >
            Resume Battle
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 px-4 bg-[#1b202c] hover:bg-[#232938] text-stone-100 border border-white/10 font-semibold text-sm rounded transition-colors cursor-pointer"
          >
            Restart Current Match
          </button>
          {onOpenTeamDeathmatch && (
            <button
              type="button"
              onClick={onOpenTeamDeathmatch}
              className="w-full py-2.5 px-4 bg-[#111d29] hover:bg-[#192b3d] text-cyan-200 border border-cyan-500/35 font-semibold text-sm rounded transition-colors cursor-pointer"
            >
              Team Deathmatch (3v3 Relay)
            </button>
          )}
          <button
            type="button"
            onClick={onOpenMissions}
            className="w-full py-2.5 px-4 bg-[#1b202c] hover:bg-[#232938] text-amber-300 border border-amber-500/30 font-semibold text-sm rounded transition-colors cursor-pointer"
          >
            Fight Missions Campaign
          </button>
          <button
            type="button"
            onClick={onOpenBossBattles}
            className="w-full py-2.5 px-4 bg-[#201216] hover:bg-[#2c171d] text-red-200 border border-red-500/35 font-semibold text-sm rounded transition-colors cursor-pointer"
          >
            Boss Battles (Team Raid)
          </button>
          <button
            type="button"
            onClick={onResetEmpty}
            className="w-full py-2.5 px-4 bg-red-500/15 hover:bg-red-500/25 text-red-200 border border-red-500/35 font-semibold text-sm rounded transition-colors cursor-pointer"
          >
            Reset All (Empty Arena)
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2.5 px-4 bg-[#171b24] hover:bg-white/10 text-stone-200 border border-white/10 font-semibold text-sm rounded transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Home size={14} />
            <span>Go Home</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface VictoryModalProps {
  hud: HudSnapshot;
  onRematch: () => void;
  onContinueSandbox: () => void;
  onOpenMissions: () => void;
  onOpenBossBattles: () => void;
  onOpenTeamDeathmatch?: () => void;
  onNextMission: (nextId: string) => void;
  onNextBossBattle: (nextId: string) => void;
  onTitle: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  hud,
  onRematch,
  onContinueSandbox,
  onOpenMissions,
  onOpenBossBattles,
  onOpenTeamDeathmatch,
  onNextMission,
  onNextBossBattle,
  onTitle,
}) => {
  const tdm = hud.teamDeathmatch;
  const isTeamDeathmatch = tdm?.active === true;

  const isBossBattle = hud.bossBattleId !== null;
  const bossIdx = isBossBattle
    ? BOSS_BATTLES.findIndex((b) => b.id === hud.bossBattleId)
    : -1;
  const nextBoss =
    bossIdx >= 0 && bossIdx + 1 < BOSS_BATTLES.length ? BOSS_BATTLES[bossIdx + 1] : null;

  const isMission = hud.missionId !== null;
  const missionIdx = isMission
    ? MISSIONS.findIndex((m) => m.id === hud.missionId)
    : -1;
  const nextMission =
    missionIdx >= 0 && missionIdx + 1 < MISSIONS.length
      ? MISSIONS[missionIdx + 1]
      : null;

  const winner = hud.winnerTeam ?? 'crimson';
  const meta = TEAM_META[winner];
  const crimsonStats = hud.teams.find((t) => t.team === 'crimson');
  const winnerStats = hud.teams.find((t) => t.team === winner);

  if (isTeamDeathmatch && tdm) {
    const won = (tdm.winner ?? winner) === 'crimson';
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={won ? 'Team Deathmatch Victory' : 'Team Deathmatch Defeat'}
        data-testid="tdm-result-modal"
        className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      >
        <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-[#121620] border border-cyan-500/40 rounded-md p-4 sm:p-6 shadow-2xl flex flex-col gap-4">
          <div>
            <span
              className="text-xs font-bold tracking-wider uppercase"
              style={{ color: won ? '#4ade80' : '#ef4444' }}
            >
              {won ? 'Relay Squad Victorious' : 'Your Squad Eliminated'}
            </span>
            <h2 className="font-display text-4xl font-extrabold tracking-tight text-stone-100 mt-1 leading-none">
              {won ? 'TEAM DEATHMATCH WON' : 'OPPONENT PREVAILS'}
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-[#0b0d12] border border-white/10 rounded p-3">
              <div className="text-[11px] text-stone-400">Rounds</div>
              <div className="font-mono-num text-xl font-bold text-cyan-300 mt-0.5">
                {tdm.roundNumber}
              </div>
            </div>
            <div className="bg-[#0b0d12] border border-white/10 rounded p-3">
              <div className="text-[11px] text-stone-400">Total KOs</div>
              <div className="font-mono-num text-xl font-bold text-stone-100 mt-0.5">
                {hud.totalKills}
              </div>
            </div>
            <div className="bg-[#0b0d12] border border-white/10 rounded p-3">
              <div className="text-[11px] text-stone-400">Match Time</div>
              <div className="font-mono-num text-xl font-bold text-stone-100 mt-0.5">
                {tdm.elapsed.toFixed(1)}s
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="bg-[#0b0d12] border border-red-500/25 rounded p-2.5 flex flex-col gap-1.5">
              <div className="text-[11px] font-bold uppercase text-red-400">Your Team (Crimson)</div>
              {tdm.playerTeam.map((slot, idx) => (
                <div key={`${slot.archetypeId}-${idx}`} className="flex items-center gap-2 text-xs">
                  <FighterPortrait archetypeId={slot.archetypeId} size={22} className="rounded-xs shrink-0" />
                  <span className="truncate flex-1 text-stone-200 font-semibold">
                    {ARCHETYPES[slot.archetypeId].name}
                  </span>
                  <span className={`font-mono-num text-[10px] font-bold ${slot.status === 'ko' ? 'text-red-400' : 'text-emerald-300'}`}>
                    {slot.status === 'ko' ? 'KO' : slot.status === 'active' ? `${slot.hp}HP` : 'Ready'}
                  </span>
                </div>
              ))}
            </div>
            <div className="bg-[#0b0d12] border border-sky-500/25 rounded p-2.5 flex flex-col gap-1.5">
              <div className="text-[11px] font-bold uppercase text-sky-400">Opponent Team (Azure)</div>
              {tdm.enemyTeam.map((slot, idx) => (
                <div key={`${slot.archetypeId}-${idx}`} className="flex items-center gap-2 text-xs">
                  <FighterPortrait archetypeId={slot.archetypeId} size={22} className="rounded-xs shrink-0" />
                  <span className="truncate flex-1 text-stone-200 font-semibold">
                    {ARCHETYPES[slot.archetypeId].name}
                  </span>
                  <span className={`font-mono-num text-[10px] font-bold ${slot.status === 'ko' ? 'text-red-400' : 'text-sky-300'}`}>
                    {slot.status === 'ko' ? 'KO' : slot.status === 'active' ? `${slot.hp}HP` : 'Ready'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onRematch}
              className="flex-1 py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              Rematch
            </button>
            {onOpenTeamDeathmatch && (
              <button
                type="button"
                onClick={onOpenTeamDeathmatch}
                className="py-2.5 px-3.5 bg-[#111d29] hover:bg-[#192b3d] text-cyan-200 border border-cyan-500/35 font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                Edit Teams
              </button>
            )}
            <button
              type="button"
              onClick={onTitle}
              className="flex items-center gap-1.5 py-2.5 px-3.5 bg-[#171b24] hover:bg-white/10 text-stone-200 border border-white/10 font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home size={14} />
              <span>Go Home</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isBossBattle) {
    const won = hud.bossVictory === true;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={won ? 'Boss Slain' : 'Boss Defeated Your Team'}
        data-testid="boss-result-modal"
        className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      >
        <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-[#121620] border border-red-500/35 rounded-md p-4 sm:p-6 shadow-2xl flex flex-col gap-4 sm:gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span
                className="text-xs font-bold tracking-wider uppercase"
                style={{ color: won ? '#4ade80' : '#ef4444' }}
              >
                {won ? 'Boss Slain' : 'Team Wiped Out'}
              </span>
              <h2 className="font-display text-4xl font-extrabold tracking-tight text-stone-100 mt-1 leading-none">
                {won ? 'BOSS CONQUERED' : 'BOSS PREVAILS'}
              </h2>
              <p className="text-xs text-stone-400 mt-1.5">{hud.bossBattleTitle}</p>
            </div>

            {won && (
              <div className="flex items-center gap-1 pt-1 shrink-0">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    size={20}
                    className={
                      s <= hud.missionStars
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-stone-700'
                    }
                  />
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-[#0b0d12] border border-white/10 rounded p-3">
              <div className="text-[11px] text-stone-400">Clear Time</div>
              <div className="font-mono-num text-xl font-bold text-stone-100 mt-0.5">
                {hud.missionElapsed.toFixed(1)}s
              </div>
            </div>
            <div className="bg-[#0b0d12] border border-white/10 rounded p-3">
              <div className="text-[11px] text-stone-400">Team Used</div>
              <div className="font-mono-num text-xl font-bold text-sky-300 mt-0.5">
                {hud.bossUnitsUsed}/{hud.bossUnitsMax}
              </div>
            </div>
            <div className="bg-[#0b0d12] border border-white/10 rounded p-3">
              <div className="text-[11px] text-stone-400">Crimson HP</div>
              <div className="font-mono-num text-xl font-bold text-stone-100 mt-0.5">
                {Math.round(crimsonStats?.totalHp ?? 0)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {won && nextBoss ? (
              <button
                type="button"
                data-start="true"
                onClick={() => onNextBossBattle(nextBoss.id)}
                className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-500 text-white font-bold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                Next: {nextBoss.title}
              </button>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={onRematch}
                className="flex-1 py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                {won ? 'Replay Boss' : 'Retry Boss'}
              </button>
            )}

            {won && nextBoss && (
              <button
                type="button"
                onClick={onRematch}
                className="py-2.5 px-3.5 bg-[#1b202c] hover:bg-[#232938] text-stone-200 border border-white/10 font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                Replay
              </button>
            )}

            <button
              type="button"
              onClick={onOpenBossBattles}
              className="py-2.5 px-3.5 bg-[#201216] hover:bg-[#2c171d] text-red-200 border border-red-500/35 font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              All Bosses
            </button>

            <button
              type="button"
              onClick={onTitle}
              className="flex items-center gap-1.5 py-2.5 px-3.5 bg-[#171b24] hover:bg-white/10 text-stone-200 border border-white/10 font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home size={14} />
              <span>Go Home</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isMission) {
    const won = hud.missionVictory === true;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={won ? 'Mission Cleared' : 'Mission Failed'}
        data-testid="mission-result-modal"
        className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-4"
      >
        <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-[#121620] border border-white/15 rounded-md p-4 sm:p-6 shadow-2xl flex flex-col gap-4 sm:gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span
                className="text-xs font-bold tracking-wider uppercase"
                style={{ color: won ? '#4ade80' : '#ef4444' }}
              >
                {won ? 'Mission Cleared' : 'Mission Failed'}
              </span>
              <h2 className="font-display text-4xl font-extrabold tracking-tight text-stone-100 mt-1 leading-none">
                {won ? 'VICTORY ACHIEVED' : 'DEFEAT IN THE PIT'}
              </h2>
              <p className="text-xs text-stone-400 mt-1.5">{hud.missionTitle}</p>
            </div>

            {won && (
              <div className="flex items-center gap-1 pt-1 shrink-0">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    size={20}
                    className={
                      s <= hud.missionStars
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-stone-700'
                    }
                  />
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-[#0b0d12] border border-white/10 rounded p-3">
              <div className="text-[11px] text-stone-400">Clear Time</div>
              <div className="font-mono-num text-xl font-bold text-stone-100 mt-0.5">
                {hud.missionElapsed.toFixed(1)}s
              </div>
            </div>
            <div className="bg-[#0b0d12] border border-white/10 rounded p-3">
              <div className="text-[11px] text-stone-400">Total KOs</div>
              <div className="font-mono-num text-xl font-bold text-stone-100 mt-0.5">
                {hud.totalKills}
              </div>
            </div>
            <div className="bg-[#0b0d12] border border-white/10 rounded p-3">
              <div className="text-[11px] text-stone-400">Crimson HP</div>
              <div className="font-mono-num text-xl font-bold text-stone-100 mt-0.5">
                {Math.round(crimsonStats?.totalHp ?? 0)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {won && nextMission ? (
              <button
                type="button"
                data-start="true"
                onClick={() => onNextMission(nextMission.id)}
                className="flex-1 py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                Next: {nextMission.title}
              </button>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={onRematch}
                className="flex-1 py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                {won ? 'Replay Mission' : 'Retry Mission'}
              </button>
            )}

            {won && nextMission && (
              <button
                type="button"
                onClick={onRematch}
                className="py-2.5 px-3.5 bg-[#1b202c] hover:bg-[#232938] text-stone-200 border border-white/10 font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                Replay
              </button>
            )}

            <button
              type="button"
              onClick={onOpenMissions}
              className="py-2.5 px-3.5 bg-[#1b202c] hover:bg-[#232938] text-amber-300 border border-amber-500/30 font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              Missions
            </button>

            <button
              type="button"
              onClick={onTitle}
              className="flex items-center gap-1.5 py-2.5 px-3.5 bg-[#171b24] hover:bg-white/10 text-stone-200 border border-white/10 font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home size={14} />
              <span>Go Home</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Match Complete"
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4"
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-[#121620] border border-white/15 rounded-md p-4 sm:p-6 shadow-2xl flex flex-col gap-4 sm:gap-5">
        <div>
          <span
            className="text-xs font-bold tracking-wider uppercase"
            style={{ color: meta.color }}
          >
            {hud.ffaMode ? 'Free-For-All Champion' : 'Match Victory'}
          </span>
          <h2 className="font-display text-4xl font-extrabold tracking-tight text-stone-100 mt-1">
            {hud.ffaMode && hud.winnerName
              ? `${hud.winnerName.toUpperCase()} PREVAILS`
              : `${meta.label.toUpperCase()} PREVAILS`}
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-[#0b0d12] border border-white/10 rounded p-3">
            <div className="text-[11px] text-stone-400">Survivors</div>
            <div className="font-mono-num text-xl font-bold text-stone-100 mt-0.5">
              {winnerStats?.aliveCount ?? 0}
            </div>
          </div>
          <div className="bg-[#0b0d12] border border-white/10 rounded p-3">
            <div className="text-[11px] text-stone-400">Total KOs</div>
            <div className="font-mono-num text-xl font-bold text-stone-100 mt-0.5">
              {hud.totalKills}
            </div>
          </div>
          <div className="bg-[#0b0d12] border border-white/10 rounded p-3">
            <div className="text-[11px] text-stone-400">HP Left</div>
            <div className="font-mono-num text-xl font-bold text-stone-100 mt-0.5">
              {Math.round(winnerStats?.totalHp ?? 0)}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-start="true"
            onClick={onRematch}
            className="flex-1 py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            Rematch
          </button>
          <button
            type="button"
            onClick={onContinueSandbox}
            className="flex-1 py-2.5 px-4 bg-[#1b202c] hover:bg-[#232938] text-stone-100 border border-white/10 font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            Keep Spawning
          </button>
          <button
            type="button"
            onClick={onOpenMissions}
            className="py-2.5 px-3.5 bg-[#1b202c] hover:bg-[#232938] text-amber-300 border border-amber-500/30 font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            Missions
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="flex items-center gap-1.5 py-2.5 px-3.5 bg-[#171b24] hover:bg-white/10 text-stone-200 border border-white/10 font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home size={14} />
            <span>Home</span>
          </button>
        </div>
      </div>
    </div>
  );
};
