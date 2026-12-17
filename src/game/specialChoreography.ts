import { HazardZone, Particle, Projectile, SlashEffect, SpecialAttackDef, SpecialVisualStyle, StatusEffectType } from './types';
import { ANIME_ORIGINALS_CHOREOGRAPHY } from './specialChoreographyAnimeOriginals';
import { ASCENDED_MOVES } from './archetypesAscended';
import { CREATURE_MOVES } from './archetypesCreatures';
import { EXTRA_MOVES } from './rosterExtras';

/**
 * Beat choreography for specials and ultimates.
 *
 * A special whose style has an entry here is executed by the engine's beat runner: each beat fires once
 * when the special's active phase reaches `at` (0..1). Beats are small, composable behaviours
 * (projectiles, beams, teleports, grabs, counters, summons, zones...), so every choreographed special
 * plays out as its own sequence instead of a shared generic attack.
 *
 * Styles NOT listed here have bespoke handlers inside the engine (see NATIVE_SPECIAL_STYLES).
 */

export type BeatKind =
  | 'slash' // melee arc in front of the caster
  | 'slam' // ground impact around the caster (or the target with atTarget)
  | 'proj' // projectile(s)
  | 'beam' // instant line beam toward the target
  | 'hazard' // delayed ground zone at the target
  | 'rain' // several hazards scattered around the target(s)
  | 'pull' // drag enemies toward the caster
  | 'lift' // launch enemies upward
  | 'blink' // teleport (behind / above / away / front / origin)
  | 'dash' // burst of velocity, damage handled by continuousDash
  | 'leap' // jump arc toward the target
  | 'buff' // heal / shield / haste / armour on self (and allies)
  | 'roar' // radial status burst
  | 'clone' // void echo that sprints at the target
  | 'grab' // seize nearest foe and throw them
  | 'counter' // parry stance; a hit during the window triggers a riposte
  | 'summon' // homing minions
  | 'rewind' // return to an earlier position and restore recent HP
  | 'mimic' // copy the target's most recent special as a weaker version
  | 'infest' // plant a parasite: damage over time on the target that heals the caster
  | 'mirror_curse' // curse enemies in radius: damage they deal is reflected back onto them
  | 'tether' // link the nearest foe: drags and drains it for `window` seconds
  | 'orbit' // projectiles circle the caster and strike on contact
  | 'wave' // travelling ground shockwave that grows outward and hits each foe once
  | 'chain' // a strike that hops between up to `count` foes
  | 'detonate' // burst every marked foe for bonus damage
  | 'channel' // sustained effect during the active phase (breath, whirl, sweeping beam, gaze...)
  | 'reflect' // send projectiles back at their owners for `window` seconds
  | 'gust' // horizontal wind push in front of the caster
  | 'rush' // teleport-rush hop: blink to alternating sides of the target with a streak, strike on arrival
  | 'clash_beam' // sustained energy beam that locks into a beam clash with an opposing clash beam
  | 'aura_burst'; // power-up aura flare: radial shockwave, debris lift and a heavy screen shake

export type BeatVfx =
  | 'ring'
  | 'pillar'
  | 'starburst'
  | 'petals'
  | 'shards'
  | 'embers'
  | 'smoke'
  | 'sparks'
  | 'runes'
  | 'lightning'
  // Eldritch & Horror
  | 'glyphs'
  | 'ink'
  | 'moths'
  | 'chains'
  | 'confetti'
  | 'splash'
  | 'madness';

export interface SpecialBeatSpec {
  at: number;
  kind: BeatKind;
  damageShare: number;
  knockbackMult?: number;
  radius?: number;
  offsetX?: number;
  offsetY?: number;
  atTarget?: boolean;
  allEnemies?: boolean;
  vx?: number;
  vy?: number;
  projKind?: Projectile['kind'];
  projCount?: number;
  projSpread?: number;
  projSpeed?: number;
  projRadius?: number;
  radial?: boolean;
  homing?: boolean;
  piercing?: boolean;
  returning?: boolean;
  gravity?: number;
  hazardKind?: HazardZone['kind'];
  hazardDelay?: number;
  hazardDuration?: number;
  count?: number;
  spacing?: number;
  beamWidth?: number;
  beamDuration?: number;
  blinkMode?: 'behind' | 'above' | 'away' | 'front' | 'origin';
  heal?: number;
  shield?: number;
  haste?: number;
  unstoppable?: number;
  invuln?: number;
  stealth?: number;
  allies?: boolean;
  cleanse?: boolean;
  pullStrength?: number;
  window?: number;
  status?: StatusEffectType;
  statusDuration?: number;
  shake?: number;
  hitstop?: number;
  sfx?: 'slash' | 'zap' | 'explosion' | 'hit' | 'roar' | 'magic' | 'ice' | 'heal' | 'warp';
  slashKind?: SlashEffect['kind'];
  vfx?: BeatVfx;
  /** Channel behaviour for kind 'channel'. */
  channel?: ChannelKind;
  /** Rain/hazard: extra delay added per point so eruptions roll outward. */
  stagger?: number;
  /** Projectiles drop from the top of the arena onto the target(s). */
  fromSky?: boolean;
  /** Fraction of damage dealt that heals the caster. */
  lifesteal?: number;
  /** Visual style for beams and shockwaves. */
  style?: string;
  /** Wave: travel speed in px/s. */
  speed?: number;
}

export type ChannelKind =
  | 'whirl'
  | 'aerial_spin'
  | 'flurry'
  | 'flame_sweep'
  | 'frost_mist'
  | 'hellfire_breath'
  | 'tri_stream'
  | 'sweep_beam'
  | 'gaze'
  | 'twin_breath';

export interface SpecialChoreoEntry {
  signature: string;
  /** Bespoke style whose body pose the physics rig should borrow while this plays. */
  poseAs: SpecialVisualStyle;
  continuousDash?: {
    vx?: number;
    vy?: number;
    particle?: Particle['kind'];
    afterimageRate?: number;
    hitRadius?: number;
    damageShare?: number;
    /** Foes struck are pinned to the caster's front and carried along. */
    carry?: boolean;
    /** Foes struck are launched upward instead of pushed. */
    launch?: boolean;
    /** Foes struck are marked for a later 'detonate' beat. */
    mark?: boolean;
  };
  /** Ultimates darken the arena and freeze time briefly when they start. */
  cinematic?: boolean;
  beats: SpecialBeatSpec[];
}

/** Styles with hand-written engine handlers (start + optional per-tick behaviour). */
export const NATIVE_SPECIAL_STYLES: ReadonlySet<SpecialVisualStyle> = new Set<SpecialVisualStyle>([
  'arc_mine', 'backflip_scatter', 'bastion_heal', 'bat_swarm', 'blink_ember', 'bone_eruption', 'chain_hook',
  'colossus_throw', 'crescent_wave', 'dread_harvest', 'earthshaker', 'fireball_volley', 'frost_nova',
  'guillotine_chop', 'hydra_barrage', 'ice_lance', 'kraken_crush', 'lance_throw', 'lightning_palm', 'magma_eruption',
  'meteor_call', 'nm_abyssal_maw', 'nm_blood_rain', 'nm_bone_prison', 'nm_flesh_hook', 'nm_maddening_gaze',
  'nm_screaming_choir', 'nm_soul_harvest', 'nm_tendril_impale', 'nm_void_possess', 'orbital_strike', 'railbeam',
  'rally_cry', 'scythe_reap', 'shadow_step', 'shock_uppercut', 'solar_nova', 'soul_wisps', 'static_halo', 'storm_call',
  'tempest_beam', 'thunderclap_dash', 'totem_shock', 'vampire_bite', 'vine_snare', 'void_vortex',
]);

/**
 * Body poses the physics rig knows how to strike. Choreographed specials borrow one of these through
 * `poseAs`; it includes the former native styles that are now choreographed (their poses still exist).
 */
export const POSE_LIBRARY: ReadonlySet<SpecialVisualStyle> = new Set<SpecialVisualStyle>([
  ...NATIVE_SPECIAL_STYLES,
  'dash_slash', 'launcher_slam', 'shield_charge', 'sun_slam', 'whirlwind', 'blood_frenzy', 'crusader_ram', 'pounce_maul',
  'bull_stampede', 'wolf_frenzy', 'spear_wall', 'hydra_thrash', 'tornado_kick', 'flame_jet', 'dragon_fire', 'ice_breath',
  'hydra_cone', 'eyebeam', 'stone_gaze', 'gargoyle_drop', 'lich_dive', 'demon_dive', 'wing_gust', 'fear_howl',
]);

type Beat = SpecialBeatSpec;
const ult = (signature: string, poseAs: SpecialVisualStyle, beats: Beat[], continuousDash?: SpecialChoreoEntry['continuousDash']): SpecialChoreoEntry => ({
  signature,
  poseAs,
  cinematic: true,
  beats,
  continuousDash,
});

