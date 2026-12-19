import { ab, bf, bl, cl, cn, co, da, de, gr, gu, hz, lf, lp, move, MoveDef, native, ob, pj, pl, rf, rn, ro, ru, sl, sm, step, su, te, wv, ch } from './rosterKit';
import type { ArchetypeDef, ArchetypeId, ComboStepDef, MonsterBodyStyle, SpecialAttackDef } from './types';

/**
 * CREATURES & HORRORS — 12 majestic dinosaurs, prehistoric deep-sea fish, and terrifying psychological entities.
 * Zero random ranged projectiles for melee creatures; pure, devastating physical power and terrifying presence.
 */

type MonsterId =
  | 'trex_tyrant'
  | 'raptor_pack'
  | 'triceratops_titan'
  | 'spinosaurus_dread'
  | 'megalodon_shark'
  | 'dunkleosteus_armor'
  | 'trench_leviathan'
  | 'angler_horror'
  | 'wendigo_stalker'
  | 'skinwalker_fiend'
  | 'nightmare_phantasm'
  | 'void_stalker';

export const MONSTER_MOVES: MoveDef[] = [];
const reg = (m: MoveDef): SpecialAttackDef => {
  MONSTER_MOVES.push(m);
  return m.special;
};
const re = native;

interface MonSeed {
  id: MonsterId;
  name: string;
  title: string;
  role: string;
  about: string;
  body: MonsterBodyStyle;
  tier: ArchetypeDef['tier'];
  category: ArchetypeDef['category'];
  personality: ArchetypeDef['personality'];
  policy: ArchetypeDef['policy'];
  hp: number;
  speed: number;
  basic: [damage: number, range: number, cooldown: number];
  mass: number;
  scale: number;
  colors: [primary: string, secondary: string, glow: string, aura: string];
  weaponType: ArchetypeDef['weaponType'];
  accessories: ArchetypeDef['accessories'];
  surfaceTexture?: ArchetypeDef['surfaceTexture'];
  headStyle?: ArchetypeDef['headStyle'];
  chains: [ComboStepDef[], ComboStepDef[], ComboStepDef[]];
  specials: SpecialAttackDef[];
  ultimate: SpecialAttackDef;
  finisher: ArchetypeDef['finisher'];
  swarm?: boolean;
  canFly?: boolean;
  trim?: ArchetypeDef['trimPattern'];
}

function mon(s: MonSeed): ArchetypeDef {
  return {
    id: s.id,
    name: s.name,
    shortName: s.name.length > 14 ? s.name.split(' ').slice(-1)[0] : s.name,
    title: s.title,
    role: s.role,
    about: s.about,
    tier: s.tier,
    category: s.category,
    isMonster: true,
    monsterBody: s.body,
    swarm: s.swarm,
    capWeight: s.swarm ? 0.5 : 1,
    canFly: s.canFly,
    personality: s.personality,
    mercyChance: 0,
    evadeChance: s.swarm ? 0.3 : 0.22,
    maxHp: s.hp,
    moveSpeed: s.speed,
    jumpForce: s.swarm ? 520 : 560,
    mass: s.mass,
    scale: s.scale,
    preferredMinRange: 35,
    preferredMaxRange: 140,
    blockChance: s.swarm ? 0.05 : 0.2,
    blockReduction: 0.65,
    parryWindow: 0.2,
    retreatHpRatio: 0,
    basicDamage: s.basic[0],
    basicRange: s.basic[1],
    basicCooldown: s.basic[2],
    basicWindup: 0.42,
    basicActive: 0.45,
    basicKnockback: 280,
    basicCombo: s.chains[0],
    comboChains: [s.chains[1], s.chains[2]],
    weaponType: s.weaponType,
    headStyle: s.headStyle ?? 'monster_none',
    primaryColor: s.colors[0],
    secondaryColor: s.colors[1],
    glowColor: s.colors[2],
    auraColor: s.colors[3],
    policy: s.policy,
    specials: s.specials,
    ultimate: { ...s.ultimate, isUltimate: true },
    finisher: s.finisher,
    accessories: s.accessories,
    trimPattern: s.trim ?? 'scales',
    surfaceTexture: s.surfaceTexture,
  };
}

const U: [number, number, number] = [0.6, 1.5, 0.6];

