import { SpecialVisualStyle, SpecialAttackDef } from './types';

export interface SpecialBeatSpec {
  at: number; // normalized time 0.0 to 0.95 within active duration
  kind: 'slash' | 'beam' | 'proj' | 'hazard' | 'slam' | 'pull' | 'blink' | 'buff' | 'roar';
  damageShare: number; // fraction of total special damage (sums to ~1.0)
  knockbackMult?: number;
  vx?: number;
  vy?: number;
  projKind?: string;
  projCount?: number;
  projSpread?: number;
  projSpeed?: number;
  projRadius?: number;
  homing?: boolean;
  piercing?: boolean;
  returning?: boolean;
  gravity?: number;
  hazardKind?: string;
  hazardRadius?: number;
  hazardDelay?: number;
  hazardDuration?: number;
  beamKind?: string;
  beamWidth?: number;
  beamDuration?: number;
  aoeRadius?: number;
  healRatio?: number;
  lifestealRatio?: number;
  shieldDuration?: number;
  invulnDuration?: number;
  stealthDuration?: number;
  phaseDuration?: number;
  haloDuration?: number;
  status?: string;
  statusDuration?: number;
  unstoppableDuration?: number;
  bloomRadius?: number;
  shake?: number;
  sfx?: 'slash' | 'zap' | 'explosion' | 'hit' | 'roar';
  offsetX?: number;
  offsetY?: number;
  liftTargetVy?: number;
}

export interface SpecialChoreoEntry {
  signature: string;
  continuousDash?: {
    vx?: number;
    vy?: number;
    particle?: 'spark' | 'ember' | 'shard' | 'smoke' | 'blood';
    afterimageRate?: number;
  };
  beats: SpecialBeatSpec[];
}