export const SPECIAL_CHOREOGRAPHY: Partial<Record<SpecialVisualStyle, SpecialChoreoEntry>> = {
  // ============================ BLADE & STEEL ============================
  iai_counter: {
    signature: 'calen_vey_iai_counter',
    poseAs: 'dash_slash',
    beats: [{ at: 0, kind: 'counter', damageShare: 1, window: 1.0, slashKind: 'counter', status: 'bleed', statusDuration: 3.2, sfx: 'slash', vfx: 'ring' }],
  },
  axe_boomerang: {
    signature: 'marsh_butcher_axe_boomerang',
    poseAs: 'lance_throw',
    beats: [{ at: 0.2, kind: 'proj', damageShare: 1, projKind: 'axe_spin', projSpeed: 620, projRadius: 15, returning: true, piercing: true, sfx: 'slash' }],
  },
  war_leap: {
    signature: 'starfall_titan_war_leap',
    poseAs: 'sun_slam',
    beats: [
      { at: 0, kind: 'leap', damageShare: 0, vy: -560, vx: 320 },
      { at: 0.78, kind: 'slam', damageShare: 1, radius: 140, shake: 0.55, hitstop: 0.06, sfx: 'explosion', vfx: 'shards', status: 'knockdown', statusDuration: 1.8 },
    ],
  },
  holy_smite: {
    signature: 'tala_voss_holy_smite',
    poseAs: 'storm_call',
    beats: [
      { at: 0.05, kind: 'buff', damageShare: 0, vfx: 'runes', sfx: 'magic' },
      { at: 0.3, kind: 'proj', damageShare: 1, fromSky: true, projKind: 'judgement_blade', projCount: 1, projSpeed: 1100, projRadius: 18, status: 'blind', statusDuration: 1.6, vfx: 'pillar' },
    ],
  },
  vow_of_steel: {
    signature: 'oryx_ten_vow_of_steel',
    poseAs: 'bastion_heal',
    beats: [
      { at: 0.1, kind: 'buff', damageShare: 0, shield: 4.0, unstoppable: 4.0, sfx: 'hit', vfx: 'ring' },
      { at: 0.25, kind: 'wave', damageShare: 0.5, style: 'holy', radius: 240, speed: 420, status: 'daze', statusDuration: 1.2 },
      { at: 0.6, kind: 'wave', damageShare: 0.5, style: 'holy', radius: 300, speed: 520 },
    ],
  },
  iron_sweep: {
    signature: 'basalt_juggernaut_iron_sweep',
    poseAs: 'scythe_reap',
    beats: [
      { at: 0.15, kind: 'slash', damageShare: 0.45, radius: 150, slashKind: 'sweep', status: 'knockdown', statusDuration: 1.4, sfx: 'slash' },
      { at: 0.55, kind: 'slash', damageShare: 0.55, radius: 170, slashKind: 'sweep', knockbackMult: 1.3, shake: 0.3, sfx: 'slash', vfx: 'sparks' },
    ],
  },
  dread_pull: {
    signature: 'hook_abbot_dread_pull',
    poseAs: 'chain_hook',
    beats: [{ at: 0.15, kind: 'proj', damageShare: 1, projKind: 'noose', projSpeed: 820, projRadius: 12, sfx: 'slash' }],
  },
  warden_quake: {
    signature: 'basalt_juggernaut_warden_quake',
    poseAs: 'earthshaker',
    beats: [
      { at: 0.1, kind: 'slam', damageShare: 0.3, radius: 110, shake: 0.4, sfx: 'explosion', vfx: 'shards' },
      { at: 0.18, kind: 'rain', damageShare: 0.7, hazardKind: 'fissure', count: 4, spacing: 75, offsetX: 80, radius: 48, hazardDelay: 0.1, hazardDuration: 0.3, stagger: 0.1, status: 'knockdown', statusDuration: 1.2 },
    ],
  },
  halberd_sweep: {
    signature: 'ironroot_titan_halberd_sweep',
    poseAs: 'whirlwind',
    beats: [
      { at: 0.1, kind: 'slash', damageShare: 0.5, radius: 160, slashKind: 'spin', offsetX: 0, sfx: 'slash' },
      { at: 0.5, kind: 'slash', damageShare: 0.5, radius: 170, slashKind: 'spin', offsetX: 0, knockbackMult: 1.4, shake: 0.25, sfx: 'slash' },
    ],
  },
  sky_vault: {
    signature: 'brakka_orr_sky_vault',
    poseAs: 'launcher_slam',
    beats: [
      { at: 0, kind: 'leap', damageShare: 0, vy: -620, vx: 420 },
      { at: 0.35, kind: 'lift', damageShare: 0.35, radius: 120, vy: -520, vfx: 'sparks' },
      { at: 0.75, kind: 'slam', damageShare: 0.65, radius: 120, shake: 0.45, sfx: 'explosion', vfx: 'starburst' },
    ],
  },

  // ============================ ARCANE ============================
  blizzard_ring: {
    signature: 'ninefold_hydra_blizzard_ring',
    poseAs: 'frost_nova',
    beats: [{ at: 0.2, kind: 'hazard', damageShare: 1, atTarget: true, hazardKind: 'frost_zone', radius: 130, hazardDelay: 0.2, hazardDuration: 3.0, sfx: 'ice', vfx: 'shards' }],
  },
  natures_bloom: {
    signature: 'mossback_golem_natures_bloom',
    poseAs: 'bastion_heal',
    beats: [
      { at: 0.1, kind: 'buff', damageShare: 0, heal: 0.1, allies: true, radius: 220, sfx: 'heal', vfx: 'petals' },
      { at: 0.6, kind: 'buff', damageShare: 0, heal: 0.08, allies: true, radius: 220, vfx: 'petals' },
    ],
  },
  seed_barrage: {
    signature: 'valak_seed_barrage',
    poseAs: 'fireball_volley',
    beats: [{ at: 0.2, kind: 'proj', damageShare: 1, projKind: 'seed_pod', projCount: 5, projSpread: 0.16, projSpeed: 470, projRadius: 9, gravity: 520, sfx: 'magic' }],
  },
  thorn_wall: {
    signature: 'mossback_golem_thorn_wall',
    poseAs: 'vine_snare',
    beats: [{ at: 0.2, kind: 'hazard', damageShare: 1, offsetX: 140, hazardKind: 'thorn_hedge', radius: 70, hazardDelay: 0.15, hazardDuration: 3.4, sfx: 'magic', vfx: 'petals' }],
  },
  shock_mine: {
    signature: 'pip_sprocket_shock_mine',
    poseAs: 'arc_mine',
    beats: [{ at: 0.2, kind: 'hazard', damageShare: 1, atTarget: true, hazardKind: 'arc_mine', radius: 80, hazardDelay: 0.7, hazardDuration: 0.3, sfx: 'zap' }],
  },
  coil_beam: {
    signature: 'serakai_coil_beam',
    poseAs: 'railbeam',
    beats: [
      { at: 0.1, kind: 'beam', style: 'tesla', damageShare: 0.5, beamWidth: 22, beamDuration: 0.25, sfx: 'zap', vfx: 'lightning' },
      { at: 0.55, kind: 'beam', style: 'tesla', damageShare: 0.5, beamWidth: 26, beamDuration: 0.25, sfx: 'zap', vfx: 'lightning' },
    ],
  },
  wrench_overdrive: {
    signature: 'veyran_korr_wrench_overdrive',
    poseAs: 'bastion_heal',
    beats: [
      { at: 0.05, kind: 'buff', damageShare: 0, haste: 5, shield: 3, sfx: 'zap', vfx: 'sparks' },
      { at: 0.15, kind: 'orbit', damageShare: 1, projKind: 'orbit_gear', projCount: 3, radius: 58, projRadius: 10, projSpeed: 7, window: 4, status: 'shock', statusDuration: 0.8 },
    ],
  },
  ancestral_mend: {
    signature: 'oryx_ten_ancestral_mend',
    poseAs: 'bastion_heal',
    beats: [
      { at: 0.15, kind: 'buff', damageShare: 0, heal: 0.14, cleanse: true, haste: 2, allies: true, radius: 220, sfx: 'heal', vfx: 'runes' },
      { at: 0.3, kind: 'wave', damageShare: 1, style: 'spirit', radius: 300, speed: 380, status: 'daze', statusDuration: 1.4 },
    ],
  },
  mist_step: {
    signature: 'nyarlathotep_mist_step',
    poseAs: 'shadow_step',
    beats: [
      { at: 0, kind: 'buff', damageShare: 0, stealth: 0.4, invuln: 0.35, vfx: 'smoke', sfx: 'warp' },
      { at: 0.25, kind: 'blink', damageShare: 0, blinkMode: 'behind', vfx: 'smoke' },
      { at: 0.4, kind: 'slash', damageShare: 1, radius: 90, slashKind: 'claw', sfx: 'slash' },
    ],
  },

  // ============================ BEASTS ============================
  minotaur_quake: {
    signature: 'mazehorn_brute_minotaur_quake',
    poseAs: 'earthshaker',
    beats: [
      { at: 0.1, kind: 'slam', damageShare: 0.45, radius: 100, shake: 0.4, sfx: 'explosion' },
      { at: 0.2, kind: 'hazard', damageShare: 0.55, atTarget: true, hazardKind: 'labyrinth_wall', radius: 80, hazardDelay: 0.15, hazardDuration: 3.2, vfx: 'shards' },
    ],
  },
  bull_toss: {
    signature: 'mazehorn_brute_bull_toss',
    poseAs: 'colossus_throw',
    beats: [{ at: 0.2, kind: 'grab', damageShare: 1, radius: 120, vy: -760, vx: -200, shake: 0.4, sfx: 'hit' }],
  },
  meteor_toss: {
    signature: 'cinder_golem_meteor_toss',
    poseAs: 'lance_throw',
    beats: [
      { at: 0.2, kind: 'proj', damageShare: 0.6, projKind: 'boulder', projSpeed: 520, projRadius: 16, gravity: 560, sfx: 'explosion' },
      { at: 0.55, kind: 'hazard', damageShare: 0.4, atTarget: true, hazardKind: 'magma_pool', radius: 90, hazardDelay: 0.25, hazardDuration: 2.4 },
    ],
  },
  hydra_regen: {
    signature: 'fen_hydra_hydra_regen',
    poseAs: 'bastion_heal',
    beats: [
      { at: 0.05, kind: 'buff', damageShare: 0, heal: 0.1, unstoppable: 2, vfx: 'runes', sfx: 'heal' },
      { at: 0.25, kind: 'hazard', damageShare: 0.4, hazardKind: 'acid_pool', radius: 120, hazardDelay: 0.05, hazardDuration: 3, status: 'acid', statusDuration: 2 },
      { at: 0.7, kind: 'buff', damageShare: 0, heal: 0.06 },
    ],
  },
  beholder_wisps: {
    signature: 'lidless_watcher_beholder_wisps',
    poseAs: 'soul_wisps',
    beats: [{ at: 0.2, kind: 'summon', damageShare: 1, projKind: 'cursed_eye', count: 4, projSpeed: 300, projRadius: 10, sfx: 'magic' }],
  },
  lich_spikes: {
    signature: 'rimebone_wyrm_lich_spikes',
    poseAs: 'bone_eruption',
    beats: [{ at: 0.2, kind: 'rain', damageShare: 1, atTarget: true, hazardKind: 'ice_spire', count: 3, spacing: 70, radius: 60, hazardDelay: 0.3, hazardDuration: 0.4, vfx: 'shards' }],
  },
  kraken_hook: {
    signature: 'trench_kraken_kraken_hook',
    poseAs: 'chain_hook',
    beats: [{ at: 0.15, kind: 'proj', damageShare: 1, projKind: 'kraken_arm', projSpeed: 780, projRadius: 14, sfx: 'slash' }],
  },
  kraken_storm: {
    signature: 'trench_kraken_kraken_storm',
    poseAs: 'storm_call',
    beats: [
      { at: 0.15, kind: 'hazard', damageShare: 0.4, atTarget: true, hazardKind: 'storm_field', radius: 140, hazardDelay: 0.2, hazardDuration: 2.4 },
      { at: 0.4, kind: 'rain', damageShare: 0.6, atTarget: true, hazardKind: 'waterspout', count: 3, spacing: 80, radius: 50, hazardDelay: 0.35, hazardDuration: 0.3 },
    ],
  },
  demon_meteor: {
    signature: 'fiend_black_meteor',
    poseAs: 'meteor_call',
    beats: [{ at: 0.2, kind: 'hazard', damageShare: 1, atTarget: true, hazardKind: 'omega_meteor', radius: 120, hazardDelay: 0.7, hazardDuration: 0.35, shake: 0.2 }],
  },
  demon_roar: {
    signature: 'fiend_dread_sovereign',
    poseAs: 'fear_howl',
    beats: [
      { at: 0.05, kind: 'pull', damageShare: 0.3, radius: 360, pullStrength: 640, vfx: 'embers' },
      { at: 0.45, kind: 'roar', damageShare: 0.7, radius: 200, sfx: 'roar', vfx: 'embers', shake: 0.5, status: 'weakness', statusDuration: 3, knockbackMult: 1.3 },
    ],
  },

  gear_grinder: {
    signature: 'veyran_korr_gear_grinder',
    poseAs: 'lance_throw',
    beats: [{ at: 0.2, kind: 'proj', damageShare: 1, projKind: 'gear_saw', projSpeed: 460, projRadius: 18, piercing: true, sfx: 'slash' }],
  },
  devour_lunge: {
    signature: 'bile_maw_devour_lunge',
    poseAs: 'pounce_maul',
    beats: [
      { at: 0, kind: 'dash', damageShare: 0, vx: 520 },
      { at: 0.35, kind: 'grab', damageShare: 1, radius: 130, vx: 520, vy: -260, shake: 0.45, sfx: 'hit' },
    ],
  },
  bile_geyser: {
    signature: 'bile_maw_bile_geyser',
    poseAs: 'dragon_fire',
    beats: [
      { at: 0.15, kind: 'proj', damageShare: 0.5, projKind: 'bile_glob', projCount: 3, projSpread: 0.2, projSpeed: 440, projRadius: 11, gravity: 520 },
      { at: 0.45, kind: 'hazard', damageShare: 0.5, atTarget: true, hazardKind: 'bile_geyser', radius: 80, hazardDelay: 0.3, hazardDuration: 0.6 },
    ],
  },

  // ============================ NEW BLOOD ============================
  void_clone_tag: {
    signature: 'nyarlathotep_void_clone_tag',
    poseAs: 'shadow_step',
    beats: [{ at: 0.1, kind: 'clone', damageShare: 1, projSpeed: 760, projRadius: 20, sfx: 'warp', vfx: 'smoke' }],
  },
  umbral_drop: {
    signature: 'shiori_kagenui_umbral_drop',
    poseAs: 'sun_slam',
    beats: [
      { at: 0, kind: 'buff', damageShare: 0, invuln: 0.5, stealth: 0.3, vfx: 'smoke', sfx: 'warp' },
      { at: 0.15, kind: 'blink', damageShare: 0, blinkMode: 'above', vfx: 'ring' },
      { at: 0.2, kind: 'leap', damageShare: 0, vy: 760, vx: 0 },
      { at: 0.55, kind: 'slam', damageShare: 1, radius: 110, shake: 0.5, hitstop: 0.07, sfx: 'explosion', vfx: 'starburst' },
    ],
  },
  void_portal: {
    signature: 'azathoth_void_portal',
    poseAs: 'void_vortex',
    beats: [{ at: 0.2, kind: 'hazard', damageShare: 1, atTarget: true, hazardKind: 'void_portal', radius: 120, hazardDelay: 0.25, hazardDuration: 1.8, sfx: 'warp' }],
  },
  bola_snare: {
    signature: 'hook_abbot_bola_snare',
    poseAs: 'lance_throw',
    beats: [{ at: 0.2, kind: 'proj', damageShare: 1, projKind: 'bola', projSpeed: 620, projRadius: 12, gravity: 160, sfx: 'slash' }],
  },
  harpoon_vault: {
    signature: 'sunken_leviathan_harpoon_vault',
    poseAs: 'chain_hook',
    beats: [
      { at: 0.1, kind: 'beam', style: 'harpoon', damageShare: 0.3, beamWidth: 10, beamDuration: 0.2, sfx: 'slash' },
      { at: 0.3, kind: 'blink', damageShare: 0, blinkMode: 'front', vfx: 'sparks' },
      { at: 0.4, kind: 'slash', damageShare: 0.7, radius: 95, slashKind: 'dropkick', knockbackMult: 1.3, shake: 0.35, sfx: 'hit' },
    ],
  },
  trap_line: {
    signature: 'grinmaw_trap_line',
    poseAs: 'arc_mine',
    beats: [{ at: 0.2, kind: 'rain', damageShare: 1, hazardKind: 'caltrops', count: 3, spacing: 70, offsetX: 70, radius: 55, hazardDelay: 0.15, hazardDuration: 4.0 }],
  },
  frost_riposte: {
    signature: 'mirelle_frost_riposte',
    poseAs: 'dash_slash',
    beats: [{ at: 0, kind: 'counter', damageShare: 1, window: 1.0, slashKind: 'thrust', status: 'freeze', statusDuration: 1.6, sfx: 'ice', vfx: 'shards' }],
  },
  glacier_lunge: {
    signature: 'axi_9_glacier_lunge',
    poseAs: 'dash_slash',
    continuousDash: { vx: 780, particle: 'shard', afterimageRate: 30, hitRadius: 78, damageShare: 1 },
    beats: [
      { at: 0, kind: 'dash', damageShare: 0, vx: 780 },
      { at: 0.05, kind: 'hazard', damageShare: 0.0001, offsetX: 60, hazardKind: 'ice_trail', radius: 120, hazardDelay: 0.05, hazardDuration: 2.4 },
    ],
  },
  ice_mirror: {
    signature: 'mirelle_ice_mirror',
    poseAs: 'blink_ember',
    beats: [
      { at: 0, kind: 'hazard', damageShare: 1, hazardKind: 'counter_barrier', radius: 80, hazardDelay: 0.6, hazardDuration: 0.3, vfx: 'shards', sfx: 'ice' },
      { at: 0.1, kind: 'blink', damageShare: 0, blinkMode: 'away' },
    ],
  },
  fan_gale: {
    signature: 'aurel_vane_fan_gale',
    poseAs: 'crescent_wave',
    beats: [
      { at: 0.1, kind: 'proj', damageShare: 0.5, projKind: 'wind_crescent', projSpeed: 700, projRadius: 20, piercing: true, offsetY: -10, sfx: 'slash' },
      { at: 0.3, kind: 'proj', damageShare: 0.5, projKind: 'wind_crescent', projSpeed: 700, projRadius: 20, piercing: true, offsetY: 10 },
    ],
  },
  updraft_waltz: {
    signature: 'aurel_vane_updraft_waltz',
    poseAs: 'tornado_kick',
    beats: [
      { at: 0.05, kind: 'leap', damageShare: 0, vy: -420, vx: 0 },
      { at: 0.15, kind: 'lift', damageShare: 1, radius: 180, vy: -620, vfx: 'petals', sfx: 'magic' },
    ],
  },
  petal_cyclone: {
    signature: 'myx_4_petal_cyclone',
    poseAs: 'wing_gust',
    beats: [{ at: 0.2, kind: 'hazard', damageShare: 1, atTarget: true, hazardKind: 'petal_cyclone', radius: 95, hazardDelay: 0.15, hazardDuration: 2.6, vfx: 'petals' }],
  },
  time_stop_field: {
    signature: 'somnus_time_stop_field',
    poseAs: 'void_vortex',
    beats: [{ at: 0.2, kind: 'hazard', damageShare: 1, atTarget: true, hazardKind: 'stasis_dome', radius: 140, hazardDelay: 0.2, hazardDuration: 2.2, sfx: 'magic', vfx: 'runes' }],
  },
  rewind_step: {
    signature: 'rillo_venn_rewind_step',
    poseAs: 'blink_ember',
    beats: [{ at: 0.1, kind: 'rewind', damageShare: 0, heal: 0.6, vfx: 'runes', sfx: 'warp' }],
  },
  temporal_echo: {
    signature: 'somnus_temporal_echo',
    poseAs: 'fireball_volley',
    beats: [
      { at: 0.1, kind: 'proj', damageShare: 0.45, projKind: 'sand_orb', projSpeed: 560, projRadius: 12, status: 'mark', statusDuration: 3, sfx: 'magic' },
      { at: 0.92, kind: 'detonate', damageShare: 0.55, sfx: 'warp', vfx: 'runes' },
    ],
  },
  throne_gravity: {
    signature: 'azathoth_throne_gravity',
    poseAs: 'void_vortex',
    beats: [
      { at: 0.1, kind: 'hazard', damageShare: 0.6, atTarget: true, hazardKind: 'gravity_well', radius: 150, hazardDelay: 0.2, hazardDuration: 1.6 },
      { at: 0.75, kind: 'slam', damageShare: 0.4, atTarget: true, radius: 150, shake: 0.5, sfx: 'explosion', vfx: 'ring' },
    ],
  },
  summon_wraiths: {
    signature: 'cthulhu_summon_wraiths',
    poseAs: 'soul_wisps',
    beats: [{ at: 0.2, kind: 'summon', damageShare: 1, projKind: 'wraith', count: 3, projSpeed: 260, projRadius: 16, sfx: 'roar', vfx: 'runes' }],
  },

  ult_sky_spears: ult('solenne_arc_ult_sky_spears', 'sun_slam', [
    { at: 0, kind: 'leap', damageShare: 0, vy: -720, vx: 0 },
    { at: 0.2, kind: 'proj', damageShare: 0.6, fromSky: true, allEnemies: true, projKind: 'light_spear', projCount: 3, spacing: 44, projSpeed: 900, projRadius: 13, vfx: 'pillar', sfx: 'slash' },
    { at: 0.55, kind: 'leap', damageShare: 0, vy: 900, vx: 0 },
    { at: 0.8, kind: 'slam', damageShare: 0.4, radius: 190, shake: 0.7, hitstop: 0.09, vfx: 'starburst', sfx: 'explosion' },
  ]),
  ult_world_breaker: ult('basalt_juggernaut_ult_world_breaker', 'earthshaker', [
    { at: 0, kind: 'leap', damageShare: 0, vy: -680, vx: 120 },
    { at: 0.45, kind: 'slam', damageShare: 0.4, radius: 210, shake: 0.85, hitstop: 0.12, sfx: 'explosion', vfx: 'shards' },
    { at: 0.55, kind: 'proj', damageShare: 0.3, projKind: 'ground_wave', projSpeed: 560, projRadius: 28, piercing: true },
    { at: 0.7, kind: 'proj', damageShare: 0.3, projKind: 'ground_wave', projSpeed: -560, projRadius: 28, piercing: true },
  ]),
  ult_final_toll: ult('grave_wraith_ult_final_toll', 'scythe_reap', [
    { at: 0.1, kind: 'roar', damageShare: 0.3, radius: 300, vfx: 'ring', sfx: 'roar', status: 'mark', statusDuration: 3 },
    { at: 0.4, kind: 'pull', damageShare: 0.2, radius: 360, pullStrength: 620 },
    { at: 0.7, kind: 'slash', damageShare: 0.5, radius: 200, slashKind: 'spin', offsetX: 0, shake: 0.6, hitstop: 0.1, sfx: 'slash', vfx: 'starburst' },
  ]),
  ult_ragnarok: ult('starfall_titan_ult_ragnarok', 'blood_frenzy', [
    { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3, status: 'rage', statusDuration: 4, vfx: 'embers' },
    ...[0.05, 0.25, 0.45, 0.65].map((at): Beat => ({ at, kind: 'leap', damageShare: 0, vy: -480, vx: 380 })),
    ...[0.2, 0.4, 0.6, 0.8].map((at): Beat => ({ at, kind: 'slam', damageShare: 0.25, radius: 150, shake: 0.5, sfx: 'explosion', vfx: 'shards' })),
  ]),
  ult_citadel: ult('ironroot_titan_ult_citadel', 'earthshaker', [
    { at: 0.05, kind: 'buff', damageShare: 0, shield: 4, unstoppable: 3, vfx: 'ring' },
    { at: 0.15, kind: 'hazard', damageShare: 0.15, offsetX: 150, hazardKind: 'pike_wall', radius: 40, hazardDelay: 0.1, hazardDuration: 4 },
    { at: 0.2, kind: 'hazard', damageShare: 0.15, offsetX: -150, hazardKind: 'pike_wall', radius: 40, hazardDelay: 0.1, hazardDuration: 4 },
    { at: 0.45, kind: 'wave', damageShare: 0.3, style: 'quake', radius: 420, speed: 600 },
    { at: 0.7, kind: 'slam', damageShare: 0.4, radius: 240, shake: 0.7, hitstop: 0.1, sfx: 'explosion', vfx: 'shards' },
  ]),
  ult_inferno_sigil: ult('ninefold_hydra_ult_inferno_sigil', 'solar_nova', [
    { at: 0.05, kind: 'hazard', damageShare: 0.2, hazardKind: 'sigil_ring', radius: 260, hazardDelay: 0.6, hazardDuration: 0.4, vfx: 'runes' },
    { at: 0.4, kind: 'proj', damageShare: 0.5, fromSky: true, allEnemies: true, projKind: 'fireball', projCount: 3, spacing: 60, projSpeed: 700, projRadius: 16, status: 'hellfire', statusDuration: 2.4 },
    { at: 0.75, kind: 'roar', damageShare: 0.3, radius: 260, vfx: 'embers', shake: 0.6, sfx: 'explosion' },
  ]),
  ult_grove: ult('mossback_golem_ult_grove', 'vine_snare', [
    { at: 0.1, kind: 'rain', damageShare: 0.3, allEnemies: true, hazardKind: 'vine_trap', count: 1, radius: 80, hazardDelay: 0.15, hazardDuration: 1.6 },
    { at: 0.35, kind: 'rain', damageShare: 0.3, allEnemies: true, hazardKind: 'spore_cloud', count: 1, radius: 90, hazardDelay: 0.2, hazardDuration: 2.0 },
    { at: 0.7, kind: 'rain', damageShare: 0.4, allEnemies: true, hazardKind: 'root_eruption', count: 1, radius: 80, hazardDelay: 0.25, hazardDuration: 0.4, vfx: 'petals' },
    { at: 0.75, kind: 'buff', damageShare: 0, heal: 0.15, allies: true, radius: 400 },
  ]),
  ult_stampede: ult('thunderhoof_behemoth_ult_stampede', 'fear_howl', [
    { at: 0.1, kind: 'roar', damageShare: 0.1, radius: 220, sfx: 'roar', vfx: 'runes' },
    ...[0.2, 0.35, 0.5, 0.65].map((at): Beat => ({ at, kind: 'proj', damageShare: 0.2, projKind: 'spirit_bull', projSpeed: at % 0.3 < 0.1 ? 640 : -640, projRadius: 20, piercing: true, status: 'cripple', statusDuration: 1.2 })),
    { at: 0.8, kind: 'buff', damageShare: 0, heal: 0.1, allies: true, radius: 400 },
  ]),
  ult_crimson_eclipse: ult('hellmaw_fiend_ult_crimson_eclipse', 'bat_swarm', [
    { at: 0.05, kind: 'hazard', damageShare: 0.3, atTarget: true, hazardKind: 'eclipse_shroud', radius: 220, hazardDelay: 0.2, hazardDuration: 2.0 },
    { at: 0.4, kind: 'summon', damageShare: 0.3, projKind: 'bat', count: 7, projSpeed: 420, projRadius: 9 },
    { at: 0.75, kind: 'pull', damageShare: 0.4, radius: 500, pullStrength: 520, status: 'hemorrhage', statusDuration: 3, vfx: 'starburst' },
    { at: 0.8, kind: 'buff', damageShare: 0, heal: 0.2 },
  ]),
  ult_blood_moon: ult('moonhide_ravager_ult_blood_moon', 'pounce_maul', [
    { at: 0, kind: 'buff', damageShare: 0, haste: 3, unstoppable: 2, vfx: 'embers', sfx: 'roar' },
    ...[0.1, 0.3, 0.5, 0.7].map((at): Beat => ({ at, kind: 'blink', damageShare: 0.25, blinkMode: 'front', slashKind: 'claw', radius: 100, sfx: 'slash', vfx: 'sparks' })),
  ]),
  ult_cathedral: ult('spirestone_gargoyle_ult_cathedral', 'stone_gaze', [
    { at: 0.1, kind: 'roar', damageShare: 0.2, radius: 260, status: 'stun', statusDuration: 1.2, vfx: 'shards' },
    { at: 0.3, kind: 'proj', damageShare: 0.5, fromSky: true, allEnemies: true, projKind: 'rubble', projCount: 3, spacing: 50, projSpeed: 620, projRadius: 16, status: 'knockdown', statusDuration: 1.2 },
    { at: 0.55, kind: 'proj', damageShare: 0.3, fromSky: true, allEnemies: true, projKind: 'rubble', projCount: 2, spacing: 90, projSpeed: 700, projRadius: 20 },
    { at: 0.8, kind: 'hazard', damageShare: 0, atTarget: true, hazardKind: 'rubble_field', radius: 120, hazardDelay: 0.05, hazardDuration: 3 },
  ]),
  ult_labyrinth: ult('mazehorn_brute_ult_labyrinth', 'bull_stampede', [
    { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3, sfx: 'roar' },
    { at: 0.05, kind: 'dash', damageShare: 0, vx: 900 },
    { at: 0.38, kind: 'dash', damageShare: 0, vx: -900 },
    { at: 0.7, kind: 'dash', damageShare: 0, vx: 900 },
  ], { vx: 900, particle: 'smoke', afterimageRate: 30, hitRadius: 95, damageShare: 0.34 }),
  ult_caldera: ult('cinder_golem_ult_caldera', 'magma_eruption', [
    { at: 0.1, kind: 'slam', damageShare: 0.2, radius: 180, shake: 0.6, sfx: 'explosion', vfx: 'embers' },
    { at: 0.3, kind: 'rain', damageShare: 0.4, allEnemies: true, hazardKind: 'magma_pool', count: 1, radius: 100, hazardDelay: 0.1, hazardDuration: 2.4 },
    { at: 0.55, kind: 'proj', damageShare: 0.4, fromSky: true, allEnemies: true, projKind: 'lava_bomb', projCount: 3, spacing: 70, projSpeed: 560, projRadius: 14, status: 'burn', statusDuration: 2.6 },
  ]),
  ult_nine_fangs: ult('fen_hydra_ult_nine_fangs', 'hydra_barrage', [
    ...[0.1, 0.25, 0.4].map((at): Beat => ({ at, kind: 'proj', damageShare: 0.15, projKind: 'venom_glob', projCount: 3, projSpread: 0.22, projSpeed: 540, projRadius: 10 })),
    { at: 0.6, kind: 'rain', damageShare: 0.55, allEnemies: true, hazardKind: 'acid_pool', count: 1, radius: 100, hazardDelay: 0.1, hazardDuration: 2.4 },
  ]),
  ult_singularity_gaze: ult('lidless_watcher_ult_singularity_gaze', 'eyebeam', [
    { at: 0.05, kind: 'hazard', damageShare: 0.4, atTarget: true, hazardKind: 'abyss_eye', radius: 200, hazardDelay: 0.2, hazardDuration: 1.8 },
    { at: 0.45, kind: 'beam', style: 'disintegrate', damageShare: 0.3, beamWidth: 44, beamDuration: 0.4, shake: 0.6, sfx: 'zap' },
    { at: 0.7, kind: 'beam', style: 'disintegrate', damageShare: 0.3, beamWidth: 44, beamDuration: 0.4, shake: 0.6, sfx: 'zap' },
  ]),
  ult_frostwyrm: ult('rimebone_wyrm_ult_frostwyrm', 'ice_breath', [
    { at: 0, kind: 'leap', damageShare: 0, vy: -520, vx: 0 },
    { at: 0.12, kind: 'channel', damageShare: 0.4, channel: 'frost_mist', window: 0.9, sfx: 'ice' },
    { at: 0.6, kind: 'rain', damageShare: 0.6, allEnemies: true, hazardKind: 'ice_spire', count: 3, spacing: 55, radius: 55, hazardDelay: 0.2, hazardDuration: 0.4, stagger: 0.08, vfx: 'shards' },
  ]),
  ult_maelstrom: ult('trench_kraken_ult_maelstrom', 'kraken_crush', [
    { at: 0.05, kind: 'hazard', damageShare: 0.5, hazardKind: 'whirlpool', radius: 260, hazardDelay: 0.2, hazardDuration: 2.4 },
    { at: 0.5, kind: 'pull', damageShare: 0.2, radius: 400, pullStrength: 700 },
    { at: 0.75, kind: 'slam', damageShare: 0.3, radius: 160, shake: 0.7, hitstop: 0.1, sfx: 'explosion', vfx: 'starburst' },
  ]),
  ult_apocalypse: ult('fiend_ult_apocalypse', 'meteor_call', [
    { at: 0.05, kind: 'hazard', damageShare: 0.15, atTarget: true, hazardKind: 'hell_rift', radius: 260, hazardDelay: 0.1, hazardDuration: 2.4 },
    { at: 0.25, kind: 'rain', damageShare: 0.5, allEnemies: true, hazardKind: 'omega_meteor', count: 2, spacing: 90, radius: 90, hazardDelay: 0.5, hazardDuration: 0.35 },
    { at: 0.6, kind: 'hazard', damageShare: 0.35, atTarget: true, hazardKind: 'hellfire_pillar', radius: 130, hazardDelay: 0.25, hazardDuration: 0.6 },
  ]),
  ult_drowned_wedding: ult('sunken_leviathan_ult_drowned_wedding', 'nm_screaming_choir', [
    { at: 0.05, kind: 'hazard', damageShare: 0.4, hazardKind: 'bridal_pool', radius: 240, hazardDelay: 0.2, hazardDuration: 2.2 },
    { at: 0.3, kind: 'summon', damageShare: 0.3, projKind: 'veil_ghost', count: 4, projSpeed: 280, projRadius: 15 },
    { at: 0.65, kind: 'roar', damageShare: 0.3, radius: 320, sfx: 'roar', vfx: 'ring', status: 'fear', statusDuration: 2 },
  ]),
  ult_sinew_cocoon: ult('sinew_crawler_ult_sinew_cocoon', 'nm_flesh_hook', [
    { at: 0.1, kind: 'proj', damageShare: 0.3, projKind: 'flesh_hook', projCount: 5, projSpread: 0.25, projSpeed: 800, projRadius: 12 },
    { at: 0.45, kind: 'rain', damageShare: 0.4, allEnemies: true, hazardKind: 'web_snare', count: 1, radius: 80, hazardDelay: 0.1, hazardDuration: 1.8 },
    { at: 0.75, kind: 'rain', damageShare: 0.3, allEnemies: true, hazardKind: 'bone_cage_trap', count: 1, radius: 70, hazardDelay: 0.15, hazardDuration: 0.8 },
  ]),
  ult_endless_hunger: ult('bile_maw_ult_endless_hunger', 'nm_void_possess', [
    { at: 0.05, kind: 'pull', damageShare: 0.15, radius: 520, pullStrength: 560, vfx: 'ring' },
    { at: 0.3, kind: 'pull', damageShare: 0.15, radius: 520, pullStrength: 640 },
    { at: 0.55, kind: 'grab', damageShare: 0.4, radius: 160, vy: -420, vx: 380, shake: 0.5, sfx: 'hit' },
    { at: 0.7, kind: 'buff', damageShare: 0, heal: 0.15 },
    { at: 0.75, kind: 'roar', damageShare: 0.3, radius: 200, vfx: 'starburst', sfx: 'roar' },
  ]),
  ult_echoes: ult('hollow_stalker_ult_echoes', 'shadow_step', [
    { at: 0, kind: 'buff', damageShare: 0, invuln: 1.4, stealth: 1.2, vfx: 'smoke', sfx: 'warp' },
    ...[0.1, 0.22, 0.34, 0.46].map((at): Beat => ({ at, kind: 'clone', damageShare: 0.15, allEnemies: true, projSpeed: 820, projRadius: 20 })),
    { at: 0.62, kind: 'blink', damageShare: 0, blinkMode: 'above' },
    { at: 0.66, kind: 'leap', damageShare: 0, vy: 820, vx: 0 },
    { at: 0.86, kind: 'slam', damageShare: 0.4, radius: 170, shake: 0.75, hitstop: 0.12, sfx: 'explosion', vfx: 'starburst' },
  ]),
  ult_monsoon: ult('cthulhu_ult_monsoon', 'tornado_kick', [
    { at: 0, kind: 'leap', damageShare: 0, vy: -420, vx: 0 },
    { at: 0.1, kind: 'rain', damageShare: 0.4, allEnemies: true, hazardKind: 'petal_cyclone', count: 1, radius: 90, hazardDelay: 0.1, hazardDuration: 2.2 },
    ...[0.3, 0.45, 0.6].map((at): Beat => ({ at, kind: 'proj', damageShare: 0.15, projKind: 'wind_crescent', projCount: 2, projSpread: 0.3, projSpeed: 720, projRadius: 20, piercing: true })),
    { at: 0.8, kind: 'lift', damageShare: 0.15, radius: 300, vy: -640, vfx: 'petals' },
  ]),

  // ============================ ELDRITCH & HORROR ============================
  piper_chorus: {
    signature: 'azathoth_chorus_of_pipers',
    poseAs: 'soul_wisps',
    beats: [
      { at: 0.05, kind: 'buff', damageShare: 0, vfx: 'glyphs', sfx: 'magic' },
      { at: 0.2, kind: 'summon', damageShare: 0.55, projKind: 'piper_drone', count: 3, projSpeed: 210, projRadius: 13, status: 'daze', statusDuration: 2 },
      { at: 0.55, kind: 'summon', damageShare: 0.45, projKind: 'piper_drone', count: 2, projSpeed: 240, projRadius: 13, vfx: 'madness' },
    ],
  },
  reality_tear: {
    signature: 'azathoth_reality_tear',
    poseAs: 'void_vortex',
    beats: [
      { at: 0.1, kind: 'hazard', damageShare: 1, atTarget: true, hazardKind: 'reality_tear', radius: 120, hazardDelay: 0.35, hazardDuration: 2.4, vfx: 'glyphs', sfx: 'warp' },
    ],
  },
  chaos_nova: {
    signature: 'azathoth_chaos_nova',
    poseAs: 'solar_nova',
    beats: [
      { at: 0.1, kind: 'roar', damageShare: 0.5, radius: 230, shake: 0.5, sfx: 'explosion', vfx: 'ink' },
      { at: 0.35, kind: 'proj', damageShare: 0.5, projKind: 'purple_orb', projCount: 10, radial: true, projSpeed: 460, projRadius: 11, vfx: 'glyphs' },
    ],
  },
  blind_gravity: {
    signature: 'azathoth_reverse_gravity',
    poseAs: 'stone_gaze',
    beats: [
      { at: 0.1, kind: 'lift', damageShare: 0.35, radius: 300, vy: -760, vfx: 'ink' },
      { at: 0.55, kind: 'slam', damageShare: 0.65, atTarget: true, radius: 140, shake: 0.6, sfx: 'explosion', vfx: 'glyphs', status: 'cripple', statusDuration: 2.4 },
    ],
  },
  mask_swap: {
    signature: 'nyarlathotep_mask_swap',
    poseAs: 'blood_frenzy',
    beats: [
      { at: 0.05, kind: 'buff', damageShare: 0, haste: 3.5, shield: 3, status: 'rage', statusDuration: 3.5, vfx: 'ink', sfx: 'warp' },
      { at: 0.45, kind: 'slash', damageShare: 0.5, radius: 110, slashKind: 'claw', sfx: 'slash' },
      { at: 0.7, kind: 'slash', damageShare: 0.5, radius: 120, slashKind: 'overhead', knockbackMult: 1.2, sfx: 'slash', vfx: 'sparks' },
    ],
  },
  madness_whisper: {
    signature: 'nyarlathotep_whispers',
    poseAs: 'nm_maddening_gaze',
    beats: [
      { at: 0.1, kind: 'chain', damageShare: 0.6, style: 'whisper', count: 5, radius: 300, status: 'curse', statusDuration: 2.6, sfx: 'magic' },
      { at: 0.55, kind: 'roar', damageShare: 0.4, radius: 220, status: 'daze', statusDuration: 3, vfx: 'madness' },
    ],
  },
  shadow_tendril_grab: {
    signature: 'nyarlathotep_black_pharaoh_grasp',
    poseAs: 'nm_tendril_impale',
    beats: [
      { at: 0.05, kind: 'pull', damageShare: 0.2, radius: 260, pullStrength: 620, vfx: 'ink' },
      { at: 0.45, kind: 'grab', damageShare: 0.8, radius: 150, vx: 380, vy: -480, shake: 0.4, sfx: 'hit', vfx: 'ink' },
    ],
  },
  pharaoh_blink: {
    signature: 'nyarlathotep_faceless_step',
    poseAs: 'shadow_step',
    beats: [
      { at: 0.05, kind: 'buff', damageShare: 0, stealth: 0.5, vfx: 'ink', sfx: 'warp' },
      { at: 0.3, kind: 'blink', damageShare: 1, blinkMode: 'behind', slashKind: 'thrust', radius: 100, vfx: 'ink' },
    ],
  },
  tentacle_face_grab: {
    signature: 'cthulhu_tentacle_embrace',
    poseAs: 'kraken_crush',
    beats: [
      { at: 0.1, kind: 'tether', damageShare: 0.3, radius: 280, window: 1.4, pullStrength: 420, status: 'nightmare', statusDuration: 2, vfx: 'splash' },
      { at: 0.7, kind: 'grab', damageShare: 0.7, radius: 170, vx: 420, vy: -560, shake: 0.55, hitstop: 0.08, sfx: 'hit', vfx: 'ink' },
    ],
  },
  rlyeh_tide: {
    signature: 'cthulhu_rlyeh_tide',
    poseAs: 'earthshaker',
    beats: [
      { at: 0.1, kind: 'slam', damageShare: 0.2, radius: 120, shake: 0.4, sfx: 'explosion', vfx: 'splash' },
      { at: 0.25, kind: 'proj', damageShare: 0.8, projKind: 'tide_wave', projSpeed: 520, projRadius: 34, piercing: true, vfx: 'splash' },
    ],
  },
  wing_buffet: {
    signature: 'cthulhu_wing_buffet',
    poseAs: 'wing_gust',
    beats: [
      { at: 0.1, kind: 'slash', damageShare: 0.4, radius: 160, offsetX: 0, slashKind: 'spin', sfx: 'slash', vfx: 'smoke' },
      { at: 0.5, kind: 'lift', damageShare: 0.6, radius: 230, vy: -620, shake: 0.4, vfx: 'ink' },
    ],
  },
  dream_pulse: {
    signature: 'cthulhu_dream_pulse',
    poseAs: 'nm_screaming_choir',
    beats: [
      { at: 0.1, kind: 'wave', damageShare: 0.45, style: 'dream', radius: 420, speed: 380, status: 'nightmare', statusDuration: 3, sfx: 'roar' },
      { at: 0.5, kind: 'wave', damageShare: 0.55, style: 'dream', radius: 520, speed: 520, status: 'knockdown', statusDuration: 1.2, vfx: 'madness' },
    ],
  },
  twin_dragon_breath: {
    signature: 'valak_twin_dragon_breath',
    poseAs: 'dragon_fire',
    beats: [
      { at: 0.05, kind: 'channel', damageShare: 1, channel: 'twin_breath', window: 1.0, sfx: 'explosion', vfx: 'embers' },
    ],
  },
  serpent_swarm: {
    signature: 'valak_serpent_swarm',
    poseAs: 'bat_swarm',
    beats: [
      { at: 0.15, kind: 'summon', damageShare: 0.6, projKind: 'serpent', count: 4, projSpeed: 300, projRadius: 11 },
      { at: 0.55, kind: 'summon', damageShare: 0.4, projKind: 'serpent', count: 2, projSpeed: 340, projRadius: 11, vfx: 'runes' },
    ],
  },
  treasure_curse: {
    signature: 'valak_buried_gold',
    poseAs: 'meteor_call',
    beats: [
      { at: 0.1, kind: 'rain', damageShare: 0.7, atTarget: true, hazardKind: 'gold_hoard', count: 3, spacing: 60, radius: 55, hazardDelay: 0.35, hazardDuration: 0.4, status: 'curse', statusDuration: 3 },
      { at: 0.6, kind: 'roar', damageShare: 0.3, radius: 200, status: 'weakness', statusDuration: 2.6, vfx: 'sparks' },
    ],
  },
  dive_bite: {
    signature: 'valak_dragon_dive',
    poseAs: 'demon_dive',
    beats: [
      { at: 0, kind: 'leap', damageShare: 0, vy: -640, vx: 260 },
      { at: 0.4, kind: 'blink', damageShare: 0, blinkMode: 'above' },
      { at: 0.45, kind: 'leap', damageShare: 0, vy: 760, vx: 0 },
      { at: 0.75, kind: 'slam', damageShare: 1, radius: 120, shake: 0.5, slashKind: 'claw', sfx: 'hit', vfx: 'embers' },
    ],
  },
  spring_trap: {
    signature: 'grinmaw_jack_in_the_box',
    poseAs: 'arc_mine',
    beats: [
      { at: 0.1, kind: 'hazard', damageShare: 1, atTarget: true, hazardKind: 'spring_box', radius: 70, hazardDelay: 0.45, hazardDuration: 0.5, vfx: 'confetti' },
    ],
  },
  confetti_fan_toss: {
    signature: 'grinmaw_confetti_blades',
    poseAs: 'lance_throw',
    beats: [
      { at: 0.15, kind: 'proj', damageShare: 1, projKind: 'confetti_blade', projCount: 3, projSpread: 0.18, projSpeed: 600, projRadius: 13, returning: true, piercing: true, sfx: 'slash', vfx: 'confetti' },
    ],
  },
  hypno_lantern: {
    signature: 'grinmaw_hypno_lantern',
    poseAs: 'eyebeam',
    beats: [
      { at: 0.1, kind: 'buff', damageShare: 0, vfx: 'glyphs' },
      { at: 0.35, kind: 'beam', style: 'hypno', damageShare: 1, beamWidth: 34, beamDuration: 0.5, status: 'stun', statusDuration: 1.6, sfx: 'magic', vfx: 'madness' },
    ],
  },
  funhouse_mirrors: {
    signature: 'grinmaw_hall_of_mirrors',
    poseAs: 'shadow_step',
    beats: [
      { at: 0.05, kind: 'buff', damageShare: 0, stealth: 0.6, vfx: 'confetti', sfx: 'warp' },
      ...[0.15, 0.3, 0.45].map((at): Beat => ({ at, kind: 'clone', damageShare: 0.3, allEnemies: true, projSpeed: 740, projRadius: 18, status: 'daze', statusDuration: 1.4 })),
    ],
  },
  portal_hooks: {
    signature: 'abbot_hooks_from_below',
    poseAs: 'chain_hook',
    beats: [
      { at: 0.05, kind: 'rain', damageShare: 0.7, atTarget: true, hazardKind: 'hook_pit', count: 2, spacing: 90, radius: 55, hazardDelay: 0.3, hazardDuration: 0.5, vfx: 'chains' },
      { at: 0.5, kind: 'pull', damageShare: 0.3, radius: 300, pullStrength: 520, vfx: 'chains' },
    ],
  },
  bell_toll: {
    signature: 'abbot_bell_of_penance',
    poseAs: 'static_halo',
    beats: [
      { at: 0.1, kind: 'wave', damageShare: 0.5, style: 'bell', radius: 360, speed: 460, status: 'cripple', statusDuration: 3, sfx: 'hit', vfx: 'ring' },
      { at: 0.55, kind: 'wave', damageShare: 0.5, style: 'bell', radius: 300, speed: 380, status: 'daze', statusDuration: 1.6, vfx: 'chains' },
    ],
  },
  penance_brand: {
    signature: 'abbot_penance_brand',
    poseAs: 'lightning_palm',
    beats: [
      { at: 0.1, kind: 'slash', damageShare: 0.4, radius: 100, slashKind: 'thrust', sfx: 'slash', vfx: 'embers' },
      { at: 0.5, kind: 'slash', damageShare: 0.6, radius: 110, slashKind: 'overhead', status: 'hemorrhage', statusDuration: 3.2, vfx: 'glyphs' },
    ],
  },
  chain_cage: {
    signature: 'abbot_cage_of_chains',
    poseAs: 'nm_bone_prison',
    beats: [
      { at: 0.1, kind: 'hazard', damageShare: 1, atTarget: true, hazardKind: 'chain_cage', radius: 75, hazardDelay: 0.3, hazardDuration: 2.4, vfx: 'chains', sfx: 'hit' },
    ],
  },
  sleep_fog: {
    signature: 'somnus_sleep_fog',
    poseAs: 'nm_blood_rain',
    beats: [
      { at: 0.1, kind: 'hazard', damageShare: 0.6, offsetX: 80, hazardKind: 'sleep_fog', radius: 160, hazardDelay: 0.2, hazardDuration: 3.4, vfx: 'moths' },
      { at: 0.5, kind: 'roar', damageShare: 0.4, radius: 160, status: 'sleep', statusDuration: 1.2, vfx: 'smoke' },
    ],
  },
  dream_drag: {
    signature: 'somnus_dream_drag',
    poseAs: 'nm_void_possess',
    beats: [
      { at: 0.1, kind: 'hazard', damageShare: 0.7, atTarget: true, hazardKind: 'dream_pit', radius: 130, hazardDelay: 0.3, hazardDuration: 2.2, vfx: 'ink' },
      { at: 0.5, kind: 'pull', damageShare: 0.3, radius: 320, pullStrength: 480, vfx: 'moths' },
    ],
  },
  moth_swarm: {
    signature: 'somnus_moth_swarm',
    poseAs: 'soul_wisps',
    beats: [
      { at: 0.1, kind: 'summon', damageShare: 0.6, projKind: 'moth', count: 5, projSpeed: 260, projRadius: 8, vfx: 'moths' },
      { at: 0.5, kind: 'summon', damageShare: 0.4, projKind: 'moth', count: 3, projSpeed: 300, projRadius: 8 },
    ],
  },
  false_waking: {
    signature: 'somnus_false_waking',
    poseAs: 'blink_ember',
    beats: [
      { at: 0.05, kind: 'blink', damageShare: 0, blinkMode: 'away', vfx: 'moths' },
      { at: 0.15, kind: 'buff', damageShare: 0, stealth: 0.6, invuln: 0.5 },
      { at: 0.55, kind: 'blink', damageShare: 1, blinkMode: 'behind', slashKind: 'thrust', radius: 100, sfx: 'slash', vfx: 'moths' },
    ],
  },
  water_lash: {
    signature: 'mirelle_rising_water_lash',
    poseAs: 'vine_snare',
    beats: [
      { at: 0.1, kind: 'rain', damageShare: 0.6, hazardKind: 'well_portal', count: 3, spacing: 85, offsetX: 70, radius: 45, hazardDelay: 0.2, hazardDuration: 0.5, vfx: 'splash' },
      { at: 0.45, kind: 'beam', style: 'water', damageShare: 0.4, beamWidth: 20, beamDuration: 0.3, sfx: 'ice', vfx: 'splash' },
    ],
  },
  reed_binding: {
    signature: 'mirelle_reed_binding',
    poseAs: 'chain_hook',
    beats: [
      { at: 0.15, kind: 'hazard', damageShare: 0.5, atTarget: true, hazardKind: 'reed_snare', radius: 70, hazardDelay: 0.25, hazardDuration: 1.8, status: 'root', statusDuration: 2.0, vfx: 'splash' },
      { at: 0.45, kind: 'tether', damageShare: 0.5, radius: 320, window: 1.6, pullStrength: 300, status: 'cripple', statusDuration: 2 },
    ],
  },
  well_ambush: {
    signature: 'mirelle_well_ambush',
    poseAs: 'nm_abyssal_maw',
    beats: [
      { at: 0.1, kind: 'hazard', damageShare: 1, atTarget: true, hazardKind: 'well_portal', radius: 85, hazardDelay: 0.45, hazardDuration: 0.9, vfx: 'splash', sfx: 'warp' },
    ],
  },
  reflection_curse: {
    signature: 'mirelle_reflection_curse',
    poseAs: 'stone_gaze',
    beats: [
      { at: 0.15, kind: 'mirror_curse', damageShare: 1, radius: 420, statusDuration: 5, vfx: 'splash', sfx: 'magic' },
    ],
  },
  relentless_walk: {
    signature: 'butcher_relentless',
    poseAs: 'crusader_ram',
    continuousDash: { vx: 230, particle: 'dust', afterimageRate: 6, hitRadius: 80, damageShare: 0.7 },
    beats: [
      { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3, shield: 2.4, vfx: 'smoke', sfx: 'roar' },
      { at: 0.85, kind: 'slash', damageShare: 0.3, radius: 120, slashKind: 'overhead', shake: 0.4, sfx: 'hit' },
    ],
  },
  billhook_hurl: {
    signature: 'butcher_billhook_hurl',
    poseAs: 'chain_hook',
    beats: [{ at: 0.15, kind: 'proj', damageShare: 1, projKind: 'billhook', projSpeed: 760, projRadius: 14, sfx: 'slash', vfx: 'chains' }],
  },
  lantern_vanish: {
    signature: 'butcher_lantern_out',
    poseAs: 'shadow_step',
    beats: [
      { at: 0.05, kind: 'hazard', damageShare: 0, hazardKind: 'lantern_dark', radius: 220, hazardDelay: 0.05, hazardDuration: 2.0, status: 'blind', statusDuration: 1.2, vfx: 'smoke' },
      { at: 0.1, kind: 'buff', damageShare: 0, stealth: 1.0, invuln: 0.6 },
      { at: 0.6, kind: 'blink', damageShare: 1, blinkMode: 'behind', slashKind: 'overhead', radius: 110, shake: 0.4, sfx: 'hit', vfx: 'embers' },
    ],
  },
  butcher_cleave: {
    signature: 'butcher_mire_cleave',
    poseAs: 'guillotine_chop',
    beats: [
      { at: 0.35, kind: 'slash', damageShare: 0.7, radius: 140, slashKind: 'overhead', knockbackMult: 1.2, shake: 0.6, hitstop: 0.09, sfx: 'hit', vfx: 'shards' },
      { at: 0.4, kind: 'proj', damageShare: 0.3, projKind: 'mud_surge', projSpeed: 460, projRadius: 22, piercing: true, vfx: 'splash' },
    ],
  },
  tendril_burst: {
    signature: 'assimilant_tendril_burst',
    poseAs: 'nm_tendril_impale',
    beats: [
      { at: 0.1, kind: 'rain', damageShare: 1, hazardKind: 'assimilant_bloom', count: 3, spacing: 80, offsetX: 70, radius: 50, hazardDelay: 0.2, hazardDuration: 1.4, stagger: 0.1, vfx: 'ink' },
    ],
  },
  mimicry: {
    signature: 'assimilant_mimicry',
    poseAs: 'nm_void_possess',
    beats: [
      { at: 0.1, kind: 'buff', damageShare: 0, vfx: 'glyphs', sfx: 'warp' },
      { at: 0.35, kind: 'mimic', damageShare: 1 },
    ],
  },
  crawler_split: {
    signature: 'assimilant_split',
    poseAs: 'hydra_barrage',
    beats: [
      { at: 0.1, kind: 'summon', damageShare: 0.6, projKind: 'crawler', count: 3, projSpeed: 300, projRadius: 12, vfx: 'ink' },
      { at: 0.5, kind: 'summon', damageShare: 0.4, projKind: 'crawler', count: 2, projSpeed: 360, projRadius: 12 },
    ],
  },
  infest: {
    signature: 'assimilant_infest',
    poseAs: 'vampire_bite',
    beats: [
      { at: 0.1, kind: 'leap', damageShare: 0, vy: -260, vx: 260 },
      { at: 0.45, kind: 'infest', damageShare: 1, radius: 140, statusDuration: 5, sfx: 'hit', vfx: 'ink' },
    ],
  },
  ult_daemon_sultan: ult('azathoth_ult_daemon_sultan', 'solar_nova', [
    { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3.5, shield: 3, vfx: 'glyphs', sfx: 'magic' },
    { at: 0.1, kind: 'summon', damageShare: 0.2, projKind: 'piper_drone', count: 5, projSpeed: 240, projRadius: 13, vfx: 'madness' },
    { at: 0.35, kind: 'rain', damageShare: 0.35, allEnemies: true, hazardKind: 'reality_tear', count: 1, radius: 120, hazardDelay: 0.3, hazardDuration: 1.4 },
    { at: 0.7, kind: 'roar', damageShare: 0.45, radius: 1000, shake: 0.9, hitstop: 0.12, sfx: 'explosion', vfx: 'ink' },
    { at: 0.72, kind: 'proj', damageShare: 0.15, projKind: 'purple_orb', projCount: 14, radial: true, projSpeed: 520, projRadius: 12, vfx: 'glyphs' },
  ]),
  ult_crawling_chaos: ult('nyarlathotep_ult_true_form', 'nm_maddening_gaze', [
    { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3, invuln: 0.8, vfx: 'madness', sfx: 'roar' },
    { at: 0.15, kind: 'pull', damageShare: 0.2, radius: 700, pullStrength: 640, vfx: 'ink' },
    ...[0.3, 0.42, 0.54].map((at): Beat => ({ at, kind: 'blink', damageShare: 0.15, blinkMode: 'behind', slashKind: 'claw', radius: 110, sfx: 'slash', vfx: 'ink' })),
    { at: 0.75, kind: 'roar', damageShare: 0.35, radius: 320, status: 'fear', statusDuration: 2.6, shake: 0.7, vfx: 'glyphs', sfx: 'explosion' },
  ]),
  ult_sunken_city: ult('cthulhu_ult_sunken_city', 'kraken_crush', [
    { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3.5, vfx: 'splash', sfx: 'roar' },
    { at: 0.1, kind: 'rain', damageShare: 0.35, allEnemies: true, hazardKind: 'sunken_pillar', count: 2, spacing: 90, radius: 70, hazardDelay: 0.35, hazardDuration: 0.5, vfx: 'splash' },
    { at: 0.4, kind: 'proj', damageShare: 0.25, projKind: 'tide_wave', projSpeed: 600, projRadius: 40, piercing: true },
    { at: 0.42, kind: 'proj', damageShare: 0.1, projKind: 'tide_wave', projSpeed: -600, projRadius: 40, piercing: true },
    { at: 0.75, kind: 'roar', damageShare: 0.3, radius: 420, status: 'nightmare', statusDuration: 3, shake: 0.9, hitstop: 0.12, vfx: 'madness', sfx: 'explosion' },
  ]),
  ult_goetic_host: ult('valak_ult_goetic_host', 'dragon_fire', [
    { at: 0.05, kind: 'rain', damageShare: 0.3, allEnemies: true, hazardKind: 'gold_hoard', count: 1, radius: 90, hazardDelay: 0.5, hazardDuration: 1.4, vfx: 'runes' },
    { at: 0.25, kind: 'summon', damageShare: 0.3, projKind: 'serpent', count: 6, projSpeed: 320, projRadius: 11 },
    { at: 0.5, kind: 'channel', damageShare: 0.4, channel: 'twin_breath', window: 1.0, sfx: 'explosion', vfx: 'embers' },
  ]),
  ult_last_carnival: ult('grinmaw_ult_last_carnival', 'meteor_call', [
    { at: 0.05, kind: 'roar', damageShare: 0.1, radius: 300, status: 'daze', statusDuration: 1.6, vfx: 'confetti', sfx: 'magic' },
    { at: 0.15, kind: 'hazard', damageShare: 0.7, atTarget: true, hazardKind: 'big_top', radius: 180, hazardDelay: 0.8, hazardDuration: 0.6, vfx: 'confetti' },
    { at: 0.8, kind: 'proj', damageShare: 0.2, projKind: 'confetti_blade', projCount: 8, radial: true, projSpeed: 520, projRadius: 12, piercing: true, vfx: 'confetti' },
  ]),
  ult_litany_iron: ult('abbot_ult_litany_of_iron', 'static_halo', [
    ...[0.05, 0.2, 0.35].map((at): Beat => ({ at, kind: 'roar', damageShare: 0.08, radius: 400, status: 'cripple', statusDuration: 2, vfx: 'chains', sfx: 'hit' })),
    { at: 0.4, kind: 'rain', damageShare: 0.4, allEnemies: true, hazardKind: 'chain_cage', count: 1, radius: 80, hazardDelay: 0.25, hazardDuration: 1.8 },
    { at: 0.7, kind: 'rain', damageShare: 0.36, allEnemies: true, hazardKind: 'hook_pit', count: 3, spacing: 70, radius: 50, hazardDelay: 0.2, hazardDuration: 0.4, shake: 0.7, vfx: 'chains' },
  ]),
  ult_endless_night: ult('somnus_ult_endless_night', 'void_vortex', [
    { at: 0.05, kind: 'roar', damageShare: 0.15, radius: 1000, status: 'blind', statusDuration: 2.4, vfx: 'moths', sfx: 'warp' },
    { at: 0.2, kind: 'rain', damageShare: 0.3, allEnemies: true, hazardKind: 'dream_pit', count: 1, radius: 120, hazardDelay: 0.2, hazardDuration: 1.8 },
    { at: 0.45, kind: 'summon', damageShare: 0.25, projKind: 'moth', count: 8, projSpeed: 300, projRadius: 8, vfx: 'moths' },
    { at: 0.75, kind: 'roar', damageShare: 0.3, radius: 1000, status: 'sleep', statusDuration: 1.8, shake: 0.5, vfx: 'madness' },
  ]),
  ult_deep_well: ult('mirelle_ult_flood_of_the_deep_well', 'nm_abyssal_maw', [
    { at: 0.05, kind: 'hazard', damageShare: 0.3, hazardKind: 'rising_water', radius: 320, hazardDelay: 0.2, hazardDuration: 3, vfx: 'splash' },
    { at: 0.3, kind: 'rain', damageShare: 0.4, allEnemies: true, hazardKind: 'well_portal', count: 1, radius: 90, hazardDelay: 0.35, hazardDuration: 0.9, vfx: 'splash' },
    { at: 0.65, kind: 'mirror_curse', damageShare: 0.1, radius: 900, statusDuration: 4 },
    { at: 0.75, kind: 'pull', damageShare: 0.2, radius: 600, pullStrength: 600, vfx: 'splash' },
  ]),
  ult_harvest: ult('butcher_ult_harvest', 'guillotine_chop', [
    { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3, vfx: 'smoke', sfx: 'roar' },
    { at: 0.08, kind: 'proj', damageShare: 0.15, projKind: 'billhook', projSpeed: 900, projRadius: 16, vfx: 'chains' },
    { at: 0.35, kind: 'pull', damageShare: 0.1, radius: 700, pullStrength: 820 },
    { at: 0.5, kind: 'hazard', damageShare: 0, hazardKind: 'lantern_dark', radius: 260, hazardDelay: 0.02, hazardDuration: 1.2 },
    { at: 0.55, kind: 'slash', damageShare: 0.3, radius: 130, slashKind: 'claw', sfx: 'slash' },
    { at: 0.8, kind: 'slash', damageShare: 0.45, radius: 150, slashKind: 'overhead', knockbackMult: 1.4, shake: 0.9, hitstop: 0.14, sfx: 'hit', vfx: 'starburst' },
  ]),
  ult_total_assimilation: ult('assimilant_ult_total_assimilation', 'nm_void_possess', [
    { at: 0.05, kind: 'roar', damageShare: 0.15, radius: 360, vfx: 'ink', sfx: 'roar' },
    { at: 0.2, kind: 'rain', damageShare: 0.3, allEnemies: true, hazardKind: 'assimilant_bloom', count: 2, spacing: 60, radius: 55, hazardDelay: 0.2, hazardDuration: 0.4 },
    { at: 0.45, kind: 'summon', damageShare: 0.2, projKind: 'crawler', count: 4, projSpeed: 380, projRadius: 12 },
    { at: 0.7, kind: 'infest', damageShare: 0.35, radius: 700, statusDuration: 5, vfx: 'glyphs', shake: 0.6 },
  ]),

  // ===================== ATTACK-UNIQUENESS PASS: former shared native handlers =====================
  dash_slash: {
    signature: 'ilya_marsh_dash_slash',
    poseAs: 'dash_slash',
    continuousDash: { particle: 'petal', afterimageRate: 40, hitRadius: 72, damageShare: 0.3, mark: true },
    beats: [
      { at: 0, kind: 'buff', damageShare: 0, invuln: 0.35, sfx: 'slash' },
      { at: 0.02, kind: 'dash', damageShare: 0, vx: 980 },
      { at: 0.8, kind: 'detonate', damageShare: 0.7, status: 'bleed', statusDuration: 3, hitstop: 0.08, sfx: 'slash', vfx: 'petals' },
    ],
  },
  launcher_slam: {
    signature: 'calen_vey_launcher_slam',
    poseAs: 'launcher_slam',
    beats: [
      { at: 0.05, kind: 'slash', damageShare: 0.35, radius: 100, slashKind: 'uppercut', sfx: 'slash' },
      { at: 0.12, kind: 'lift', damageShare: 0, radius: 130, vy: -640 },
      { at: 0.45, kind: 'blink', damageShare: 0.65, blinkMode: 'above', slashKind: 'overhead', radius: 110, status: 'knockdown', statusDuration: 1.4, hitstop: 0.07, sfx: 'slash', vfx: 'sparks' },
      { at: 0.5, kind: 'leap', damageShare: 0, vy: 760, vx: 0 },
    ],
  },
  shield_charge: {
    signature: 'veyran_korr_shield_charge',
    poseAs: 'shield_charge',
    continuousDash: { particle: 'star', afterimageRate: 18, hitRadius: 72, damageShare: 0.45, carry: true },
    beats: [
      { at: 0, kind: 'buff', damageShare: 0, shield: 1.2, sfx: 'hit' },
      { at: 0.04, kind: 'dash', damageShare: 0, vx: 720 },
      { at: 0.85, kind: 'slam', damageShare: 0.55, radius: 95, status: 'stun', statusDuration: 1.6, shake: 0.45, hitstop: 0.08, sfx: 'explosion', vfx: 'starburst' },
    ],
  },
  sun_slam: {
    signature: 'starfall_titan_sun_slam',
    poseAs: 'sun_slam',
    beats: [
      { at: 0, kind: 'leap', damageShare: 0, vy: -640, vx: 260 },
      { at: 0.7, kind: 'slam', damageShare: 0.5, radius: 115, shake: 0.5, sfx: 'explosion', vfx: 'embers' },
      { at: 0.72, kind: 'wave', damageShare: 0.5, style: 'sun', radius: 360, speed: 560, status: 'burn', statusDuration: 2.4 },
    ],
  },
  whirlwind: {
    signature: 'basalt_juggernaut_whirlwind',
    poseAs: 'whirlwind',
    beats: [
      { at: 0, kind: 'buff', damageShare: 0, unstoppable: 1.6, sfx: 'roar' },
      { at: 0.03, kind: 'channel', damageShare: 1, channel: 'whirl', window: 1.2 },
    ],
  },
  blood_frenzy: {
    signature: 'marsh_butcher_blood_frenzy',
    poseAs: 'blood_frenzy',
    beats: [
      { at: 0, kind: 'buff', damageShare: 0, status: 'rage', statusDuration: 4, vfx: 'embers', sfx: 'roar' },
      { at: 0.05, kind: 'dash', damageShare: 0, vx: 640 },
      { at: 0.25, kind: 'slash', damageShare: 0.35, radius: 95, slashKind: 'backhand', lifesteal: 0.3, sfx: 'slash' },
      { at: 0.45, kind: 'dash', damageShare: 0, vx: 520 },
      { at: 0.65, kind: 'slash', damageShare: 0.65, radius: 105, slashKind: 'overhead', lifesteal: 0.3, knockbackMult: 1.2, shake: 0.35, sfx: 'slash', vfx: 'sparks' },
    ],
  },
  crusader_ram: {
    signature: 'gumori_crusader_ram',
    poseAs: 'shield_charge',
    continuousDash: { particle: 'star', afterimageRate: 14, hitRadius: 80, damageShare: 0.45 },
    beats: [
      { at: 0, kind: 'reflect', damageShare: 0, window: 1.3, sfx: 'hit' },
      { at: 0.05, kind: 'dash', damageShare: 0, vx: 640 },
      { at: 0.8, kind: 'slam', damageShare: 0.55, radius: 100, status: 'stun', statusDuration: 1.4, sfx: 'explosion', vfx: 'pillar' },
    ],
  },
  pounce_maul: {
    signature: 'ashfang_wolf_pounce_maul',
    poseAs: 'pounce_maul',
    beats: [
      { at: 0, kind: 'leap', damageShare: 0, vy: -360, vx: 520, sfx: 'roar' },
      { at: 0.35, kind: 'grab', damageShare: 0.25, radius: 115, vx: 0, vy: -60 },
      { at: 0.5, kind: 'slash', damageShare: 0.25, radius: 80, slashKind: 'claw', lifesteal: 0.25, sfx: 'slash' },
      { at: 0.65, kind: 'slash', damageShare: 0.25, radius: 80, slashKind: 'claw', lifesteal: 0.25 },
      { at: 0.8, kind: 'slash', damageShare: 0.25, radius: 90, slashKind: 'uppercut', knockbackMult: 1.4, status: 'bleed', statusDuration: 3, vfx: 'sparks' },
    ],
  },
  bull_stampede: {
    signature: 'mazehorn_brute_bull_stampede',
    poseAs: 'bull_stampede',
    continuousDash: { particle: 'dust', afterimageRate: 12, hitRadius: 86, damageShare: 0.7, launch: true },
    beats: [
      { at: 0, kind: 'buff', damageShare: 0, unstoppable: 1.2, sfx: 'roar' },
      { at: 0.02, kind: 'dash', damageShare: 0, vx: 820 },
      { at: 0.85, kind: 'lift', damageShare: 0.3, radius: 110, vy: -520, vfx: 'shards' },
    ],
  },
  wolf_frenzy: {
    signature: 'moonhide_ravager_wolf_frenzy',
    poseAs: 'wolf_frenzy',
    beats: [{ at: 0.02, kind: 'channel', damageShare: 1, channel: 'flurry', window: 0.95, sfx: 'roar' }],
  },
  spear_wall: {
    signature: 'vessa_thorne_spear_wall',
    poseAs: 'spear_wall',
    beats: [
      { at: 0.05, kind: 'slash', damageShare: 0.4, radius: 110, offsetX: 60, slashKind: 'thrust', sfx: 'slash' },
      { at: 0.2, kind: 'hazard', damageShare: 0.6, offsetX: 115, hazardKind: 'pike_wall', radius: 48, hazardDelay: 0.1, hazardDuration: 4, vfx: 'sparks' },
    ],
  },
  hydra_thrash: {
    signature: 'ninefold_hydra_hydra_thrash',
    poseAs: 'hydra_thrash',
    beats: [
      { at: 0.1, kind: 'rain', damageShare: 1, atTarget: true, hazardKind: 'maw_strike', count: 3, spacing: 70, radius: 55, hazardDelay: 0.2, hazardDuration: 0.3, stagger: 0.18, sfx: 'roar' },
    ],
  },
  tornado_kick: {
    signature: 'aurel_vane_tornado_kick',
    poseAs: 'tornado_kick',
    beats: [
      { at: 0, kind: 'leap', damageShare: 0, vy: -380, vx: 120 },
      { at: 0.05, kind: 'channel', damageShare: 0.7, channel: 'aerial_spin', window: 0.8 },
      { at: 0.85, kind: 'lift', damageShare: 0.3, radius: 120, vy: -480, vfx: 'petals' },
    ],
  },
  flame_jet: {
    signature: 'cinder_golem_flame_jet',
    poseAs: 'flame_jet',
    beats: [{ at: 0.02, kind: 'channel', damageShare: 1, channel: 'flame_sweep', window: 1.0, sfx: 'explosion' }],
  },
  dragon_fire: {
    signature: 'fiend_hellfire_torrent',
    poseAs: 'dragon_fire',
    beats: [
      { at: 0, kind: 'buff', damageShare: 0, vfx: 'embers', sfx: 'roar' },
      { at: 0.05, kind: 'channel', damageShare: 1, channel: 'hellfire_breath', window: 1.0 },
    ],
  },
  ice_breath: {
    signature: 'rimebone_wyrm_ice_breath',
    poseAs: 'ice_breath',
    beats: [{ at: 0.02, kind: 'channel', damageShare: 1, channel: 'frost_mist', window: 1.1, sfx: 'ice' }],
  },
  hydra_cone: {
    signature: 'fen_hydra_hydra_cone',
    poseAs: 'hydra_cone',
    beats: [{ at: 0.02, kind: 'channel', damageShare: 1, channel: 'tri_stream', window: 1.0, sfx: 'magic' }],
  },
  eyebeam: {
    signature: 'lidless_watcher_eyebeam',
    poseAs: 'eyebeam',
    beats: [{ at: 0.05, kind: 'channel', damageShare: 1, channel: 'sweep_beam', window: 0.8, sfx: 'zap' }],
  },
  stone_gaze: {
    signature: 'spirestone_gargoyle_stone_gaze',
    poseAs: 'stone_gaze',
    beats: [{ at: 0.02, kind: 'channel', damageShare: 1, channel: 'gaze', window: 1.1, sfx: 'magic' }],
  },
  gargoyle_drop: {
    signature: 'spirestone_gargoyle_gargoyle_drop',
    poseAs: 'gargoyle_drop',
    beats: [
      { at: 0, kind: 'blink', damageShare: 0, blinkMode: 'above', vfx: 'smoke' },
      { at: 0.06, kind: 'buff', damageShare: 0, unstoppable: 1.0, vfx: 'shards' },
      { at: 0.12, kind: 'leap', damageShare: 0, vy: 900, vx: 0 },
      { at: 0.45, kind: 'slam', damageShare: 1, radius: 120, status: 'knockdown', statusDuration: 1.6, shake: 0.6, hitstop: 0.1, sfx: 'explosion', vfx: 'shards' },
      { at: 0.5, kind: 'hazard', damageShare: 0, hazardKind: 'rubble_field', radius: 100, hazardDelay: 0.02, hazardDuration: 3 },
    ],
  },
  lich_dive: {
    signature: 'rimebone_wyrm_lich_dive',
    poseAs: 'lich_dive',
    continuousDash: { particle: 'shard', afterimageRate: 24, hitRadius: 84, damageShare: 0.6 },
    beats: [
      { at: 0, kind: 'leap', damageShare: 0, vy: -500, vx: 200 },
      { at: 0.35, kind: 'dash', damageShare: 0, vx: 780 },
      { at: 0.85, kind: 'wave', damageShare: 0.4, style: 'frost', radius: 260, speed: 460, status: 'freeze', statusDuration: 1.4, sfx: 'ice' },
    ],
  },
  demon_dive: {
    signature: 'fiend_brimstone_strafe',
    poseAs: 'demon_dive',
    continuousDash: { particle: 'ember', afterimageRate: 20, hitRadius: 80, damageShare: 0.4 },
    beats: [
      { at: 0, kind: 'dash', damageShare: 0, vx: 700, sfx: 'roar' },
      { at: 0.1, kind: 'rain', damageShare: 0.6, hazardKind: 'hellfire_pillar', count: 4, spacing: 70, offsetX: 30, radius: 50, hazardDelay: 0.25, hazardDuration: 0.4, stagger: 0.12, status: 'burn', statusDuration: 2.6 },
    ],
  },
  wing_gust: {
    signature: 'spirestone_gargoyle_wing_gust',
    poseAs: 'wing_gust',
    beats: [
      { at: 0.1, kind: 'gust', damageShare: 0.35, radius: 300, pullStrength: 760, sfx: 'roar' },
      { at: 0.25, kind: 'proj', damageShare: 0.65, projKind: 'feather_blade', projCount: 5, projSpread: 0.12, projSpeed: 640, projRadius: 9, piercing: true },
    ],
  },
  fear_howl: {
    signature: 'ashfang_wolf_fear_howl',
    poseAs: 'fear_howl',
    beats: [
      { at: 0, kind: 'buff', damageShare: 0, haste: 3, sfx: 'roar' },
      { at: 0.1, kind: 'wave', damageShare: 1, style: 'howl', radius: 380, speed: 600, status: 'fear', statusDuration: 2.2 },
    ],
  },
  ...ANIME_ORIGINALS_CHOREOGRAPHY,
  // Roster v2: the Ascended, creatures and the extra specials of the fighters who stayed
  ...Object.fromEntries([...ASCENDED_MOVES, ...CREATURE_MOVES, ...EXTRA_MOVES].map((m) => [m.special.style, m.choreo])),
};

