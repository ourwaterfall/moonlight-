import { ARCHETYPES } from './archetypes';
import { ArchetypeId, TeamDeathmatchHudState, TeamDeathmatchSlotState } from './types';

export const MAX_TDM_TEAM_SIZE = 3;

export type TeamDeathmatchState = TeamDeathmatchHudState;

export function createTeamDeathmatchState(
  playerRoster: ArchetypeId[],
  enemyRoster: ArchetypeId[]
): TeamDeathmatchHudState {
  const defaultPlayer: ArchetypeId[] = ['aurel_vane', 'ren_aldarae', 'vessa_thorne'];
  const defaultEnemy: ArchetypeId[] = ['veyran_korr', 'nyx_calloran', 'doran_kesh'];
  const safePlayer = (playerRoster.length > 0 ? playerRoster : defaultPlayer).slice(
    0,
    MAX_TDM_TEAM_SIZE
  );
  const safeEnemy = (enemyRoster.length > 0 ? enemyRoster : defaultEnemy).slice(
    0,
    MAX_TDM_TEAM_SIZE
  );

  const toSlot = (id: ArchetypeId, idx: number): TeamDeathmatchSlotState => {
    const def = ARCHETYPES[id];
    return {
      archetypeId: id,
      status: idx === 0 ? 'active' : 'queued',
      maxHp: def.maxHp,
      hp: def.maxHp,
      kills: 0,
      fighterId: null,
    };
  };

  return {
    active: true,
    playerTeam: safePlayer.map(toSlot),
    enemyTeam: safeEnemy.map(toSlot),
    playerCurrentIndex: 0,
    enemyCurrentIndex: 0,
    roundNumber: 1,
    elapsed: 0,
    winner: null,
  };
}

export interface AdvanceRelayResult {
  nextArchetypeId: ArchetypeId | null;
  nextSlot: TeamDeathmatchSlotState | null;
  nextIndex: number;
  teamWiped: boolean;
  remainingCount: number;
}

/** Marks the knocked-out side's active contender KO and promotes the next queued reserve (1 fighter per side active). */
export function advanceTeamDeathmatchOnKo(
  state: TeamDeathmatchHudState,
  koTeam: 'crimson' | 'azure'
): AdvanceRelayResult {
  const slots = koTeam === 'crimson' ? state.playerTeam : state.enemyTeam;
  const curIdx = koTeam === 'crimson' ? state.playerCurrentIndex : state.enemyCurrentIndex;

  if (slots[curIdx]) {
    slots[curIdx].status = 'ko';
    slots[curIdx].hp = 0;
  }

  const nextIdx = slots.findIndex((s, i) => i > curIdx && s.status === 'queued');
  if (nextIdx === -1) {
    state.winner = koTeam === 'crimson' ? 'azure' : 'crimson';
    return {
      nextArchetypeId: null,
      nextSlot: null,
      nextIndex: curIdx,
      teamWiped: true,
      remainingCount: 0,
    };
  }

  slots[nextIdx].status = 'active';
  slots[nextIdx].hp = slots[nextIdx].maxHp;
  if (koTeam === 'crimson') {
    state.playerCurrentIndex = nextIdx;
  } else {
    state.enemyCurrentIndex = nextIdx;
  }
  state.roundNumber += 1;

  const remainingCount = slots.filter((s) => s.status !== 'ko').length;
  return {
    nextArchetypeId: slots[nextIdx].archetypeId,
    nextSlot: slots[nextIdx],
    nextIndex: nextIdx,
    teamWiped: false,
    remainingCount,
  };
}

export function cloneTeamDeathmatchSnapshot(state: TeamDeathmatchHudState | null): TeamDeathmatchHudState | null {
  if (!state) return null;
  return {
    ...state,
    playerTeam: state.playerTeam.map((s) => ({ ...s })),
    enemyTeam: state.enemyTeam.map((s) => ({ ...s })),
  };
}
