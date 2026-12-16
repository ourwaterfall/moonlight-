import { ARCHETYPES } from './archetypes';
import { ArchetypeId, TeamId } from './types';

export type MissionDifficulty = 'Initiate' | 'Warrior' | 'Kommander' | 'Outworld Boss';

export interface MissionUnitSpec {
  archetypeId: ArchetypeId;
  team: TeamId;
  offsetX: number; // relative to arena center (-420..+420)
  hpMultiplier?: number;
  isBoss?: boolean;
}

export interface MissionDef {
  id: string;
  number: number;
  title: string;
  modeLabel: string;
  difficulty: MissionDifficulty;
  budget: number;
  description: string;
  objective: string;
  featuredAvatarArchetype: ArchetypeId;
  ffa?: boolean;
  reinforcementArchetype: ArchetypeId;
  reinforcements: number;
  units: MissionUnitSpec[];
}

export interface MissionProgressEntry {
  completed: boolean;
  stars: number; // 1..3
  bestTimeSec: number;
}

export type MissionProgressMap = Record<string, MissionProgressEntry>;

const PROGRESS_STORAGE_KEY = 'brawlforge_missions_progress_v1';

export const MISSIONS: MissionDef[] = [
  {
    id: 'mission_01',
    number: 1,
    title: 'Borderland Raid',
    modeLabel: 'Starter Skirmish',
    difficulty: 'Initiate',
    budget: 560,
    description: 'A warband of feral Orc Cleavers and Ghouls storms the stone courtyard. Draft your champions within budget.',
    objective: 'Eliminate all 3 Emerald beasts while keeping at least 1 Crimson ally standing.',
    featuredAvatarArchetype: 'orc_brute',
    reinforcementArchetype: 'gladiator',
    reinforcements: 2,
    units: [
      { archetypeId: 'gladiator', team: 'crimson', offsetX: -190 },
      { archetypeId: 'sniper', team: 'crimson', offsetX: -300 },
      { archetypeId: 'orc_brute', team: 'emerald', offsetX: 165 },
      { archetypeId: 'ghoul', team: 'emerald', offsetX: 255 },
      { archetypeId: 'werewolf', team: 'emerald', offsetX: 340 },
    ],
  },
  {
    id: 'mission_02',
    number: 2,
    title: 'Shirai Ryu Vengeance',
    modeLabel: 'Mortal Kombat Duel',
    difficulty: 'Initiate',
    budget: 480,
    description: 'Scorpion confronts Sub-Zero and his Lin Kuei cyber-assassin across the scorched arena floor.',
    objective: 'Defeat Sub-Zero and his Lin Kuei escort using Scorpion.',
    featuredAvatarArchetype: 'mk_scorpion',
    reinforcementArchetype: 'ronin',
    reinforcements: 1,
    units: [
      { archetypeId: 'mk_scorpion', team: 'crimson', offsetX: -200, hpMultiplier: 1.1 },
      { archetypeId: 'mk_subzero', team: 'azure', offsetX: 185 },
      { archetypeId: 'assassin', team: 'azure', offsetX: 285 },
    ],
  },
  {
    id: 'mission_03',
    number: 3,
    title: 'Shaolin Fire & Steel',
    modeLabel: '2v2 Kombat Tag',
    difficulty: 'Warrior',
    budget: 480,
    description: 'Princess Kitana and an armored samurai sentinel hold the courtyard. Build a squad to break their guard.',
    objective: 'Defeat Kitana and the Azure guard in a 2v2 tag battle.',
    featuredAvatarArchetype: 'mk_liukang',
    reinforcementArchetype: 'monk',
    reinforcements: 1,
    units: [
      { archetypeId: 'mk_liukang', team: 'crimson', offsetX: -190 },
      { archetypeId: 'monk', team: 'crimson', offsetX: -290 },
      { archetypeId: 'mk_kitana', team: 'azure', offsetX: 190 },
      { archetypeId: 'samurai', team: 'azure', offsetX: 290 },
    ],
  },
  {
    id: 'mission_04',
    number: 4,
    title: 'Infernal Beast Hive',
    modeLabel: 'Monster Swarm',
    difficulty: 'Warrior',
    budget: 740,
    description: 'Acidic gargoyles, harpies, and abyssal demons swarm from the lower pit. Burn out the beast pack.',
    objective: 'Clear all 4 Apex Gargoyles, Harpies, and Abyss Demons.',
    featuredAvatarArchetype: 'gargoyle',
    reinforcementArchetype: 'pyromancer',
    reinforcements: 2,
    units: [
      { archetypeId: 'paladin', team: 'crimson', offsetX: -180 },
      { archetypeId: 'pyromancer', team: 'crimson', offsetX: -300 },
      { archetypeId: 'gargoyle', team: 'emerald', offsetX: 150 },
      { archetypeId: 'harpy', team: 'emerald', offsetX: 230 },
      { archetypeId: 'harpy', team: 'emerald', offsetX: 305 },
      { archetypeId: 'abyss_demon', team: 'emerald', offsetX: 385, hpMultiplier: 0.85 },
    ],
  },
  {
    id: 'mission_05',
    number: 5,
    title: "Thunder God's Trial",
    modeLabel: 'Boss Duel',
    difficulty: 'Warrior',
    budget: 580,
    description: 'Lord Raiden tests Earthrealm champions with blinding lightning torpedoes and sky thunder strikes.',
    objective: 'Overcome Boss Raiden and his Storm Caller conjurer.',
    featuredAvatarArchetype: 'mk_raiden',
    reinforcementArchetype: 'valkyrie',
    reinforcements: 1,
    units: [
      { archetypeId: 'mk_scorpion', team: 'crimson', offsetX: -180 },
      { archetypeId: 'valkyrie', team: 'crimson', offsetX: -275 },
      { archetypeId: 'mk_raiden', team: 'azure', offsetX: 200, hpMultiplier: 1.55, isBoss: true },
      { archetypeId: 'storm_caller', team: 'azure', offsetX: 320 },
    ],
  },
  {
    id: 'mission_06',
    number: 6,
    title: 'Crypt of the Restless',
    modeLabel: 'Undead Siege',
    difficulty: 'Warrior',
    budget: 660,
    description: 'A dark necromancer raises howling wendigos and feral ghouls from the arena tombs.',
    objective: 'Destroy the Necromancer and every undead fiend.',
    featuredAvatarArchetype: 'necromancer',
    reinforcementArchetype: 'crusader',
    reinforcements: 2,
    units: [
      { archetypeId: 'crusader', team: 'crimson', offsetX: -180 },
      { archetypeId: 'vampire', team: 'crimson', offsetX: -265 },
      { archetypeId: 'druid', team: 'crimson', offsetX: -355 },
      { archetypeId: 'ghoul', team: 'emerald', offsetX: 145 },
      { archetypeId: 'wendigo', team: 'emerald', offsetX: 225, hpMultiplier: 0.78 },
      { archetypeId: 'gargoyle', team: 'emerald', offsetX: 305 },
      { archetypeId: 'necromancer', team: 'emerald', offsetX: 390, hpMultiplier: 1.25 },
    ],
  },
  {
    id: 'mission_07',
    number: 7,
    title: 'Edenian Blade Dance',
    modeLabel: 'Assassin Strike',
    difficulty: 'Kommander',
    budget: 720,
    description: 'Kitana leads airborne harpies and shadow flankers in a high-speed ambush. Watch for Fan Lifts and teleports.',
    objective: 'Defeat Kitana and her airborne assassin squad.',
    featuredAvatarArchetype: 'mk_kitana',
    reinforcementArchetype: 'mk_subzero',
    reinforcements: 2,
    units: [
      { archetypeId: 'mk_subzero', team: 'crimson', offsetX: -185 },
      { archetypeId: 'samurai', team: 'crimson', offsetX: -280 },
      { archetypeId: 'mk_kitana', team: 'azure', offsetX: 175, hpMultiplier: 1.35, isBoss: true },
      { archetypeId: 'assassin', team: 'azure', offsetX: 255 },
      { archetypeId: 'harpy', team: 'azure', offsetX: 330 },
      { archetypeId: 'harpy', team: 'azure', offsetX: 395 },
    ],
  },
  {
    id: 'mission_08',
    number: 8,
    title: 'Titans of Fire & Frost',
    modeLabel: 'Elemental Clash',
    difficulty: 'Kommander',
    budget: 860,
    description: 'A Magma Colossus and a towering Frost Yeti forge a brutal crossfire of scorching lava and freezing blizzards.',
    objective: 'Shatter both elemental bosses before they freeze and burn your squad.',
    featuredAvatarArchetype: 'mk_subzero',
    reinforcementArchetype: 'mk_liukang',
    reinforcements: 2,
    units: [
      { archetypeId: 'mk_liukang', team: 'crimson', offsetX: -185 },
      { archetypeId: 'paladin', team: 'crimson', offsetX: -270 },
      { archetypeId: 'alchemist', team: 'crimson', offsetX: -360 },
      { archetypeId: 'magma_elemental', team: 'amber', offsetX: 190, hpMultiplier: 1.15, isBoss: true },
      { archetypeId: 'frost_yeti', team: 'amber', offsetX: 300, hpMultiplier: 1.15, isBoss: true },
    ],
  },
  {
    id: 'mission_09',
    number: 9,
    title: 'Deadly Alliance',
    modeLabel: 'MK Boss Duo',
    difficulty: 'Kommander',
    budget: 960,
    description: 'Scorpion and Sub-Zero unite their rival clans in an all-out boss duel. Pick fighters who can break their synergy.',
    objective: 'Vanquish both Grandmasters—Scorpion and Sub-Zero.',
    featuredAvatarArchetype: 'mk_scorpion',
    reinforcementArchetype: 'mk_raiden',
    reinforcements: 1,
    units: [
      { archetypeId: 'mk_raiden', team: 'crimson', offsetX: -180 },
      { archetypeId: 'mk_liukang', team: 'crimson', offsetX: -270 },
      { archetypeId: 'mk_kitana', team: 'crimson', offsetX: -355 },
      { archetypeId: 'mk_scorpion', team: 'amber', offsetX: 185, hpMultiplier: 1.65, isBoss: true },
      { archetypeId: 'mk_subzero', team: 'amber', offsetX: 295, hpMultiplier: 1.65, isBoss: true },
    ],
  },
  {
    id: 'mission_10',
    number: 10,
    title: 'Outworld Pit Gauntlet',
    modeLabel: 'Free-For-All',
    difficulty: 'Kommander',
    budget: 520,
    description: 'Every warrior for themselves! Draft a Crimson champion or squad to outlast seven fierce Outworld rivals.',
    objective: 'Ensure Crimson Scorpion is the last survivor standing in Free-For-All.',
    featuredAvatarArchetype: 'mk_scorpion',
    ffa: true,
    reinforcementArchetype: 'mk_scorpion',
    reinforcements: 0,
    units: [
      { archetypeId: 'mk_scorpion', team: 'crimson', offsetX: -380, hpMultiplier: 1.35 },
      { archetypeId: 'mk_subzero', team: 'azure', offsetX: -270 },
      { archetypeId: 'werewolf', team: 'emerald', offsetX: -160 },
      { archetypeId: 'executioner', team: 'amber', offsetX: -50 },
      { archetypeId: 'mk_kitana', team: 'azure', offsetX: 60 },
      { archetypeId: 'minotaur', team: 'emerald', offsetX: 170 },
      { archetypeId: 'berserker', team: 'amber', offsetX: 280 },
      { archetypeId: 'orc_brute', team: 'emerald', offsetX: 380 },
    ],
  },
  {
    id: 'mission_11',
    number: 11,
    title: "Hydra's Abyssal Lair",
    modeLabel: 'Apex Monster Raid',
    difficulty: 'Outworld Boss',
    budget: 1180,
    description: 'Two colossal apex beasts—the Three-Headed Hydra and Abyssal Kraken—guard the deep cavern.',
    objective: 'Slay both Apex Monsters with your Mortal Kombat raid squad.',
    featuredAvatarArchetype: 'hydra',
    reinforcementArchetype: 'warden',
    reinforcements: 2,
    units: [
      { archetypeId: 'mk_raiden', team: 'crimson', offsetX: -175 },
      { archetypeId: 'mk_subzero', team: 'crimson', offsetX: -255 },
      { archetypeId: 'warden', team: 'crimson', offsetX: -335 },
      { archetypeId: 'sniper', team: 'crimson', offsetX: -410 },
      { archetypeId: 'hydra', team: 'emerald', offsetX: 190, hpMultiplier: 1.25, isBoss: true },
      { archetypeId: 'kraken_spawn', team: 'emerald', offsetX: 325, hpMultiplier: 1.2, isBoss: true },
    ],
  },
  {
    id: 'mission_12',
    number: 12,
    title: "Shao Kahn's Konquest",
    modeLabel: 'Final Tower Boss',
    difficulty: 'Outworld Boss',
    budget: 1320,
    description: 'Face Emperor Shao Kahn and his infernal guard at the summit of the Outworld Throne Room. Every combo counts!',
    objective: 'Dethrone Emperor Shao Kahn and defeat his Outworld vanguard.',
    featuredAvatarArchetype: 'mk_shaokahn',
    reinforcementArchetype: 'mk_liukang',
    reinforcements: 2,
    units: [
      { archetypeId: 'mk_raiden', team: 'crimson', offsetX: -165 },
      { archetypeId: 'mk_liukang', team: 'crimson', offsetX: -245 },
      { archetypeId: 'mk_scorpion', team: 'crimson', offsetX: -325 },
      { archetypeId: 'mk_subzero', team: 'crimson', offsetX: -400 },
      { archetypeId: 'mk_shaokahn', team: 'amber', offsetX: 210, hpMultiplier: 1.85, isBoss: true },
      { archetypeId: 'abyss_demon', team: 'amber', offsetX: 340, hpMultiplier: 0.9 },
    ],
  },
  {
    id: 'mission_13',
    number: 13,
    title: 'Elm Street vs Crystal Lake',
    modeLabel: 'Horror Crossover',
    difficulty: 'Kommander',
    budget: 780,
    description: 'Two horror realms collide! Build your squad to survive Nightmare Slumber and defeat Freddy Krueger and his Wraith allies.',
    objective: 'Survive Nightmare Slumber and defeat Freddy Krueger and his Wraith allies.',
    featuredAvatarArchetype: 'guest_jason',
    reinforcementArchetype: 'mk_johnnycage',
    reinforcements: 1,
    units: [
      { archetypeId: 'guest_jason', team: 'crimson', offsetX: -195, hpMultiplier: 1.15 },
      { archetypeId: 'mk_johnnycage', team: 'crimson', offsetX: -290 },
      { archetypeId: 'guest_freddy', team: 'amber', offsetX: 190, hpMultiplier: 1.35, isBoss: true },
      { archetypeId: 'wendigo', team: 'amber', offsetX: 295, hpMultiplier: 0.85 },
      { archetypeId: 'ghoul', team: 'amber', offsetX: 375 },
    ],
  },
  {
    id: 'mission_14',
    number: 14,
    title: 'Shadow & Venom',
    modeLabel: 'Outworld Ambush',
    difficulty: 'Kommander',
    budget: 880,
    description: 'Black Dragon mercenaries, Reptile, and Noob Saibot spring an ambush from stealth portals while Jade guards their flank.',
    objective: 'Clear all 4 Shadow & Mercenary assassins with Fujin and Kenshi.',
    featuredAvatarArchetype: 'mk_noobsaibot',
    reinforcementArchetype: 'mk_erronblack',
    reinforcements: 2,
    units: [
      { archetypeId: 'mk_kenshi', team: 'crimson', offsetX: -185 },
      { archetypeId: 'mk_fujin', team: 'crimson', offsetX: -280 },
      { archetypeId: 'mk_noobsaibot', team: 'azure', offsetX: 165, hpMultiplier: 1.15, isBoss: true },
      { archetypeId: 'mk_reptile', team: 'azure', offsetX: 245 },
      { archetypeId: 'mk_kano', team: 'azure', offsetX: 325 },
      { archetypeId: 'mk_jade', team: 'azure', offsetX: 395 },
    ],
  },
  {
    id: 'mission_15',
    number: 15,
    title: 'Netherrealm Fallen Elder',
    modeLabel: 'Mythic Boss Raid',
    difficulty: 'Outworld Boss',
    budget: 1380,
    description: 'Fallen Elder God Shinnok unleashes Bone Hands from below alongside Hellspawn Scorpion and Empress Sindel.',
    objective: 'Vanquish Lord Shinnok, Hellspawn Scorpion, and Sindel.',
    featuredAvatarArchetype: 'mk_scorpion_hellspawn',
    reinforcementArchetype: 'mk_raiden',
    reinforcements: 2,
    units: [
      { archetypeId: 'mk_raiden', team: 'crimson', offsetX: -175 },
      { archetypeId: 'mk_fujin', team: 'crimson', offsetX: -255 },
      { archetypeId: 'mk_liukang', team: 'crimson', offsetX: -340 },
      { archetypeId: 'mk_shinnok', team: 'amber', offsetX: 185, hpMultiplier: 1.45, isBoss: true },
      { archetypeId: 'mk_scorpion_hellspawn', team: 'amber', offsetX: 280, hpMultiplier: 1.2 },
      { archetypeId: 'mk_sindel', team: 'amber', offsetX: 370 },
    ],
  },
  {
    id: 'mission_16',
    number: 16,
    title: "Sorcerer's Deadly Tournament",
    modeLabel: 'Grand Finale',
    difficulty: 'Outworld Boss',
    budget: 1560,
    description: 'Grand Sorcerer Shang Tsung hosts his ultimate Outworld gauntlet alongside Reptile, Erron Black, Noob Saibot, and Sindel.',
    objective: 'Defeat Grand Sorcerer Shang Tsung and claim the Final Crown.',
    featuredAvatarArchetype: 'mk_shangtsung',
    reinforcementArchetype: 'mk_kenshi',
    reinforcements: 2,
    units: [
      { archetypeId: 'mk_scorpion', team: 'crimson', offsetX: -170 },
      { archetypeId: 'mk_subzero', team: 'crimson', offsetX: -245 },
      { archetypeId: 'mk_johnnycage', team: 'crimson', offsetX: -320 },
      { archetypeId: 'mk_jade', team: 'crimson', offsetX: -395 },
      { archetypeId: 'mk_shangtsung', team: 'emerald', offsetX: 175, hpMultiplier: 1.65, isBoss: true },
      { archetypeId: 'mk_noobsaibot', team: 'emerald', offsetX: 265 },
      { archetypeId: 'mk_erronblack', team: 'emerald', offsetX: 345 },
      { archetypeId: 'mk_sindel', team: 'emerald', offsetX: 410 },
    ],
  },
];

