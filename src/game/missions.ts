import { ARCHETYPES } from './archetypes';
import { ArchetypeId, TeamId } from './types';

export type MissionDifficulty = 'Initiate' | 'Warrior' | 'Champion' | 'Warlord';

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

const PROGRESS_STORAGE_KEY = 'brawlforge_missions_progress_v3';

export const MISSIONS: MissionDef[] = [
  {
    id: 'mission_01',
    number: 1,
    title: 'Raptor Outpost',
    modeLabel: 'Starter Skirmish',
    difficulty: 'Initiate',
    budget: 520,
    description: 'Shadow raptors and angler horrors have taken over the outpost arena.',
    objective: 'Clear out every Emerald creature while keeping at least 1 Crimson ally standing.',
    featuredAvatarArchetype: 'raptor_pack',
    reinforcementArchetype: 'tomo_brask',
    reinforcements: 2,
    units: [
      { archetypeId: 'tomo_brask', team: 'crimson', offsetX: -190 },
      { archetypeId: 'pip_sprocket', team: 'crimson', offsetX: -290 },
      { archetypeId: 'raptor_pack', team: 'emerald', offsetX: 160 },
      { archetypeId: 'angler_horror', team: 'emerald', offsetX: 240 },
      { archetypeId: 'angler_horror', team: 'emerald', offsetX: 300 },
      { archetypeId: 'raptor_pack', team: 'emerald', offsetX: 360 },
    ],
  },
  {
    id: 'mission_02',
    number: 2,
    title: 'The Kunai Courier',
    modeLabel: 'Rooftop Duel',
    difficulty: 'Initiate',
    budget: 480,
    description: 'Shiori has a delivery to make, and a raptor pack between her and the door.',
    objective: 'Defeat the shadow raptors with Shiori.',
    featuredAvatarArchetype: 'shiori_kagenui',
    reinforcementArchetype: 'ilya_marsh',
    reinforcements: 1,
    units: [
      { archetypeId: 'shiori_kagenui', team: 'crimson', offsetX: -200, hpMultiplier: 1.1 },
      { archetypeId: 'raptor_pack', team: 'azure', offsetX: 185 },
      { archetypeId: 'raptor_pack', team: 'azure', offsetX: 285 },
    ],
  },
  {
    id: 'mission_03',
    number: 3,
    title: 'Shadow Maze',
    modeLabel: 'Swarm Survival',
    difficulty: 'Initiate',
    budget: 560,
    description: 'Raptors and phantoms pour out of the shadows in waves.',
    objective: 'Survive the swarm and defeat every creature.',
    featuredAvatarArchetype: 'raptor_pack',
    reinforcementArchetype: 'yuna_hollowell',
    reinforcements: 2,
    units: [
      { archetypeId: 'yuna_hollowell', team: 'crimson', offsetX: -230 },
      { archetypeId: 'myx_4', team: 'crimson', offsetX: -140 },
      { archetypeId: 'raptor_pack', team: 'emerald', offsetX: 150 },
      { archetypeId: 'raptor_pack', team: 'emerald', offsetX: 210 },
      { archetypeId: 'angler_horror', team: 'emerald', offsetX: 270 },
      { archetypeId: 'angler_horror', team: 'emerald', offsetX: 330 },
      { archetypeId: 'skinwalker_fiend', team: 'emerald', offsetX: 380 },
    ],
  },
  {
    id: 'mission_04',
    number: 4,
    title: 'Abyssal Depths',
    modeLabel: 'Night Patrol',
    difficulty: 'Warrior',
    budget: 640,
    description: 'Deep-sea angler horrors and skinwalkers stalk the dark docks.',
    objective: 'Defeat the abyssal creatures.',
    featuredAvatarArchetype: 'angler_horror',
    reinforcementArchetype: 'tala_voss',
    reinforcements: 2,
    units: [
      { archetypeId: 'tala_voss', team: 'crimson', offsetX: -210 },
      { archetypeId: 'gumori', team: 'crimson', offsetX: -300 },
      { archetypeId: 'angler_horror', team: 'azure', offsetX: 170 },
      { archetypeId: 'skinwalker_fiend', team: 'azure', offsetX: 260 },
      { archetypeId: 'angler_horror', team: 'azure', offsetX: 350 },
    ],
  },
  {
    id: 'mission_05',
    number: 5,
    title: 'Bell and Chain',
    modeLabel: 'Eldritch Duel',
    difficulty: 'Warrior',
    budget: 640,
    description: 'The Hook Abbot rings for penance. Oduya rings back.',
    objective: 'Out-ring the Hook Abbot with the Bellcaller.',
    featuredAvatarArchetype: 'hook_abbot',
    reinforcementArchetype: 'zuri_en',
    reinforcements: 1,
    units: [
      { archetypeId: 'zuri_en', team: 'crimson', offsetX: -200, hpMultiplier: 1.15 },
      { archetypeId: 'calen_vey', team: 'crimson', offsetX: -290 },
      { archetypeId: 'hook_abbot', team: 'azure', offsetX: 220 },
    ],
  },
  {
    id: 'mission_06',
    number: 6,
    title: 'Titan Stampede',
    modeLabel: 'Brute Force',
    difficulty: 'Warrior',
    budget: 700,
    description: 'A Triceratops Titan and a Wendigo Stalker charge the colosseum walls.',
    objective: 'Topple both beasts before the walls fall.',
    featuredAvatarArchetype: 'triceratops_titan',
    reinforcementArchetype: 'brakka_orr',
    reinforcements: 2,
    units: [
      { archetypeId: 'brakka_orr', team: 'crimson', offsetX: -200 },
      { archetypeId: 'veyran_korr', team: 'crimson', offsetX: -300 },
      { archetypeId: 'triceratops_titan', team: 'emerald', offsetX: 180 },
      { archetypeId: 'wendigo_stalker', team: 'emerald', offsetX: 290 },
    ],
  },
  {
    id: 'mission_07',
    number: 7,
    title: 'Dawn and Dusk',
    modeLabel: 'Ascended Duel',
    difficulty: 'Warrior',
    budget: 760,
    description: 'Ren Aldarae and Nyx Calloran meet at the edge of an eclipse. Only one beam can win.',
    objective: 'Win the beam struggle as Ren against Nyx.',
    featuredAvatarArchetype: 'ren_aldarae',
    reinforcementArchetype: 'solenne_arc',
    reinforcements: 1,
    units: [
      { archetypeId: 'ren_aldarae', team: 'crimson', offsetX: -210 },
      { archetypeId: 'nyx_calloran', team: 'azure', offsetX: 210 },
    ],
  },
  {
    id: 'mission_08',
    number: 8,
    title: 'Forge-Heart',
    modeLabel: 'Golem Siege',
    difficulty: 'Warrior',
    budget: 760,
    description: 'An Armored Terror Fish and a Trench Leviathan guard the old foundry.',
    objective: 'Crack both armored behemoths with your heavy hitters.',
    featuredAvatarArchetype: 'dunkleosteus_armor',
    reinforcementArchetype: 'gorrin_vale',
    reinforcements: 2,
    units: [
      { archetypeId: 'gorrin_vale', team: 'crimson', offsetX: -200 },
      { archetypeId: 'vessa_thorne', team: 'crimson', offsetX: -300 },
      { archetypeId: 'dunkleosteus_armor', team: 'amber', offsetX: 190 },
      { archetypeId: 'trench_leviathan', team: 'amber', offsetX: 300 },
    ],
  },
  {
    id: 'mission_09',
    number: 9,
    title: 'The Bell Tower',
    modeLabel: 'Haunted Climb',
    difficulty: 'Champion',
    budget: 820,
    description: 'A Nightmare Phantasm sings from the tower while a Skinwalker sets traps below.',
    objective: 'Silence the phantasm and catch the skinwalker.',
    featuredAvatarArchetype: 'nightmare_phantasm',
    reinforcementArchetype: 'oryx_ten',
    reinforcements: 2,
    units: [
      { archetypeId: 'oryx_ten', team: 'crimson', offsetX: -220 },
      { archetypeId: 'yuna_hollowell', team: 'crimson', offsetX: -310 },
      { archetypeId: 'nightmare_phantasm', team: 'azure', offsetX: 190 },
      { archetypeId: 'skinwalker_fiend', team: 'azure', offsetX: 300 },
    ],
  },
  {
    id: 'mission_10',
    number: 10,
    title: 'Storm Over the Plains',
    modeLabel: 'Thunder Hunt',
    difficulty: 'Champion',
    budget: 880,
    description: 'A Tyrant Rex leads the storm across the plains with earth-shattering steps.',
    objective: 'Bring the tyrant down with Kestrel and friends.',
    featuredAvatarArchetype: 'trex_tyrant',
    reinforcementArchetype: 'kestrel_morrow',
    reinforcements: 2,
    units: [
      { archetypeId: 'kestrel_morrow', team: 'crimson', offsetX: -210 },
      { archetypeId: 'aurel_vane', team: 'crimson', offsetX: -300 },
      { archetypeId: 'trex_tyrant', team: 'emerald', offsetX: 220, hpMultiplier: 1.15 },
    ],
  },
  {
    id: 'mission_11',
    number: 11,
    title: 'River Dreadnought Bog',
    modeLabel: 'Apex Hunt',
    difficulty: 'Champion',
    budget: 920,
    description: 'The Spinosaurus Dreadnought hunts in the deep marsh.',
    objective: 'Slay the River Dreadnought and its shadow pack.',
    featuredAvatarArchetype: 'spinosaurus_dread',
    reinforcementArchetype: 'talin_frost',
    reinforcements: 2,
    units: [
      { archetypeId: 'talin_frost', team: 'crimson', offsetX: -210 },
      { archetypeId: 'ryota_hanabira', team: 'crimson', offsetX: -300 },
      { archetypeId: 'spinosaurus_dread', team: 'emerald', offsetX: 220 },
      { archetypeId: 'raptor_pack', team: 'emerald', offsetX: 340 },
    ],
  },
  {
    id: 'mission_12',
    number: 12,
    title: 'Free-for-All Carnival',
    modeLabel: 'Last One Standing',
    difficulty: 'Champion',
    budget: 900,
    description: 'Grinmaw opens the big top to every contender at once.',
    objective: 'Be the last fighter standing in a four-team brawl.',
    featuredAvatarArchetype: 'grinmaw',
    ffa: true,
    reinforcementArchetype: 'rillo_venn',
    reinforcements: 1,
    units: [
      { archetypeId: 'rillo_venn', team: 'crimson', offsetX: -330 },
      { archetypeId: 'grinmaw', team: 'azure', offsetX: -110 },
      { archetypeId: 'zahra_kade', team: 'emerald', offsetX: 110 },
      { archetypeId: 'assimilant', team: 'amber', offsetX: 330 },
    ],
  },
  {
    id: 'mission_13',
    number: 13,
    title: 'Drowned Gate',
    modeLabel: 'Abyssal Siege',
    difficulty: 'Warlord',
    budget: 1050,
    description: 'The Trench Leviathan and Mirelle of the Well guard the road to the sunken gate.',
    objective: 'Break the siege of the Drowned Gate.',
    featuredAvatarArchetype: 'trench_leviathan',
    reinforcementArchetype: 'gorrin_vale',
    reinforcements: 2,
    units: [
      { archetypeId: 'gorrin_vale', team: 'crimson', offsetX: -210 },
      { archetypeId: 'caspian_rook', team: 'crimson', offsetX: -300 },
      { archetypeId: 'trench_leviathan', team: 'azure', offsetX: 200 },
      { archetypeId: 'mirelle', team: 'azure', offsetX: 320 },
    ],
  },
  {
    id: 'mission_14',
    number: 14,
    title: 'Wings of Ash',
    modeLabel: 'Dragon Assault',
    difficulty: 'Warlord',
    budget: 1150,
    description: 'A Tyrant Rex and an Abyssal Megalodon circle the arena.',
    objective: 'Defeat both apex predators.',
    featuredAvatarArchetype: 'trex_tyrant',
    reinforcementArchetype: 'ashra_veil',
    reinforcements: 2,
    units: [
      { archetypeId: 'ashra_veil', team: 'crimson', offsetX: -210 },
      { archetypeId: 'doran_kesh', team: 'crimson', offsetX: -300 },
      { archetypeId: 'trex_tyrant', team: 'amber', offsetX: 190 },
      { archetypeId: 'megalodon_shark', team: 'amber', offsetX: 310 },
    ],
  },
  {
    id: 'mission_15',
    number: 15,
    title: 'The Dreamer Wakes',
    modeLabel: 'Eldritch Raid',
    difficulty: 'Warlord',
    budget: 1250,
    description: 'Cthulhu stirs beneath the arena, Somnus spreads the sleep fog and Nyarlathotep watches.',
    objective: 'Survive the waking of the Dreamer and defeat all three.',
    featuredAvatarArchetype: 'cthulhu',
    reinforcementArchetype: 'mireya_quell',
    reinforcements: 2,
    units: [
      { archetypeId: 'mireya_quell', team: 'crimson', offsetX: -200 },
      { archetypeId: 'zahra_kade', team: 'crimson', offsetX: -280 },
      { archetypeId: 'caspian_rook', team: 'crimson', offsetX: -350 },
      { archetypeId: 'cthulhu', team: 'azure', offsetX: 200, hpMultiplier: 1.2 },
      { archetypeId: 'somnus', team: 'azure', offsetX: 300 },
      { archetypeId: 'nyarlathotep', team: 'azure', offsetX: 380 },
    ],
  },
  {
    id: 'mission_16',
    number: 16,
    title: 'Worldbreaker',
    modeLabel: 'Final Ascension',
    difficulty: 'Warlord',
    budget: 1400,
    description: 'Vael Oruun has come for his fourth world, and the Abyssal Void Stalker came with him.',
    objective: 'Stop the Worldbreaker before the arena splits apart.',
    featuredAvatarArchetype: 'vael_oruun',
    reinforcementArchetype: 'ren_aldarae',
    reinforcements: 2,
    units: [
      { archetypeId: 'ren_aldarae', team: 'crimson', offsetX: -200 },
      { archetypeId: 'nyx_calloran', team: 'crimson', offsetX: -280 },
      { archetypeId: 'talin_frost', team: 'crimson', offsetX: -350 },
      { archetypeId: 'vael_oruun', team: 'amber', offsetX: 210, hpMultiplier: 1.2 },
      { archetypeId: 'void_stalker', team: 'amber', offsetX: 340 },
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
    const first = mission.units.find((u) => u.team === 'crimson')?.archetypeId ?? 'tomo_brask';
    if (getArchetypeCost(first) <= mission.budget) squad.push(first);
  }
  return squad;
}
