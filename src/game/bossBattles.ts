import { getArchetypeCost } from './missions';
import { ArchetypeId, TeamId } from './types';

export type BossDifficulty = 'Challenger' | 'Overlord' | 'Cataclysm' | 'Apocalypse';

export interface BossUnitSpec {
  archetypeId: ArchetypeId;
  team: TeamId;
  offsetX: number;
  hpMultiplier: number;
  damageMultiplier: number;
  isBoss: boolean;
}

export interface BossBattleDef {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  difficulty: BossDifficulty;
  maxUnits: number;
  budget: number;
  description: string;
  featuredBossArchetype: ArchetypeId;
  bosses: BossUnitSpec[];
}

export interface BossProgressEntry {
  completed: boolean;
  stars: number; // 1..3
  bestTimeSec: number;
}

export type BossProgressMap = Record<string, BossProgressEntry>;

const BOSS_PROGRESS_KEY = 'brawlforge_boss_progress_v3';

export const BOSS_BATTLES: BossBattleDef[] = [
  {
    id: 'boss_01',
    number: 1,
    title: 'Gate of the Drowned',
    subtitle: 'Leviathan Rising',
    difficulty: 'Challenger',
    maxUnits: 5,
    budget: 700,
    description:
      'The arena floods and the water goes very still. The Megatooth Leviathan is underneath. Spawn up to 5 fighters within 700g and keep your feet dry.',
    featuredBossArchetype: 'megatooth_leviathan',
    bosses: [
      { archetypeId: 'megatooth_leviathan', team: 'amber', offsetX: 200, hpMultiplier: 1.3, damageMultiplier: 1.0, isBoss: true },
    ],
  },
  {
    id: 'boss_02',
    number: 2,
    title: 'Lights Die',
    subtitle: 'The Endless Night',
    difficulty: 'Challenger',
    maxUnits: 5,
    budget: 720,
    description:
      'Every lamp in the arena gutters out at once. Something with too many arms drifts in from the dark.',
    featuredBossArchetype: 'endless_night',
    bosses: [
      { archetypeId: 'endless_night', team: 'amber', offsetX: 220, hpMultiplier: 1.3, damageMultiplier: 1.0, isBoss: true },
    ],
  },
  {
    id: 'boss_03',
    number: 3,
    title: 'King of Bones',
    subtitle: 'Tyrant Hunt',
    difficulty: 'Challenger',
    maxUnits: 5,
    budget: 740,
    description:
      'The Gravejaw Tyrant has claimed the arena as its hunting ground. Bring fighters who can take one bite.',
    featuredBossArchetype: 'gravejaw_tyrant',
    bosses: [
      { archetypeId: 'gravejaw_tyrant', team: 'amber', offsetX: 220, hpMultiplier: 1.4, damageMultiplier: 1.0, isBoss: true },
    ],
  },
  {
    id: 'boss_04',
    number: 4,
    title: 'Hull Breaker',
    subtitle: 'Mosasaur and Eel',
    difficulty: 'Overlord',
    maxUnits: 6,
    budget: 900,
    description:
      'The Tidewyrm Mosasaur rolls through the flooded floor with a Stormcoil Eel lighting the water.',
    featuredBossArchetype: 'tidewyrm_mosasaur',
    bosses: [
      { archetypeId: 'tidewyrm_mosasaur', team: 'amber', offsetX: 190, hpMultiplier: 1.5, damageMultiplier: 1.05, isBoss: true },
      { archetypeId: 'stormcoil_eel', team: 'amber', offsetX: 320, hpMultiplier: 1.0, damageMultiplier: 1.0, isBoss: false },
    ],
  },
  {
    id: 'boss_05',
    number: 5,
    title: 'Herd Never Breaks',
    subtitle: 'Horn and Club',
    difficulty: 'Overlord',
    maxUnits: 6,
    budget: 920,
    description:
      'A Trihorn Charger leads the herd with a Clubtail Ankylosaur guarding its flank.',
    featuredBossArchetype: 'trihorn_charger',
    bosses: [
      { archetypeId: 'trihorn_charger', team: 'amber', offsetX: 200, hpMultiplier: 1.6, damageMultiplier: 1.05, isBoss: true },
      { archetypeId: 'clubtail_ankylosaur', team: 'amber', offsetX: 330, hpMultiplier: 1.0, damageMultiplier: 1.0, isBoss: false },
    ],
  },
  {
    id: 'boss_06',
    number: 6,
    title: 'The Blind God',
    subtitle: 'Chaos Nucleus',
    difficulty: 'Overlord',
    maxUnits: 6,
    budget: 1000,
    description:
      'Azathoth stirs at the centre of all things, with a Faceless Stalker standing just out of sight.',
    featuredBossArchetype: 'azathoth',
    bosses: [
      { archetypeId: 'azathoth', team: 'amber', offsetX: 200, hpMultiplier: 1.5, damageMultiplier: 1.05, isBoss: true },
      { archetypeId: 'faceless_stalker', team: 'amber', offsetX: 330, hpMultiplier: 1.0, damageMultiplier: 1.0, isBoss: false },
    ],
  },
  {
    id: 'boss_07',
    number: 7,
    title: 'Sunken City',
    subtitle: 'The Dreamer',
    difficulty: 'Cataclysm',
    maxUnits: 7,
    budget: 1150,
    description:
      'Cthulhu rises with the Deepgrasp Squid in its wake.',
    featuredBossArchetype: 'cthulhu',
    bosses: [
      { archetypeId: 'cthulhu', team: 'amber', offsetX: 190, hpMultiplier: 1.6, damageMultiplier: 1.1, isBoss: true },
      { archetypeId: 'deepgrasp_squid', team: 'amber', offsetX: 330, hpMultiplier: 1.1, damageMultiplier: 1.0, isBoss: false },
    ],
  },
  {
    id: 'boss_08',
    number: 8,
    title: 'Eclipse Court',
    subtitle: 'Ascended Gauntlet',
    difficulty: 'Cataclysm',
    maxUnits: 7,
    budget: 1200,
    description:
      'Nyx Calloran and Ashra Veil hold the eclipse court in their final forms.',
    featuredBossArchetype: 'nyx_calloran',
    bosses: [
      { archetypeId: 'nyx_calloran', team: 'amber', offsetX: 190, hpMultiplier: 1.6, damageMultiplier: 1.1, isBoss: true },
      { archetypeId: 'ashra_veil', team: 'amber', offsetX: 320, hpMultiplier: 1.5, damageMultiplier: 1.05, isBoss: true },
    ],
  },
  {
    id: 'boss_09',
    number: 9,
    title: 'Three Worlds',
    subtitle: 'Worldbreaker',
    difficulty: 'Apocalypse',
    maxUnits: 8,
    budget: 1500,
    description:
      'Vael Oruun has cracked three worlds. This arena is the fourth.',
    featuredBossArchetype: 'vael_oruun',
    bosses: [
      { archetypeId: 'vael_oruun', team: 'amber', offsetX: 200, hpMultiplier: 1.8, damageMultiplier: 1.15, isBoss: true },
    ],
  },
  {
    id: 'boss_10',
    number: 10,
    title: 'Apocalypse Bestiary',
    subtitle: 'Every Titan at Once',
    difficulty: 'Apocalypse',
    maxUnits: 8,
    budget: 1650,
    description:
      'The Megatooth Leviathan, the Endless Night and the Gravejaw Tyrant wake together.',
    featuredBossArchetype: 'megatooth_leviathan',
    bosses: [
      { archetypeId: 'megatooth_leviathan', team: 'amber', offsetX: 170, hpMultiplier: 1.4, damageMultiplier: 1.1, isBoss: true },
      { archetypeId: 'endless_night', team: 'amber', offsetX: 290, hpMultiplier: 1.3, damageMultiplier: 1.05, isBoss: true },
      { archetypeId: 'gravejaw_tyrant', team: 'amber', offsetX: 400, hpMultiplier: 1.3, damageMultiplier: 1.05, isBoss: true },
    ],
  },
];

export function getUnitCost(archetypeId: ArchetypeId): number {
  return getArchetypeCost(archetypeId);
}

export function loadBossProgress(): BossProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(BOSS_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function saveBossProgress(progress: BossProgressMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BOSS_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeBossStars(
  crimsonHp: number,
  crimsonMaxHp: number,
  elapsedSec: number
): number {
  const hpRatio = crimsonMaxHp > 0 ? crimsonHp / crimsonMaxHp : 1;
  if (hpRatio >= 0.4 && elapsedSec <= 75) return 3;
  if (hpRatio >= 0.18 || elapsedSec <= 105) return 2;
  return 1;
}
