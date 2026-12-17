import { ANIME_INSPIRED_LIST, ARCHETYPE_LIST, ASCENDED_LIST, ELDRITCH_LIST, matchesFighterSearch, CREATURE_LIST } from './archetypes';
import { getRarity, RARITY_META, rarityRank } from './rarity';
import type { ArchetypeDef } from './types';

/** Spawn/codex categories shared by every roster picker. */
export type RosterGroupId = 'all' | 'anime_inspired' | 'ascended' | 'eldritch' | 'creatures';

export interface RosterGroup {
  id: RosterGroupId;
  label: string;
  groupTitle: string;
  /** Tailwind text colour class for the group heading. */
  tone: string;
  list: ArchetypeDef[];
}

export const ROSTER_GROUPS: RosterGroup[] = [
  { id: 'all', label: 'All', groupTitle: 'All Fighters & Creatures', tone: 'text-amber-400', list: ARCHETYPE_LIST },
  { id: 'anime_inspired', label: 'Anime-Style', groupTitle: 'Anime-Style Originals', tone: 'text-cyan-300', list: ANIME_INSPIRED_LIST },
  { id: 'ascended', label: 'Ascended', groupTitle: 'The Ascended', tone: 'text-yellow-300', list: ASCENDED_LIST },
  { id: 'eldritch', label: 'Eldritch', groupTitle: 'Eldritch & Horror', tone: 'text-fuchsia-400', list: ELDRITCH_LIST },
  { id: 'creatures', label: 'Creatures', groupTitle: 'Creatures', tone: 'text-lime-300', list: CREATURE_LIST },
];

export function groupOf(def: ArchetypeDef): RosterGroupId {
  if (def.isCreature) return 'creatures';
  if (def.isAscended) return 'ascended';
  if (def.isEldritch) return 'eldritch';
  return 'anime_inspired';
}

export function groupLabel(def: ArchetypeDef): string {
  return ROSTER_GROUPS.find((g) => g.id === groupOf(def))?.label ?? 'Fighter';
}

/** A group's entries filtered by a search query, strongest rarity first for fighters, weakest first for creatures. */
export function filterRoster(groupId: RosterGroupId, query: string, opts: { fightersOnly?: boolean } = {}): ArchetypeDef[] {
  const group = ROSTER_GROUPS.find((g) => g.id === groupId) ?? ROSTER_GROUPS[0];
  let base = group.list;
  if (opts.fightersOnly) base = base.filter((a) => !a.isCreature);
  const q = query.trim();
  return q ? base.filter((a) => matchesFighterSearch(a, q) || RARITY_META[getRarity(a)].label.toLowerCase().includes(q.toLowerCase())) : base;
}

export function rosterCounts(opts: { fightersOnly?: boolean } = {}): Record<RosterGroupId, number> {
  const out = {} as Record<RosterGroupId, number>;
  for (const g of ROSTER_GROUPS) out[g.id] = opts.fightersOnly ? g.list.filter((a) => !a.isCreature).length : g.list.length;
  return out;
}

export function byRarity(list: ArchetypeDef[]): ArchetypeDef[] {
  return [...list].sort((p, q) => rarityRank(getRarity(q)) - rarityRank(getRarity(p)));
}
