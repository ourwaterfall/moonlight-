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
    title: 'Raptor Run',
    modeLabel: 'Starter Skirmish',
    difficulty: 'Initiate',
    budget: 520,
    description: 'A Sicklefang pack has found the arena. They circle, then they all come at once.',
    objective: 'Clear out every Emerald creature while keeping at least 1 Crimson ally standing.',
    featuredAvatarArchetype: 'sicklefang_raptor',
    reinforcementArchetype: 'tomo_brask',
    reinforcements: 2,
    units: [
      { archetypeId: 'tomo_brask', team: 'crimson', offsetX: -190 },
      { archetypeId: 'pip_sprocket', team: 'crimson', offsetX: -290 },
      { archetypeId: 'sicklefang_raptor', team: 'emerald', offsetX: 160 },
      { archetypeId: 'sicklefang_raptor', team: 'emerald', offsetX: 240 },
      { archetypeId: 'sicklefang_raptor', team: 'emerald', offsetX: 300 },
      { archetypeId: 'frilled_spitter', team: 'emerald', offsetX: 360 },
    ],
  },
  {
    id: 'mission_02',
    number: 2,
    title: 'The Kunai Courier',
    modeLabel: 'Rooftop Duel',
    difficulty: 'Initiate',
    budget: 480,
    description: 'Shiori has a delivery to make, and two pterosaurs nesting on the roof she has to cross.',
    objective: 'Ground the Crestwings with Shiori.',
    featuredAvatarArchetype: 'shiori_kagenui',
    reinforcementArchetype: 'ilya_marsh',
    reinforcements: 1,
    units: [
      { archetypeId: 'shiori_kagenui', team: 'crimson', offsetX: -200, hpMultiplier: 1.1 },
      { archetypeId: 'crestwing_pterosaur', team: 'azure', offsetX: 185 },
      { archetypeId: 'crestwing_pterosaur', team: 'azure', offsetX: 285 },
    ],
  },
  {
    id: 'mission_03',
    number: 3,
    title: 'Red Water',
    modeLabel: 'Swarm Survival',
    difficulty: 'Initiate',
    budget: 560,
    description: 'The tide channel is boiling with Razorgills, and something pale is crawling along the bank.',
    objective: 'Survive the shoal and defeat every creature.',
    featuredAvatarArchetype: 'razorgill_piranha',
    reinforcementArchetype: 'yuna_hollowell',
    reinforcements: 2,
    units: [
      { archetypeId: 'yuna_hollowell', team: 'crimson', offsetX: -230 },
      { archetypeId: 'myx_4', team: 'crimson', offsetX: -140 },
      { archetypeId: 'razorgill_piranha', team: 'emerald', offsetX: 150 },
      { archetypeId: 'razorgill_piranha', team: 'emerald', offsetX: 210 },
      { archetypeId: 'razorgill_piranha', team: 'emerald', offsetX: 270 },
      { archetypeId: 'pale_crawler', team: 'emerald', offsetX: 330 },
      { archetypeId: 'pale_crawler', team: 'emerald', offsetX: 380 },
    ],
  },
  {
    id: 'mission_04',
    number: 4,
    title: 'Lights Out',
    modeLabel: 'Night Patrol',
    difficulty: 'Warrior',
    budget: 640,
    description: 'The shop lights flicker. Every time they come back, the mannequins are closer, and something cold drifts between them.',
    objective: 'Keep your eyes open and break every horror in the store.',
    featuredAvatarArchetype: 'still_mannequin',
    reinforcementArchetype: 'tala_voss',
    reinforcements: 2,
    units: [
      { archetypeId: 'tala_voss', team: 'crimson', offsetX: -210 },
      { archetypeId: 'gumori', team: 'crimson', offsetX: -300 },
      { archetypeId: 'still_mannequin', team: 'azure', offsetX: 170 },
      { archetypeId: 'still_mannequin', team: 'azure', offsetX: 260 },
      { archetypeId: 'umbral_wraith', team: 'azure', offsetX: 350 },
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
    title: 'Plated Stampede',
    modeLabel: 'Brute Force',
    difficulty: 'Warrior',
    budget: 700,
    description: 'A Spikeback Stegosaur and a Clubtail Ankylosaur have wandered into the colosseum, and neither likes company.',
    objective: 'Topple both armoured giants before the walls fall.',
    featuredAvatarArchetype: 'clubtail_ankylosaur',
    reinforcementArchetype: 'brakka_orr',
    reinforcements: 2,
    units: [
      { archetypeId: 'brakka_orr', team: 'crimson', offsetX: -200 },
      { archetypeId: 'veyran_korr', team: 'crimson', offsetX: -300 },
      { archetypeId: 'spikeback_stegosaur', team: 'emerald', offsetX: 180 },
      { archetypeId: 'clubtail_ankylosaur', team: 'emerald', offsetX: 290 },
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
    title: 'Shark Shallows',
    modeLabel: 'Tide Siege',
    difficulty: 'Warrior',
    budget: 760,
    description: 'The arena floor has flooded into a tide channel. A Greyfin circles; an Anvilhead waits underneath.',
    objective: 'Beat both sharks without getting dragged under.',
    featuredAvatarArchetype: 'anvilhead_shark',
    reinforcementArchetype: 'gorrin_vale',
    reinforcements: 2,
    units: [
      { archetypeId: 'gorrin_vale', team: 'crimson', offsetX: -200 },
      { archetypeId: 'vessa_thorne', team: 'crimson', offsetX: -300 },
      { archetypeId: 'greyfin_shark', team: 'amber', offsetX: 190 },
      { archetypeId: 'anvilhead_shark', team: 'amber', offsetX: 300 },
    ],
  },
  {
    id: 'mission_09',
    number: 9,
    title: 'The Bell Tower',
    modeLabel: 'Haunted Climb',
    difficulty: 'Champion',
    budget: 820,
    description: 'The Shrieker screams from the tower while a Faceless Stalker waits on the stairs.',
    objective: 'Silence the Shrieker and catch the Stalker.',
    featuredAvatarArchetype: 'the_shrieker',
    reinforcementArchetype: 'oryx_ten',
    reinforcements: 2,
    units: [
      { archetypeId: 'oryx_ten', team: 'crimson', offsetX: -220 },
      { archetypeId: 'yuna_hollowell', team: 'crimson', offsetX: -310 },
      { archetypeId: 'the_shrieker', team: 'azure', offsetX: 190 },
      { archetypeId: 'faceless_stalker', team: 'azure', offsetX: 300 },
    ],
  },
  {
    id: 'mission_10',
    number: 10,
    title: 'Storm Over the Plains',
    modeLabel: 'Horn Hunt',
    difficulty: 'Champion',
    budget: 880,
    description: 'A Trihorn Charger leads the herd across the plains, and it does not go around things.',
    objective: 'Stop the charge with Kestrel and friends.',
    featuredAvatarArchetype: 'trihorn_charger',
    reinforcementArchetype: 'kestrel_morrow',
    reinforcements: 2,
    units: [
      { archetypeId: 'kestrel_morrow', team: 'crimson', offsetX: -210 },
      { archetypeId: 'aurel_vane', team: 'crimson', offsetX: -300 },
      { archetypeId: 'trihorn_charger', team: 'emerald', offsetX: 220, hpMultiplier: 1.15 },
    ],
  },
  {
    id: 'mission_11',
    number: 11,
    title: 'One Bog, Many Arms',
    modeLabel: 'Swamp Hunt',
    difficulty: 'Champion',
    budget: 920,
    description: 'The Bog Mother waits in the reeds, and a Stormcoil Eel lights up the black water around her.',
    objective: 'Drag the Bog Mother out of her swamp.',
    featuredAvatarArchetype: 'bog_mother',
    reinforcementArchetype: 'talin_frost',
    reinforcements: 2,
    units: [
      { archetypeId: 'talin_frost', team: 'crimson', offsetX: -210 },
      { archetypeId: 'ryota_hanabira', team: 'crimson', offsetX: -300 },
      { archetypeId: 'bog_mother', team: 'emerald', offsetX: 220 },
      { archetypeId: 'stormcoil_eel', team: 'emerald', offsetX: 340 },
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
    description: 'The Deepgrasp Squid and Mirelle of the Well guard the road to the sunken gate.',
    objective: 'Break the siege of the Drowned Gate.',
    featuredAvatarArchetype: 'deepgrasp_squid',
    reinforcementArchetype: 'gorrin_vale',
    reinforcements: 2,
    units: [
      { archetypeId: 'gorrin_vale', team: 'crimson', offsetX: -210 },
      { archetypeId: 'caspian_rook', team: 'crimson', offsetX: -300 },
      { archetypeId: 'deepgrasp_squid', team: 'azure', offsetX: 200 },
      { archetypeId: 'mirelle', team: 'azure', offsetX: 320 },
    ],
  },
  {
    id: 'mission_14',
    number: 14,
    title: 'Jaws of the River',
    modeLabel: 'Predator Assault',
    difficulty: 'Warlord',
    budget: 1150,
    description: 'A River Sailback hunts the shallows while the Gravejaw Tyrant stalks the bank above.',
    objective: 'Bring down both apex predators.',
    featuredAvatarArchetype: 'gravejaw_tyrant',
    reinforcementArchetype: 'ashra_veil',
    reinforcements: 2,
    units: [
      { archetypeId: 'ashra_veil', team: 'crimson', offsetX: -210 },
      { archetypeId: 'doran_kesh', team: 'crimson', offsetX: -300 },
      { archetypeId: 'river_sailback', team: 'amber', offsetX: 190 },
      { archetypeId: 'gravejaw_tyrant', team: 'amber', offsetX: 310 },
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
    description: 'Vael Oruun has come for his fourth world, and the Endless Night drifted in behind him.',
    objective: 'Stop the Worldbreaker before the arena splits apart.',
    featuredAvatarArchetype: 'vael_oruun',
    reinforcementArchetype: 'ren_aldarae',
    reinforcements: 2,
    units: [
      { archetypeId: 'ren_aldarae', team: 'crimson', offsetX: -200 },
      { archetypeId: 'nyx_calloran', team: 'crimson', offsetX: -280 },
      { archetypeId: 'talin_frost', team: 'crimson', offsetX: -350 },
      { archetypeId: 'vael_oruun', team: 'amber', offsetX: 210, hpMultiplier: 1.2 },
      { archetypeId: 'endless_night', team: 'amber', offsetX: 340 },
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
