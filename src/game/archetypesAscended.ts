import { ab, bf, bl, bm, ch, cl, cn, co, cb, da, gr, gu, hz, lf, lp, move, MoveDef, native, ob, pj, pl, rf, rn, ro, ru, sl, sm, step, su, te, wv } from './rosterKit';
import type { ArchetypeDef, ArchetypeId, ComboStepDef, SpecialAttackDef, StatusEffectType } from './types';

/**
 * THE ASCENDED — ten wholly original energy powerhouses. Each one powers up through three forms (an aura
 * flare that shakes the arena, no free heal), fires clash beams that lock into a beam struggle when two
 * meet, and teleport-rushes around its target. Names, looks and moves are Brawlforge originals.
 */

type AscId = 'vael_oruun' | 'ren_aldarae' | 'ashra_veil' | 'nyx_calloran' | 'caspian_rook' | 'doran_kesh' | 'kestrel_morrow' | 'zahra_kade' | 'talin_frost' | 'mireya_quell';

export interface AscendedForm {
  name: string;
  title: string;
  perk: string;
  aura: string;
  hair?: string;
  passive?: StatusEffectType;
  onHit?: StatusEffectType;
  lifesteal?: number;
  upgradeName: string;
}

export const ASCENDED_MOVES: MoveDef[] = [];
const reg = (m: MoveDef): SpecialAttackDef => {
  ASCENDED_MOVES.push(m);
  return m.special;
};

interface AscSeed {
  id: AscId;
  name: string;
  shortName: string;
  title: string;
  role: string;
  about: string;
  category: ArchetypeDef['category'];
  personality: ArchetypeDef['personality'];
  policy: ArchetypeDef['policy'];
  hp: number;
  speed: number;
  basic: [damage: number, range: number, cooldown: number];
  mass: number;
  scale: number;
  look: Pick<ArchetypeDef, 'weaponType' | 'headStyle' | 'primaryColor' | 'secondaryColor' | 'glowColor' | 'auraColor' | 'skinTone' | 'surfaceTexture' | 'trimTexture' | 'accessories' | 'trimPattern'> & { bareTorso?: boolean };
  chains: [ComboStepDef[], ComboStepDef[], ComboStepDef[]];
  specials: SpecialAttackDef[];
  ultimate: SpecialAttackDef;
  finisher: ArchetypeDef['finisher'];
  rangedBasicKind?: ArchetypeDef['rangedBasicKind'];
  canFly?: boolean;
}

function asc(s: AscSeed): ArchetypeDef {
  return {
    id: s.id,
    name: s.name,
    shortName: s.shortName,
    title: s.title,
    role: s.role,
    about: s.about,
    tier: 'elite',
    category: s.category,
    isAscended: true,
    personality: s.personality,
    mercyChance: 0,
    evadeChance: 0.42,
    maxHp: s.hp,
    moveSpeed: s.speed,
    jumpForce: 640,
    mass: s.mass,
    scale: s.scale,
    preferredMinRange: 40,
    preferredMaxRange: s.rangedBasicKind ? 320 : 170,
    blockChance: 0.42,
    blockReduction: 0.66,
    parryWindow: 0.24,
    retreatHpRatio: 0.04,
    basicDamage: s.basic[0],
    basicRange: s.basic[1],
    basicCooldown: s.basic[2],
    basicWindup: 0.36,
    basicActive: 0.44,
    basicKnockback: 280,
    basicCombo: s.chains[0],
    comboChains: [s.chains[1], s.chains[2]],
    policy: s.policy,
    specials: s.specials,
    ultimate: s.ultimate,
    finisher: s.finisher,
    rangedBasicKind: s.rangedBasicKind,
    canFly: s.canFly,
    locomotion: 'martial',
    ...s.look,
  };
}

const ULT_T: [number, number, number] = [0.6, 1.7, 0.6];

