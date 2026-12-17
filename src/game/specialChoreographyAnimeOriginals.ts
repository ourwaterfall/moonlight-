import type { SpecialBeatSpec, SpecialChoreoEntry } from './specialChoreography';
import type { SpecialVisualStyle } from './types';

type Beat = SpecialBeatSpec;

const ult = (
  signature: string,
  poseAs: SpecialVisualStyle,
  beats: Beat[],
  continuousDash?: SpecialChoreoEntry['continuousDash']
): SpecialChoreoEntry => ({
  signature,
  poseAs,
  cinematic: true,
  beats,
  continuousDash,
});

export const ANIME_ORIGINALS_CHOREOGRAPHY: Partial<Record<SpecialVisualStyle, SpecialChoreoEntry>> = {
  // 1. Aurel Vane (inspired by Son Goku)
  vane_pole_vault: {
    signature: 'vane_vaulting_pole_lash',
    poseAs: 'launcher_slam',
    beats: [
      { at: 0.02, kind: 'leap', damageShare: 0, vy: -420, vx: 300, vfx: 'sparks' },
      { at: 0.3, kind: 'slash', damageShare: 0.45, radius: 135, slashKind: 'sweep', sfx: 'slash', vfx: 'ring' },
      { at: 0.65, kind: 'lift', damageShare: 0.55, radius: 150, vy: -560, status: 'wind_shear', statusDuration: 1.8, shake: 0.4, sfx: 'hit', vfx: 'starburst' },
    ],
  },
  vane_dawn_volley: {
    signature: 'vane_dawn_palm_volley',
    poseAs: 'blink_ember',
    beats: [
      { at: 0.08, kind: 'proj', damageShare: 0.55, projKind: 'force_ball', projCount: 3, projSpread: 0.16, projSpeed: 640, projRadius: 12, status: 'burn', statusDuration: 1.8, sfx: 'zap', vfx: 'embers' },
      { at: 0.48, kind: 'blink', damageShare: 0.45, blinkMode: 'behind', slashKind: 'backhand', radius: 115, shake: 0.35, sfx: 'hit', vfx: 'starburst' },
    ],
  },
  vane_sunchord: {
    signature: 'vane_sunchord_resonance',
    poseAs: 'railbeam',
    beats: [
      { at: 0.05, kind: 'buff', damageShare: 0, haste: 2.0, vfx: 'ring', sfx: 'magic' },
      { at: 0.28, kind: 'beam', damageShare: 0.75, beamWidth: 34, beamDuration: 0.42, knockbackMult: 1.25, status: 'knockdown', statusDuration: 1.6, shake: 0.6, hitstop: 0.08, sfx: 'explosion', vfx: 'lightning' },
      { at: 0.62, kind: 'proj', damageShare: 0.25, projKind: 'light_spear', projSpeed: 780, projRadius: 14, piercing: true, vfx: 'sparks' },
    ],
  },
  ult_vane_zenith: ult('vane_ult_zenith_starburst', 'solar_nova', [
    { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3.5, invuln: 0.8, vfx: 'ring', sfx: 'roar' },
    { at: 0.1, kind: 'blink', damageShare: 0, blinkMode: 'above', vfx: 'sparks' },
    { at: 0.3, kind: 'rain', damageShare: 0.35, allEnemies: true, hazardKind: 'lightning_pillar', count: 2, spacing: 80, radius: 68, hazardDelay: 0.25, hazardDuration: 0.4, vfx: 'starburst', sfx: 'zap' },
    { at: 0.65, kind: 'slam', damageShare: 0.65, radius: 360, knockbackMult: 1.35, status: 'stun', statusDuration: 1.8, shake: 0.9, hitstop: 0.13, sfx: 'explosion', vfx: 'pillar' },
  ]),

  // 2. Veyran Korr (inspired by Vegeta)
  korr_sovereign_rush: {
    signature: 'korr_sovereign_gauntlet',
    poseAs: 'crusader_ram',
    continuousDash: { vx: 420, particle: 'spark', afterimageRate: 10, hitRadius: 86, damageShare: 0.55 },
    beats: [
      { at: 0, kind: 'buff', damageShare: 0, unstoppable: 1.4, vfx: 'lightning', sfx: 'roar' },
      { at: 0.72, kind: 'slash', damageShare: 0.45, radius: 130, slashKind: 'uppercut', knockbackMult: 1.25, status: 'armor_break', statusDuration: 2.2, shake: 0.5, hitstop: 0.06, sfx: 'hit', vfx: 'starburst' },
    ],
  },
  korr_starfall_salvo: {
    signature: 'korr_starfall_salvo',
    poseAs: 'fireball_volley',
    beats: [
      { at: 0.1, kind: 'proj', damageShare: 0.45, projKind: 'purple_orb', projCount: 4, projSpread: 0.2, projSpeed: 640, projRadius: 11, sfx: 'zap', vfx: 'embers' },
      { at: 0.45, kind: 'proj', damageShare: 0.55, projKind: 'spark_orb', projCount: 5, projSpread: 0.24, projSpeed: 680, projRadius: 11, status: 'burn', statusDuration: 2.2, sfx: 'explosion', vfx: 'sparks' },
    ],
  },
  korr_gravity_crush: {
    signature: 'korr_royal_gravity_crush',
    poseAs: 'earthshaker',
    beats: [
      { at: 0.08, kind: 'hazard', damageShare: 0.45, atTarget: true, hazardKind: 'gravity_well', radius: 130, hazardDelay: 0.25, hazardDuration: 2.2, status: 'cripple', statusDuration: 2.2, vfx: 'glyphs', sfx: 'warp' },
      { at: 0.48, kind: 'leap', damageShare: 0, vy: -480, vx: 380 },
      { at: 0.8, kind: 'slam', damageShare: 0.55, radius: 145, knockbackMult: 1.2, shake: 0.65, hitstop: 0.07, sfx: 'explosion', vfx: 'shards' },
    ],
  },
  ult_korr_astral_flare: ult('korr_ult_astral_pride_cannon', 'tempest_beam', [
    { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3.2, haste: 2.4, vfx: 'lightning', sfx: 'roar' },
    { at: 0.22, kind: 'beam', damageShare: 0.5, beamWidth: 42, beamDuration: 0.45, status: 'armor_break', statusDuration: 3.0, shake: 0.7, sfx: 'explosion', vfx: 'lightning' },
    { at: 0.62, kind: 'beam', damageShare: 0.5, beamWidth: 58, beamDuration: 0.5, knockbackMult: 1.4, shake: 0.95, hitstop: 0.14, sfx: 'explosion', vfx: 'pillar' },
  ]),

  // 3. Calen Vey (inspired by Gohan)
  calen_flash_step: {
    signature: 'calen_scholar_flash_step',
    poseAs: 'dash_slash',
    beats: [
      { at: 0, kind: 'counter', damageShare: 1.0, window: 1.05, slashKind: 'counter', knockbackMult: 1.2, status: 'stun', statusDuration: 1.2, shake: 0.45, hitstop: 0.08, sfx: 'slash', vfx: 'ring' },
    ],
  },
  calen_surge_wave: {
    signature: 'calen_latent_surge_wave',
    poseAs: 'crescent_wave',
    beats: [
      { at: 0.1, kind: 'leap', damageShare: 0, vy: -340, vx: 300, vfx: 'sparks' },
      { at: 0.45, kind: 'slash', damageShare: 0.45, radius: 130, slashKind: 'overhead', sfx: 'slash', vfx: 'ring' },
      { at: 0.52, kind: 'proj', damageShare: 0.55, projKind: 'ground_wave', projSpeed: 620, projRadius: 24, piercing: true, status: 'armor_break', statusDuration: 1.8, sfx: 'explosion', vfx: 'shards' },
    ],
  },
  calen_emerald_gale: {
    signature: 'calen_emergent_gale',
    poseAs: 'tornado_kick',
    beats: [
      { at: 0.12, kind: 'slash', damageShare: 0.4, radius: 120, slashKind: 'uppercut', sfx: 'hit', vfx: 'sparks' },
      { at: 0.25, kind: 'lift', damageShare: 0.15, radius: 140, vy: -600, status: 'wind_shear', statusDuration: 2.0 },
      { at: 0.65, kind: 'beam', damageShare: 0.45, beamWidth: 26, beamDuration: 0.35, shake: 0.5, sfx: 'zap', vfx: 'starburst' },
    ],
  },
  ult_calen_horizon: ult('calen_ult_awakened_horizon', 'railbeam', [
    { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3.0, shield: 2.5, vfx: 'sparks', sfx: 'roar' },
    { at: 0.2, kind: 'roar', damageShare: 0.2, radius: 280, knockbackMult: 0.9, vfx: 'ring', sfx: 'magic' },
    { at: 0.45, kind: 'beam', damageShare: 0.45, beamWidth: 36, beamDuration: 0.4, status: 'armor_break', statusDuration: 2.8, shake: 0.65, sfx: 'zap', vfx: 'lightning' },
    { at: 0.72, kind: 'beam', damageShare: 0.35, beamWidth: 52, beamDuration: 0.45, knockbackMult: 1.35, shake: 0.9, hitstop: 0.12, sfx: 'explosion', vfx: 'pillar' },
  ]),

  // 4. Zuri En (inspired by Piccolo)
  zuri_coiled_lash: {
    signature: 'zuri_coiled_arm_lash',
    poseAs: 'chain_hook',
    beats: [
      { at: 0.12, kind: 'proj', damageShare: 0.55, projKind: 'green_orb', projSpeed: 760, projRadius: 14, returning: true, status: 'daze', statusDuration: 1.8, sfx: 'slash', vfx: 'ring' },
      { at: 0.55, kind: 'pull', damageShare: 0.45, radius: 460, pullStrength: 740, sfx: 'hit', vfx: 'sparks' },
    ],
  },
  zuri_drill_lance: {
    signature: 'zuri_spiral_drill_lance',
    poseAs: 'railbeam',
    beats: [
      { at: 0.08, kind: 'buff', damageShare: 0, vfx: 'runes', sfx: 'magic' },
      { at: 0.35, kind: 'beam', damageShare: 0.7, beamWidth: 22, beamDuration: 0.42, knockbackMult: 1.3, status: 'armor_break', statusDuration: 2.4, shake: 0.6, hitstop: 0.08, sfx: 'zap', vfx: 'lightning' },
      { at: 0.45, kind: 'proj', damageShare: 0.3, projKind: 'light_spear', projSpeed: 920, projRadius: 13, piercing: true, vfx: 'sparks' },
    ],
  },
  zuri_tri_echo: {
    signature: 'zuri_tri_echo_split',
    poseAs: 'soul_wisps',
    beats: [
      { at: 0.1, kind: 'clone', damageShare: 0.35, count: 2, vfx: 'runes', sfx: 'warp' },
      { at: 0.45, kind: 'proj', damageShare: 0.65, projKind: 'green_orb', projCount: 5, radial: true, projSpeed: 480, projRadius: 11, homing: true, status: 'silence', statusDuration: 2.0, sfx: 'magic', vfx: 'glyphs' },
    ],
  },
  ult_zuri_world_chime: ult('zuri_ult_world_chime_judgment', 'static_halo', [
    { at: 0.05, kind: 'buff', damageShare: 0, unstoppable: 3.0, shield: 3.0, vfx: 'runes', sfx: 'magic' },
    { at: 0.18, kind: 'rain', damageShare: 0.35, allEnemies: true, hazardKind: 'sigil_ring', count: 1, radius: 105, hazardDelay: 0.4, hazardDuration: 0.5, status: 'silence', statusDuration: 2.8, vfx: 'runes' },
    { at: 0.68, kind: 'roar', damageShare: 0.65, radius: 520, knockbackMult: 1.3, status: 'silence', statusDuration: 2.8, shake: 0.85, hitstop: 0.12, sfx: 'explosion', vfx: 'ring' },
  ]),

  // 5. Serakai (inspired by Frieza)
  serakai_pinpoint: {
    signature: 'serakai_pinpoint_star_ray',
    poseAs: 'eyebeam',
    beats: [
      { at: 0.15, kind: 'beam', damageShare: 0.5, beamWidth: 14, beamDuration: 0.22, status: 'bleed', statusDuration: 2.2, sfx: 'zap', vfx: 'sparks' },
      { at: 0.6, kind: 'beam', damageShare: 0.5, beamWidth: 16, beamDuration: 0.24, status: 'bleed', statusDuration: 2.2, shake: 0.35, sfx: 'zap', vfx: 'starburst' },
    ],
  },
  serakai_saw_halo: {
    signature: 'serakai_orbiting_razor_halo',
    poseAs: 'lance_throw',
    beats: [
      { at: 0.15, kind: 'proj', damageShare: 0.55, projKind: 'razor_glaive', projCount: 2, projSpread: 0.18, projSpeed: 680, projRadius: 15, returning: true, piercing: true, status: 'hemorrhage', statusDuration: 2.2, sfx: 'slash', vfx: 'sparks' },
      { at: 0.6, kind: 'proj', damageShare: 0.45, projKind: 'razor_glaive', projSpeed: 740, projRadius: 16, piercing: true, sfx: 'slash', vfx: 'ring' },
    ],
  },
  serakai_tele_crush: {
    signature: 'serakai_imperial_tele_grip',
    poseAs: 'void_vortex',
    beats: [
      { at: 0.1, kind: 'lift', damageShare: 0.35, radius: 240, atTarget: true, vy: -520, status: 'tele_hold', statusDuration: 2.4, sfx: 'warp', vfx: 'glyphs' },
      { at: 0.65, kind: 'slam', damageShare: 0.65, atTarget: true, radius: 130, shake: 0.65, hitstop: 0.08, sfx: 'explosion', vfx: 'shards' },
    ],
  },
  ult_serakai_cold_star: ult('serakai_ult_cold_star_collapse', 'orbital_strike', [
    { at: 0.05, kind: 'buff', damageShare: 0, invuln: 0.8, vfx: 'glyphs', sfx: 'warp' },
    { at: 0.18, kind: 'rain', damageShare: 0.45, allEnemies: true, hazardKind: 'omega_meteor', count: 1, radius: 130, hazardDelay: 0.55, hazardDuration: 0.6, status: 'burn', statusDuration: 3.0, vfx: 'embers', sfx: 'explosion' },
    { at: 0.7, kind: 'roar', damageShare: 0.4, radius: 680, knockbackMult: 1.35, shake: 0.95, hitstop: 0.14, sfx: 'explosion', vfx: 'starburst' },
    { at: 0.74, kind: 'proj', damageShare: 0.15, projKind: 'purple_orb', projCount: 10, radial: true, projSpeed: 540, projRadius: 12, vfx: 'sparks' },
  ]),

  // 6. MYX-4 (inspired by Cell)
  myx_stinger_drain: {
    signature: 'myx_bio_stinger_drain',
    poseAs: 'vampire_bite',
    beats: [
      { at: 0.08, kind: 'leap', damageShare: 0, vy: -260, vx: 380 },
      { at: 0.45, kind: 'infest', damageShare: 1.0, radius: 145, status: 'poison', statusDuration: 3.0, sfx: 'hit', vfx: 'ink' },
    ],
  },
  myx_lattice_mirror: {
    signature: 'myx_chimera_replicate',
    poseAs: 'nm_void_possess',
    beats: [
      { at: 0.12, kind: 'summon', damageShare: 0.45, projKind: 'crawler', count: 3, projSpeed: 340, projRadius: 12, vfx: 'sparks', sfx: 'warp' },
      { at: 0.48, kind: 'mimic', damageShare: 0.55 },
    ],
  },
  myx_cyclone_burst: {
    signature: 'myx_lattice_cyclone',
    poseAs: 'whirlwind',
    beats: [
      { at: 0.1, kind: 'hazard', damageShare: 0.4, hazardKind: 'wind_cyclone', radius: 150, hazardDelay: 0.1, hazardDuration: 1.4, status: 'shock', statusDuration: 2.0, vfx: 'lightning' },
      { at: 0.45, kind: 'lift', damageShare: 0.6, radius: 180, vy: -580, shake: 0.5, sfx: 'zap', vfx: 'ring' },
    ],
  },
  ult_myx_omega_core: ult('myx_ult_perfected_core_nova', 'dragon_fire', [
    { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3.2, shield: 2.6, vfx: 'lightning', sfx: 'roar' },
    { at: 0.2, kind: 'rain', damageShare: 0.4, allEnemies: true, hazardKind: 'acid_pool', count: 2, spacing: 70, radius: 68, hazardDelay: 0.25, hazardDuration: 2.2, status: 'acid', statusDuration: 3.0, vfx: 'shards' },
    { at: 0.62, kind: 'beam', damageShare: 0.6, beamWidth: 46, beamDuration: 0.5, knockbackMult: 1.35, shake: 0.9, hitstop: 0.12, sfx: 'explosion', vfx: 'pillar' },
  ]),

  // 7. Gumori (inspired by Majin Buu)
  gumori_rubber_rebound: {
    signature: 'gumori_rubber_meteor_bounce',
    poseAs: 'bull_stampede',
    continuousDash: { vx: 440, particle: 'spark', afterimageRate: 10, hitRadius: 90, damageShare: 0.6 },
    beats: [
      { at: 0.05, kind: 'buff', damageShare: 0, unstoppable: 1.8, vfx: 'ring', sfx: 'roar' },
      { at: 0.5, kind: 'slam', damageShare: 0.4, radius: 145, knockbackMult: 1.25, status: 'knockdown', statusDuration: 1.6, shake: 0.55, sfx: 'explosion', vfx: 'confetti' },
    ],
  },
  gumori_sugar_spark: {
    signature: 'gumori_sweet_hex_volley',
    poseAs: 'fireball_volley',
    beats: [
      { at: 0.15, kind: 'proj', damageShare: 0.6, projKind: 'spark_orb', projCount: 4, projSpread: 0.2, projSpeed: 540, projRadius: 11, homing: true, status: 'sleep', statusDuration: 1.6, sfx: 'magic', vfx: 'confetti' },
      { at: 0.6, kind: 'beam', damageShare: 0.4, beamWidth: 20, beamDuration: 0.26, status: 'sleep', statusDuration: 1.6, sfx: 'zap', vfx: 'starburst' },
    ],
  },
  gumori_vapor_mend: {
    signature: 'gumori_pink_vapor_reform',
    poseAs: 'bastion_heal',
    beats: [
      { at: 0.05, kind: 'buff', damageShare: 0, heal: 0.15, invuln: 0.65, cleanse: true, sfx: 'heal', vfx: 'smoke' },
      { at: 0.55, kind: 'blink', damageShare: 1.0, blinkMode: 'behind', slashKind: 'slam', radius: 135, status: 'daze', statusDuration: 1.8, shake: 0.45, sfx: 'explosion', vfx: 'ring' },
    ],
  },
  ult_gumori_pink_tempest: ult('gumori_ult_pink_bubble_tempest', 'meteor_call', [
    { at: 0.05, kind: 'roar', damageShare: 0.15, radius: 360, status: 'daze', statusDuration: 2.6, vfx: 'confetti', sfx: 'roar' },
    { at: 0.25, kind: 'rain', damageShare: 0.5, allEnemies: true, hazardKind: 'storm_field', count: 3, spacing: 75, radius: 70, hazardDelay: 0.25, hazardDuration: 1.2, vfx: 'confetti', sfx: 'explosion' },
    { at: 0.72, kind: 'proj', damageShare: 0.35, projKind: 'spark_orb', projCount: 12, radial: true, projSpeed: 540, projRadius: 13, homing: true, shake: 0.85, hitstop: 0.1, sfx: 'explosion', vfx: 'starburst' },
  ]),

  // 8. Tala Voss (inspired by Future Trunks)
  tala_flash_draw: {
    signature: 'tala_rift_flash_draw',
    poseAs: 'shadow_step',
    beats: [
      { at: 0.08, kind: 'blink', damageShare: 0.45, blinkMode: 'behind', slashKind: 'slash', radius: 120, status: 'bleed', statusDuration: 2.2, sfx: 'slash', vfx: 'sparks' },
      { at: 0.55, kind: 'slash', damageShare: 0.55, radius: 135, slashKind: 'overhead', knockbackMult: 1.2, shake: 0.45, hitstop: 0.06, sfx: 'slash', vfx: 'embers' },
    ],
  },
  tala_chrono_cage: {
    signature: 'tala_chrono_stasis_seal',
    poseAs: 'stone_gaze',
    beats: [
      { at: 0.15, kind: 'hazard', damageShare: 0.7, atTarget: true, hazardKind: 'stasis_dome', radius: 115, hazardDelay: 0.2, hazardDuration: 2.4, status: 'tele_hold', statusDuration: 2.2, vfx: 'runes', sfx: 'warp' },
      { at: 0.6, kind: 'proj', damageShare: 0.3, projKind: 'spirit_slash', projSpeed: 740, projRadius: 15, piercing: true, sfx: 'slash' },
    ],
  },
  tala_blazing_rain: {
    signature: 'tala_silver_edge_rain',
    poseAs: 'storm_call',
    beats: [
      { at: 0.15, kind: 'rain', damageShare: 0.7, allEnemies: true, hazardKind: 'lightning_pillar', count: 3, spacing: 65, radius: 60, hazardDelay: 0.25, hazardDuration: 0.4, status: 'burn', statusDuration: 2.0, sfx: 'zap', vfx: 'pillar' },
      { at: 0.7, kind: 'slash', damageShare: 0.3, radius: 130, slashKind: 'spin', sfx: 'slash', vfx: 'embers' },
    ],
  },
  ult_tala_rift_finale: ult('tala_ult_rift_severing_finale', 'guillotine_chop', [
    { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3.0, invuln: 0.6, vfx: 'sparks', sfx: 'magic' },
    { at: 0.22, kind: 'blink', damageShare: 0.25, blinkMode: 'front', slashKind: 'uppercut', radius: 135, sfx: 'slash', vfx: 'starburst' },
    { at: 0.58, kind: 'slash', damageShare: 0.45, radius: 180, slashKind: 'overhead', knockbackMult: 1.4, status: 'armor_break', statusDuration: 2.8, shake: 0.9, hitstop: 0.14, sfx: 'explosion', vfx: 'shards' },
    { at: 0.64, kind: 'proj', damageShare: 0.3, projKind: 'ground_wave', projCount: 2, projSpread: 0.24, projSpeed: 700, projRadius: 24, piercing: true, vfx: 'sparks' },
  ]),

  // 9. Axi-9 (inspired by Android 18)
  axi_impulse_kick: {
    signature: 'axi_zero_decay_impulse',
    poseAs: 'thunderclap_dash',
    continuousDash: { vx: 450, particle: 'spark', afterimageRate: 12, hitRadius: 80, damageShare: 0.5 },
    beats: [
      { at: 0.45, kind: 'slash', damageShare: 0.25, radius: 115, slashKind: 'kick', sfx: 'hit', vfx: 'sparks' },
      { at: 0.8, kind: 'slash', damageShare: 0.25, radius: 125, slashKind: 'dropkick', knockbackMult: 1.2, status: 'armor_break', statusDuration: 2.0, shake: 0.45, sfx: 'hit', vfx: 'ring' },
    ],
  },
  axi_barrier_counter: {
    signature: 'axi_photon_barrier_counter',
    poseAs: 'bastion_heal',
    beats: [
      { at: 0, kind: 'counter', damageShare: 1.0, window: 1.1, slashKind: 'counter', knockbackMult: 1.25, status: 'shock', statusDuration: 2.0, shake: 0.5, hitstop: 0.07, sfx: 'zap', vfx: 'ring' },
    ],
  },
  axi_photon_fan: {
    signature: 'axi_arcing_photon_fan',
    poseAs: 'backflip_scatter',
    beats: [
      { at: 0.1, kind: 'leap', damageShare: 0, vy: -260, vx: -180 },
      { at: 0.35, kind: 'proj', damageShare: 1.0, projKind: 'razor_glaive', projCount: 5, projSpread: 0.2, projSpeed: 640, projRadius: 11, homing: true, status: 'shock', statusDuration: 2.2, sfx: 'zap', vfx: 'sparks' },
    ],
  },
  ult_axi_infinite_cascade: ult('axi_ult_infinite_cascade', 'railbeam', [
    { at: 0, kind: 'buff', damageShare: 0, haste: 3.5, shield: 2.5, vfx: 'ring', sfx: 'zap' },
    { at: 0.22, kind: 'proj', damageShare: 0.35, projKind: 'razor_glaive', projCount: 8, radial: true, projSpeed: 620, projRadius: 12, piercing: true, sfx: 'slash', vfx: 'sparks' },
    { at: 0.56, kind: 'beam', damageShare: 0.65, beamWidth: 40, beamDuration: 0.45, knockbackMult: 1.3, status: 'shock', statusDuration: 2.8, shake: 0.85, hitstop: 0.12, sfx: 'explosion', vfx: 'lightning' },
  ]),

  // 10. Brakka Orr (inspired by Broly)
  brakka_shackle_dash: {
    signature: 'brakka_shackle_breaker_stampede',
    poseAs: 'bull_stampede',
    continuousDash: { vx: 380, particle: 'dust', afterimageRate: 8, hitRadius: 96, damageShare: 0.65 },
    beats: [
      { at: 0, kind: 'buff', damageShare: 0, unstoppable: 3.0, shield: 2.0, vfx: 'smoke', sfx: 'roar' },
      { at: 0.8, kind: 'slam', damageShare: 0.35, radius: 155, knockbackMult: 1.35, status: 'knockdown', statusDuration: 1.8, shake: 0.7, hitstop: 0.08, sfx: 'explosion', vfx: 'shards' },
    ],
  },
  brakka_crater_drag: {
    signature: 'brakka_crater_wall_slam',
    poseAs: 'colossus_throw',
    beats: [
      { at: 0.15, kind: 'grab', damageShare: 0.45, radius: 125, vx: 520, vy: -420, knockbackMult: 1.3, status: 'armor_break', statusDuration: 2.4, sfx: 'hit', vfx: 'shards' },
      { at: 0.65, kind: 'slam', damageShare: 0.55, atTarget: true, radius: 145, shake: 0.75, hitstop: 0.09, sfx: 'explosion', vfx: 'starburst' },
    ],
  },
  brakka_seismic_roar: {
    signature: 'brakka_overload_roar',
    poseAs: 'fear_howl',
    beats: [
      { at: 0.1, kind: 'buff', damageShare: 0, unstoppable: 2.5, vfx: 'ring', sfx: 'roar' },
      { at: 0.3, kind: 'roar', damageShare: 0.6, radius: 290, knockbackMult: 1.3, status: 'rage', statusDuration: 3.0, shake: 0.75, sfx: 'explosion', vfx: 'lightning' },
      { at: 0.55, kind: 'proj', damageShare: 0.4, projKind: 'green_orb', projCount: 8, radial: true, projSpeed: 540, projRadius: 12, vfx: 'shards' },
    ],
  },
  ult_brakka_cataclysm: ult('brakka_ult_cataclysmic_overload', 'earthshaker', [
    { at: 0, kind: 'buff', damageShare: 0, unstoppable: 4.0, shield: 3.0, vfx: 'lightning', sfx: 'roar' },
    { at: 0.2, kind: 'rain', damageShare: 0.4, allEnemies: true, hazardKind: 'meteor_pillar', count: 3, spacing: 70, radius: 75, hazardDelay: 0.3, hazardDuration: 0.5, status: 'knockdown', statusDuration: 2.8, vfx: 'shards', sfx: 'explosion' },
    { at: 0.65, kind: 'slam', damageShare: 0.4, radius: 380, knockbackMult: 1.4, shake: 1.0, hitstop: 0.14, sfx: 'explosion', vfx: 'pillar' },
    { at: 0.72, kind: 'proj', damageShare: 0.2, projKind: 'ground_wave', projCount: 2, projSpread: 0.5, projSpeed: 640, projRadius: 26, piercing: true },
  ]),

  // 11. Rillo Venn (inspired by Gotenks)
  rillo_sprite_tag: {
    signature: 'rillo_phantom_sprite_tag',
    poseAs: 'soul_wisps',
    beats: [
      { at: 0.15, kind: 'summon', damageShare: 0.55, projKind: 'piper_drone', count: 3, projSpeed: 320, projRadius: 11, status: 'daze', statusDuration: 1.8, vfx: 'confetti', sfx: 'magic' },
      { at: 0.55, kind: 'proj', damageShare: 0.45, projKind: 'soul_wisp', projCount: 3, projSpread: 0.22, projSpeed: 560, projRadius: 11, homing: true, sfx: 'zap' },
    ],
  },
  rillo_kite_ring: {
    signature: 'rillo_spinning_kite_ring',
    poseAs: 'vine_snare',
    beats: [
      { at: 0.15, kind: 'proj', damageShare: 0.55, projKind: 'web_net', projCount: 2, projSpread: 0.15, projSpeed: 640, projRadius: 14, status: 'root', statusDuration: 2.0, sfx: 'magic', vfx: 'ring' },
      { at: 0.55, kind: 'hazard', damageShare: 0.45, atTarget: true, hazardKind: 'sigil_ring', radius: 95, hazardDelay: 0.2, hazardDuration: 1.8, status: 'root', statusDuration: 2.0, vfx: 'sparks' },
    ],
  },
  rillo_meteor_drop: {
    signature: 'rillo_showoff_meteor_drop',
    poseAs: 'gargoyle_drop',
    beats: [
      { at: 0, kind: 'blink', damageShare: 0, blinkMode: 'above', vfx: 'confetti' },
      { at: 0.55, kind: 'slam', damageShare: 1.0, radius: 145, knockbackMult: 1.2, status: 'burn', statusDuration: 1.8, shake: 0.65, hitstop: 0.08, sfx: 'explosion', vfx: 'starburst' },
    ],
  },
  ult_rillo_mischief_nova: ult('rillo_ult_supernova_mischief', 'meteor_call', [
    { at: 0.08, kind: 'summon', damageShare: 0.35, projKind: 'piper_drone', count: 6, projSpeed: 340, projRadius: 12, vfx: 'confetti', sfx: 'magic' },
    { at: 0.38, kind: 'rain', damageShare: 0.4, allEnemies: true, hazardKind: 'storm_field', count: 3, spacing: 70, radius: 70, hazardDelay: 0.25, hazardDuration: 0.9, status: 'daze', statusDuration: 2.6, vfx: 'confetti', sfx: 'explosion' },
    { at: 0.78, kind: 'roar', damageShare: 0.25, radius: 360, knockbackMult: 1.3, shake: 0.85, hitstop: 0.1, sfx: 'explosion', vfx: 'starburst' },
  ]),

  // 12. Oryx Ten (inspired by Beerus)
  oryx_flick: {
    signature: 'oryx_flick_of_dismissal',
    poseAs: 'lightning_palm',
    beats: [
      { at: 0, kind: 'counter', damageShare: 1.0, window: 1.15, slashKind: 'counter', knockbackMult: 1.35, status: 'armor_break', statusDuration: 2.2, shake: 0.6, hitstop: 0.09, sfx: 'explosion', vfx: 'ring' },
    ],
  },
  oryx_ruin_sphere: {
    signature: 'oryx_sphere_of_ruin',
    poseAs: 'void_vortex',
    beats: [
      { at: 0.1, kind: 'pull', damageShare: 0.25, radius: 420, pullStrength: 620, vfx: 'glyphs', sfx: 'warp' },
      { at: 0.35, kind: 'hazard', damageShare: 0.75, atTarget: true, hazardKind: 'void_vortex', radius: 135, hazardDelay: 0.3, hazardDuration: 1.6, status: 'curse', statusDuration: 2.6, shake: 0.7, hitstop: 0.08, sfx: 'explosion', vfx: 'ink' },
    ],
  },
  oryx_yawn_step: {
    signature: 'oryx_drowsy_sidestep',
    poseAs: 'shadow_step',
    beats: [
      { at: 0.05, kind: 'buff', damageShare: 0, invuln: 0.45, vfx: 'glyphs' },
      { at: 0.4, kind: 'blink', damageShare: 0.55, blinkMode: 'behind', slashKind: 'backhand', radius: 120, status: 'weakness', statusDuration: 2.4, sfx: 'hit', vfx: 'ring' },
      { at: 0.72, kind: 'roar', damageShare: 0.45, radius: 220, status: 'weakness', statusDuration: 2.4, sfx: 'magic', vfx: 'glyphs' },
    ],
  },
  ult_oryx_unmaking: ult('oryx_ult_decree_of_unmaking', 'solar_nova', [
    { at: 0.05, kind: 'buff', damageShare: 0, unstoppable: 3.5, invuln: 0.9, vfx: 'glyphs', sfx: 'warp' },
    { at: 0.2, kind: 'rain', damageShare: 0.45, allEnemies: true, hazardKind: 'omega_meteor', count: 1, radius: 150, hazardDelay: 0.55, hazardDuration: 0.65, status: 'curse', statusDuration: 3.2, vfx: 'ink', sfx: 'explosion' },
    { at: 0.75, kind: 'roar', damageShare: 0.55, radius: 740, knockbackMult: 1.4, status: 'curse', statusDuration: 3.2, shake: 1.0, hitstop: 0.14, sfx: 'explosion', vfx: 'madness' },
  ]),
};