export const SPECIAL_CHOREOGRAPHY: Record<string, SpecialChoreoEntry> = {
  // --- WARRIOR / CLASSIC ---
  slash: {
    signature: 'cls_slash_v1_single_arc',
    beats: [
      { at: 0.15, kind: 'slash', damageShare: 1.0, knockbackMult: 1.0, aoeRadius: 65, shake: 0.12, sfx: 'slash', offsetX: 30, offsetY: -20 }
    ]
  },
  heavy_slash: {
    signature: 'cls_heavy_slash_v2_shatter',
    beats: [
      { at: 0.25, kind: 'slash', damageShare: 1.0, knockbackMult: 1.4, aoeRadius: 85, shake: 0.25, sfx: 'slash', offsetX: 35, offsetY: -22, status: 'armor_break', statusDuration: 2.5 }
    ]
  },
  spin_slash: {
    signature: 'cls_spin_slash_v3_dual_orbit',
    beats: [
      { at: 0.1, kind: 'slash', damageShare: 0.4, knockbackMult: 0.8, aoeRadius: 75, shake: 0.1, sfx: 'slash', offsetX: -20, offsetY: -18 },
      { at: 0.5, kind: 'slash', damageShare: 0.6, knockbackMult: 1.2, aoeRadius: 90, shake: 0.22, sfx: 'slash', offsetX: 25, offsetY: -18, status: 'bleed', statusDuration: 2.0 }
    ]
  },
  fireball: {
    signature: 'cls_fireball_v4_ignite_bolt',
    beats: [
      { at: 0.3, kind: 'proj', damageShare: 1.0, projKind: 'fireball', projCount: 1, projSpeed: 520, projRadius: 10, aoeRadius: 55, shake: 0.15, sfx: 'explosion', status: 'burn', statusDuration: 3.0 }
    ]
  },
  fireball_volley: {
    signature: 'cls_fireball_volley_v5_triple_arc',
    beats: [
      { at: 0.2, kind: 'proj', damageShare: 0.35, projKind: 'fireball', projCount: 1, projSpread: -0.18, projSpeed: 480, projRadius: 8, shake: 0.1, sfx: 'explosion' },
      { at: 0.45, kind: 'proj', damageShare: 0.35, projKind: 'fireball', projCount: 1, projSpread: 0, projSpeed: 520, projRadius: 8, shake: 0.12, sfx: 'explosion' },
      { at: 0.7, kind: 'proj', damageShare: 0.3, projKind: 'fireball', projCount: 1, projSpread: 0.18, projSpeed: 480, projRadius: 8, shake: 0.15, sfx: 'explosion', status: 'burn', statusDuration: 2.5 }
    ]
  },
  meteor_call: {
    signature: 'cls_meteor_call_v6_celestial_impact',
    beats: [
      { at: 0.1, kind: 'buff', damageShare: 0.0, shake: 0.1 },
      { at: 0.65, kind: 'hazard', damageShare: 1.0, hazardKind: 'meteor', hazardRadius: 110, hazardDelay: 0.1, hazardDuration: 0.35, knockbackMult: 1.8, shake: 0.55, sfx: 'explosion', status: 'knockdown', statusDuration: 1.5 }
    ]
  },
  blink_ember: {
    signature: 'cls_blink_ember_v7_teleport_burst',
    continuousDash: { vx: -360, particle: 'ember', afterimageRate: 18 },
    beats: [
      { at: 0.2, kind: 'blink', damageShare: 0.5, aoeRadius: 115, shake: 0.2, sfx: 'explosion', offsetX: -160, offsetY: 0 },
      { at: 0.6, kind: 'slash', damageShare: 0.5, knockbackMult: 1.2, aoeRadius: 80, shake: 0.25, sfx: 'slash', status: 'burn', statusDuration: 2.0 }
    ]
  },
  solar_nova: {
    signature: 'cls_solar_nova_v8_blazing_sphere',
    beats: [
      { at: 0.35, kind: 'hazard', damageShare: 1.0, hazardKind: 'solar', hazardRadius: 175, hazardDelay: 0.05, hazardDuration: 0.34, knockbackMult: 1.6, shake: 0.6, sfx: 'explosion', status: 'burn', statusDuration: 3.5 }
    ]
  },
  earthshaker: {
    signature: 'cls_earthshaker_v9_tectonic_slam',
    beats: [
      { at: 0.4, kind: 'slam', damageShare: 1.0, knockbackMult: 1.9, aoeRadius: 210, shake: 0.7, sfx: 'explosion', status: 'armor_break', statusDuration: 3.0 }
    ]
  },
  colossus_throw: {
    signature: 'cls_colossus_throw_v10_grapple_hurl',
    beats: [
      { at: 0.25, kind: 'pull', damageShare: 0.4, knockbackMult: 1.0, aoeRadius: 90, shake: 0.2, sfx: 'hit' },
      { at: 0.6, kind: 'slam', damageShare: 0.6, knockbackMult: 2.1, aoeRadius: 120, shake: 0.45, sfx: 'explosion', status: 'knockdown', statusDuration: 1.8 }
    ]
  },
  railbeam: {
    signature: 'cls_railbeam_v11_plasma_railgun',
    beats: [
      { at: 0.3, kind: 'beam', damageShare: 1.0, beamKind: 'beam_line', beamWidth: 26, beamDuration: 0.28, knockbackMult: 1.5, shake: 0.5, sfx: 'zap', status: 'shock', statusDuration: 2.0 }
    ]
  },
  backflip_scatter: {
    signature: 'cls_backflip_scatter_v12_evade_arrows',
    continuousDash: { vx: -420, vy: -320, particle: 'spark', afterimageRate: 15 },
    beats: [
      { at: 0.15, kind: 'proj', damageShare: 0.4, projKind: 'scatter', projCount: 3, projSpread: 0.22, projSpeed: 680, projRadius: 7, shake: 0.15, sfx: 'slash' },
      { at: 0.5, kind: 'proj', damageShare: 0.6, projKind: 'scatter', projCount: 2, projSpread: -0.15, projSpeed: 720, projRadius: 7, shake: 0.18, sfx: 'slash', status: 'cripple', statusDuration: 2.0 }
    ]
  },
  arc_mine: {
    signature: 'cls_arc_mine_v13_proximity_trap',
    beats: [
      { at: 0.25, kind: 'hazard', damageShare: 1.0, hazardKind: 'arc_mine', hazardRadius: 90, hazardDelay: 0.2, hazardDuration: 6.0, knockbackMult: 1.3, shake: 0.2, sfx: 'zap', status: 'shock', statusDuration: 2.5 }
    ]
  },
  orbital_strike: {
    signature: 'cls_orbital_strike_v14_laser_beacon',
    beats: [
      { at: 0.1, kind: 'buff', damageShare: 0.0, shake: 0.1 },
      { at: 0.6, kind: 'hazard', damageShare: 1.0, hazardKind: 'orbital', hazardRadius: 90, hazardDelay: 0.55, hazardDuration: 0.35, knockbackMult: 1.7, shake: 0.55, sfx: 'zap', status: 'armor_break', statusDuration: 2.5 }
    ]
  },
  shadow_step: {
    signature: 'cls_shadow_step_v15_assassins_strike',
    continuousDash: { vx: 500, particle: 'smoke', afterimageRate: 22 },
    beats: [
      { at: 0.2, kind: 'blink', damageShare: 0.3, aoeRadius: 100, shake: 0.15, sfx: 'slash' },
      { at: 0.65, kind: 'slash', damageShare: 0.7, knockbackMult: 1.4, aoeRadius: 75, shake: 0.3, sfx: 'slash', status: 'bleed', statusDuration: 2.5 }
    ]
  },
  shuriken_fan: {
    signature: 'cls_shuriken_fan_v16_multi_blade',
    beats: [
      { at: 0.2, kind: 'proj', damageShare: 0.5, projKind: 'shuriken', projCount: 3, projSpread: -0.2, projSpeed: 640, projRadius: 8, shake: 0.1, sfx: 'slash' },
      { at: 0.55, kind: 'proj', damageShare: 0.5, projKind: 'shuriken', projCount: 2, projSpread: 0.2, projSpeed: 680, projRadius: 8, shake: 0.12, sfx: 'slash', status: 'bleed', statusDuration: 1.8 }
    ]
  },
  chain_hook: {
    signature: 'cls_chain_hook_v17_reeler',
    beats: [
      { at: 0.3, kind: 'proj', damageShare: 1.0, projKind: 'hook_chain', projCount: 1, projSpeed: 780, projRadius: 12,  knockbackMult: 0.5, shake: 0.2, sfx: 'slash', status: 'cripple', statusDuration: 2.0 }
    ]
  },
  void_vortex: {
    signature: 'cls_void_vortex_v18_singularity',
    beats: [
      { at: 0.4, kind: 'hazard', damageShare: 1.0, hazardKind: 'void_vortex', hazardRadius: 140, hazardDelay: 0.65, hazardDuration: 0.3, knockbackMult: 1.5, shake: 0.5, sfx: 'zap', status: 'shadow_bind', statusDuration: 2.5 }
    ]
  },
  execution_dive: {
    signature: 'cls_execution_dive_v19_aerial_smash',
    continuousDash: { vx: 280, vy: -420, particle: 'spark', afterimageRate: 16 },
    beats: [
      { at: 0.15, kind: 'buff', damageShare: 0.0, vy: -450, shake: 0.15 },
      { at: 0.8, kind: 'slam', damageShare: 1.0, knockbackMult: 1.9, aoeRadius: 100, shake: 0.5, sfx: 'explosion', status: 'knockdown', statusDuration: 1.5 }
    ]
  },
  lightning_palm: {
    signature: 'cls_lightning_palm_v20_chain_shock',
    beats: [
      { at: 0.2, kind: 'beam', damageShare: 0.5, beamKind: 'beam_line', beamWidth: 18, beamDuration: 0.2, shake: 0.25, sfx: 'zap' },
      { at: 0.6, kind: 'slash', damageShare: 0.5, knockbackMult: 1.3, aoeRadius: 95, shake: 0.35, sfx: 'zap', status: 'shock', statusDuration: 3.0 }
    ]
  },
  frost_nova: {
    signature: 'cls_frost_nova_v21_glacial_burst',
    beats: [
      { at: 0.35, kind: 'hazard', damageShare: 1.0, hazardKind: 'frost_zone', hazardRadius: 155, hazardDelay: 0.05, hazardDuration: 3.5, knockbackMult: 1.2, shake: 0.4, sfx: 'explosion', status: 'freeze', statusDuration: 2.2 }
    ]
  },
  poison_cloud: {
    signature: 'cls_poison_cloud_v22_toxic_miasma',
    beats: [
      { at: 0.3, kind: 'hazard', damageShare: 1.0, hazardKind: 'spore_cloud', hazardRadius: 140, hazardDelay: 0.1, hazardDuration: 4.5, knockbackMult: 0.8, shake: 0.2, sfx: 'explosion', status: 'poison', statusDuration: 4.0 }
    ]
  },
  healing_light: {
    signature: 'cls_healing_light_v23_sanctuary_mend',
    beats: [
      { at: 0.3, kind: 'buff', damageShare: 0.0, healRatio: 0.35, status: 'regen', statusDuration: 4.0, shake: 0.2, sfx: 'zap' }
    ]
  },
  shield_wall: {
    signature: 'cls_shield_wall_v24_bastion_fortress',
    beats: [
      { at: 0.2, kind: 'buff', damageShare: 0.0, shieldDuration: 5.0, unstoppableDuration: 2.0, shake: 0.25, sfx: 'hit', status: 'haste', statusDuration: 3.0 }
    ]
  },
  berserk_rage: {
    signature: 'cls_berserk_rage_v25_bloodlust',
    beats: [
      { at: 0.25, kind: 'buff', damageShare: 0.0, lifestealRatio: 0.2, unstoppableDuration: 2.5, shake: 0.35, sfx: 'roar', status: 'rage', statusDuration: 4.5 }
    ]
  },
  whirlwind: {
    signature: 'cls_whirlwind_v26_cyclone_slash',
    beats: [
      { at: 0.15, kind: 'slash', damageShare: 0.3, knockbackMult: 1.0, aoeRadius: 80, shake: 0.15, sfx: 'slash' },
      { at: 0.45, kind: 'slash', damageShare: 0.3, knockbackMult: 1.2, aoeRadius: 95, shake: 0.22, sfx: 'slash' },
      { at: 0.75, kind: 'slash', damageShare: 0.4, knockbackMult: 1.6, aoeRadius: 110, shake: 0.35, sfx: 'slash', status: 'armor_break', statusDuration: 2.0 }
    ]
  },

  // --- MONSTER / BOSS ---
  monster_bite: {
    signature: 'mon_bite_v1_ferocious_jaws',
    beats: [
      { at: 0.25, kind: 'slash', damageShare: 1.0, knockbackMult: 1.3, aoeRadius: 65, lifestealRatio: 0.25, shake: 0.25, sfx: 'slash', status: 'bleed', statusDuration: 2.5 }
    ]
  },
  monster_roar: {
    signature: 'mon_roar_v2_terror_sonic',
    beats: [
      { at: 0.3, kind: 'roar', damageShare: 0.4, knockbackMult: 1.5, aoeRadius: 180, shake: 0.4, sfx: 'roar', status: 'fear', statusDuration: 3.0 }
    ]
  },
  slime_spit: {
    signature: 'mon_slime_spit_v3_acid_glob',
    beats: [
      { at: 0.3, kind: 'proj', damageShare: 1.0, projKind: 'acid_glob', projCount: 1, projSpeed: 460, projRadius: 12, aoeRadius: 60, shake: 0.15, sfx: 'explosion', status: 'acid', statusDuration: 4.0 }
    ]
  },
  tail_swipe: {
    signature: 'mon_tail_swipe_v4_sweeping_mass',
    beats: [
      { at: 0.2, kind: 'slash', damageShare: 0.4, knockbackMult: 1.1, aoeRadius: 90, shake: 0.2, sfx: 'slash', offsetX: -30 },
      { at: 0.55, kind: 'slash', damageShare: 0.6, knockbackMult: 1.8, aoeRadius: 125, shake: 0.4, sfx: 'slash', status: 'knockdown', statusDuration: 1.5, offsetX: 40 }
    ]
  },
  ground_pound: {
    signature: 'mon_ground_pound_v5_seismic_shock',
    beats: [
      { at: 0.45, kind: 'slam', damageShare: 1.0, knockbackMult: 2.0, aoeRadius: 200, shake: 0.65, sfx: 'explosion', status: 'daze', statusDuration: 2.5 }
    ]
  },
  acid_pool: {
    signature: 'mon_acid_pool_v6_caustic_puddle',
    beats: [
      { at: 0.3, kind: 'hazard', damageShare: 1.0, hazardKind: 'acid_pool', hazardRadius: 130, hazardDelay: 0.05, hazardDuration: 5.0, knockbackMult: 0.9, shake: 0.25, sfx: 'explosion', status: 'acid', statusDuration: 4.0 }
    ]
  },
  fire_breath: {
    signature: 'mon_fire_breath_v7_inferno_stream',
    beats: [
      { at: 0.2, kind: 'beam', damageShare: 0.3, beamKind: 'beam_line', beamWidth: 32, beamDuration: 0.2, shake: 0.25, sfx: 'explosion' },
      { at: 0.55, kind: 'beam', damageShare: 0.7, beamKind: 'beam_line', beamWidth: 38, beamDuration: 0.35, knockbackMult: 1.5, shake: 0.45, sfx: 'explosion', status: 'burn', statusDuration: 3.5 }
    ]
  },
  venom_spit: {
    signature: 'mon_venom_spit_v8_neurotoxin',
    beats: [
      { at: 0.3, kind: 'proj', damageShare: 1.0, projKind: 'venom_glob', projCount: 2, projSpread: 0.1, projSpeed: 500, projRadius: 9, aoeRadius: 55, shake: 0.15, sfx: 'explosion', status: 'poison', statusDuration: 4.5 }
    ]
  },
  rock_throw: {
    signature: 'mon_rock_throw_v9_boulder_launch',
    beats: [
      { at: 0.35, kind: 'proj', damageShare: 1.0, projKind: 'boulder', projCount: 1, projSpeed: 440, projRadius: 16, aoeRadius: 75, knockbackMult: 1.7, shake: 0.35, sfx: 'explosion', status: 'knockdown', statusDuration: 1.8 }
    ]
  },
  ice_breath: {
    signature: 'mon_ice_breath_v10_blizzard_frost',
    beats: [
      { at: 0.3, kind: 'beam', damageShare: 1.0, beamKind: 'beam_line', beamWidth: 35, beamDuration: 0.35, knockbackMult: 1.4, shake: 0.4, sfx: 'zap', status: 'freeze', statusDuration: 2.5 }
    ]
  },
  lightning_roar: {
    signature: 'mon_lightning_roar_v11_storm_discharge',
    beats: [
      { at: 0.35, kind: 'hazard', damageShare: 1.0, hazardKind: 'lightning_pillar', hazardRadius: 160, hazardDelay: 0.15, hazardDuration: 0.3, knockbackMult: 1.8, shake: 0.55, sfx: 'zap', status: 'shock', statusDuration: 3.0 }
    ]
  },
  earthquake: {
    signature: 'mon_earthquake_v12_continental_crush',
    beats: [
      { at: 0.4, kind: 'slam', damageShare: 1.0, knockbackMult: 2.2, aoeRadius: 240, shake: 0.8, sfx: 'explosion', status: 'stun', statusDuration: 2.0 }
    ]
  },
  magma_eruption: {
    signature: 'mon_magma_eruption_v13_volcanic_geyser',
    beats: [
      { at: 0.2, kind: 'buff', damageShare: 0.0, shake: 0.2 },
      { at: 0.65, kind: 'hazard', damageShare: 1.0, hazardKind: 'magma_pool', hazardRadius: 150, hazardDelay: 0.1, hazardDuration: 4.5, knockbackMult: 1.7, shake: 0.6, sfx: 'explosion', status: 'hellfire', statusDuration: 3.5 }
    ]
  },
  storm_surge: {
    signature: 'mon_storm_surge_v14_tempest_wave',
    beats: [
      { at: 0.3, kind: 'hazard', damageShare: 1.0, hazardKind: 'wind_cyclone', hazardRadius: 170, hazardDelay: 0.05, hazardDuration: 3.0, knockbackMult: 1.6, shake: 0.5, sfx: 'zap', status: 'cripple', statusDuration: 2.5 }
    ]
  },
  life_drain: {
    signature: 'mon_life_drain_v15_soul_siphon',
    beats: [
      { at: 0.2, kind: 'beam', damageShare: 0.4, beamKind: 'beam_line', beamWidth: 20, beamDuration: 0.2, lifestealRatio: 0.3, shake: 0.2, sfx: 'zap' },
      { at: 0.6, kind: 'beam', damageShare: 0.6, beamKind: 'beam_line', beamWidth: 24, beamDuration: 0.3, lifestealRatio: 0.5, shake: 0.35, sfx: 'zap', status: 'soul_drain', statusDuration: 3.0 }
    ]
  },
  berserk_charge: {
    signature: 'mon_berserk_charge_v16_gargantuan_stampede',
    continuousDash: { vx: 620, particle: 'shard', afterimageRate: 14 },
    beats: [
      { at: 0.2, kind: 'buff', damageShare: 0.0, unstoppableDuration: 2.0, shake: 0.2 },
      { at: 0.7, kind: 'slam', damageShare: 1.0, knockbackMult: 2.1, aoeRadius: 130, shake: 0.6, sfx: 'explosion', status: 'knockdown', statusDuration: 2.0 }
    ]
  },
  bone_crush: {
    signature: 'mon_bone_crush_v17_skull_shatter',
    beats: [
      { at: 0.35, kind: 'slash', damageShare: 1.0, knockbackMult: 1.9, aoeRadius: 95, shake: 0.5, sfx: 'hit', status: 'armor_break', statusDuration: 3.0 }
    ]
  },
  toxic_spores: {
    signature: 'mon_toxic_spores_v18_fungal_bloom',
    beats: [
      { at: 0.3, kind: 'hazard', damageShare: 1.0, hazardKind: 'spore_cloud', hazardRadius: 165, hazardDelay: 0.1, hazardDuration: 5.0, knockbackMult: 0.9, shake: 0.3, sfx: 'explosion', status: 'poison', statusDuration: 4.5 }
    ]
  },
  frost_slam: {
    signature: 'mon_frost_slam_v19_glacial_avalanche',
    beats: [
      { at: 0.4, kind: 'slam', damageShare: 1.0, knockbackMult: 2.0, aoeRadius: 180, shake: 0.65, sfx: 'explosion', status: 'freeze', statusDuration: 2.5 }
    ]
  },
  abyssal_maw: {
    signature: 'mon_abyssal_maw_v20_void_devour',
    beats: [
      { at: 0.35, kind: 'hazard', damageShare: 1.0, hazardKind: 'abyssal_maw_trap', hazardRadius: 150, hazardDelay: 0.15, hazardDuration: 0.35, knockbackMult: 1.8, lifestealRatio: 0.4, shake: 0.6, sfx: 'explosion', status: 'shadow_bind', statusDuration: 2.5 }
    ]
  }
};