export const ASCENDED_ARCHETYPES: Record<AscId, ArchetypeDef> = {
  // ---------------------------------------------------------------- Ren Aldarae
  ren_aldarae: asc({
    id: 'ren_aldarae',
    name: 'Ren Aldarae',
    shortName: 'Ren',
    title: 'The Dawnstar',
    role: 'Solar Aura Striker',
    about: 'A lighthouse-island fisher who met the sunrise on the same rock every morning until it started answering back. Ren burns gold when he powers up, and his Dawnbreak Lance can hold any rival beam to a standstill.',
    category: 'melee',
    personality: 'proud',
    policy: 'rushdown',
    hp: 960,
    speed: 292,
    basic: [26, 100, 1.25],
    mass: 1.08,
    scale: 1.05,
    look: { weaponType: 'gauntlets', headStyle: 'spiky_band', primaryColor: '#c2410c', secondaryColor: '#1e3a8a', glowColor: '#fde047', auraColor: '#fde68a', skinTone: '#e0b48a', surfaceTexture: 'ninja_weave', trimTexture: 'gold_filigree', accessories: ['arm_wraps', 'sash', 'short_cape'], trimPattern: 'chevron' },
    chains: [
      [step('Sunrise Jab', 'thrust', 1.0, 200, -120, 0.12), step('Gold Hook', 'backhand', 1.1, 240, -150, 0.18), step('Horizon Knee', 'kick', 1.2, 260, -260, 0.3), step('Daybreak Uppercut', 'uppercut', 1.3, 220, -520, 0.6, { status: 'wind_shear', statusDuration: 1.2 }), step('Noon Hammer', 'overhead', 1.55, 440, -200, 0.9)],
      [step('Flare Palm', 'burst', 1.05, 260, -160, 0.2, { aoeRadius: 70 }), step('Corona Sweep', 'sweep', 1.15, 160, -320, 0.5, { status: 'knockdown', statusDuration: 0.8 }), step('Sunspot Drop', 'dropkick', 1.45, 420, -260, 0.8)],
      [step('Glint Flurry', 'flurry', 0.9, 160, -90, 0.1, { hitCount: 3 }), step('Ray Spin', 'spin', 1.15, 260, -200, 0.3), step('Halo Counter', 'counter', 1.3, 380, -240, 0.6), step('Sun-Bolt Shot', 'shot', 1.1, 220, -100, 0.2, { projCount: 1 })],
    ],
    specials: [
      reg(move('x_ren_dawnbreak_lance', 'Dawnbreak Lance', 'Cups both hands and fires a sustained gold beam; meets another beam head-on in a clash', { cd: 7.2, dmg: 62, range: [120, 760], color: '#fde047', status: 'burn', sdur: 1.6 }, 'railbeam', [bf(0.02, { unstoppable: 0.6, vfx: 'starburst', sfx: 'magic' }), cb(0.12, 1.0, 'solar', 0.95, { shake: 0.25 })])),
      reg(move('x_ren_solar_relay', 'Solar Relay', 'Teleport-rushes around the target four times, a gold streak between each strike, then hammers down', { cd: 6.4, dmg: 54, range: [60, 420], color: '#fbbf24' }, 'thunderclap_dash', [ru(0.08, 0.18), ru(0.24, 0.18), ru(0.4, 0.18), ru(0.56, 0.18, { slashKind: 'uppercut' }), sm(0.78, 0.3, 120, { atTarget: true, shake: 0.4, vfx: 'starburst', sfx: 'explosion' })])),
      reg(move('x_ren_sunspot_barrage', 'Sunspot Barrage', 'Alternating palms throw a rapid string of small suns that pop on contact', { cd: 6.0, dmg: 48, range: [110, 520], color: '#fb923c', status: 'burn', sdur: 1.4 }, 'fireball_volley', [pj(0.05, 0.3, 'fireball', 2, { projSpeed: 700, vfx: 'embers' }), pj(0.3, 0.3, 'fireball', 2, { projSpeed: 740, offsetY: -12 }), pj(0.55, 0.4, 'spark_orb', 3, { projSpeed: 780, projSpread: 0.22, sfx: 'zap' })])),
      native('solar_nova', 'Corona Flare', 'Lets his aura spill over in a ring of superheated light that shoves everyone back', { cd: 7.0, dmg: 34, range: [0, 180], color: '#fde68a', status: 'burn', sdur: 1.4, kb: [420, -260, 0.6] }),
      reg(move('x_ren_zenith_drop', 'Zenith Drop', 'Vanishes above the target and drops in a falling star, the impact raising a column of dawn light', { cd: 7.6, dmg: 58, range: [80, 460], color: '#fef08a', status: 'blind', sdur: 1.2, unblockable: true }, 'gargoyle_drop', [lp(0.02, -620, 200), bl(0.3, 0, 'above', { vfx: 'sparks' }), sm(0.6, 0.55, 140, { atTarget: true, shake: 0.55, hitstop: 0.08, sfx: 'explosion' }), hz(0.66, 0.45, 'sun_column', { radius: 70, hazardDelay: 0.1, hazardDuration: 0.4, vfx: 'pillar' })])),
      reg(move('x_ren_flare_step', 'Flare Step', 'A low gold dash through the target that pops into a rising heel', { cd: 5.6, dmg: 44, range: [60, 320], color: '#facc15', status: 'wind_shear', sdur: 1.2 }, 'dash_slash', [da(0.04, 720), lf(0.55, 0.55, 130, { vfx: 'embers', sfx: 'hit' })], { dash: { vx: 720, particle: 'ember', afterimageRate: 0.04, hitRadius: 60, damageShare: 0.45 } })),
    ],
    ultimate: reg(move('x_ult_ren_noon_eternal', 'Noon Eternal', 'His aura goes white-gold: a six-hit teleport rush, then a point-blank Dawnbreak Lance at full power', { cd: 4, dmg: 150, range: [0, 760], color: '#fde047', status: 'burn', sdur: 2, unblockable: true, timing: ULT_T }, 'orbital_strike', [ab(0.02, 0.1, 220, { shake: 0.7, vfx: 'pillar' }), ru(0.12, 0.08), ru(0.2, 0.08), ru(0.28, 0.08), ru(0.36, 0.08), ru(0.44, 0.08), ru(0.52, 0.1), cb(0.62, 0.5, 'solar_max', 0.8, { beamWidth: 40, shake: 0.6 })], { ultimate: true })),
    finisher: { name: 'High Noon', style: 'disintegrate', color: '#fde047', description: 'Swallowed by a sunrise that never sets' },
  }),
  // ---------------------------------------------------------------- Kestrel Morrow
  kestrel_morrow: asc({
    id: 'kestrel_morrow',
    name: 'Kestrel Morrow',
    shortName: 'Kestrel',
    title: 'The Stormvault',
    role: 'Lightning Relay Skirmisher',
    about: 'A mountain-relay lineworker who was struck eleven times and kept climbing. Kestrel rides her own lightning from point to point, faster than the thunder that follows.',
    category: 'magic',
    personality: 'chaotic',
    policy: 'flanker',
    hp: 820,
    speed: 310,
    basic: [22, 104, 1.2],
    mass: 0.98,
    scale: 1.0,
    look: { weaponType: 'staff', headStyle: 'winged_helm', primaryColor: '#1e40af', secondaryColor: '#0f172a', glowColor: '#60a5fa', auraColor: '#bfdbfe', skinTone: '#c68c63', surfaceTexture: 'cyborg_plating', trimTexture: 'damascus_steel', accessories: ['scarf', 'antenna', 'goggles_up'], trimPattern: 'zigzag' },
    chains: [
      [step('Static Tap', 'thrust', 1.0, 200, -110, 0.1, { status: 'shock', statusDuration: 0.6 }), step('Relay Spin', 'spin', 1.1, 240, -160, 0.2), step('Grounding Sweep', 'sweep', 1.2, 140, -320, 0.45, { status: 'knockdown', statusDuration: 0.8 }), step('Skyward Rod', 'uppercut', 1.4, 220, -540, 0.65)],
      [step('Spark Kick', 'kick', 1.0, 220, -140, 0.15), step('Arc Flurry', 'flurry', 0.9, 150, -80, 0.1, { hitCount: 3, status: 'shock', statusDuration: 0.5 }), step('Fuse Burst', 'burst', 1.3, 320, -240, 0.5, { aoeRadius: 90 })],
      [step('Bolt Shot', 'shot', 1.0, 180, -90, 0.1, { projCount: 2, projSpread: 0.12 }), step('Line Backhand', 'backhand', 1.1, 260, -150, 0.25), step('Surge Drop', 'dropkick', 1.45, 420, -260, 0.8, { status: 'shock', statusDuration: 1 })],
    ],
    specials: [
      native('thunderclap_dash', 'Bolt Relay', 'Zig-zags through every foe in line as a lightning bolt', { cd: 6.0, dmg: 46, range: [80, 360], color: '#93c5fd', status: 'shock', sdur: 1.4 }),
      native('railbeam', 'Skybreaker Rail', 'Fires a supersonic rail of lightning straight through the arena', { cd: 8.6, dmg: 70, range: [140, 860], color: '#60a5fa', status: 'shock', sdur: 1.6 }),
      reg(move('x_kestrel_arc_overload', 'Arc Overload', 'Overloads her staff into a sustained blue beam that clashes with rival beams', { cd: 7.4, dmg: 58, range: [120, 720], color: '#3b82f6', status: 'shock', sdur: 1.4 }, 'tempest_beam', [cb(0.1, 1.0, 'storm', 0.9, { shake: 0.2, vfx: 'lightning' })])),
      reg(move('x_kestrel_storm_rush', 'Storm Rush', 'Five lightning hops around the target, each one a crack of thunder', { cd: 6.6, dmg: 50, range: [60, 420], color: '#bfdbfe', status: 'shock', sdur: 0.8 }, 'shock_uppercut', [ru(0.06, 0.18, { vfx: 'lightning' }), ru(0.2, 0.18), ru(0.34, 0.18, { vfx: 'lightning' }), ru(0.48, 0.18), ru(0.62, 0.28, { slashKind: 'uppercut', shake: 0.35 })])),
      reg(move('x_kestrel_static_cage', 'Static Cage', 'Strings a crackling line to the nearest foe and bleeds it of charge while she circles', { cd: 7.8, dmg: 40, range: [0, 300], color: '#a5b4fc', status: 'shock', sdur: 1.2 }, 'static_halo', [te(0.05, 0.5, { window: 1.8, vfx: 'sparks' }), ch(0.6, 0.5, 3, 'arc', { vfx: 'lightning', sfx: 'zap' })])),
      reg(move('x_kestrel_thunderhead_drop', 'Thunderhead Drop', 'Leaps into the clouds and calls three lightning pillars down around the target', { cd: 7.2, dmg: 56, range: [100, 520], color: '#60a5fa', status: 'stun', sdur: 0.8 }, 'storm_call', [lp(0.02, -680, 120, { vfx: 'sparks' }), rn(0.35, 1.0, 'lightning_pillar', 3, { spacing: 70, stagger: 0.12, shake: 0.4, sfx: 'zap' })])),
    ],
    ultimate: reg(move('x_ult_kestrel_heavens_circuit', "Heaven's Circuit", 'Completes a circuit between every foe and the sky: chain lightning, a storm of pillars, then a full-power arc beam', { cd: 4, dmg: 140, range: [0, 760], color: '#93c5fd', status: 'shock', sdur: 2, unblockable: true, timing: ULT_T }, 'lightning_palm', [ab(0.02, 0.1, 200, { vfx: 'lightning' }), ch(0.18, 0.25, 6, 'arc', { allEnemies: true }), rn(0.38, 0.3, 'storm_field', 1, { allEnemies: true, radius: 120, hazardDuration: 1.2 }), cb(0.62, 0.45, 'storm_max', 0.8, { beamWidth: 36, shake: 0.6 })], { ultimate: true })),
    finisher: { name: 'Grounded', style: 'electrocute', color: '#60a5fa', description: 'Every bolt in the sky finds the same spot' },
    rangedBasicKind: 'bolt',
  }),
  // ---------------------------------------------------------------- Ashra Veil
  ashra_veil: asc({
    id: 'ashra_veil',
    name: 'Ashra Veil',
    shortName: 'Ashra',
    title: 'The Ember Empress',
    role: 'Firestorm Fan Sovereign',
    about: 'Heir to a festival of lanterns that burned down the night she was crowned. Ashra fights with two iron fans that throw the fire back at whoever lit it, and each form burns a little hotter and a lot calmer.',
    category: 'magic',
    personality: 'proud',
    policy: 'kiter',
    hp: 900,
    speed: 280,
    basic: [23, 108, 1.3],
    mass: 1.0,
    scale: 1.02,
    look: { weaponType: 'steel_fans', headStyle: 'flame_cowl', primaryColor: '#991b1b', secondaryColor: '#1c1917', glowColor: '#f97316', auraColor: '#fdba74', skinTone: '#d9a27c', surfaceTexture: 'royal_brocade', trimTexture: 'gold_filigree', accessories: ['silk_ribbons', 'fan_tassels', 'high_collar_cape'], trimPattern: 'flames' },
    chains: [
      [step('Fan Flick', 'slash', 1.0, 200, -120, 0.12, { status: 'burn', statusDuration: 0.8 }), step('Ember Twirl', 'spin', 1.1, 240, -170, 0.22), step('Ash Backhand', 'backhand', 1.2, 280, -160, 0.3), step('Pyre Rise', 'uppercut', 1.35, 220, -520, 0.6, { status: 'burn', statusDuration: 1.2 }), step('Crown Burst', 'burst', 1.5, 420, -260, 0.85, { aoeRadius: 100 })],
      [step('Cinder Shot', 'shot', 1.0, 160, -80, 0.08, { projCount: 3, projSpread: 0.2 }), step('Smoke Kick', 'kick', 1.1, 240, -150, 0.2), step('Fan Guillotine', 'overhead', 1.45, 400, -220, 0.8)],
      [step('Lantern Feint', 'counter', 1.1, 300, -180, 0.35), step('Twin-Fan Thrust', 'thrust', 1.15, 260, -120, 0.2, { hitCount: 2 }), step('Ash Sweep', 'sweep', 1.3, 150, -340, 0.5, { status: 'knockdown', statusDuration: 0.8 })],
    ],
    specials: [
      native('fireball_volley', 'Ember Court Volley', 'Three spinning fireballs, flicked from the fans one after another', { cd: 5.8, dmg: 44, range: [110, 560], color: '#f97316', status: 'burn', sdur: 1.6 }),
      native('blink_ember', 'Cinder Vanish', 'Bursts into ash and steps away, leaving an ember trap where she stood', { cd: 7.0, dmg: 40, range: [0, 140], color: '#fb923c', status: 'burn', sdur: 1.6 }),
      reg(move('x_ashra_pyre_lance', 'Pyre Lance', 'Folds both fans into a funnel and pours out a roaring crimson beam that clashes with rival beams', { cd: 7.6, dmg: 60, range: [120, 720], color: '#ef4444', status: 'hellfire', sdur: 1.4 }, 'flame_jet', [cb(0.1, 1.0, 'pyre', 0.95, { shake: 0.25, vfx: 'embers' })])),
      reg(move('x_ashra_phoenix_rush', 'Phoenix Rush', 'Four flame-streak teleports that leave burning feathers in the air behind her', { cd: 6.6, dmg: 50, range: [60, 400], color: '#fdba74', status: 'burn', sdur: 1 }, 'blink_ember', [ru(0.06, 0.2, { vfx: 'embers' }), ru(0.24, 0.2), ru(0.42, 0.2, { vfx: 'embers' }), ru(0.6, 0.2), pj(0.78, 0.2, 'feather_blade', 4, { radial: true, projSpeed: 560, status: 'burn' })])),
      reg(move('x_ashra_ash_crown', 'Ash Crown', 'Five embers orbit her head like a crown and lash anyone who comes close', { cd: 8.0, dmg: 42, range: [0, 220], color: '#fb923c', status: 'burn', sdur: 1.2 }, 'static_halo', [bf(0.02, { haste: 1.2, vfx: 'embers', sfx: 'magic' }), ob(0.1, 1.0, 'fireball', 5, { radius: 70, window: 3.2 })])),
      reg(move('x_ashra_scorchwave', 'Scorchwave', 'Snaps both fans down; a wall of flame rolls across the floor both ways', { cd: 6.8, dmg: 46, range: [0, 420], color: '#ea580c', status: 'burn', sdur: 1.6 }, 'magma_eruption', [wv(0.2, 1.0, 'sun', { offsetX: 0, speed: 520, vfx: 'embers', shake: 0.3 })])),
    ],
    ultimate: reg(move('x_ult_ashra_empress_of_cinders', 'Empress of Cinders', 'Rises on a pillar of fire: a rain of burning lanterns on every foe, then the Pyre Lance at full blaze', { cd: 4, dmg: 146, range: [0, 760], color: '#f97316', status: 'hellfire', sdur: 2, unblockable: true, timing: ULT_T }, 'meteor_call', [ab(0.02, 0.1, 210, { vfx: 'embers' }), pj(0.18, 0.3, 'lava_bomb', 2, { fromSky: true, allEnemies: true, vfx: 'embers' }), rn(0.38, 0.2, 'hellfire_pillar', 1, { allEnemies: true, radius: 70, hazardDuration: 0.8 }), cb(0.62, 0.45, 'pyre_max', 0.8, { beamWidth: 38, shake: 0.6 })], { ultimate: true })),
    finisher: { name: 'Lantern Rite', style: 'incinerate', color: '#f97316', description: 'Burned to ash and carried off like a festival lantern' },
    rangedBasicKind: 'fireball',
  }),
  // ---------------------------------------------------------------- Doran Kesh
  doran_kesh: asc({
    id: 'doran_kesh',
    name: 'Doran Kesh',
    shortName: 'Doran',
    title: 'The Iron Monolith',
    role: 'Bedrock Juggernaut',
    about: 'A tunnel-digger who woke up under a collapsed mountain and lifted it. Doran powers up into living obsidian; every form is slower to anger and harder to move.',
    category: 'heavy',
    personality: 'stoic',
    policy: 'juggernaut',
    hp: 1180,
    speed: 236,
    basic: [30, 96, 1.5],
    mass: 1.45,
    scale: 1.16,
    look: { weaponType: 'greathammer', headStyle: 'horned_helm', primaryColor: '#44403c', secondaryColor: '#1c1917', glowColor: '#f59e0b', auraColor: '#fcd34d', skinTone: '#8a5a3c', surfaceTexture: 'obsidian_plate', trimTexture: 'chiseled_stone', accessories: ['pauldrons', 'belt_plate', 'chain_wrap'], trimPattern: 'cracks', bareTorso: true },
    chains: [
      [step('Bedrock Jab', 'thrust', 1.0, 260, -120, 0.2), step('Quarry Hook', 'backhand', 1.15, 320, -180, 0.35), step('Fault Stomp', 'slam', 1.3, 200, -360, 0.6, { aoeRadius: 90, status: 'knockdown', statusDuration: 0.8 }), step('Monolith Overhead', 'overhead', 1.6, 480, -240, 1.0)],
      [step('Shoulder Ram', 'dropkick', 1.1, 380, -160, 0.4), step('Basalt Spin', 'spin', 1.25, 340, -220, 0.5), step('Avalanche Uppercut', 'uppercut', 1.5, 260, -560, 0.8)],
      [step('Gravel Swipe', 'sweep', 1.05, 180, -300, 0.45), step('Grinding Burst', 'burst', 1.2, 360, -220, 0.5, { aoeRadius: 110 }), step('Keystone Counter', 'counter', 1.45, 440, -260, 0.8, { status: 'armor_break', statusDuration: 1.2 })],
    ],
    specials: [
      native('earthshaker', 'Continental Slam', 'Brings the hammer down hard enough to knock every foe nearby off their feet', { cd: 7.4, dmg: 62, range: [0, 220], color: '#f59e0b', status: 'knockdown', sdur: 1.4, kb: [360, -420, 0.8] }),
      native('colossus_throw', 'Mountain Toss', 'Picks up the nearest fighter like a boulder and hurls them across the arena', { cd: 7.8, dmg: 52, range: [0, 120], color: '#d6d3d1', status: 'cripple', sdur: 1.6 }),
      reg(move('x_doran_monolith_beam', 'Monolith Beam', 'Opens the molten seam in his chest: a slow, heavy amber beam built to win clashes', { cd: 8.4, dmg: 64, range: [120, 680], color: '#f59e0b', status: 'armor_break', sdur: 1.4 }, 'eyebeam', [bf(0.02, { unstoppable: 1.2, vfx: 'shards' }), cb(0.12, 1.0, 'magma', 1.0, { beamWidth: 34, shake: 0.3 })])),
      reg(move('x_doran_basalt_rush', 'Basalt Rush', 'Three shattering teleport shoulder-charges, each landing with a quake', { cd: 7.0, dmg: 56, range: [60, 380], color: '#a8a29e', status: 'knockdown', sdur: 0.8 }, 'bull_stampede', [ru(0.08, 0.28, { slashKind: 'dropkick', shake: 0.3 }), ru(0.32, 0.28, { slashKind: 'dropkick', shake: 0.3 }), ru(0.56, 0.3, { slashKind: 'slam', shake: 0.45, vfx: 'shards' })])),
      reg(move('x_doran_tectonic_shrug', 'Tectonic Shrug', 'Rolls his shoulders and the ground around him heaves into a field of rubble', { cd: 8.2, dmg: 44, range: [0, 240], color: '#78716c', status: 'cripple', sdur: 1.4 }, 'earthshaker', [ab(0.08, 0.5, 210, { shake: 0.55 }), hz(0.3, 0.5, 'rubble_field', { atTarget: false, offsetX: 0, radius: 150, hazardDelay: 0.05, hazardDuration: 2.4 })])),
      reg(move('x_doran_fault_line', 'Fault Line', 'Drags the hammer along the floor and splits it; the crack races out toward the target', { cd: 6.4, dmg: 50, range: [80, 460], color: '#fbbf24', status: 'knockdown', sdur: 1 }, 'earthshaker', [wv(0.15, 0.6, 'quake', { speed: 480 }), rn(0.45, 0.4, 'fissure', 2, { spacing: 90, stagger: 0.15, sfx: 'explosion' })])),
    ],
    ultimate: reg(move('x_ult_doran_continental_drift', 'Continental Drift', 'Lifts the arena floor on his back and drops it: rubble rains everywhere, then the Monolith Beam at full width', { cd: 4, dmg: 160, range: [0, 700], color: '#f59e0b', status: 'knockdown', sdur: 2, unblockable: true, timing: ULT_T }, 'colossus_throw', [ab(0.02, 0.15, 240, { shake: 0.8 }), pj(0.2, 0.3, 'rubble', 3, { fromSky: true, allEnemies: true }), sm(0.4, 0.15, 200, { shake: 0.6 }), cb(0.6, 0.4, 'magma_max', 0.8, { beamWidth: 44, shake: 0.6 })], { ultimate: true })),
    finisher: { name: 'Bedrock', style: 'petrify', color: '#f59e0b', description: 'Pressed into the floor and turned to stone' },
  }),
  // ---------------------------------------------------------------- Nyx Calloran
  nyx_calloran: asc({
    id: 'nyx_calloran',
    name: 'Nyx Calloran',
    shortName: 'Nyx',
    title: 'The Eclipse Walker',
    role: 'Void Teleport Assassin',
    about: 'An astronomer who stepped into the shadow of an eclipse and came out somewhere else. Nyx never walks to anyone; she is simply there, behind them, a half-moon of violet light at her back.',
    category: 'melee',
    personality: 'stoic',
    policy: 'flanker',
    hp: 840,
    speed: 300,
    basic: [24, 98, 1.2],
    mass: 0.95,
    scale: 1.0,
    look: { weaponType: 'void_kunai', headStyle: 'void_cowl', primaryColor: '#3b0764', secondaryColor: '#020617', glowColor: '#a855f7', auraColor: '#d8b4fe', skinTone: '#b98f7a', surfaceTexture: 'shadow_mist', trimTexture: 'cursed_silk', accessories: ['tattered_cape', 'kunai_belt', 'void_rings'], trimPattern: 'stars' },
    chains: [
      [step('Umbra Slice', 'slash', 1.0, 200, -110, 0.1, { status: 'bleed', statusDuration: 0.8 }), step('Crescent Thrust', 'thrust', 1.1, 230, -130, 0.18), step('Eclipse Spin', 'spin', 1.2, 250, -200, 0.3), step('Moonfall Kick', 'dropkick', 1.45, 420, -260, 0.8)],
      [step('Shade Claw', 'claw', 1.0, 190, -140, 0.15, { hitCount: 2 }), step('Null Backhand', 'backhand', 1.15, 270, -160, 0.3, { status: 'silence', statusDuration: 0.8 }), step('Void Rise', 'uppercut', 1.35, 220, -520, 0.6)],
      [step('Penumbra Flurry', 'flurry', 0.9, 150, -80, 0.1, { hitCount: 4 }), step('Dark-Side Sweep', 'sweep', 1.2, 150, -320, 0.5, { status: 'knockdown', statusDuration: 0.8 }), step('Totality Counter', 'counter', 1.4, 400, -240, 0.7)],
    ],
    specials: [
      native('shadow_step', 'Moonless Step', 'Blinks behind the target for a critical backstab', { cd: 6.2, dmg: 52, range: [90, 420], color: '#a855f7', status: 'hemorrhage', sdur: 1.4 }),
      reg(move('x_nyx_umbral_relay', 'Umbral Relay', 'Six violet teleports in a ring around the target, each one leaving a cut in the air', { cd: 6.8, dmg: 56, range: [60, 440], color: '#c084fc', status: 'bleed', sdur: 1.2 }, 'void_vortex', [ru(0.05, 0.14), ru(0.17, 0.14, { vfx: 'smoke' }), ru(0.29, 0.14), ru(0.41, 0.14, { vfx: 'smoke' }), ru(0.53, 0.14), ru(0.65, 0.3, { slashKind: 'overhead', shake: 0.35 })])),
      reg(move('x_nyx_eclipse_ray', 'Eclipse Ray', 'A ring of dark light that fires its own beam back at rivals; it locks into beam clashes', { cd: 7.6, dmg: 58, range: [120, 720], color: '#7c3aed', status: 'silence', sdur: 1.4 }, 'eyebeam', [cb(0.1, 1.0, 'eclipse', 0.9, { shake: 0.25, vfx: 'ink' })])),
      reg(move('x_nyx_null_mirror', 'Null Mirror', 'Holds up a disc of void that sends projectiles home, then slips away', { cd: 8.6, dmg: 30, range: [0, 240], color: '#e9d5ff' }, 'blink_ember', [rf(0.05, 1.3, { vfx: 'runes' }), bl(0.75, 0.6, 'away', { vfx: 'smoke' })])),
      reg(move('x_nyx_gravity_sink', 'Gravity Sink', 'Drops a pocket of collapsed starlight that drags foes into its center', { cd: 7.8, dmg: 46, range: [80, 460], color: '#6d28d9', status: 'cripple', sdur: 1.4 }, 'void_vortex', [pl(0.08, 0.3, 320, { pullStrength: 620, vfx: 'ink' }), hz(0.25, 0.7, 'gravity_well', { radius: 110, hazardDelay: 0.15, hazardDuration: 1.6 })])),
      reg(move('x_nyx_moonless_cut', 'Penumbra Cut', 'Two clones step out of her shadow and cut from both sides while she finishes in front', { cd: 7.0, dmg: 50, range: [80, 400], color: '#a78bfa', status: 'shadow_bind', sdur: 1.2 }, 'shadow_step', [cl(0.08, 0.35, { vfx: 'smoke' }), bl(0.35, 0.3, 'front', { slashKind: 'counter' }), sl(0.6, 0.35, 'slash', 110, { vfx: 'shards' })])),
    ],
    ultimate: reg(move('x_ult_nyx_total_eclipse', 'Total Eclipse', 'The arena goes dark: she teleports to every foe in turn, then fires the Eclipse Ray from the last shadow', { cd: 4, dmg: 144, range: [0, 760], color: '#a855f7', status: 'silence', sdur: 2, unblockable: true, timing: ULT_T }, 'void_vortex', [hz(0.02, 0.05, 'eclipse_shroud', { atTarget: false, offsetX: 0, radius: 260, hazardDelay: 0.05, hazardDuration: 1.8 }), ru(0.14, 0.09), ru(0.22, 0.09), ru(0.3, 0.09), ru(0.38, 0.09), ru(0.46, 0.09), cb(0.6, 0.5, 'eclipse_max', 0.8, { beamWidth: 36, shake: 0.6 })], { ultimate: true })),
    finisher: { name: 'Totality', style: 'banish', color: '#a855f7', description: 'Steps into the eclipse and does not come out' },
  }),
  // ---------------------------------------------------------------- Talin Frost
  talin_frost: asc({
    id: 'talin_frost',
    name: 'Talin Frost',
    shortName: 'Talin',
    title: 'The Glacier Saint',
    role: 'Ice-Aura Duelist',
    about: 'A monk from a temple carved into a glacier, sworn to stillness. When Talin powers up the air around him freezes into a halo of floating ice, and every strike lands with the patience of a thousand winters.',
    category: 'melee',
    personality: 'stoic',
    policy: 'duelist',
    hp: 880,
    speed: 270,
    basic: [24, 104, 1.35],
    mass: 1.05,
    scale: 1.03,
    look: { weaponType: 'ice_blade', headStyle: 'frost_crown', primaryColor: '#e0f2fe', secondaryColor: '#0c4a6e', glowColor: '#7dd3fc', auraColor: '#e0f2fe', skinTone: '#e8c9b0', surfaceTexture: 'cryo_crystal', trimTexture: 'gold_filigree', accessories: ['prayer_beads', 'robe_trim', 'ice_crystals'], trimPattern: 'snowflake' },
    chains: [
      [step('Rime Cut', 'slash', 1.0, 200, -120, 0.12, { status: 'frostbite', statusDuration: 0.8 }), step('Hoarfrost Thrust', 'thrust', 1.1, 230, -130, 0.18), step('Glacier Spin', 'spin', 1.25, 260, -200, 0.32), step('Avalanche Overhead', 'overhead', 1.5, 440, -220, 0.9, { status: 'freeze', statusDuration: 0.8 })],
      [step('Snowstep Kick', 'kick', 1.0, 210, -140, 0.15), step('Floe Counter', 'counter', 1.2, 330, -200, 0.4), step('Icefall Uppercut', 'uppercut', 1.35, 220, -520, 0.6)],
      [step('Shard Shot', 'shot', 1.0, 170, -90, 0.08, { projCount: 2, projSpread: 0.14 }), step('Drift Sweep', 'sweep', 1.15, 150, -320, 0.45, { status: 'frostbite', statusDuration: 1 }), step('Permafrost Burst', 'burst', 1.4, 380, -240, 0.7, { aoeRadius: 100 })],
    ],
    specials: [
      native('frost_nova', 'Halo of Winter', 'His ice halo bursts outward and freezes everyone close', { cd: 7.6, dmg: 38, range: [0, 170], color: '#bae6fd', status: 'freeze', sdur: 1.2 }),
      native('ice_lance', 'Saint\'s Icicle', 'A fast piercing icicle that shatters frozen foes', { cd: 5.6, dmg: 40, range: [120, 560], color: '#7dd3fc', status: 'frostbite', sdur: 1.6 }),
      reg(move('x_talin_absolute_ray', 'Absolute Ray', 'A sustained beam of white cold that locks into beam clashes and freezes the loser', { cd: 7.8, dmg: 58, range: [120, 720], color: '#e0f2fe', status: 'freeze', sdur: 1.0 }, 'ice_breath', [cb(0.1, 1.0, 'frost', 0.9, { shake: 0.2, vfx: 'shards' })])),
      reg(move('x_talin_rime_rush', 'Rime Rush', 'Four snow-silent teleports, each leaving a crystal in the air that shatters a beat later', { cd: 6.8, dmg: 50, range: [60, 400], color: '#bae6fd', status: 'frostbite', sdur: 1.2 }, 'frost_nova', [ru(0.06, 0.18, { vfx: 'shards' }), ru(0.24, 0.18), ru(0.42, 0.18, { vfx: 'shards' }), ru(0.6, 0.2), pj(0.78, 0.26, 'ice_shard', 6, { radial: true, projSpeed: 520 })])),
      reg(move('x_talin_glacier_bloom', 'Glacier Bloom', 'Ice spires grow out of the floor in a rolling line under the target', { cd: 7.2, dmg: 52, range: [100, 480], color: '#7dd3fc', status: 'freeze', sdur: 0.8 }, 'bone_eruption', [rn(0.2, 1.0, 'ice_spire', 3, { spacing: 70, stagger: 0.14, shake: 0.3, sfx: 'ice' })])),
      reg(move('x_talin_frozen_aegis', 'Frozen Aegis', 'Settles into stillness; a strike in the window is caught on ice and answered with a freezing palm', { cd: 8.2, dmg: 60, range: [0, 130], color: '#f0f9ff', status: 'freeze', sdur: 1.2 }, 'stone_gaze', [co(0.04, 0.9, { vfx: 'runes' })])),
    ],
    ultimate: reg(move('x_ult_talin_winter_sovereign', 'Winter Sovereign', 'Snow falls upward: every foe is caught in a frost field, then the Absolute Ray sweeps the arena', { cd: 4, dmg: 138, range: [0, 760], color: '#e0f2fe', status: 'freeze', sdur: 1.6, unblockable: true, timing: ULT_T }, 'frost_nova', [ab(0.02, 0.1, 220, { vfx: 'shards' }), rn(0.18, 0.3, 'frost_zone', 1, { allEnemies: true, radius: 110, hazardDuration: 1.6 }), cn(0.32, 0.15, 'frost_mist', 0.5), cb(0.62, 0.45, 'frost_max', 0.8, { beamWidth: 36, shake: 0.55 })], { ultimate: true })),
    finisher: { name: 'Stillness', style: 'shatter', color: '#bae6fd', description: 'Frozen mid-breath, then gone like breath on glass' },
  }),
  // ---------------------------------------------------------------- Mireya Quell
  mireya_quell: asc({
    id: 'mireya_quell',
    name: 'Mireya Quell',
    shortName: 'Mireya',
    title: 'The Verdant Surge',
    role: 'Life-Aura Summoner',
    about: 'A forest ranger who carried a seedling out of a wildfire and has not let it go since. Mireya powers up in a storm of green light, calls spirit wolves out of the grass and swings an orb-staff grown from that one surviving tree.',
    category: 'magic',
    personality: 'cowardly',
    policy: 'kiter',
    hp: 860,
    speed: 276,
    basic: [22, 110, 1.35],
    mass: 1.0,
    scale: 1.01,
    look: { weaponType: 'scepter_orbs', headStyle: 'antler_hood', primaryColor: '#166534', secondaryColor: '#3f2a14', glowColor: '#4ade80', auraColor: '#bbf7d0', skinTone: '#9c6b4e', surfaceTexture: 'weathered_leather', trimTexture: 'gold_filigree', accessories: ['leaf_mantle', 'antlers_vines', 'moss'], trimPattern: 'leaves' },
    chains: [
      [step('Seed Shot', 'shot', 1.0, 170, -90, 0.08, { projCount: 2, projSpread: 0.16, status: 'poison', statusDuration: 0.8 }), step('Root Sweep', 'sweep', 1.1, 150, -300, 0.4, { status: 'root', statusDuration: 0.6 }), step('Bloom Burst', 'burst', 1.3, 340, -220, 0.55, { aoeRadius: 100 }), step('Oakheart Overhead', 'overhead', 1.45, 420, -220, 0.8)],
      [step('Briar Thrust', 'thrust', 1.0, 220, -120, 0.15, { status: 'bleed', statusDuration: 0.8 }), step('Wolf-Bite Claw', 'bite', 1.15, 240, -160, 0.25), step('Canopy Rise', 'uppercut', 1.35, 220, -500, 0.6)],
      [step('Petal Backhand', 'backhand', 1.0, 250, -140, 0.2), step('Thorn Spin', 'spin', 1.15, 260, -190, 0.3, { status: 'bleed', statusDuration: 0.8 }), step('Sap Counter', 'counter', 1.35, 380, -220, 0.6, { lifestealRatio: 0.3 })],
    ],
    specials: [
      native('vine_snare', 'Rootbind', 'Roots erupt under the target and lock its feet', { cd: 6.8, dmg: 44, range: [80, 420], color: '#22c55e', status: 'root', sdur: 1.4 }),
      reg(move('x_mireya_spirit_pack', 'Spirit Pack', 'Three spirit wolves of green light pour out of the grass and hunt the nearest foe', { cd: 8.4, dmg: 48, range: [0, 600], color: '#86efac', status: 'bleed', sdur: 1.2 }, 'fear_howl', [ro(0.04, 0, 'daze', 120, { vfx: 'petals', sfx: 'roar' }), su(0.2, 1.0, 'spirit_bull', 3, { homing: true })])),
      reg(move('x_mireya_verdant_ray', 'Verdant Ray', 'A sustained beam of living green light; it heals her a little for every second it wins a clash', { cd: 7.6, dmg: 56, range: [120, 720], color: '#4ade80', status: 'poison', sdur: 1.4 }, 'eyebeam', [cb(0.1, 1.0, 'verdant', 0.9, { lifesteal: 0.2, vfx: 'petals' })])),
      reg(move('x_mireya_bloom_rush', 'Bloom Rush', 'Teleports through a trail of blossoms three times, then the blossoms burst', { cd: 6.8, dmg: 46, range: [60, 400], color: '#bbf7d0', status: 'poison', sdur: 1.2 }, 'pounce_maul', [ru(0.08, 0.22, { vfx: 'petals' }), ru(0.28, 0.22), ru(0.48, 0.22, { vfx: 'petals' }), rn(0.7, 0.34, 'spore_cloud', 2, { spacing: 60, radius: 60, hazardDuration: 1.0 })])),
      reg(move('x_mireya_thorn_halo', 'Thorn Halo', 'Four thorned seed-pods orbit her and cut anyone who rushes in', { cd: 8.0, dmg: 40, range: [0, 220], color: '#65a30d', status: 'bleed', sdur: 1.2 }, 'static_halo', [ob(0.06, 1.0, 'seed_pod', 4, { radius: 66, window: 3.2, vfx: 'petals' })])),
      reg(move('x_mireya_seedfall', 'Seedfall', 'Throws a handful of seeds into the canopy; they fall as exploding pods all around the target', { cd: 7.0, dmg: 50, range: [100, 520], color: '#a3e635', status: 'root', sdur: 0.8 }, 'meteor_call', [pj(0.2, 1.0, 'seed_pod', 4, { fromSky: true, spacing: 50, vfx: 'petals' })])),
    ],
    ultimate: reg(move('x_ult_mireya_world_tree', 'World-Tree Awakening', 'An ancient tree bursts out of the arena: roots grab every foe, wolves run the branches, then the Verdant Ray at full bloom', { cd: 4, dmg: 136, range: [0, 760], color: '#4ade80', status: 'root', sdur: 1.6, unblockable: true, timing: ULT_T }, 'vine_snare', [ab(0.02, 0.1, 210, { vfx: 'petals' }), rn(0.15, 0.25, 'root_eruption', 1, { allEnemies: true, radius: 80, hazardDuration: 1.2 }), su(0.3, 0.2, 'spirit_bull', 4, { homing: true }), cb(0.6, 0.45, 'verdant_max', 0.8, { beamWidth: 36, shake: 0.55, lifesteal: 0.15 })], { ultimate: true })),
    finisher: { name: 'Overgrown', style: 'bloom', color: '#4ade80', description: 'Wrapped in roots and quietly turned into a garden' },
    rangedBasicKind: 'green_orb',
  }),
  // ---------------------------------------------------------------- Caspian Rook
  caspian_rook: asc({
    id: 'caspian_rook',
    name: 'Caspian Rook',
    shortName: 'Caspian',
    title: 'The Chrono Lancer',
    role: 'Afterimage Lance Knight',
    about: 'A clock-tower knight who swore to keep the town on time and then, one night, kept time itself. Caspian fights a second ahead of everyone; the afterimages he leaves behind are not illusions, just him, slightly earlier.',
    category: 'melee',
    personality: 'proud',
    policy: 'duelist',
    hp: 930,
    speed: 284,
    basic: [25, 118, 1.3],
    mass: 1.1,
    scale: 1.05,
    look: { weaponType: 'shield_spear', headStyle: 'halo_dial', primaryColor: '#1e293b', secondaryColor: '#b45309', glowColor: '#fbbf24', auraColor: '#fef3c7', skinTone: '#d7a982', surfaceTexture: 'gold_filigree', trimTexture: 'damascus_steel', accessories: ['clock_gears', 'pauldrons', 'tabard'], trimPattern: 'filigree' },
    chains: [
      [step('Tick Thrust', 'thrust', 1.0, 230, -110, 0.12), step('Tock Thrust', 'thrust', 1.05, 250, -120, 0.16, { rangeBonus: 14 }), step('Pendulum Sweep', 'sweep', 1.2, 160, -320, 0.45, { status: 'knockdown', statusDuration: 0.8 }), step('Hour-Hand Rise', 'uppercut', 1.35, 220, -520, 0.6), step('Midnight Strike', 'overhead', 1.55, 460, -220, 0.9)],
      [step('Gear Bash', 'backhand', 1.05, 280, -150, 0.25), step('Escapement Spin', 'spin', 1.2, 280, -200, 0.32), step('Chime Burst', 'burst', 1.35, 360, -240, 0.6, { aoeRadius: 100, status: 'daze', statusDuration: 0.8 })],
      [step('Second-Hand Kick', 'kick', 1.0, 220, -150, 0.15), step('Lancer Drop', 'dropkick', 1.3, 420, -240, 0.7), step('Rewind Counter', 'counter', 1.4, 400, -240, 0.7)],
    ],
    specials: [
      native('lance_throw', 'Minute Lance', 'Hurls a lance of golden time that bursts on the target', { cd: 6.0, dmg: 46, range: [130, 580], color: '#fbbf24', status: 'daze', sdur: 1.2 }),
      reg(move('x_caspian_afterimage_barrage', 'Afterimage Barrage', 'Two earlier versions of himself charge the target before he does', { cd: 7.2, dmg: 52, range: [80, 460], color: '#fde68a', status: 'daze', sdur: 1 }, 'crusader_ram', [cl(0.06, 0.3, { vfx: 'sparks' }), cl(0.22, 0.3), da(0.4, 700), sl(0.6, 0.4, 'thrust', 120, { shake: 0.3 })], { dash: { vx: 700, particle: 'spark', afterimageRate: 0.03, hitRadius: 56, damageShare: 0.2 } })),
      reg(move('x_caspian_second_hand_rush', 'Second-Hand Rush', 'Ticks around the target in five exact teleports, one strike per second-hand click', { cd: 6.6, dmg: 54, range: [60, 420], color: '#fef3c7', status: 'daze', sdur: 0.8 }, 'thunderclap_dash', [ru(0.06, 0.18, { slashKind: 'thrust' }), ru(0.2, 0.18, { slashKind: 'thrust' }), ru(0.34, 0.18, { slashKind: 'thrust' }), ru(0.48, 0.18, { slashKind: 'thrust' }), ru(0.62, 0.28, { slashKind: 'overhead', shake: 0.35 })])),
      reg(move('x_caspian_hourglass_ray', 'Hourglass Ray', 'A sustained beam of golden sand that clashes with rival beams and slows whoever it touches', { cd: 7.8, dmg: 56, range: [120, 720], color: '#fbbf24', status: 'frostbite', sdur: 1.4 }, 'railbeam', [cb(0.1, 1.0, 'sand', 0.9, { vfx: 'runes' })])),
      reg(move('x_caspian_rewind_guard', 'Rewind Guard', 'Rolls the last few seconds back: returns to where he stood and takes back some of the damage', { cd: 11.0, dmg: 0, range: [0, 300], color: '#fef9c3' }, 'bastion_heal', [bf(0.05, { invuln: 0.4, vfx: 'runes', sfx: 'warp' }), { at: 0.35, kind: 'rewind', damageShare: 0, heal: 0.5 }])),
      reg(move('x_caspian_stopwatch_field', 'Stopwatch Field', 'Throws down a clock face that freezes everything inside it for a moment', { cd: 9.0, dmg: 40, range: [80, 440], color: '#fde68a', status: 'tele_hold', sdur: 1.1 }, 'void_vortex', [hz(0.15, 1.0, 'clock_face', { radius: 100, hazardDelay: 0.25, hazardDuration: 1.4, vfx: 'runes' })])),
    ],
    ultimate: reg(move('x_ult_caspian_last_second', 'The Last Second', 'Stops the clock: a dozen afterimages strike at once, then the Hourglass Ray as time snaps back', { cd: 4, dmg: 142, range: [0, 760], color: '#fbbf24', status: 'tele_hold', sdur: 1.4, unblockable: true, timing: ULT_T }, 'lance_throw', [hz(0.02, 0.05, 'stasis_dome', { atTarget: false, offsetX: 0, radius: 240, hazardDelay: 0.05, hazardDuration: 1.0 }), cl(0.15, 0.15, { allEnemies: true }), cl(0.28, 0.15, { allEnemies: true }), ru(0.42, 0.1), cb(0.6, 0.45, 'sand_max', 0.8, { beamWidth: 36, shake: 0.55 })], { ultimate: true })),
    finisher: { name: 'Out of Time', style: 'erode', color: '#fbbf24', description: 'Ages a thousand years in one tick and blows away as sand' },
  }),
  // ---------------------------------------------------------------- Zahra Kade
  zahra_kade: asc({
    id: 'zahra_kade',
    name: 'Zahra Kade',
    shortName: 'Zahra',
    title: 'The Sound Barrier',
    role: 'Sonic Speed Brawler',
    about: 'A desert courier who ran so fast across the salt flats that the sound of her footsteps arrived a day late. Every form of Zahra is quieter than the last, right up until the boom catches up.',
    category: 'melee',
    personality: 'chaotic',
    policy: 'rushdown',
    hp: 800,
    speed: 330,
    basic: [21, 96, 1.1],
    mass: 0.94,
    scale: 0.98,
    look: { weaponType: 'daggers', headStyle: 'cyber_visor', primaryColor: '#f8fafc', secondaryColor: '#0f766e', glowColor: '#5eead4', auraColor: '#ccfbf1', skinTone: '#8d5a3b', surfaceTexture: 'ninja_weave', trimTexture: 'cyborg_plating', accessories: ['scarf', 'arm_wraps', 'holster'], trimPattern: 'circuit' },
    chains: [
      [step('Mach Jab', 'thrust', 0.95, 190, -100, 0.08, { hitCount: 2 }), step('Doppler Hook', 'backhand', 1.05, 240, -140, 0.18), step('Shear Kick', 'kick', 1.15, 250, -200, 0.25, { status: 'sonic_ring', statusDuration: 0.8 }), step('Boom Rise', 'uppercut', 1.3, 220, -520, 0.6), step('Sonic Drop', 'dropkick', 1.45, 440, -260, 0.85)],
      [step('Whip Flurry', 'flurry', 0.85, 140, -70, 0.08, { hitCount: 4 }), step('Slipstream Spin', 'spin', 1.15, 260, -200, 0.3), step('Shockfront Burst', 'burst', 1.35, 380, -260, 0.65, { aoeRadius: 90, status: 'sonic_ring', statusDuration: 1 })],
      [step('Echo Slash', 'slash', 1.0, 200, -110, 0.12), step('Tailwind Sweep', 'sweep', 1.15, 150, -320, 0.45, { status: 'knockdown', statusDuration: 0.6 }), step('Barrier Counter', 'counter', 1.35, 380, -230, 0.6)],
    ],
    specials: [
      native('crescent_wave', 'Sonic Crescent', 'Snaps a dagger so fast the air itself is thrown forward as a piercing wave', { cd: 5.6, dmg: 42, range: [120, 540], color: '#5eead4', kb: [340, -160, 0.4] }),
      native('shock_uppercut', 'Boom Uppercut', 'A rising fist that breaks the sound barrier and sends a foe skyward', { cd: 6.2, dmg: 44, range: [0, 100], color: '#ccfbf1', status: 'stun', sdur: 0.8, kb: [200, -620, 0.7] }),
      reg(move('x_zahra_mach_rush', 'Mach Rush', 'Five teleports so quick the hits land before the streaks do', { cd: 6.2, dmg: 50, range: [60, 420], color: '#99f6e4', status: 'sonic_ring', sdur: 1 }, 'tornado_kick', [ru(0.04, 0.17), ru(0.14, 0.17), ru(0.24, 0.17), ru(0.34, 0.17), ru(0.44, 0.32, { slashKind: 'kick', shake: 0.4, hitstop: 0.06 })])),
      reg(move('x_zahra_sonic_boom_ray', 'Sonic Boom Ray', 'Claps both daggers and fires a sustained beam of compressed sound that clashes with rival beams', { cd: 7.6, dmg: 54, range: [120, 700], color: '#f0fdfa', status: 'sonic_ring', sdur: 1.4 }, 'wing_gust', [cb(0.1, 1.0, 'sonic', 0.85, { vfx: 'ring' })])),
      reg(move('x_zahra_sound_wall', 'Sound Wall', 'Stamps once; a wall of noise rolls along the floor and keeps going', { cd: 6.6, dmg: 46, range: [60, 460], color: '#5eead4', status: 'daze', sdur: 1 }, 'earthshaker', [wv(0.12, 0.6, 'howl', { speed: 640 }), gu(0.4, 0.4, { radius: 260, vfx: 'ring' })])),
      reg(move('x_zahra_echo_step', 'Echo Step', 'Steps behind the target and leaves the noise of her footsteps in front of it', { cd: 6.4, dmg: 40, range: [60, 360], color: '#ccfbf1', status: 'sonic_ring', sdur: 1.2 }, 'shadow_step', [bl(0.1, 0.4, 'behind', { slashKind: 'backhand' }), ro(0.4, 0.6, 'sonic_ring', 200, { vfx: 'ring', sfx: 'roar' })])),
    ],
    ultimate: reg(move('x_ult_zahra_breaking_barrier', 'Breaking the Barrier', 'Runs a full lap of the arena faster than sound, hitting every foe, then the boom arrives all at once', { cd: 4, dmg: 136, range: [0, 760], color: '#5eead4', status: 'sonic_ring', sdur: 2, unblockable: true, timing: ULT_T }, 'thunderclap_dash', [da(0.04, 900), ru(0.2, 0.1), ru(0.28, 0.1), ru(0.36, 0.1), ro(0.5, 0.25, 'stun', 420, { shake: 0.7, vfx: 'ring' }), cb(0.65, 0.4, 'sonic_max', 0.75, { beamWidth: 34, shake: 0.5 })], { ultimate: true, dash: { vx: 900, particle: 'spark', afterimageRate: 0.02, hitRadius: 60, damageShare: 0.15 } })),
    finisher: { name: 'Sonic Boom', style: 'scatter', color: '#5eead4', description: 'The sound catches up, and there is nothing left to hear it' },
  }),
  // ---------------------------------------------------------------- Vael Oruun (boss)
  vael_oruun: asc({
    id: 'vael_oruun',
    name: 'Vael Oruun',
    shortName: 'Vael',
    title: 'The Worldbreaker',
    role: 'Planet-Cracking Final Boss',
    about: 'A wandering titan who has cracked the crust of three dead worlds looking for a fourth that can take a punch. Vael wears a crown of orbiting stone, and his final form makes the arena itself start to drift apart.',
    category: 'heavy',
    personality: 'proud',
    policy: 'juggernaut',
    hp: 1420,
    speed: 262,
    basic: [32, 110, 1.4],
    mass: 1.5,
    scale: 1.2,
    look: { weaponType: 'greatsword', headStyle: 'sovereign_crown', primaryColor: '#18181b', secondaryColor: '#a16207', glowColor: '#facc15', auraColor: '#fef08a', skinTone: '#6b4a3a', surfaceTexture: 'obsidian_plate', trimTexture: 'gold_filigree', accessories: ['high_collar_cape', 'orbiting_orbs', 'pauldrons'], trimPattern: 'runes' },
    chains: [
      [step('Crustbreaker Cut', 'slash', 1.0, 280, -140, 0.25), step('Tectonic Backhand', 'backhand', 1.15, 340, -180, 0.4), step('Mantle Spin', 'spin', 1.3, 360, -240, 0.6), step('Core Overhead', 'overhead', 1.6, 520, -260, 1.1, { status: 'armor_break', statusDuration: 1.2 })],
      [step('Orbit Shot', 'shot', 1.0, 220, -110, 0.2, { projCount: 3, projSpread: 0.22 }), step('Gravity Burst', 'burst', 1.3, 400, -260, 0.7, { aoeRadius: 120 }), step('Worldsplitter Rise', 'uppercut', 1.55, 260, -600, 0.9)],
      [step('Moonfall Kick', 'dropkick', 1.2, 460, -240, 0.8), step('Fault Sweep', 'sweep', 1.25, 180, -360, 0.6, { status: 'knockdown', statusDuration: 1 }), step('Sovereign Counter', 'counter', 1.5, 460, -280, 0.9)],
    ],
    specials: [
      native('orbital_strike', 'Falling Moonlet', 'Locks onto the target and drops a burning moonlet from orbit', { cd: 8.6, dmg: 78, range: [120, 720], color: '#facc15', kb: [300, -500, 0.8] }),
      reg(move('x_vael_worldsplitter_ray', 'Worldsplitter Ray', 'A gold-and-black beam wide enough to split a continent; it wins most clashes', { cd: 8.2, dmg: 72, range: [120, 760], color: '#facc15', status: 'armor_break', sdur: 1.6 }, 'orbital_strike', [bf(0.02, { unstoppable: 1.0, vfx: 'starburst' }), cb(0.12, 1.0, 'world', 1.0, { beamWidth: 40, shake: 0.35 })])),
      reg(move('x_vael_planet_rush', 'Planet Rush', 'Four crushing teleport blows, each landing like a falling world', { cd: 7.2, dmg: 64, range: [60, 420], color: '#fde68a', status: 'knockdown', sdur: 0.8 }, 'colossus_throw', [ru(0.08, 0.22, { slashKind: 'overhead', shake: 0.35 }), ru(0.28, 0.22, { slashKind: 'overhead', shake: 0.35 }), ru(0.48, 0.22, { slashKind: 'overhead', shake: 0.35 }), sm(0.72, 0.34, 170, { atTarget: true, shake: 0.6, vfx: 'shards', sfx: 'explosion' })])),
      reg(move('x_vael_gravity_crown', 'Gravity Crown', 'His orbiting stones fling outward, drag every foe in, and slam them into the floor', { cd: 8.4, dmg: 58, range: [0, 420], color: '#a16207', status: 'cripple', sdur: 1.4 }, 'earthshaker', [pl(0.08, 0.25, 420, { allEnemies: true, pullStrength: 700, vfx: 'runes' }), ob(0.2, 0.25, 'crown_shard', 4, { radius: 80, window: 1.6 }), sm(0.6, 0.5, 190, { shake: 0.55, sfx: 'explosion' })])),
      reg(move('x_vael_core_collapse', 'Core Collapse', 'Lets his aura cave in on itself: a burst that throws everyone back and leaves a fissure field', { cd: 9.0, dmg: 60, range: [0, 260], color: '#facc15', status: 'knockdown', sdur: 1.2 }, 'solar_nova', [ab(0.1, 0.55, 240, { shake: 0.7, hitstop: 0.08 }), rn(0.4, 0.45, 'fissure', 3, { atTarget: false, offsetX: -110, spacing: 110, stagger: 0.1 })])),
      reg(move('x_vael_starfall_fists', 'Starfall Fists', 'Punches the sky; a hail of burning stone comes down on every foe', { cd: 8.0, dmg: 62, range: [100, 720], color: '#fbbf24', status: 'burn', sdur: 1.4 }, 'meteor_call', [pj(0.2, 1.0, 'boulder', 3, { fromSky: true, allEnemies: true, spacing: 60, shake: 0.4 })])),
    ],
    ultimate: reg(move('x_ult_vael_end_of_worlds', 'End of Worlds', 'Rises into the sky and pulls a dead planet down behind him; the Worldsplitter Ray rides the impact', { cd: 4, dmg: 180, range: [0, 900], color: '#facc15', status: 'armor_break', sdur: 2, unblockable: true, timing: ULT_T }, 'orbital_strike', [ab(0.02, 0.1, 260, { shake: 0.8 }), hz(0.15, 0.35, 'omega_meteor', { radius: 180, hazardDelay: 0.45, hazardDuration: 0.6, shake: 0.6 }), ru(0.4, 0.1), cb(0.6, 0.45, 'world_max', 0.85, { beamWidth: 48, shake: 0.7 })], { ultimate: true })),
    finisher: { name: 'Worldbreak', style: 'crush', color: '#facc15', description: 'Cracked open like the crust of a dead world' },
  }),
};