export const MONSTER_ARCHETYPES: Record<MonsterId, ArchetypeDef> = {
  // ==================== DINOSAURS ====================
  trex_tyrant: mon({
    id: 'trex_tyrant',
    name: 'Tyrant Rex',
    title: 'Apex Cretaceous Terror',
    role: 'Colossal Predator Juggernaut',
    body: 'quadruped',
    tier: 'elite',
    category: 'heavy',
    personality: 'feral',
    policy: 'juggernaut',
    hp: 1150,
    speed: 235,
    basic: [32, 110, 1.45],
    mass: 2.3,
    scale: 1.35,
    colors: ['#78350f', '#291509', '#f97316', '#fdba74'],
    weaponType: 'claws',
    accessories: ['scale_ridges', 'horns_gold'],
    surfaceTexture: 'reptile_scales',
    chains: [
      [
        step('Bone Crush', 'bite', 1.0, 320, -180, 0.3, { status: 'armor_break', statusDuration: 1.2 }),
        step('Tail Slam', 'slam', 1.2, 360, -260, 0.5, { aoeRadius: 110 }),
        step('Apex Devour', 'bite', 1.45, 420, -320, 0.8, { lifestealRatio: 0.3 }),
        step('Ribcage Rake', 'claw', 1.3, 340, -220, 0.55, { status: 'bleed', statusDuration: 1.1 }),
      ],
      [step('Rampage Claw', 'claw', 1.1, 280, -150, 0.25), step('Jaw Lock', 'bite', 1.3, 380, -200, 0.5, { status: 'cripple', statusDuration: 1 })],
      [step('Ground Stomp', 'sweep', 1.05, 240, -320, 0.4, { status: 'knockdown', statusDuration: 0.8 }), step('Colossal Roar', 'burst', 1.35, 340, -240, 0.6, { aoeRadius: 130, status: 'fear', statusDuration: 1 })],
    ],
    specials: [
      re('colossus_throw', 'Jaws of Doom', 'Seizes the target in massive jaws and slams it into the dirt', { cd: 7.2, dmg: 64, range: [0, 130], color: '#f97316', status: 'armor_break', sdur: 1.4 }),
      re('earthshaker', 'Prehistoric Quake', 'Stomps the earth with tonnage that knocks down nearby foes', { cd: 8.0, dmg: 58, range: [0, 240], color: '#78350f', status: 'knockdown', sdur: 1.2 }),
      re('fear_howl', 'Apex Roar', 'A primal roar that terrifies the arena', { cd: 9.0, dmg: 20, range: [0, 320], color: '#fdba74', status: 'fear', sdur: 1.8 }),
    ],
    ultimate: re('ult_world_breaker', 'Cretaceous Armageddon', 'Rampages across the arena with unstoppable jaw snaps and bone-shattering impacts', { cd: 4, dmg: 150, range: [0, 800], color: '#f97316', status: 'armor_break', sdur: 2, timing: U }),
    finisher: { name: 'Swallowed Whole', style: 'devour', color: '#f97316', description: 'Crushed in colossal jaws and swallowed into prehistory' },
  }),

  raptor_pack: mon({
    id: 'raptor_pack',
    name: 'Shadow Raptor',
    title: 'Feral Pack Stalker',
    role: 'Relentless Agile Shredder',
    body: 'quadruped',
    tier: 'specialist',
    category: 'melee',
    personality: 'feral',
    policy: 'rushdown',
    swarm: true,
    hp: 680,
    speed: 315,
    basic: [22, 88, 1.1],
    mass: 1.05,
    scale: 1.02,
    colors: ['#0f766e', '#042f2e', '#2dd4bf', '#ccfbf1'],
    weaponType: 'claws',
    accessories: ['scale_ridges', 'bone_charms'],
    surfaceTexture: 'reptile_scales',
    chains: [
      [
        step('Serrated Slash', 'claw', 1.0, 200, -110, 0.1, { status: 'bleed', statusDuration: 1 }),
        step('Sickle Kick', 'kick', 1.15, 240, -180, 0.22, { status: 'hemorrhage', statusDuration: 0.8 }),
        step('Throat Tear', 'bite', 1.35, 280, -220, 0.4, { lifestealRatio: 0.25 }),
        step('Pack Snap Feint', 'spin', 1.25, 300, -170, 0.32, { status: 'daze', statusDuration: 0.7 }),
      ],
      [step('Flank Pounce', 'dropkick', 1.1, 260, -200, 0.25), step('Raptor Frenzy', 'flurry', 0.95, 170, -90, 0.08, { hitCount: 3 })],
      [step('Tail Whip', 'sweep', 1.05, 180, -280, 0.25), step('Leaping Slice', 'overhead', 1.3, 320, -240, 0.45)],
    ],
    specials: [
      re('pounce_maul', 'Ambush Pounce', 'Leaps onto prey and rakes with sickle claws', { cd: 5.8, dmg: 44, range: [70, 320], color: '#2dd4bf', status: 'bleed', sdur: 1.4 }),
      re('wolf_frenzy', 'Pack Shred', 'A whirlwind of tearing claws', { cd: 6.5, dmg: 48, range: [0, 130], color: '#14b8a6', status: 'hemorrhage', sdur: 1.6 }),
      re('shadow_step', 'Blind-Spot Dart', 'Darts out of sight and strikes from behind', { cd: 6.0, dmg: 40, range: [60, 360], color: '#ccfbf1', status: 'bleed', sdur: 1.2 }),
    ],
    ultimate: re('ult_blood_moon', 'Cretaceous Hunt', 'Blasts through opponents with lightning-fast pack slashes and lethal pounces', { cd: 4, dmg: 120, range: [0, 750], color: '#2dd4bf', status: 'hemorrhage', sdur: 2, timing: U }),
    finisher: { name: 'Raptor Strike', style: 'devour', color: '#2dd4bf', description: 'Strikes like lightning and leaves nothing behind' },
  }),

  triceratops_titan: mon({
    id: 'triceratops_titan',
    name: 'Titan Crest',
    title: 'Armored Herbivore Juggernaut',
    role: 'Unstoppable Charging Wall',
    body: 'quadruped',
    tier: 'elite',
    category: 'heavy',
    personality: 'stoic',
    policy: 'juggernaut',
    hp: 1220,
    speed: 210,
    basic: [28, 105, 1.5],
    mass: 2.2,
    scale: 1.3,
    colors: ['#475569', '#0f172a', '#e2e8f0', '#f1f5f9'],
    weaponType: 'horns_gold',
    accessories: ['pauldrons', 'obsidian_spikes'],
    surfaceTexture: 'chiseled_stone',
    chains: [
      [
        step('Tri-Horn Gore', 'thrust', 1.0, 320, -150, 0.3, { status: 'armor_break', statusDuration: 1 }),
        step('Crest Shove', 'backhand', 1.15, 300, -180, 0.35),
        step('Locomotive Smash', 'slam', 1.45, 420, -320, 0.7, { aoeRadius: 120 }),
        step('Crest Vault', 'uppercut', 1.28, 320, -420, 0.58),
      ],
      [step('Trample Sweep', 'sweep', 1.1, 240, -320, 0.45, { status: 'knockdown', statusDuration: 0.8 }), step('Horn Uppercut', 'uppercut', 1.35, 280, -560, 0.6)],
      [step('Shield Charge', 'thrust', 1.2, 340, -200, 0.4), step('Titan Crush', 'overhead', 1.5, 480, -280, 0.85)],
    ],
    specials: [
      re('bull_stampede', 'Titan Charge', 'Lowered triple horns bowl over everything in its path', { cd: 7.0, dmg: 56, range: [80, 420], color: '#e2e8f0', status: 'knockdown', sdur: 1.4 }),
      re('crusader_ram', 'Crest Ram', 'Shields behind solid bone armor and rams', { cd: 6.5, dmg: 48, range: [60, 300], color: '#94a3b8', status: 'stun', sdur: 1.2 }),
      re('earthshaker', 'Colossal Stomp', 'Stomps the arena floor with bone-shaking weight', { cd: 8.0, dmg: 52, range: [0, 250], color: '#cbd5e1', status: 'knockdown', sdur: 1.2 }),
    ],
    ultimate: re('ult_world_breaker', 'Extinction Charge', 'Charges across the entire arena like a runaway freight train, crushing all opposition', { cd: 4, dmg: 145, range: [0, 900], color: '#e2e8f0', status: 'knockdown', sdur: 2, timing: U }),
    finisher: { name: 'Impalement', style: 'impale', color: '#e2e8f0', description: 'Lifted on massive horns and driven into the earth' },
  }),

  spinosaurus_dread: mon({
    id: 'spinosaurus_dread',
    name: 'River Dreadnought',
    title: 'Sail-Backed Apex Terror',
    role: 'Amphibious River Predator',
    body: 'quadruped',
    tier: 'elite',
    category: 'heavy',
    personality: 'feral',
    policy: 'bruiser',
    hp: 1080,
    speed: 250,
    basic: [27, 102, 1.35],
    mass: 1.95,
    scale: 1.25,
    colors: ['#0369a1', '#0c4a6e', '#38bdf8', '#bae6fd'],
    weaponType: 'claws',
    accessories: ['scale_ridges', 'water_drips'],
    surfaceTexture: 'reptile_scales',
    chains: [
      [
        step('Crocodilian Snap', 'bite', 1.0, 300, -160, 0.25, { status: 'cripple', statusDuration: 1 }),
        step('Forelimb Rake', 'claw', 1.15, 280, -180, 0.3),
        step('River Guillotine', 'overhead', 1.45, 440, -300, 0.7),
        step('Sail-Rudder Sweep', 'sweep', 1.25, 350, -260, 0.52),
      ],
      [step('Sail Slap', 'backhand', 1.1, 260, -150, 0.28), step('Death Roll', 'spin', 1.3, 380, -260, 0.5, { status: 'hemorrhage', statusDuration: 1 })],
      [step('Marsh Sweep', 'sweep', 1.05, 220, -300, 0.35), step('Abyssal Dive', 'dropkick', 1.4, 400, -250, 0.6)],
    ],
    specials: [
      re('guillotine_chop', 'River Snap', 'Powerful amphibious bite that crushes defense', { cd: 6.8, dmg: 52, range: [0, 140], color: '#38bdf8', status: 'hemorrhage', sdur: 1.4 }),
      re('iron_sweep', 'Tail Torrent', 'Massive tail sweep that floods the combat zone', { cd: 7.2, dmg: 46, range: [0, 320], color: '#0284c7', status: 'knockdown', sdur: 1.2 }),
      re('pounce_maul', 'Amphibious Ambush', 'Lunges with webbed claws and pins the foe', { cd: 6.4, dmg: 48, range: [80, 360], color: '#bae6fd', status: 'cripple', sdur: 1.2 }),
    ],
    ultimate: re('ult_apocalypse', 'River Deluge', 'Summons a torrential wave across the arena, dragging targets into a brutal death roll', { cd: 4, dmg: 135, range: [0, 800], color: '#38bdf8', status: 'hemorrhage', sdur: 2, timing: U }),
    finisher: { name: 'Drowned in the Depths', style: 'devour', color: '#38bdf8', description: 'Dragged beneath the river surface into total darkness' },
  }),

  // ==================== PREHISTORIC / DEEP-SEA FISH ====================
  megalodon_shark: mon({
    id: 'megalodon_shark',
    name: 'Abyssal Megalodon',
    title: 'Prehistoric Ocean Terror',
    role: 'Colossal Deep-Sea Apex',
    body: 'kraken',
    tier: 'elite',
    category: 'heavy',
    personality: 'feral',
    policy: 'juggernaut',
    hp: 1100,
    speed: 260,
    basic: [30, 108, 1.3],
    mass: 2.1,
    scale: 1.28,
    colors: ['#1e3a8a', '#090d16', '#60a5fa', '#93c5fd'],
    weaponType: 'breath_maw',
    accessories: ['barnacles', 'scale_ridges'],
    surfaceTexture: 'reptile_scales',
    chains: [
      [
        step('Colossal Bite', 'bite', 1.0, 340, -190, 0.28, { status: 'hemorrhage', statusDuration: 1.2 }),
        step('Fin Slashing', 'slash', 1.15, 280, -160, 0.3),
        step('Abyssal Ram', 'slam', 1.45, 440, -320, 0.7, { aoeRadius: 110 }),
        step('Undertow Ram', 'thrust', 1.25, 360, -220, 0.48),
      ],
      [step('Oceanic Sweep', 'sweep', 1.1, 260, -320, 0.4), step('Depth Charge', 'uppercut', 1.4, 280, -580, 0.7)],
      [step('Tail Smash', 'overhead', 1.25, 360, -240, 0.5), step('Frenzied Snap', 'flurry', 1.05, 220, -120, 0.15, { hitCount: 3 })],
    ],
    specials: [
      re('kraken_crush', 'Abyssal Maw', 'Surges upward from the dark to crush foes in razor jaws', { cd: 7.0, dmg: 58, range: [0, 150], color: '#60a5fa', status: 'hemorrhage', sdur: 1.4 }),
      re('colossus_throw', 'Ocean Toss', 'Seizes and hurls foes across the arena', { cd: 7.5, dmg: 50, range: [0, 130], color: '#3b82f6', status: 'cripple', sdur: 1.2 }),
      re('iron_sweep', 'Tidal Fin Sweep', 'Sweeps with razor dorsal fin', { cd: 6.5, dmg: 44, range: [0, 300], color: '#93c5fd', status: 'knockdown', sdur: 1.0 }),
    ],
    ultimate: re('ult_maelstrom', 'Oceanic Abyss', 'Drags the entire arena into a deep-ocean vortex of crushing teeth and pressure', { cd: 4, dmg: 140, range: [0, 850], color: '#60a5fa', status: 'hemorrhage', sdur: 2, timing: U }),
    finisher: { name: 'Swallowed by the Deep', style: 'devour', color: '#60a5fa', description: 'Taken down to the Mariana Trench in one snap' },
  }),

  dunkleosteus_armor: mon({
    id: 'dunkleosteus_armor',
    name: 'Armored Terror Fish',
    title: 'Devonian Bone Juggernaut',
    role: 'Self-Sharpening Armored Tank',
    body: 'kraken',
    tier: 'specialist',
    category: 'heavy',
    personality: 'stoic',
    policy: 'tank',
    hp: 950,
    speed: 195,
    basic: [26, 94, 1.45],
    mass: 2.0,
    scale: 1.15,
    colors: ['#334155', '#0f172a', '#38bdf8', '#e2e8f0'],
    weaponType: 'breath_maw',
    accessories: ['barnacles', 'pauldrons'],
    surfaceTexture: 'cyborg_plating',
    chains: [
      [
        step('Bone-Plate Snap', 'bite', 1.0, 300, -150, 0.28, { status: 'armor_break', statusDuration: 1 }),
        step('Plated Headbutt', 'thrust', 1.15, 280, -160, 0.35),
        step('Crushing Beak', 'slam', 1.4, 400, -300, 0.65),
        step('Armor-Plate Recoil', 'backhand', 1.25, 320, -210, 0.45),
      ],
      [step('Armored Ram', 'backhand', 1.1, 260, -140, 0.3), step('Plate Spin', 'spin', 1.25, 320, -220, 0.45)],
      [step('Tail Sweep', 'sweep', 1.05, 200, -280, 0.35), step('Juggernaut Burst', 'burst', 1.35, 360, -240, 0.5, { aoeRadius: 100 })],
    ],
    specials: [
      re('guillotine_chop', 'Beak Shear', 'Self-sharpening bone plates shear through armor cleanly', { cd: 6.5, dmg: 48, range: [0, 130], color: '#38bdf8', status: 'armor_break', sdur: 1.4 }),
      re('stone_gaze', 'Plated Bulwark', 'Locks armored plates together into impenetrable defense', { cd: 7.5, dmg: 0, range: [0, 120], color: '#e2e8f0' }, 'stone_gaze', [bf(0.02, { shield: 1.5, unstoppable: 1.2 })]),
      re('iron_sweep', 'Plate Sweep', 'Sweeps with heavy armored tail', { cd: 6.0, dmg: 40, range: [0, 280], color: '#94a3b8', status: 'knockdown', sdur: 1.0 }),
    ],
    ultimate: re('ult_iron_maiden', 'Devonian Crusher', 'Clamps down in unbreakable bone plates and grinds opposition to powder', { cd: 4, dmg: 125, range: [0, 750], color: '#38bdf8', status: 'armor_break', sdur: 2, timing: U }),
    finisher: { name: 'Sheared', style: 'crush', color: '#38bdf8', description: 'Sliced through by self-sharpening bone jaws' },
  }),

  trench_leviathan: mon({
    id: 'trench_leviathan',
    name: 'Trench Leviathan',
    title: 'Abyssal Serpentine Titan',
    role: 'Colossal Constricting Terror',
    body: 'kraken',
    tier: 'elite',
    category: 'heavy',
    personality: 'feral',
    policy: 'juggernaut',
    hp: 1300,
    speed: 215,
    basic: [31, 115, 1.5],
    mass: 2.5,
    scale: 1.4,
    colors: ['#020617', '#09090b', '#06b6d4', '#67e8f9'],
    weaponType: 'tentacles',
    accessories: ['barnacles', 'tentacle_frills'],
    surfaceTexture: 'reptile_scales',
    chains: [
      [
        step('Serpentine Coil', 'thrust', 1.0, 320, -180, 0.3, { status: 'cripple', statusDuration: 1.2 }),
        step('Abyssal Slam', 'slam', 1.25, 400, -320, 0.6, { aoeRadius: 130 }),
        step('Constricting Snap', 'bite', 1.5, 460, -360, 0.9, { lifestealRatio: 0.35 }),
        step('Abyssal Coil Sweep', 'spin', 1.3, 380, -240, 0.55),
      ],
      [step('Tentacle Sweep', 'sweep', 1.15, 280, -340, 0.45), step('Depth Uppercut', 'uppercut', 1.4, 300, -600, 0.75)],
      [step('Tail Lash', 'backhand', 1.1, 300, -180, 0.35), step('Abyssal Whirl', 'spin', 1.35, 380, -260, 0.6)],
    ],
    specials: [
      re('kraken_hook', 'Serpentine Snare', 'Coils massive tentacles around targets and drags them into the dark', { cd: 8.0, dmg: 56, range: [100, 520], color: '#06b6d4', status: 'root', sdur: 1.6 }),
      re('void_vortex', 'Trench Gravity', 'Crushes foes under abyssal water pressure', { cd: 8.5, dmg: 52, range: [80, 460], color: '#67e8f9', status: 'cripple', sdur: 1.4 }),
      re('earthshaker', 'Abyssal Quake', 'Strikes the floor with serpentine coils', { cd: 7.5, dmg: 48, range: [0, 350], color: '#22d3ee', status: 'knockdown', sdur: 1.2 }),
    ],
    ultimate: re('ult_maelstrom', 'Trench Annihilation', 'Constricts the entire battlefield in massive coils of cold trench water and teeth', { cd: 4, dmg: 160, range: [0, 950], color: '#06b6d4', status: 'cripple', sdur: 2, timing: U }),
    finisher: { name: 'Drawn to the Bottom', style: 'drain', color: '#06b6d4', description: 'Wrapped in serpentine coils and plunged into the abyss' },
  }),

  angler_horror: mon({
    id: 'angler_horror',
    name: 'Deep-Sea Lantern Horror',
    title: 'Abyssal Lure Fiend',
    role: 'Blinding Ambusher',
    body: 'nm_stalker',
    tier: 'specialist',
    category: 'magic',
    personality: 'chaotic',
    policy: 'flanker',
    hp: 650,
    speed: 280,
    basic: [20, 90, 1.2],
    mass: 0.95,
    scale: 1.05,
    colors: ['#0f172a', '#020617', '#38bdf8', '#bae6fd'],
    weaponType: 'breath_maw',
    accessories: ['marsh_lantern', 'tentacle_frills'],
    surfaceTexture: 'shadow_mist',
    chains: [
      [
        step('Needle Teeth', 'bite', 1.0, 220, -130, 0.15, { status: 'blind', statusDuration: 0.8 }),
        step('Lure Flick', 'backhand', 1.1, 200, -140, 0.2),
        step('Abyssal Snap', 'slam', 1.35, 320, -260, 0.5, { aoeRadius: 90 }),
        step('Lure Hook', 'thrust', 1.2, 280, -190, 0.28, { status: 'daze', statusDuration: 0.65 }),
      ],
      [step('Fin Flurry', 'flurry', 0.95, 160, -100, 0.1, { hitCount: 3 }), step('Shadow Drop', 'dropkick', 1.3, 300, -220, 0.45)],
      [step('Dark Sweep', 'sweep', 1.05, 180, -300, 0.35, { status: 'cripple', statusDuration: 0.6 }), step('Lantern Flare', 'burst', 1.25, 300, -200, 0.4, { aoeRadius: 100, status: 'blind', statusDuration: 1 })],
    ],
    specials: [
      re('hypno_lantern', 'Blinding Lure', 'Flashes a blinding bioluminescent lure that stuns', { cd: 6.5, dmg: 34, range: [80, 420], color: '#38bdf8', status: 'blind', sdur: 1.4 }),
      re('shadow_step', 'Abyssal Blink', 'Slips into shadow and snaps from nowhere', { cd: 6.0, dmg: 38, range: [60, 360], color: '#bae6fd', status: 'bleed', sdur: 1.2 }),
      re('nm_abyssal_maw', 'Lure Trap', 'Sets a glowing trap in the dark', { cd: 7.0, dmg: 40, range: [60, 340], color: '#7dd3fc', status: 'root', sdur: 1.2 }),
    ],
    ultimate: re('ult_endless_night', 'Abyssal Flash', 'The lure flares with blinding sunlight in pitch dark; needle jaws strike from all sides', { cd: 4, dmg: 110, range: [0, 800], color: '#38bdf8', status: 'blind', sdur: 2, timing: U }),
    finisher: { name: 'Lured to the Jaws', style: 'devour', color: '#38bdf8', description: 'Drawn to the false light and swallowed in the dark' },
  }),

  // ==================== SCARY ENTITIES ====================
  wendigo_stalker: mon({
    id: 'wendigo_stalker',
    name: 'Flesh-Eater Wendigo',
    title: 'Cursed Winter Nightmare',
    role: 'Starved Cannibal Stalker',
    body: 'nm_stalker',
    tier: 'elite',
    category: 'melee',
    personality: 'feral',
    policy: 'rushdown',
    hp: 840,
    speed: 310,
    basic: [25, 96, 1.15],
    mass: 1.1,
    scale: 1.15,
    colors: ['#292524', '#0c0a09', '#f87171', '#fecaca'],
    weaponType: 'claws',
    accessories: ['bone_charms', 'antlers_vines', 'tattered_cape'],
    headStyle: 'antler_hood',
    surfaceTexture: 'tattered_wool',
    chains: [
      [
        step('Frost Rake', 'claw', 1.0, 240, -140, 0.12, { status: 'frostbite', statusDuration: 0.8 }),
        step('Starved Bite', 'bite', 1.15, 260, -160, 0.18, { lifestealRatio: 0.3 }),
        step('Antler Slam', 'slam', 1.4, 360, -280, 0.5, { aoeRadius: 100 }),
        step('Whiteout Sweep', 'sweep', 1.25, 300, -260, 0.42),
      ],
      [step('Frenzied Flurry', 'flurry', 0.9, 170, -100, 0.08, { hitCount: 4, status: 'bleed', statusDuration: 0.8 }), step('Winter Drop', 'dropkick', 1.3, 340, -240, 0.45)],
      [step('Ice Sweep', 'sweep', 1.1, 190, -320, 0.35, { status: 'cripple', statusDuration: 0.8 }), step('Cannibal Uppercut', 'uppercut', 1.4, 240, -560, 0.6)],
    ],
    specials: [
      re('wolf_frenzy', 'Starved Frenzy', 'Unstoppable multi-slash frenzy of skeletal claws', { cd: 6.2, dmg: 46, range: [0, 130], color: '#f87171', status: 'hemorrhage', sdur: 1.4 }),
      re('fear_howl', 'Wailing Blizzard', 'A chilling winter howl that freezes and terrifies', { cd: 7.5, dmg: 32, range: [0, 300], color: '#fecaca', status: 'fear', sdur: 1.4 }),
      re('mist_step', 'Shadow Blizzard', 'Dissolves into winter frost and reappears behind prey', { cd: 6.0, dmg: 40, range: [60, 380], color: '#e7e5e4', status: 'frostbite', sdur: 1.2 }),
    ],
    ultimate: re('ult_blood_moon', 'Winter Starvation', 'A blizzard surrounds the arena; the Wendigo strikes from the gale with infinite hunger', { cd: 4, dmg: 130, range: [0, 850], color: '#f87171', status: 'hemorrhage', sdur: 2, timing: U }),
    finisher: { name: 'Devoured by Winter', style: 'devour', color: '#f87171', description: 'Claimed by endless hunger in the snow' },
  }),

  skinwalker_fiend: mon({
    id: 'skinwalker_fiend',
    name: 'Mimic Entity',
    title: 'Shape-Shifting Horror',
    role: 'Deceptive Phantasm Stalker',
    body: 'nm_wraith',
    tier: 'elite',
    category: 'magic',
    personality: 'chaotic',
    policy: 'flanker',
    hp: 750,
    speed: 300,
    basic: [23, 98, 1.2],
    mass: 1.0,
    scale: 1.1,
    colors: ['#475569', '#0f172a', '#a855f7', '#f3e8ff'],
    weaponType: 'claws',
    accessories: ['lace_veil', 'fog_wisps'],
    headStyle: 'faceless_pharaoh',
    surfaceTexture: 'shadow_mist',
    chains: [
      [
        step('Faceless Slap', 'backhand', 1.0, 220, -130, 0.12, { status: 'daze', statusDuration: 0.6 }),
        step('Phantom Claw', 'claw', 1.15, 250, -150, 0.18),
        step('Mimic Smash', 'slam', 1.35, 340, -260, 0.5, { aoeRadius: 100 }),
        step('Borrowed-Face Riposte', 'counter', 1.24, 310, -200, 0.38, { status: 'curse', statusDuration: 0.8 }),
      ],
      [step('Shift Flurry', 'flurry', 0.95, 170, -100, 0.08, { hitCount: 3 }), step('Mirror Counter', 'counter', 1.3, 360, -220, 0.5, { status: 'curse', statusDuration: 1 })],
      [step('Shadow Sweep', 'sweep', 1.1, 190, -300, 0.35), step('Doppelgänger Rise', 'uppercut', 1.4, 230, -540, 0.6)],
    ],
    specials: [
      re('shadow_step', 'Phase Shift', 'Phases through attacks and reappears behind the enemy', { cd: 5.8, dmg: 38, range: [60, 360], color: '#a855f7', status: 'silence', sdur: 1.2 }),
      re('mask_swap', 'Identity Theft', 'Copies enemy presence and confuses targeting', { cd: 7.5, dmg: 32, range: [0, 250], color: '#f3e8ff', status: 'curse', sdur: 1.4 }),
      re('void_portal', 'Shapeshift Rift', 'Opens a dark tear that disorients foes', { cd: 7.0, dmg: 42, range: [80, 420], color: '#c084fc', status: 'fear', sdur: 1.2 }),
    ],
    ultimate: re('ult_crawling_chaos', 'Legion of Mimics', 'Countless shifting duplicates surround the arena, striking simultaneously', { cd: 4, dmg: 125, range: [0, 800], color: '#a855f7', status: 'silence', sdur: 2, timing: U }),
    finisher: { name: 'Faceless', style: 'banish', color: '#a855f7', description: 'Stripped of identity and absorbed into the phantom' },
  }),

  nightmare_phantasm: mon({
    id: 'nightmare_phantasm',
    name: 'Nightmare Phantasm',
    title: 'Sleep-Paralysis Wraith',
    role: 'Sanity-Draining Entity',
    body: 'nm_wraith',
    tier: 'elite',
    category: 'magic',
    personality: 'stoic',
    policy: 'kiter',
    canFly: true,
    hp: 700,
    speed: 260,
    basic: [22, 105, 1.3],
    mass: 0.85,
    scale: 1.08,
    colors: ['#581c87', '#1e1b4b', '#f43f5e', '#ffe4e6'],
    weaponType: 'cursed_censer',
    accessories: ['floating_runes', 'fog_wisps'],
    headStyle: 'nm_weeping_veil',
    surfaceTexture: 'cursed_silk',
    rangedBasicKind: 'soul_skull',
    chains: [
      [
        step('Dream Touch', 'claw', 1.0, 200, -120, 0.1, { status: 'sleep', statusDuration: 0.8 }),
        step('Nightmare Sweep', 'sweep', 1.15, 180, -300, 0.4, { status: 'nightmare', statusDuration: 1 }),
        step('Dread Burst', 'burst', 1.35, 320, -220, 0.5, { aoeRadius: 100 }),
        step('Sleep-Spear Stab', 'thrust', 1.22, 290, -180, 0.3, { status: 'sleep', statusDuration: 0.75 }),
      ],
      [step('Shroud Flurry', 'flurry', 0.95, 160, -100, 0.08, { hitCount: 3 }), step('Paralysis Bolt', 'shot', 1.1, 180, -90, 0.1, { status: 'tele_hold', statusDuration: 0.8 })],
      [step('Phantom Backhand', 'backhand', 1.05, 220, -140, 0.15), step('Sleep Drop', 'slam', 1.4, 260, -340, 0.6, { status: 'sleep', statusDuration: 1 })],
    ],
    specials: [
      re('sleep_fog', 'Sleep Paralysis Fog', 'Erupts a cloud of sleeping gas that induces total paralysis', { cd: 7.5, dmg: 34, range: [60, 400], color: '#f43f5e', status: 'sleep', sdur: 1.6 }),
      re('nm_maddening_gaze', 'Night Terror Stare', 'A terrifying gaze that causes agonizing nightmares', { cd: 7.0, dmg: 38, range: [80, 460], color: '#ffe4e6', status: 'nightmare', sdur: 1.4 }),
      re('time_stop_field', 'Stasis Dream', 'Freezes the target in a waking nightmare', { cd: 8.5, dmg: 36, range: [80, 420], color: '#c084fc', status: 'tele_hold', sdur: 1.2 }),
    ],
    ultimate: re('ult_endless_night', 'Waking Nightmare', 'Plunges the entire arena into an eternal sleep where victims are paralyzed by dread', { cd: 4, dmg: 120, range: [0, 850], color: '#f43f5e', status: 'sleep', sdur: 2, timing: U }),
    finisher: { name: 'Trapped in Sleep', style: 'banish', color: '#f43f5e', description: 'Drifted into a permanent nightmare from which there is no awakening' },
  }),

  void_stalker: mon({
    id: 'void_stalker',
    name: 'Abyssal Void Stalker',
    title: 'Starved Dimension Fiend',
    role: 'Pitch-Black Dimensional Assassin',
    body: 'nm_stalker',
    tier: 'elite',
    category: 'melee',
    personality: 'feral',
    policy: 'flanker',
    hp: 810,
    speed: 320,
    basic: [27, 100, 1.1],
    mass: 1.0,
    scale: 1.12,
    colors: ['#030712', '#000000', '#a855f7', '#e9d5ff'],
    weaponType: 'claws',
    accessories: ['void_rings', 'tattered_cape'],
    headStyle: 'void_cowl',
    surfaceTexture: 'cosmic_void',
    chains: [
      [
        step('Void Rake', 'claw', 1.0, 260, -140, 0.1, { status: 'silence', statusDuration: 0.8 }),
        step('Rift Slash', 'slash', 1.15, 300, -160, 0.15, { status: 'hemorrhage', statusDuration: 1 }),
        step('Dimension Guillotine', 'overhead', 1.45, 420, -280, 0.5),
        step('Nullspace Turn', 'spin', 1.3, 360, -240, 0.42, { status: 'cripple', statusDuration: 0.75 }),
      ],
      [step('Shadow Flurry', 'flurry', 0.9, 180, -90, 0.06, { hitCount: 4 }), step('Singularity Drop', 'dropkick', 1.35, 380, -260, 0.45)],
      [step('Null Sweep', 'sweep', 1.1, 200, -320, 0.3, { status: 'cripple', statusDuration: 0.8 }), step('Abyss Uppercut', 'uppercut', 1.4, 250, -580, 0.55)],
    ],
    specials: [
      re('shadow_step', 'Void Step', 'Slips through dimensional cracks and reappears striking', { cd: 5.5, dmg: 44, range: [70, 400], color: '#a855f7', status: 'silence', sdur: 1.4 }),
      re('void_vortex', 'Singularity Well', 'Collapses space into a miniature black hole', { cd: 7.5, dmg: 50, range: [80, 460], color: '#c084fc', status: 'cripple', sdur: 1.4 }),
      re('guillotine_chop', 'Dimensional Cleave', 'Cuts through the fabric of reality to execute targets', { cd: 6.8, dmg: 52, range: [0, 150], color: '#e9d5ff', status: 'hemorrhage', sdur: 1.4 }),
    ],
    ultimate: re('ult_singularity_gaze', 'Event Horizon', 'Consumes the arena in pitch-black void energy, dealing devastating dimensional damage', { cd: 4, dmg: 155, range: [0, 900], color: '#a855f7', status: 'silence', sdur: 2, timing: U }),
    finisher: { name: 'Unmade', style: 'disintegrate', color: '#a855f7', description: 'Erased from reality and cast into the infinite void' },
  }),
};

export const MONSTER_LIST: ArchetypeDef[] = Object.values(MONSTER_ARCHETYPES);