// Ensure EVERY style (including any unlisted dynamic evolution styles) has a 100% unique entry guaranteed!
let autoCounter = 1;
export function getChoreographyForSpecial(sp: SpecialAttackDef, evolutionStage: number): SpecialChoreoEntry {
  const key = sp.style || sp.id;
  let base = SPECIAL_CHOREOGRAPHY[key];
  if (!base) {
    base = {
      signature: `auto_dyn_${key}_sig_${autoCounter++}`,
      beats: [
        { at: 0.25, kind: 'slash', damageShare: 0.5, knockbackMult: 1.3, aoeRadius: 85, shake: 0.2, sfx: 'slash' },
        { at: 0.7, kind: 'slam', damageShare: 0.5, knockbackMult: 1.9, aoeRadius: 110, shake: 0.45, sfx: 'explosion', status: 'armor_break', statusDuration: 2.2 }
      ]
    };
    SPECIAL_CHOREOGRAPHY[key] = base;
  }

  if (evolutionStage > 1) {
    return {
      signature: `${base.signature}_evo${evolutionStage}`,
      continuousDash: base.continuousDash,
      beats: [
        ...base.beats,
        {
          at: 0.88,
          kind: 'hazard',
          damageShare: 0.3,
          hazardKind: 'meteor',
          hazardRadius: 95,
          hazardDelay: 0.05,
          hazardDuration: 0.25,
          knockbackMult: 1.6,
          shake: 0.4,
          sfx: 'explosion',
          status: 'knockdown',
          statusDuration: 1.5
        }
      ]
    };
  }

  return base;
}
