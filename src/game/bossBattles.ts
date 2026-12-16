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

const BOSS_PROGRESS_KEY = 'brawlforge_boss_progress_v2';

export const BOSS_BATTLES: BossBattleDef[] = [
  {
    id: 'boss_01',
    number: 1,
    title: 'Throne of the Drowned Empire',
    subtitle: 'Emperor Siege',
    difficulty: 'Challenger',
    maxUnits: 5,
    budget: 680,
    description:
      'Emperor Vharos holds court with an infernal Arch-Fiend guard. Spawn up to 5 fighters within 680g and dethrone him!',
    featuredBossArchetype: 'vharos',
    bosses: [
      { archetypeId: 'vharos', team: 'amber', offsetX: 195, hpMultiplier: 2.1, damageMultiplier: 1.2, isBoss: true },
      { archetypeId: 'abyss_demon', team: 'amber', offsetX: 335, hpMultiplier: 0.9, damageMultiplier: 1.0, isBoss: false },
    ],
  },
  {
    id: 'boss_02',
    number: 2,
    title: 'Titan Colossus Prime',
    subtitle: 'Iron Siege Raid',
    difficulty: 'Challenger',
    maxUnits: 5,
    budget: 700,
    description:
      'A towering Titan wrecks the colosseum. Topple him before he flattens your line.',
    featuredBossArchetype: 'titan',
    bosses: [
      { archetypeId: 'titan', team: 'amber', offsetX: 230, hpMultiplier: 2.6, damageMultiplier: 1.25, isBoss: true },
    ],
  },
  {
    id: 'boss_03',
    number: 3,
    title: 'Moonbeast Rampage',
    subtitle: 'Blood Moon',
    difficulty: 'Challenger',
    maxUnits: 5,
    budget: 720,
    description:
      'An alpha werewolf leads a gargoyle sentinel under a red moon.',
    featuredBossArchetype: 'werewolf',
    bosses: [
      { archetypeId: 'werewolf', team: 'amber', offsetX: 200, hpMultiplier: 2.4, damageMultiplier: 1.2, isBoss: true },
      { archetypeId: 'gargoyle', team: 'amber', offsetX: 330, hpMultiplier: 1.0, damageMultiplier: 1.0, isBoss: false },
    ],
  },
  {
    id: 'boss_04',
    number: 4,
    title: 'Marsh of Nine Fangs',
    subtitle: 'Hydra Hunt',
    difficulty: 'Overlord',
    maxUnits: 6,
    budget: 820,
    description:
      'The Hydra regrows faster than you can cut. Overwhelm it.',
    featuredBossArchetype: 'hydra',
    bosses: [
      { archetypeId: 'hydra', team: 'amber', offsetX: 240, hpMultiplier: 2.2, damageMultiplier: 1.15, isBoss: true },
    ],
  },
  {
    id: 'boss_05',
    number: 5,
    title: 'Frostwyrm Sovereign',
    subtitle: 'Dragon Siege',
    difficulty: 'Overlord',
    maxUnits: 6,
    budget: 880,
    description:
      'The Lich Dragon blankets the arena in grave-ice.',
    featuredBossArchetype: 'lich_dragon',
    bosses: [
      { archetypeId: 'lich_dragon', team: 'amber', offsetX: 240, hpMultiplier: 2.1, damageMultiplier: 1.2, isBoss: true },
      { archetypeId: 'frost_mage', team: 'amber', offsetX: 350, hpMultiplier: 1.0, damageMultiplier: 1.0, isBoss: false },
    ],
  },
  {
    id: 'boss_06',
    number: 6,
    title: 'Eye of the Abyss',
    subtitle: 'Void Gaze',
    difficulty: 'Overlord',
    maxUnits: 6,
    budget: 900,
    description:
      'The Void Beholder warps space around its central eye.',
    featuredBossArchetype: 'void_behemoth',
    bosses: [
      { archetypeId: 'void_behemoth', team: 'amber', offsetX: 250, hpMultiplier: 2.2, damageMultiplier: 1.2, isBoss: true },
    ],
  },
  {
    id: 'boss_07',
    number: 7,
    title: 'The Endless Hunger',
    subtitle: 'Nightmare Feast',
    difficulty: 'Cataclysm',
    maxUnits: 7,
    budget: 1040,
    description:
      'The Hungry Maw and the Flesh-Weaver feed together.',
    featuredBossArchetype: 'nm_hungry_maw',
    bosses: [
      { archetypeId: 'nm_hungry_maw', team: 'amber', offsetX: 210, hpMultiplier: 2.0, damageMultiplier: 1.2, isBoss: true },
      { archetypeId: 'nm_flesh_weaver', team: 'amber', offsetX: 340, hpMultiplier: 1.3, damageMultiplier: 1.1, isBoss: true },
    ],
  },
  {
    id: 'boss_08',
    number: 8,
    title: 'Maelstrom Deep',
    subtitle: 'Kraken Raid',
    difficulty: 'Cataclysm',
    maxUnits: 7,
    budget: 1100,
    description:
      'The Abyssal Kraken drags fighters into its whirlpool.',
    featuredBossArchetype: 'kraken_spawn',
    bosses: [
      { archetypeId: 'kraken_spawn', team: 'amber', offsetX: 240, hpMultiplier: 2.4, damageMultiplier: 1.25, isBoss: true },
    ],
  },
  {
    id: 'boss_09',
    number: 9,
    title: 'Hour of Ruin',
    subtitle: 'Time-Locked Arena',
    difficulty: 'Apocalypse',
    maxUnits: 8,
    budget: 1380,
    description:
      'Seren has stopped the clock for everyone else. Vharos and Umbra stand at her side.',
    featuredBossArchetype: 'seren',
    bosses: [
      { archetypeId: 'seren', team: 'amber', offsetX: 180, hpMultiplier: 2.0, damageMultiplier: 1.2, isBoss: true },
      { archetypeId: 'vharos', team: 'amber', offsetX: 290, hpMultiplier: 1.6, damageMultiplier: 1.15, isBoss: true },
      { archetypeId: 'umbra', team: 'amber', offsetX: 380, hpMultiplier: 1.3, damageMultiplier: 1.1, isBoss: false },
    ],
  },
  {
    id: 'boss_10',
    number: 10,
    title: 'Abyssal Apocalypse',
    subtitle: 'Final Cataclysm',
    difficulty: 'Apocalypse',
    maxUnits: 8,
    budget: 1600,
    description:
      'The Arch-Fiend, the Magma Colossus and the Clockwork Fiend unleash the end of the arena.',
    featuredBossArchetype: 'abyss_demon',
    bosses: [
      { archetypeId: 'abyss_demon', team: 'amber', offsetX: 180, hpMultiplier: 2.4, damageMultiplier: 1.3, isBoss: true },
      { archetypeId: 'magma_elemental', team: 'amber', offsetX: 300, hpMultiplier: 1.8, damageMultiplier: 1.2, isBoss: true },
      { archetypeId: 'nm_clockwork_fiend', team: 'amber', offsetX: 400, hpMultiplier: 1.5, damageMultiplier: 1.15, isBoss: true },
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