export function computeMissionStars(
  crimsonAlive: number,
  crimsonHp: number,
  crimsonMaxHp: number,
  elapsedSec: number
): number {
  if (crimsonAlive <= 0) return 0;
  const hpRatio = crimsonMaxHp > 0 ? crimsonHp / crimsonMaxHp : 1;
  if (hpRatio >= 0.45 && elapsedSec <= 65) return 3;
  if (hpRatio >= 0.2 || elapsedSec <= 95) return 2;
  return 1;
}

export function loadMissionProgress(): MissionProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function saveMissionProgress(progress: MissionProgressMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function getArchetypeCost(archetypeId: ArchetypeId): number {
  const def = ARCHETYPES[archetypeId];
  if (!def) return 100;
  const base =
    def.tier === 'basic'
      ? def.maxHp * 0.34 + def.basicDamage * 1.4
      : def.tier === 'specialist'
        ? def.maxHp * 0.36 + def.basicDamage * 2.1 + 25
        : def.maxHp * 0.34 + def.basicDamage * 2.4 + 60;
  return Math.max(35, Math.round(base / 5) * 5);
}

export function getSuggestedSquadForMission(mission: MissionDef): ArchetypeId[] {
  const squad: ArchetypeId[] = [];
  let spent = 0;
  for (const u of mission.units) {
    if (u.team !== 'crimson') continue;
    const cost = getArchetypeCost(u.archetypeId);
    if (spent + cost <= mission.budget) {
      squad.push(u.archetypeId);
      spent += cost;
    }
  }
  if (squad.length === 0) {
    const first = mission.units.find((u) => u.team === 'crimson')?.archetypeId ?? 'gladiator';
    if (getArchetypeCost(first) <= mission.budget) squad.push(first);
  }
  return squad;
}
