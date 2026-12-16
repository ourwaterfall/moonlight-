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

const BOSS_PROGRESS_KEY = 'brawlforge_boss_progress_v1';

export const BOSS_BATTLES: BossBattleDef[] = [
  {
    id: 'boss_01',
    number: 1,
    title: 'Throne of Outworld',
    subtitle: 'Emperor Siege',
    difficulty: 'Challenger',
    maxUnits: 5,
    budget: 680,
    description:
      'Emperor Shao Kahn awaits at the foot of his throne with an infernal Abyss Demon guard. Spawn up to 5 fighters within 680g and dethrone him!',
    featuredBossArchetype: 'mk_shaokahn',
    bosses: [
      { archetypeId: 'mk_shaokahn', team: 'amber', offsetX: 195, hpMultiplier: 2.3, damageMultiplier: 1.25, isBoss: true },
      { archetypeId: 'abyss_demon', team: 'amber', offsetX: 335, hpMultiplier: 0.95, damageMultiplier: 1.05, isBoss: false },
    ],
  },
  {
    id: 'boss_02',
    number: 2,
    title: 'Titan Colossus Prime',
    subtitle: 'Iron Siege Raid',
    difficulty: 'Challenger',
    maxUnits: 6,
    budget: 820,
    description:
      'An empowered Warlord Titan and towering Elder Golem lock down the courtyard with seismic slams. Build a heavy-hitting squad within 820g!',
    featuredBossArchetype: 'titan',
    bosses: [
      { archetypeId: 'titan', team: 'amber', offsetX: 195, hpMultiplier: 2.5, damageMultiplier: 1.28, isBoss: true },
      { archetypeId: 'elder_golem', team: 'amber', offsetX: 335, hpMultiplier: 1.15, damageMultiplier: 1.1, isBoss: true },
    ],
  },
  {
    id: 'boss_03',
    number: 3,
    title: 'Twin Abyssal Leviathans',
    subtitle: 'Apex Beast Hunt',
    difficulty: 'Overlord',
    maxUnits: 6,
    budget: 980,
    description:
      'A colossal Three-Headed Hydra and Abyssal Kraken emerge together. Spawn your own hunters up to 6 fighters and 980g.',
    featuredBossArchetype: 'hydra',
    bosses: [
      { archetypeId: 'hydra', team: 'emerald', offsetX: 185, hpMultiplier: 2.15, damageMultiplier: 1.22, isBoss: true },
      { archetypeId: 'kraken_spawn', team: 'emerald', offsetX: 335, hpMultiplier: 2.05, damageMultiplier: 1.2, isBoss: true },
    ],
  },
  {
    id: 'boss_04',
    number: 4,
    title: "Hollow King's Nightmare Court",
    subtitle: 'Eldritch Horror Raid',
    difficulty: 'Overlord',
    maxUnits: 6,
    budget: 1120,
    description:
      'The Hollow King commands the Pale Butcher and Weeping Bride in a terrifying blood court. Place up to 6 warriors within 1,120g.',
    featuredBossArchetype: 'nm_hollow_king',
    bosses: [
      { archetypeId: 'nm_hollow_king', team: 'amber', offsetX: 185, hpMultiplier: 2.4, damageMultiplier: 1.28, isBoss: true },
      { archetypeId: 'nm_pale_butcher', team: 'amber', offsetX: 285, hpMultiplier: 1.35, damageMultiplier: 1.15, isBoss: false },
      { archetypeId: 'nm_weeping_bride', team: 'amber', offsetX: 375, hpMultiplier: 1.25, damageMultiplier: 1.15, isBoss: false },
    ],
  },
  {
    id: 'boss_05',
    number: 5,
    title: 'Netherrealm Fallen Elder',
    subtitle: 'Hellfire Raid',
    difficulty: 'Cataclysm',
    maxUnits: 7,
    budget: 1360,
    description:
      'Fallen Elder God Shinnok unleashes Bone Hands flanked by Hellspawn Scorpion and Noob Saibot. Spawn up to 7 champions within 1,360g!',
    featuredBossArchetype: 'mk_shinnok',
    bosses: [
      { archetypeId: 'mk_shinnok', team: 'amber', offsetX: 180, hpMultiplier: 2.55, damageMultiplier: 1.3, isBoss: true },
      { archetypeId: 'mk_scorpion_hellspawn', team: 'amber', offsetX: 285, hpMultiplier: 1.45, damageMultiplier: 1.18, isBoss: true },
      { archetypeId: 'mk_noobsaibot', team: 'amber', offsetX: 380, hpMultiplier: 1.3, damageMultiplier: 1.1, isBoss: false },
    ],
  },
  {
    id: 'boss_06',
    number: 6,
    title: 'Slasher Nightmare Convergence',
    subtitle: 'Triple Horror Bosses',
    difficulty: 'Cataclysm',
    maxUnits: 6,
    budget: 1280,
    description:
      'Freddy Krueger, Jason Voorhees, and the Blood Countess unite! Carefully position up to 6 fighters within 1,280g to survive the nightmare.',
    featuredBossArchetype: 'guest_freddy',
    bosses: [
      { archetypeId: 'guest_freddy', team: 'amber', offsetX: 175, hpMultiplier: 2.25, damageMultiplier: 1.26, isBoss: true },
      { archetypeId: 'guest_jason', team: 'amber', offsetX: 275, hpMultiplier: 2.35, damageMultiplier: 1.26, isBoss: true },
      { archetypeId: 'nm_blood_countess', team: 'amber', offsetX: 375, hpMultiplier: 1.35, damageMultiplier: 1.15, isBoss: false },
    ],
  },
  {
    id: 'boss_07',
    number: 7,
    title: 'Dread Leviathan Awakening',
    subtitle: 'Nightmare Apocalypse',
    difficulty: 'Apocalypse',
    maxUnits: 8,
    budget: 1680,
    description:
      'The colossal Dread Leviathan tears open the abyss alongside the Carrion Angel and Crawl Mother. Deploy up to 8 fighters within 1,680g!',
    featuredBossArchetype: 'nm_dread_leviathan',
    bosses: [
      { archetypeId: 'nm_dread_leviathan', team: 'emerald', offsetX: 185, hpMultiplier: 2.85, damageMultiplier: 1.36, isBoss: true },
      { archetypeId: 'nm_carrion_angel', team: 'emerald', offsetX: 295, hpMultiplier: 1.5, damageMultiplier: 1.18, isBoss: true },
      { archetypeId: 'nm_crawl_mother', team: 'emerald', offsetX: 390, hpMultiplier: 1.4, damageMultiplier: 1.15, isBoss: false },
    ],
  },
  {
    id: 'boss_08',
    number: 8,
    title: "Sorcerer's Supreme Gauntlet",
    subtitle: 'Final Boss Tower',
    difficulty: 'Apocalypse',
    maxUnits: 8,
    budget: 1980,
    description:
      'Grand Sorcerer Shang Tsung summons Shao Kahn, Lord Raiden, and Empress Sindel for the ultimate boss showdown. Spend up to 1,980g across 8 legends!',
    featuredBossArchetype: 'mk_shangtsung',
    bosses: [
      { archetypeId: 'mk_shangtsung', team: 'emerald', offsetX: 165, hpMultiplier: 2.65, damageMultiplier: 1.32, isBoss: true },
      { archetypeId: 'mk_shaokahn', team: 'emerald', offsetX: 255, hpMultiplier: 2.1, damageMultiplier: 1.25, isBoss: true },
      { archetypeId: 'mk_raiden', team: 'emerald', offsetX: 340, hpMultiplier: 1.6, damageMultiplier: 1.18, isBoss: false },
      { archetypeId: 'mk_sindel', team: 'emerald', offsetX: 415, hpMultiplier: 1.4, damageMultiplier: 1.12, isBoss: false },
    ],
  },
  {
    id: 'boss_09',
    number: 9,
    title: 'Galactic Emperor & Perfect Android',
    subtitle: 'DBZ Ultimate Villains Raid',
    difficulty: 'Apocalypse',
    maxUnits: 8,
    budget: 2100,
    description:
      'Final Form Frieza and Perfect Cell unite with devastating death beams and solar kamehamehas. Spawn your Z-Fighter team within 2,100g!',
    featuredBossArchetype: 'dbz_cell',
    bosses: [
      { archetypeId: 'dbz_cell', team: 'emerald', offsetX: 175, hpMultiplier: 2.75, damageMultiplier: 1.35, isBoss: true },
      { archetypeId: 'dbz_frieza', team: 'emerald', offsetX: 285, hpMultiplier: 2.45, damageMultiplier: 1.3, isBoss: true },
    ],
  },
  {
    id: 'boss_10',
    number: 10,
    title: 'Legendary Berserker & Majin Chaos',
    subtitle: 'Apocalypse Boss Gauntlet',
    difficulty: 'Apocalypse',
    maxUnits: 8,
    budget: 2400,
    description:
      'Legendary Super Saiyan Broly and Kid Buu rage across the arena with infinite ki and planet-busting destruction. Assemble your ultimate squad within 2,400g!',
    featuredBossArchetype: 'dbz_broly',
    bosses: [
      { archetypeId: 'dbz_broly', team: 'emerald', offsetX: 170, hpMultiplier: 3.1, damageMultiplier: 1.42, isBoss: true },
      { archetypeId: 'dbz_buu', team: 'emerald', offsetX: 290, hpMultiplier: 2.65, damageMultiplier: 1.36, isBoss: true },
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