// Beats are authored for readability; the runner needs them in time order.
for (const entry of Object.values(SPECIAL_CHOREOGRAPHY)) entry?.beats.sort((a, b) => a.at - b.at);

export function getChoreography(style: SpecialVisualStyle): SpecialChoreoEntry | undefined {
  return SPECIAL_CHOREOGRAPHY[style];
}

/** The style the physics rig should pose as for a special (choreographed styles borrow a bespoke pose). */
export function getPoseStyle(sp: SpecialAttackDef | undefined): SpecialVisualStyle | undefined {
  if (!sp) return undefined;
  return SPECIAL_CHOREOGRAPHY[sp.style]?.poseAs ?? sp.style;
}

/**
 * Evolved (stage 2+) and ultimate versions gain an empowered closing beat, so evolutions visibly change
 * how a special plays rather than only scaling its numbers.
 */
export function getChoreographyForSpecial(sp: SpecialAttackDef, evolutionStage: number): SpecialChoreoEntry | undefined {
  const base = SPECIAL_CHOREOGRAPHY[sp.style];
  if (!base) return undefined;
  if (!sp.evolved || evolutionStage < 2) return base;
  // The empowered closing beat echoes the move's own last striking beat (same shape, same VFX), so an
  // evolved special stays recognisably itself instead of gaining a shared generic burst.
  const strikes = base.beats.filter((b) => b.damageShare > 0 && b.kind !== 'counter' && b.kind !== 'channel' && b.kind !== 'rewind' && b.kind !== 'mimic');
  const echo = strikes[strikes.length - 1] ?? base.beats[base.beats.length - 1];
  return {
    ...base,
    signature: `${base.signature}_evo${evolutionStage}`,
    beats: [...base.beats, { ...echo, at: 0.92, damageShare: Math.max(0.15, echo.damageShare * 0.35), shake: 0.3 }],
  };
}
