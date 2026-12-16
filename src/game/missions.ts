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

const PROGRESS_STORAGE_KEY = 'brawlforge_missions_progress_v2';

export const MISSIONS: MissionDef[] = [
  {
    id: 'mission_01',
    number: 1,
    title: 'Borderland Raid',
    modeLabel: 'Starter Skirmish',
    difficulty: 'Initiate',
    budget: 560,
    description: 'A minotaur warband storms the stone courtyard. Draft your champions within budget.',
    objective: 'Eliminate all 3 Emerald beasts while keeping at least 1 Crimson ally standing.',
    featuredAvatarArchetype: 'minotaur',
    reinforcementArchetype: 'valkyrie',
    reinforcements: 2,
    units: [
      { archetypeId: 'valkyrie', team: 'crimson', offsetX: -190 },
      { archetypeId: 'sniper', team: 'crimson', offsetX: -300 },
      { archetypeId: 'minotaur', team: 'emerald', offsetX: 165 },
      { archetypeId: 'werewolf', team: 'emerald', offsetX: 255 },
      { archetypeId: 'gargoyle', team: 'emerald', offsetX: 340 },
    ],
  },
  {
    id: 'mission_02',
    number: 2,
    title: 'The Hollow Twin',
    modeLabel: 'Shadow Duel',
    difficulty: 'Initiate',
    budget: 480,
    description: 'Umbra stalks a frost duelist and her bodyguard through the moonlit arena.',
    objective: 'Defeat Rime and her Warden escort using Umbra.',
    featuredAvatarArchetype: 'umbra',
    reinforcementArchetype: 'ronin',
    reinforcements: 1,
    units: [
      { archetypeId: 'umbra', team: 'crimson', offsetX: -200, hpMultiplier: 1.1 },
      { archetypeId: 'rime', team: 'azure', offsetX: 185 },
      { archetypeId: 'warden', team: 'azure', offsetX: 285 },
    ],
  },
  {
    id: 'mission_03',
    number: 3,
    title: 'Salt-Flat Bounty',
    modeLabel: 'Hunter\'s Mark',
    difficulty: 'Initiate',
    budget: 520,
    description: 'Harrow has tracked a fiend and its master across the salt flats. Bring them in.',
    objective: 'Defeat the Arch-Fiend and the Vampire before your hunters fall.',
    featuredAvatarArchetype: 'harrow',
    reinforcementArchetype: 'barbarian',
    reinforcements: 2,
    units: [
      { archetypeId: 'harrow', team: 'crimson', offsetX: -210 },
      { archetypeId: 'barbarian', team: 'crimson', offsetX: -300 },
      { archetypeId: 'vampire', team: 'amber', offsetX: 190 },
      { archetypeId: 'abyss_demon', team: 'amber', offsetX: 320 },
    ],
  },
  {
    id: 'mission_04',
    number: 4,
    title: 'Gale & Glass',
    modeLabel: 'Duet Clash',
    difficulty: 'Warrior',
    budget: 640,
    description: 'Zephyra and Rime test their arts against a storm shaman and her Thunder Monk ally.',
    objective: 'Win the 2v2 while both your dancers survive for 3 stars.',
    featuredAvatarArchetype: 'zephyra',
    reinforcementArchetype: 'monk',
    reinforcements: 1,
    units: [
      { archetypeId: 'zephyra', team: 'crimson', offsetX: -180 },
      { archetypeId: 'rime', team: 'crimson', offsetX: -270 },
      { archetypeId: 'shaman', team: 'azure', offsetX: 185 },
      { archetypeId: 'monk', team: 'azure', offsetX: 275 },
    ],
  },
  {
    id: 'mission_05',
    number: 5,
    title: 'The Grove Burns',
    modeLabel: 'Elemental Siege',
    difficulty: 'Warrior',
    budget: 700,
    description: 'A magma colossus and a pyromancer set the ancient grove alight. The druid calls for aid.',
    objective: 'Extinguish the fire: defeat the Magma Colossus and Pyromancer.',
    featuredAvatarArchetype: 'druid',
    reinforcementArchetype: 'frost_mage',
    reinforcements: 2,
    units: [
      { archetypeId: 'druid', team: 'crimson', offsetX: -200 },
      { archetypeId: 'frost_mage', team: 'crimson', offsetX: -290 },
      { archetypeId: 'magma_elemental', team: 'amber', offsetX: 200, hpMultiplier: 1.1 },
      { archetypeId: 'pyromancer', team: 'amber', offsetX: 320 },
    ],
  },
  {
    id: 'mission_06',
    number: 6,
    title: 'Clocktower Heist',
    modeLabel: 'Time Trial',
    difficulty: 'Warrior',
    budget: 660,
    description: 'Seren must stop a clockwork automaton before it grinds the tower\'s great gears to dust.',
    objective: 'Defeat the Clockwork Fiend and its Engineer handler.',
    featuredAvatarArchetype: 'seren',
    reinforcementArchetype: 'paladin',
    reinforcements: 2,
    units: [
      { archetypeId: 'seren', team: 'crimson', offsetX: -210 },
      { archetypeId: 'paladin', team: 'crimson', offsetX: -300 },
      { archetypeId: 'nm_clockwork_fiend', team: 'azure', offsetX: 200, hpMultiplier: 1.1 },
      { archetypeId: 'engineer', team: 'azure', offsetX: 320 },
    ],
  },
  {
    id: 'mission_07',
    number: 7,
    title: 'Drowned Altar',
    modeLabel: 'Nightmare Rite',
    difficulty: 'Warrior',
    budget: 720,
    description: 'The Weeping Bride rises from black water with a tentacled horror at her side.',
    objective: 'Banish the Bride and the Abyssal Kraken.',
    featuredAvatarArchetype: 'nm_weeping_bride',
    reinforcementArchetype: 'paladin',
    reinforcements: 2,
    units: [
      { archetypeId: 'paladin', team: 'crimson', offsetX: -190 },
      { archetypeId: 'reaper', team: 'crimson', offsetX: -280 },
      { archetypeId: 'nm_weeping_bride', team: 'emerald', offsetX: 180 },
      { archetypeId: 'kraken_spawn', team: 'emerald', offsetX: 320, hpMultiplier: 1.05 },
    ],
  },
  {
    id: 'mission_08',
    number: 8,
    title: 'Cathedral Guard',
    modeLabel: 'Siege Defense',
    difficulty: 'Warrior',
    budget: 740,
    description: 'Stone sentinels and an executioner hold the cathedral gate. Break through.',
    objective: 'Destroy the Gargoyle, Executioner and Warden.',
    featuredAvatarArchetype: 'gargoyle',
    reinforcementArchetype: 'titan',
    reinforcements: 2,
    units: [
      { archetypeId: 'titan', team: 'crimson', offsetX: -200 },
      { archetypeId: 'valkyrie', team: 'crimson', offsetX: -290 },
      { archetypeId: 'gargoyle', team: 'azure', offsetX: 170 },
      { archetypeId: 'executioner', team: 'azure', offsetX: 260 },
      { archetypeId: 'warden', team: 'azure', offsetX: 350 },
    ],
  },
  {
    id: 'mission_09',
    number: 9,
    title: 'Moonlit Hunt',
    modeLabel: 'Beast Brawl',
    difficulty: 'Champion',
    budget: 780,
    description: 'Blood moon. A werewolf pack leader and a hydra roam the marsh.',
    objective: 'Survive the hunt and slay both beasts.',
    featuredAvatarArchetype: 'werewolf',
    reinforcementArchetype: 'harrow',
    reinforcements: 2,
    units: [
      { archetypeId: 'harrow', team: 'crimson', offsetX: -190 },
      { archetypeId: 'ronin', team: 'crimson', offsetX: -280 },
      { archetypeId: 'werewolf', team: 'emerald', offsetX: 170, hpMultiplier: 1.15 },
      { archetypeId: 'hydra', team: 'emerald', offsetX: 320 },
    ],
  },
  {
    id: 'mission_10',
    number: 10,
    title: 'Stitchwork Nursery',
    modeLabel: 'Nightmare Gauntlet',
    difficulty: 'Champion',
    budget: 820,
    description: 'The Flesh-Weaver and the Hungry Maw guard a nest of cocoons.',
    objective: 'Cut down both horrors before they cocoon your squad.',
    featuredAvatarArchetype: 'nm_flesh_weaver',
    reinforcementArchetype: 'umbra',
    reinforcements: 2,
    units: [
      { archetypeId: 'umbra', team: 'crimson', offsetX: -180 },
      { archetypeId: 'pyromancer', team: 'crimson', offsetX: -270 },
      { archetypeId: 'nm_flesh_weaver', team: 'emerald', offsetX: 170 },
      { archetypeId: 'nm_hungry_maw', team: 'emerald', offsetX: 320, hpMultiplier: 1.05 },
    ],
  },
  {
    id: 'mission_11',
    number: 11,
    title: 'Frostwyrm Pass',
    modeLabel: 'Dragon Raid',
    difficulty: 'Champion',
    budget: 860,
    description: 'The Lich Dragon nests at the mountain pass, guarded by a frost mage acolyte.',
    objective: 'Slay the Lich Dragon.',
    featuredAvatarArchetype: 'lich_dragon',
    reinforcementArchetype: 'pyromancer',
    reinforcements: 2,
    units: [
      { archetypeId: 'pyromancer', team: 'crimson', offsetX: -200 },
      { archetypeId: 'paladin', team: 'crimson', offsetX: -290 },
      { archetypeId: 'lich_dragon', team: 'azure', offsetX: 230, hpMultiplier: 1.25, isBoss: true },
      { archetypeId: 'frost_mage', team: 'azure', offsetX: 340 },
    ],
  },
  {
    id: 'mission_12',
    number: 12,
    title: 'Free-For-All Pit',
    modeLabel: 'Chaos Royale',
    difficulty: 'Champion',
    budget: 800,
    description: 'Every fighter for themselves. Last one standing claims the pit.',
    objective: 'Be the last fighter alive.',
    featuredAvatarArchetype: 'barbarian',
    ffa: true,
    reinforcementArchetype: 'barbarian',
    reinforcements: 0,
    units: [
      { archetypeId: 'barbarian', team: 'crimson', offsetX: -260 },
      { archetypeId: 'vampire', team: 'azure', offsetX: -120 },
      { archetypeId: 'zephyra', team: 'emerald', offsetX: 90 },
      { archetypeId: 'minotaur', team: 'amber', offsetX: 230 },
      { archetypeId: 'sniper', team: 'azure', offsetX: 330 },
    ],
  },
  {
    id: 'mission_13',
    number: 13,
    title: 'Eye of the Abyss',
    modeLabel: 'Boss Encounter',
    difficulty: 'Warlord',
    budget: 920,
    description: 'The Void Beholder opens its central eye above the arena.',
    objective: 'Close the eye: defeat the Void Beholder.',
    featuredAvatarArchetype: 'void_behemoth',
    reinforcementArchetype: 'monk',
    reinforcements: 2,
    units: [
      { archetypeId: 'monk', team: 'crimson', offsetX: -200 },
      { archetypeId: 'sniper', team: 'crimson', offsetX: -290 },
      { archetypeId: 'valkyrie', team: 'crimson', offsetX: -370 },
      { archetypeId: 'void_behemoth', team: 'amber', offsetX: 240, hpMultiplier: 1.35, isBoss: true },
    ],
  },
  {
    id: 'mission_14',
    number: 14,
    title: 'The Black Meteor',
    modeLabel: 'Infernal Siege',
    difficulty: 'Warlord',
    budget: 960,
    description: 'The Arch-Fiend descends with a reaper of souls at his side.',
    objective: 'Defeat the Arch-Fiend and the Necro-Reaper.',
    featuredAvatarArchetype: 'abyss_demon',
    reinforcementArchetype: 'paladin',
    reinforcements: 2,
    units: [
      { archetypeId: 'paladin', team: 'crimson', offsetX: -190 },
      { archetypeId: 'valkyrie', team: 'crimson', offsetX: -280 },
      { archetypeId: 'rime', team: 'crimson', offsetX: -360 },
      { archetypeId: 'abyss_demon', team: 'amber', offsetX: 200, hpMultiplier: 1.3, isBoss: true },
      { archetypeId: 'reaper', team: 'amber', offsetX: 330 },
    ],
  },
  {
    id: 'mission_15',
    number: 15,
    title: 'Court of the Hollow Veil',
    modeLabel: 'New Blood Showdown',
    difficulty: 'Warlord',
    budget: 1000,
    description: 'The six newest legends of the arena settle their rivalries in one brawl.',
    objective: 'Lead Umbra, Harrow and Rime to victory over Vharos, Seren and Zephyra.',
    featuredAvatarArchetype: 'vharos',
    reinforcementArchetype: 'umbra',
    reinforcements: 2,
    units: [
      { archetypeId: 'umbra', team: 'crimson', offsetX: -160 },
      { archetypeId: 'harrow', team: 'crimson', offsetX: -250 },
      { archetypeId: 'rime', team: 'crimson', offsetX: -340 },
      { archetypeId: 'vharos', team: 'azure', offsetX: 170, hpMultiplier: 1.2 },
      { archetypeId: 'seren', team: 'azure', offsetX: 260 },
      { archetypeId: 'zephyra', team: 'azure', offsetX: 350 },
    ],
  },
  {
    id: 'mission_16',
    number: 16,
    title: 'Throne of the Drowned Empire',
    modeLabel: 'Final Boss',
    difficulty: 'Warlord',
    budget: 1080,
    description: 'Emperor Vharos rises from his drowned throne, wraith legions kneeling before him.',
    objective: 'Dethrone Emperor Vharos.',
    featuredAvatarArchetype: 'vharos',
    reinforcementArchetype: 'ronin',
    reinforcements: 3,
    units: [
      { archetypeId: 'ronin', team: 'crimson', offsetX: -180 },
      { archetypeId: 'paladin', team: 'crimson', offsetX: -260 },
      { archetypeId: 'monk', team: 'crimson', offsetX: -340 },
      { archetypeId: 'pyromancer', team: 'crimson', offsetX: -410 },
      { archetypeId: 'vharos', team: 'amber', offsetX: 240, hpMultiplier: 1.7, isBoss: true },
      { archetypeId: 'nm_weeping_bride', team: 'amber', offsetX: 350 },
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
    const first = mission.units.find((u) => u.team === 'crimson')?.archetypeId ?? 'valkyrie';
    if (getArchetypeCost(first) <= mission.budget) squad.push(first);
  }
  return squad;
}