/** Power-up forms. Each form trades super meter for a stronger aura state (no heal; HP ratio kept). */
export const ASCENDED_FORMS: Record<AscId, [AscendedForm, AscendedForm, AscendedForm]> = {
  ren_aldarae: [
    { name: 'Ren, Dawnstar Awakened', title: 'First Light', perk: 'Gold aura: hits burn', aura: '#fde047', hair: '#fde047', onHit: 'burn', upgradeName: 'Dawnbreak Lance: Morning Glare' },
    { name: 'Ren, Zenith Mantle', title: 'High Sun', perk: 'Blazing tempo: haste', aura: '#facc15', hair: '#fef08a', passive: 'haste', upgradeName: 'Solar Relay: Corona Relay' },
    { name: 'Ren, Sunheart Apex', title: 'The Sun That Walks', perk: 'Unbreakable aura + lifesteal', aura: '#fffbeb', hair: '#ffffff', passive: 'unstoppable', lifesteal: 0.06, upgradeName: 'Sunspot Barrage: Solar Wind' },
  ],
  kestrel_morrow: [
    { name: 'Kestrel, Thunderhead', title: 'Charged', perk: 'Static aura: hits shock', aura: '#93c5fd', hair: '#bfdbfe', onHit: 'shock', upgradeName: 'Bolt Relay: Forked Relay' },
    { name: 'Kestrel, Tempest Crown', title: 'Eye of the Storm', perk: 'Lightning step: haste', aura: '#60a5fa', hair: '#dbeafe', passive: 'haste', upgradeName: 'Skybreaker Rail: Twin Rail' },
    { name: 'Kestrel, Skybreaker', title: 'The Storm Itself', perk: 'Overcharge: unstoppable + shock', aura: '#eff6ff', hair: '#ffffff', passive: 'unstoppable', onHit: 'shock', upgradeName: 'Arc Overload: Supercell' },
  ],
  ashra_veil: [
    { name: 'Ashra, Ember Crowned', title: 'Lantern Lit', perk: 'Smoldering aura: hits burn', aura: '#fb923c', hair: '#fdba74', onHit: 'burn', upgradeName: 'Ember Court Volley: Court of Flames' },
    { name: 'Ashra, Blaze Regent', title: 'Festival Fire', perk: 'Heat haze: haste', aura: '#f97316', hair: '#fed7aa', passive: 'haste', upgradeName: 'Cinder Vanish: Ash Mirage' },
    { name: 'Ashra, Phoenix Empress', title: 'Reborn in Flame', perk: 'Phoenix aura: hellfire + lifesteal', aura: '#fff7ed', hair: '#fff7ed', onHit: 'hellfire', lifesteal: 0.06, upgradeName: 'Pyre Lance: Phoenix Lance' },
  ],
  doran_kesh: [
    { name: 'Doran, Bedrock Awakened', title: 'Stone Skin', perk: 'Granite aura: hits cripple', aura: '#fcd34d', onHit: 'cripple', upgradeName: 'Continental Slam: Tectonic Slam' },
    { name: 'Doran, Obsidian Colossus', title: 'Glass of the Deep', perk: 'Immovable: unstoppable', aura: '#f59e0b', passive: 'unstoppable', upgradeName: 'Mountain Toss: Range Toss' },
    { name: 'Doran, Living Mountain', title: 'The Range Stands Up', perk: 'Molten core: armor break + regen', aura: '#fef3c7', passive: 'regen', onHit: 'armor_break', upgradeName: 'Monolith Beam: Magma Vein' },
  ],
  nyx_calloran: [
    { name: 'Nyx, Penumbral', title: 'Half-Shadow', perk: 'Void aura: hits bleed', aura: '#c084fc', hair: '#e9d5ff', onHit: 'bleed', upgradeName: 'Moonless Step: Dark-Side Step' },
    { name: 'Nyx, Umbral', title: 'Full Shadow', perk: 'Shadow speed: haste', aura: '#a855f7', hair: '#f3e8ff', passive: 'haste', upgradeName: 'Umbral Relay: Night Relay' },
    { name: 'Nyx, Eclipse Absolute', title: 'The Sun Goes Out', perk: 'Totality: silence + lifesteal', aura: '#faf5ff', hair: '#ffffff', onHit: 'silence', lifesteal: 0.06, upgradeName: 'Eclipse Ray: Corona Ray' },
  ],
  talin_frost: [
    { name: 'Talin, Rime Halo', title: 'First Frost', perk: 'Cold aura: hits frostbite', aura: '#bae6fd', hair: '#e0f2fe', onHit: 'frostbite', upgradeName: 'Halo of Winter: Halo of Ages' },
    { name: 'Talin, Glacier Saint', title: 'The Long Winter', perk: 'Still mind: regen', aura: '#7dd3fc', hair: '#f0f9ff', passive: 'regen', upgradeName: "Saint's Icicle: Saint's Spear" },
    { name: 'Talin, Absolute Zero', title: 'Nothing Moves', perk: 'Zero point: freeze + unstoppable', aura: '#ffffff', hair: '#ffffff', passive: 'unstoppable', onHit: 'freeze', upgradeName: 'Absolute Ray: Zero Ray' },
  ],
  mireya_quell: [
    { name: 'Mireya, Greenheart', title: 'Sprouting', perk: 'Sap aura: hits poison', aura: '#86efac', hair: '#bbf7d0', onHit: 'poison', upgradeName: 'Rootbind: Deep Roots' },
    { name: 'Mireya, Wildbloom', title: 'Full Canopy', perk: 'Photosynthesis: regen', aura: '#4ade80', hair: '#dcfce7', passive: 'regen', upgradeName: 'Spirit Pack: Elder Pack' },
    { name: 'Mireya, World-Tree Avatar', title: 'Every Forest at Once', perk: 'Old growth: root + lifesteal', aura: '#f0fdf4', hair: '#f0fdf4', onHit: 'root', lifesteal: 0.07, upgradeName: 'Verdant Ray: Canopy Ray' },
  ],
  caspian_rook: [
    { name: 'Caspian, Wound Up', title: 'Tick', perk: 'Clockwork aura: hits daze', aura: '#fde68a', onHit: 'daze', upgradeName: 'Minute Lance: Hour Lance' },
    { name: 'Caspian, Overclocked', title: 'Tock', perk: 'Borrowed seconds: haste', aura: '#fbbf24', passive: 'haste', upgradeName: 'Afterimage Barrage: Rush Hour' },
    { name: 'Caspian, Keeper of Hours', title: 'Midnight', perk: 'Stopped time: tele-hold + lifesteal', aura: '#fffbeb', onHit: 'tele_hold', lifesteal: 0.05, upgradeName: 'Second-Hand Rush: Last Tick' },
  ],
  zahra_kade: [
    { name: 'Zahra, Subsonic', title: 'Quiet', perk: 'Pressure aura: hits sonic ring', aura: '#99f6e4', hair: '#ccfbf1', onHit: 'sonic_ring', upgradeName: 'Sonic Crescent: Twin Crescent' },
    { name: 'Zahra, Supersonic', title: 'Quieter', perk: 'Slipstream: haste', aura: '#5eead4', hair: '#f0fdfa', passive: 'haste', upgradeName: 'Boom Uppercut: Double Boom' },
    { name: 'Zahra, Hypersonic', title: 'Silent', perk: 'Shockfront: stun + unstoppable', aura: '#f0fdfa', hair: '#ffffff', passive: 'unstoppable', onHit: 'stun', upgradeName: 'Mach Rush: Hypersonic Rush' },
  ],
  vael_oruun: [
    { name: 'Vael, Crust Cracked', title: 'The First World', perk: 'Seismic aura: hits knockdown', aura: '#fef08a', onHit: 'knockdown', upgradeName: 'Falling Moonlet: Twin Moonlets' },
    { name: 'Vael, Mantle Bared', title: 'The Second World', perk: 'Molten mantle: unstoppable', aura: '#facc15', passive: 'unstoppable', upgradeName: 'Worldsplitter Ray: Continental Ray' },
    { name: 'Vael, Core Unbound', title: 'The Third World', perk: 'Dead-star core: armor break + lifesteal', aura: '#ffffff', onHit: 'armor_break', lifesteal: 0.07, upgradeName: 'Planet Rush: Planetfall' },
  ],
};

export const ASCENDED_LIST: ArchetypeDef[] = Object.values(ASCENDED_ARCHETYPES);

