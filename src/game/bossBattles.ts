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
    subtitle: 'Leviathan Siege',
    difficulty: 'Challenger',
    maxUnits: 5,
    budget: 700,
    description:
      'The Sunken Leviathan rises with its anchor chains. Spawn up to 5 fighters within 700g and send it back down.',
    featuredBossArchetype: 'sunken_leviathan',
    bosses: [
      { archetypeId: 'sunken_leviathan', team: 'amber', offsetX: 200, hpMultiplier: 1.3, damageMultiplier: 1.0, isBoss: true },
    ],
  },
  {
    id: 'boss_02',
    number: 2,
    title: 'Starfall',
    subtitle: 'Meteor Titan',
    difficulty: 'Challenger',
    maxUnits: 5,
    budget: 720,
    description:
      'A titan born of a fallen star calls its brothers down from the sky.',
    featuredBossArchetype: 'starfall_titan',
    bosses: [
      { archetypeId: 'starfall_titan', team: 'amber', offsetX: 220, hpMultiplier: 1.3, damageMultiplier: 1.0, isBoss: true },
    ],
  },
  {
    id: 'boss_03',
    number: 3,
    title: 'Ninefold',
    subtitle: 'Mother of Heads',
    difficulty: 'Challenger',
    maxUnits: 5,
    budget: 740,
    description:
      'Nine heads, nine breaths. Bring fighters who can take the heat and the cold.',
    featuredBossArchetype: 'ninefold_hydra',
    bosses: [
      { archetypeId: 'ninefold_hydra', team: 'amber', offsetX: 220, hpMultiplier: 1.3, damageMultiplier: 1.0, isBoss: true },
    ],
  },
  {
    id: 'boss_04',
    number: 4,
    title: 'Red Sky',
    subtitle: 'Fiend and Drake',
    difficulty: 'Overlord',
    maxUnits: 6,
    budget: 900,
    description:
      'The Hellmaw Fiend rides the red rain with an Ashwing Drake overhead.',
    featuredBossArchetype: 'hellmaw_fiend',
    bosses: [
      { archetypeId: 'hellmaw_fiend', team: 'amber', offsetX: 190, hpMultiplier: 1.5, damageMultiplier: 1.05, isBoss: true },
      { archetypeId: 'ashwing_drake', team: 'amber', offsetX: 320, hpMultiplier: 1.0, damageMultiplier: 1.0, isBoss: false },
    ],
  },
  {
    id: 'boss_05',
    number: 5,
    title: 'Forest Never Falls',
    subtitle: 'Ironroot Stand',
    difficulty: 'Overlord',
    maxUnits: 6,
    budget: 920,
    description:
      'The Ironroot Titan guards its grove with a Mossback Golem at its side.',
    featuredBossArchetype: 'ironroot_titan',
    bosses: [
      { archetypeId: 'ironroot_titan', team: 'amber', offsetX: 200, hpMultiplier: 1.6, damageMultiplier: 1.05, isBoss: true },
      { archetypeId: 'mossback_golem', team: 'amber', offsetX: 330, hpMultiplier: 1.0, damageMultiplier: 1.0, isBoss: false },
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
      'Azathoth stirs at the centre of all things, with a Lidless Watcher keeping its eye on you.',
    featuredBossArchetype: 'azathoth',
    bosses: [
      { archetypeId: 'azathoth', team: 'amber', offsetX: 200, hpMultiplier: 1.5, damageMultiplier: 1.05, isBoss: true },
      { archetypeId: 'lidless_watcher', team: 'amber', offsetX: 330, hpMultiplier: 1.0, damageMultiplier: 1.0, isBoss: false },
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
      'Cthulhu rises with the Trench Kraken in its wake.',
    featuredBossArchetype: 'cthulhu',
    bosses: [
      { archetypeId: 'cthulhu', team: 'amber', offsetX: 190, hpMultiplier: 1.6, damageMultiplier: 1.1, isBoss: true },
      { archetypeId: 'trench_kraken', team: 'amber', offsetX: 330, hpMultiplier: 1.1, damageMultiplier: 1.0, isBoss: false },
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
      'The Ninefold Hydra, the Starfall Titan and the Sunken Leviathan wake together.',
    featuredBossArchetype: 'ninefold_hydra',
    bosses: [
      { archetypeId: 'ninefold_hydra', team: 'amber', offsetX: 170, hpMultiplier: 1.4, damageMultiplier: 1.1, isBoss: true },
      { archetypeId: 'starfall_titan', team: 'amber', offsetX: 290, hpMultiplier: 1.3, damageMultiplier: 1.05, isBoss: true },
      { archetypeId: 'sunken_leviathan', team: 'amber', offsetX: 400, hpMultiplier: 1.3, damageMultiplier: 1.05, isBoss: true },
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
