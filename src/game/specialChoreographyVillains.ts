import type { SpecialChoreoEntry } from './specialChoreography';
import type { SpecialVisualStyle } from './types';

/** Beat choreography for all 48 specials and ultimates of the 12 original villains. */
export const VILLAIN_CHOREOGRAPHY: Partial<Record<SpecialVisualStyle, SpecialChoreoEntry>> = {
  // 1. Vesper Kain
  kain_eclipse_lunge: {
    signature: 'vesper_kain_eclipse_lunge',
    poseAs: 'dash_slash',
    continuousDash: {
      vx: 500,
      particle: 'smoke',
      afterimageRate: 11,
      hitRadius: 72,
      damageShare: 0.45,
    },
    beats: [
      { at: 0.08, kind: 'hazard', damageShare: 0.15, hazardKind: 'eclipse_shroud', radius: 95, hazardDelay: 0.04, hazardDuration: 1.2, status: 'blind', statusDuration: 1.6, vfx: 'smoke' },
      { at: 0.62, kind: 'slash', damageShare: 0.4, radius: 135, slashKind: 'thrust', knockbackMult: 1.15, status: 'bleed', statusDuration: 2.8, sfx: 'slash', vfx: 'embers' },
    ],
  },
  kain_dusk_riposte: {
    signature: 'vesper_kain_dusk_riposte',
    poseAs: 'shadow_step',
    beats: [
      { at: 0.02, kind: 'counter', damageShare: 0.75, window: 0.95, slashKind: 'thrust', status: 'blind', statusDuration: 2.2, sfx: 'slash', vfx: 'ink' },
      { at: 0.55, kind: 'blink', damageShare: 0.25, blinkMode: 'behind', slashKind: 'backhand', radius: 105, status: 'mark', statusDuration: 2.6, sfx: 'warp', vfx: 'sparks' },
    ],
  },
  kain_veil_step: {
    signature: 'vesper_kain_veil_step',
    poseAs: 'blink_ember',
    beats: [
      { at: 0.06, kind: 'buff', damageShare: 0, stealth: 0.85, haste: 1.2, vfx: 'smoke', sfx: 'warp' },
      { at: 0.34, kind: 'blink', damageShare: 0.45, blinkMode: 'behind', slashKind: 'uppercut', radius: 120, status: 'mark', statusDuration: 3.0, sfx: 'slash', vfx: 'shards' },
      { at: 0.7, kind: 'lift', damageShare: 0.55, radius: 130, vy: -460, status: 'bleed', statusDuration: 2.2, shake: 0.35, sfx: 'hit', vfx: 'starburst' },
    ],
  },
  ult_kain_umbra_eclipse: {
    signature: 'vesper_kain_ult_total_eclipse',
    poseAs: 'dash_slash',
    cinematic: true,
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 2.8, invuln: 0.75, vfx: 'smoke', sfx: 'warp' },
      { at: 0.12, kind: 'hazard', damageShare: 0.2, atTarget: true, hazardKind: 'eclipse_shroud', radius: 200, hazardDelay: 0.05, hazardDuration: 1.8, status: 'blind', statusDuration: 2.2, vfx: 'ink' },
      { at: 0.32, kind: 'blink', damageShare: 0.22, blinkMode: 'front', slashKind: 'thrust', radius: 135, status: 'bleed', statusDuration: 2.8, sfx: 'slash', vfx: 'shards' },
      { at: 0.52, kind: 'blink', damageShare: 0.24, blinkMode: 'behind', slashKind: 'thrust', radius: 135, status: 'mark', statusDuration: 2.6, sfx: 'slash', vfx: 'ring' },
      { at: 0.76, kind: 'detonate', damageShare: 0.34, radius: 340, status: 'hemorrhage', statusDuration: 3.2, shake: 0.75, hitstop: 0.1, sfx: 'explosion', vfx: 'starburst' },
    ],
  },

  // 2. Caligo Vey
  caligo_mirror_split: {
    signature: 'caligo_vey_mirror_split',
    poseAs: 'backflip_scatter',
    beats: [
      { at: 0.06, kind: 'blink', damageShare: 0, blinkMode: 'away', vfx: 'shards', sfx: 'warp' },
      { at: 0.22, kind: 'clone', damageShare: 0.55, radius: 110, status: 'blind', statusDuration: 2.0, vfx: 'shards', sfx: 'slash' },
      { at: 0.65, kind: 'proj', damageShare: 0.45, projKind: 'mirror_splinter', projCount: 4, projSpread: 0.3, projSpeed: 640, projRadius: 11, piercing: true, vfx: 'sparks', sfx: 'ice' },
    ],
  },
  caligo_prism_barrage: {
    signature: 'caligo_vey_prism_barrage',
    poseAs: 'lance_throw',
    beats: [
      { at: 0.15, kind: 'proj', damageShare: 0.45, projKind: 'mirror_splinter', projCount: 5, projSpread: 0.36, projSpeed: 690, projRadius: 10, piercing: true, sfx: 'ice', vfx: 'shards' },
      { at: 0.58, kind: 'proj', damageShare: 0.55, projKind: 'crown_shard', projCount: 3, projSpread: 0.18, projSpeed: 620, projRadius: 12, returning: true, status: 'bleed', statusDuration: 2.4, sfx: 'slash', vfx: 'starburst' },
    ],
  },
  caligo_refract_counter: {
    signature: 'caligo_vey_refract_counter',
    poseAs: 'bastion_heal',
    beats: [
      { at: 0.04, kind: 'reflect', damageShare: 0, window: 1.15, vfx: 'shards', sfx: 'magic' },
      { at: 0.2, kind: 'hazard', damageShare: 0.25, hazardKind: 'counter_barrier', radius: 120, hazardDelay: 0.05, hazardDuration: 1.1, vfx: 'ring' },
      { at: 0.65, kind: 'wave', damageShare: 0.75, speed: 580, radius: 75, status: 'daze', statusDuration: 2.0, sfx: 'zap', vfx: 'shards' },
    ],
  },
  ult_caligo_hall_of_mirrors: {
    signature: 'caligo_vey_ult_hall_of_mirrors',
    poseAs: 'solar_nova',
    cinematic: true,
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 3.0, invuln: 0.7, vfx: 'shards', sfx: 'magic' },
      { at: 0.16, kind: 'clone', damageShare: 0.2, radius: 120, vfx: 'shards', sfx: 'warp' },
      { at: 0.34, kind: 'clone', damageShare: 0.2, radius: 120, vfx: 'ring', sfx: 'warp' },
      { at: 0.54, kind: 'beam', damageShare: 0.3, beamWidth: 30, beamDuration: 0.38, status: 'armor_break', statusDuration: 3.0, sfx: 'zap', vfx: 'sparks' },
      { at: 0.78, kind: 'proj', damageShare: 0.3, projKind: 'mirror_splinter', projCount: 12, radial: true, projSpeed: 640, projRadius: 12, piercing: true, shake: 0.7, hitstop: 0.09, sfx: 'ice', vfx: 'starburst' },
    ],
  },

  // 3. Eryx Vanta
  eryx_black_orbit: {
    signature: 'eryx_vanta_black_orbit',
    poseAs: 'static_halo',
    beats: [
      { at: 0.08, kind: 'orbit', damageShare: 0.6, projKind: 'lens_shard', count: 4, radius: 92, projRadius: 12, status: 'weakness', statusDuration: 2.6, vfx: 'glyphs', sfx: 'magic' },
      { at: 0.62, kind: 'proj', damageShare: 0.4, projKind: 'purple_orb', projCount: 3, projSpread: 0.22, projSpeed: 540, projRadius: 12, homing: true, vfx: 'runes', sfx: 'zap' },
    ],
  },
  eryx_gravity_shear: {
    signature: 'eryx_vanta_gravity_shear',
    poseAs: 'void_vortex',
    beats: [
      { at: 0.12, kind: 'hazard', damageShare: 0.55, atTarget: true, hazardKind: 'gravity_well', radius: 145, hazardDelay: 0.24, hazardDuration: 1.5, status: 'cripple', statusDuration: 2.6, vfx: 'glyphs', sfx: 'warp' },
      { at: 0.62, kind: 'slam', damageShare: 0.45, atTarget: true, radius: 150, knockbackMult: 1.25, status: 'knockdown', statusDuration: 1.6, shake: 0.5, sfx: 'explosion', vfx: 'pillar' },
    ],
  },
  eryx_aphelion_ray: {
    signature: 'eryx_vanta_aphelion_ray',
    poseAs: 'railbeam',
    beats: [
      { at: 0.18, kind: 'beam', damageShare: 0.72, beamWidth: 34, beamDuration: 0.42, status: 'silence', statusDuration: 2.2, shake: 0.4, sfx: 'zap', vfx: 'lightning' },
      { at: 0.68, kind: 'hazard', damageShare: 0.28, atTarget: true, hazardKind: 'corkscrew_beam', radius: 80, hazardDelay: 0.15, hazardDuration: 0.55, vfx: 'runes', sfx: 'magic' },
    ],
  },
  ult_eryx_singularity_well: {
    signature: 'eryx_vanta_ult_singularity_well',
    poseAs: 'orbital_strike',
    cinematic: true,
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 3.2, shield: 2.0, vfx: 'glyphs', sfx: 'warp' },
      { at: 0.14, kind: 'pull', damageShare: 0.15, radius: 720, pullStrength: 620, vfx: 'ink', sfx: 'magic' },
      { at: 0.36, kind: 'hazard', damageShare: 0.35, allEnemies: true, hazardKind: 'gravity_well', radius: 135, hazardDelay: 0.2, hazardDuration: 1.4, status: 'silence', statusDuration: 3.0, vfx: 'glyphs' },
      { at: 0.72, kind: 'proj', damageShare: 0.5, projKind: 'lens_shard', projCount: 8, projSpread: 0.55, projSpeed: 640, projRadius: 14, fromSky: true, piercing: true, shake: 0.8, hitstop: 0.1, sfx: 'explosion', vfx: 'starburst' },
    ],
  },

  // 4. Ygrette Mourne
  ygrette_velvet_snare: {
    signature: 'ygrette_mourne_velvet_snare',
    poseAs: 'vine_snare',
    beats: [
      { at: 0.15, kind: 'hazard', damageShare: 0.45, atTarget: true, hazardKind: 'sigil_ring', radius: 120, hazardDelay: 0.18, hazardDuration: 1.7, status: 'root', statusDuration: 2.2, vfx: 'runes', sfx: 'magic' },
      { at: 0.56, kind: 'tether', damageShare: 0.55, radius: 320, window: 1.2, pullStrength: 240, lifesteal: 0.3, status: 'soul_drain', statusDuration: 2.6, vfx: 'petals', sfx: 'warp' },
    ],
  },
  ygrette_hex_needle: {
    signature: 'ygrette_mourne_hex_needle',
    poseAs: 'fireball_volley',
    beats: [
      { at: 0.14, kind: 'proj', damageShare: 0.55, projKind: 'blood_needle', projCount: 5, projSpread: 0.28, projSpeed: 620, projRadius: 8, homing: true, status: 'mark', statusDuration: 2.8, sfx: 'slash', vfx: 'petals' },
      { at: 0.62, kind: 'detonate', damageShare: 0.45, radius: 340, status: 'curse', statusDuration: 2.6, sfx: 'magic', vfx: 'runes' },
    ],
  },
  ygrette_crimson_curtsy: {
    signature: 'ygrette_mourne_crimson_curtsy',
    poseAs: 'backflip_scatter',
    beats: [
      { at: 0.05, kind: 'blink', damageShare: 0, blinkMode: 'away', vfx: 'petals', sfx: 'warp' },
      { at: 0.24, kind: 'mirror_curse', damageShare: 0.55, radius: 260, statusDuration: 3.0, vfx: 'runes', sfx: 'magic' },
      { at: 0.62, kind: 'proj', damageShare: 0.45, projKind: 'blood_needle', projCount: 3, projSpread: 0.2, projSpeed: 590, projRadius: 9, lifesteal: 0.25, vfx: 'embers', sfx: 'slash' },
    ],
  },
  ult_ygrette_grand_covin: {
    signature: 'ygrette_mourne_ult_grand_covin',
    poseAs: 'soul_wisps',
    cinematic: true,
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 3.0, heal: 0.08, vfx: 'petals', sfx: 'magic' },
      { at: 0.16, kind: 'rain', damageShare: 0.35, allEnemies: true, hazardKind: 'sigil_ring', count: 2, spacing: 85, radius: 75, hazardDelay: 0.22, hazardDuration: 1.5, status: 'curse', statusDuration: 3.4, vfx: 'runes' },
      { at: 0.48, kind: 'tether', damageShare: 0.35, radius: 480, window: 1.4, pullStrength: 340, lifesteal: 0.35, status: 'root', statusDuration: 2.0, sfx: 'warp', vfx: 'chains' },
      { at: 0.78, kind: 'detonate', damageShare: 0.3, radius: 520, shake: 0.7, hitstop: 0.1, sfx: 'explosion', vfx: 'petals' },
    ],
  },

  // 5. Dreadmarshal Odran
  odran_ash_rampart: {
    signature: 'dreadmarshal_odran_ash_rampart',
    poseAs: 'crusader_ram',
    continuousDash: {
      vx: 380,
      particle: 'ember',
      afterimageRate: 8,
      hitRadius: 94,
      damageShare: 0.5,
    },
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 1.8, vfx: 'embers', sfx: 'roar' },
      { at: 0.7, kind: 'slash', damageShare: 0.5, radius: 140, slashKind: 'uppercut', knockbackMult: 1.3, status: 'armor_break', statusDuration: 2.6, shake: 0.55, hitstop: 0.07, sfx: 'hit', vfx: 'shards' },
    ],
  },
  odran_siege_breaker: {
    signature: 'dreadmarshal_odran_siege_breaker',
    poseAs: 'earthshaker',
    beats: [
      { at: 0.24, kind: 'slam', damageShare: 0.58, radius: 165, knockbackMult: 1.35, status: 'stun', statusDuration: 1.4, shake: 0.65, hitstop: 0.08, sfx: 'explosion', vfx: 'shards' },
      { at: 0.45, kind: 'wave', damageShare: 0.42, speed: 460, radius: 80, status: 'knockdown', statusDuration: 1.6, vfx: 'embers', sfx: 'hit' },
    ],
  },
  odran_banner_rally: {
    signature: 'dreadmarshal_odran_banner_rally',
    poseAs: 'rally_cry',
    beats: [
      { at: 0.12, kind: 'buff', damageShare: 0, shield: 3.4, unstoppable: 3.4, allies: true, radius: 220, vfx: 'embers', sfx: 'roar' },
      { at: 0.44, kind: 'roar', damageShare: 1.0, radius: 230, status: 'burn', statusDuration: 2.8, shake: 0.35, vfx: 'ring', sfx: 'explosion' },
    ],
  },
  ult_odran_cinder_bastion: {
    signature: 'dreadmarshal_odran_ult_cinder_bastion',
    poseAs: 'bull_stampede',
    cinematic: true,
    continuousDash: {
      vx: 440,
      particle: 'ember',
      afterimageRate: 10,
      hitRadius: 110,
      damageShare: 0.35,
    },
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 3.5, shield: 3.0, vfx: 'embers', sfx: 'roar' },
      { at: 0.35, kind: 'rain', damageShare: 0.3, allEnemies: true, hazardKind: 'hellfire_pillar', count: 2, spacing: 95, radius: 75, hazardDelay: 0.25, hazardDuration: 0.7, status: 'hellfire', statusDuration: 3.0, vfx: 'embers' },
      { at: 0.76, kind: 'slam', damageShare: 0.35, radius: 320, knockbackMult: 1.45, status: 'stun', statusDuration: 1.7, shake: 0.9, hitstop: 0.12, sfx: 'explosion', vfx: 'pillar' },
    ],
  },

  // 6. Kharza Briar-Maw
  kharza_briar_lash: {
    signature: 'kharza_briar_maw_briar_lash',
    poseAs: 'vine_snare',
    beats: [
      { at: 0.16, kind: 'proj', damageShare: 0.45, projKind: 'flesh_hook', projSpeed: 760, projRadius: 12, status: 'poison', statusDuration: 3.0, sfx: 'slash', vfx: 'embers' },
      { at: 0.48, kind: 'pull', damageShare: 0.2, radius: 380, pullStrength: 540, vfx: 'smoke', sfx: 'hit' },
      { at: 0.74, kind: 'slash', damageShare: 0.35, radius: 125, slashKind: 'claw', status: 'bleed', statusDuration: 2.6, sfx: 'slash', vfx: 'shards' },
    ],
  },
  kharza_root_snare: {
    signature: 'kharza_briar_maw_root_snare',
    poseAs: 'storm_call',
    beats: [
      { at: 0.18, kind: 'rain', damageShare: 0.65, atTarget: true, hazardKind: 'root_eruption', count: 3, spacing: 70, radius: 56, hazardDelay: 0.22, hazardDuration: 1.4, status: 'root', statusDuration: 2.4, vfx: 'embers', sfx: 'hit' },
      { at: 0.62, kind: 'hazard', damageShare: 0.35, atTarget: true, hazardKind: 'thorn_hedge', radius: 110, hazardDelay: 0.15, hazardDuration: 2.0, status: 'armor_break', statusDuration: 2.2, vfx: 'shards' },
    ],
  },
  kharza_thorn_pounce: {
    signature: 'kharza_briar_maw_thorn_pounce',
    poseAs: 'pounce_maul',
    beats: [
      { at: 0.04, kind: 'leap', damageShare: 0, vy: -520, vx: 380, vfx: 'smoke', sfx: 'roar' },
      { at: 0.45, kind: 'slash', damageShare: 0.5, radius: 125, slashKind: 'claw', status: 'bleed', statusDuration: 3.0, sfx: 'slash', vfx: 'sparks' },
      { at: 0.78, kind: 'grab', damageShare: 0.5, radius: 110, knockbackMult: 1.25, shake: 0.45, sfx: 'hit', vfx: 'shards' },
    ],
  },
  ult_kharza_bramble_cataclysm: {
    signature: 'kharza_briar_maw_ult_cataclysm',
    poseAs: 'wolf_frenzy',
    cinematic: true,
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 3.0, haste: 1.8, vfx: 'smoke', sfx: 'roar' },
      { at: 0.15, kind: 'rain', damageShare: 0.4, allEnemies: true, hazardKind: 'thorn_hedge', count: 3, spacing: 80, radius: 68, hazardDelay: 0.2, hazardDuration: 2.0, status: 'root', statusDuration: 2.8, vfx: 'embers' },
      { at: 0.5, kind: 'leap', damageShare: 0, vy: -460, vx: 420 },
      { at: 0.74, kind: 'slash', damageShare: 0.6, radius: 220, slashKind: 'claw', knockbackMult: 1.35, status: 'hemorrhage', statusDuration: 3.2, shake: 0.8, hitstop: 0.1, sfx: 'hit', vfx: 'starburst' },
    ],
  },

  // 7. Thessel, the Grief Engine
  thessel_furnace_vent: {
    signature: 'thessel_furnace_vent',
    poseAs: 'solar_nova',
    beats: [
      { at: 0.14, kind: 'channel', damageShare: 0.55, channel: 'frost_mist', radius: 175, status: 'burn', statusDuration: 3.0, sfx: 'explosion', vfx: 'smoke' },
      { at: 0.68, kind: 'roar', damageShare: 0.45, radius: 210, knockbackMult: 1.2, status: 'fear', statusDuration: 1.8, shake: 0.45, sfx: 'roar', vfx: 'embers' },
    ],
  },
  thessel_grief_slam: {
    signature: 'thessel_grief_slam',
    poseAs: 'earthshaker',
    beats: [
      { at: 0.22, kind: 'slam', damageShare: 0.65, radius: 185, knockbackMult: 1.4, status: 'stun', statusDuration: 1.6, shake: 0.75, hitstop: 0.1, sfx: 'explosion', vfx: 'shards' },
      { at: 0.56, kind: 'hazard', damageShare: 0.35, hazardKind: 'fissure', radius: 150, hazardDelay: 0.12, hazardDuration: 1.2, status: 'cripple', statusDuration: 2.2, vfx: 'smoke' },
    ],
  },
  thessel_cinder_chain: {
    signature: 'thessel_cinder_chain',
    poseAs: 'chain_hook',
    beats: [
      { at: 0.14, kind: 'proj', damageShare: 0.45, projKind: 'hook_chain', projSpeed: 740, projRadius: 14, status: 'cripple', statusDuration: 2.4, sfx: 'slash', vfx: 'chains' },
      { at: 0.5, kind: 'pull', damageShare: 0.15, radius: 500, pullStrength: 620, vfx: 'chains', sfx: 'hit' },
      { at: 0.78, kind: 'slam', damageShare: 0.4, radius: 130, status: 'burn', statusDuration: 2.4, shake: 0.45, sfx: 'explosion', vfx: 'embers' },
    ],
  },
  ult_thessel_soul_kiln: {
    signature: 'thessel_ult_soul_kiln',
    poseAs: 'magma_eruption',
    cinematic: true,
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 3.5, shield: 3.2, vfx: 'smoke', sfx: 'roar' },
      { at: 0.16, kind: 'pull', damageShare: 0.15, radius: 660, pullStrength: 580, vfx: 'chains', sfx: 'warp' },
      { at: 0.42, kind: 'rain', damageShare: 0.45, allEnemies: true, hazardKind: 'magma_pool', count: 3, spacing: 80, radius: 68, hazardDelay: 0.22, hazardDuration: 1.5, status: 'hellfire', statusDuration: 3.2, vfx: 'embers' },
      { at: 0.78, kind: 'slam', damageShare: 0.4, radius: 340, knockbackMult: 1.4, status: 'soul_drain', statusDuration: 3.0, shake: 0.9, hitstop: 0.12, sfx: 'explosion', vfx: 'pillar' },
    ],
  },

  // 8. Nerezza Coil, the Bell Phantom
  nerezza_silent_toll: {
    signature: 'nerezza_coil_silent_toll',
    poseAs: 'nm_screaming_choir',
    beats: [
      { at: 0.12, kind: 'roar', damageShare: 0.4, radius: 250, status: 'silence', statusDuration: 2.6, sfx: 'magic', vfx: 'ring' },
      { at: 0.45, kind: 'roar', damageShare: 0.3, radius: 300, status: 'daze', statusDuration: 2.0, sfx: 'warp', vfx: 'glyphs' },
      { at: 0.74, kind: 'wave', damageShare: 0.3, speed: 520, radius: 85, status: 'sonic_ring', statusDuration: 2.4, vfx: 'ring' },
    ],
  },
  nerezza_chime_echo: {
    signature: 'nerezza_coil_chime_echo',
    poseAs: 'soul_wisps',
    beats: [
      { at: 0.14, kind: 'summon', damageShare: 0.6, projKind: 'veil_ghost', count: 4, projSpeed: 340, projRadius: 12, status: 'daze', statusDuration: 2.4, vfx: 'moths', sfx: 'magic' },
      { at: 0.58, kind: 'proj', damageShare: 0.4, projKind: 'soul_wisp', projCount: 3, projSpread: 0.28, projSpeed: 460, projRadius: 11, homing: true, vfx: 'glyphs', sfx: 'warp' },
    ],
  },
  nerezza_shroud_drift: {
    signature: 'nerezza_coil_shroud_drift',
    poseAs: 'shadow_step',
    beats: [
      { at: 0.08, kind: 'buff', damageShare: 0, stealth: 0.85, invuln: 0.45, vfx: 'smoke', sfx: 'warp' },
      { at: 0.42, kind: 'blink', damageShare: 0.45, blinkMode: 'above', slashKind: 'sweep', radius: 130, status: 'fear', statusDuration: 2.2, sfx: 'magic', vfx: 'moths' },
      { at: 0.74, kind: 'slam', damageShare: 0.55, radius: 150, knockbackMult: 1.2, status: 'silence', statusDuration: 2.0, shake: 0.4, sfx: 'hit', vfx: 'ring' },
    ],
  },
  ult_nerezza_requiem_peal: {
    signature: 'nerezza_coil_ult_requiem_peal',
    poseAs: 'nm_screaming_choir',
    cinematic: true,
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 3.0, invuln: 0.7, vfx: 'moths', sfx: 'magic' },
      { at: 0.16, kind: 'roar', damageShare: 0.25, radius: 420, status: 'silence', statusDuration: 3.0, vfx: 'ring', sfx: 'warp' },
      { at: 0.42, kind: 'summon', damageShare: 0.35, projKind: 'veil_ghost', count: 6, projSpeed: 380, projRadius: 13, vfx: 'moths', sfx: 'magic' },
      { at: 0.74, kind: 'roar', damageShare: 0.4, radius: 520, status: 'nightmare', statusDuration: 3.4, shake: 0.85, hitstop: 0.1, sfx: 'explosion', vfx: 'glyphs' },
    ],
  },

  // 9. Sable Noct, Lantern Eater
  sable_lantern_lure: {
    signature: 'sable_noct_lantern_lure',
    poseAs: 'nm_flesh_hook',
    beats: [
      { at: 0.1, kind: 'hazard', damageShare: 0.25, atTarget: true, hazardKind: 'lantern_dark', radius: 170, hazardDelay: 0.08, hazardDuration: 2.2, status: 'blind', statusDuration: 2.4, vfx: 'smoke', sfx: 'warp' },
      { at: 0.42, kind: 'pull', damageShare: 0.3, radius: 420, pullStrength: 580, status: 'frostbite', statusDuration: 2.2, vfx: 'ink', sfx: 'hit' },
      { at: 0.74, kind: 'slash', damageShare: 0.45, radius: 135, slashKind: 'claw', lifesteal: 0.25, status: 'soul_drain', statusDuration: 2.2, sfx: 'slash', vfx: 'shards' },
    ],
  },
  sable_shadow_reach: {
    signature: 'sable_noct_shadow_reach',
    poseAs: 'nm_tendril_impale',
    beats: [
      { at: 0.16, kind: 'slash', damageShare: 0.55, radius: 185, slashKind: 'thrust', status: 'shadow_bind', statusDuration: 2.0, sfx: 'slash', vfx: 'ink' },
      { at: 0.56, kind: 'hazard', damageShare: 0.45, atTarget: true, hazardKind: 'void_tendril_pit', radius: 95, hazardDelay: 0.16, hazardDuration: 0.85, status: 'frostbite', statusDuration: 2.4, sfx: 'hit', vfx: 'chains' },
    ],
  },
  sable_snuff_ambush: {
    signature: 'sable_noct_snuff_ambush',
    poseAs: 'shadow_step',
    beats: [
      { at: 0.06, kind: 'buff', damageShare: 0, stealth: 1.0, invuln: 0.5, vfx: 'smoke', sfx: 'warp' },
      { at: 0.44, kind: 'blink', damageShare: 0.55, blinkMode: 'behind', slashKind: 'claw', radius: 135, status: 'fear', statusDuration: 2.2, sfx: 'slash', vfx: 'ink' },
      { at: 0.76, kind: 'grab', damageShare: 0.45, radius: 115, lifesteal: 0.3, knockbackMult: 1.25, shake: 0.45, sfx: 'hit', vfx: 'shards' },
    ],
  },
  ult_sable_cold_hunger: {
    signature: 'sable_noct_ult_cold_hunger',
    poseAs: 'nm_soul_harvest',
    cinematic: true,
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 3.0, stealth: 1.2, invuln: 0.7, vfx: 'smoke', sfx: 'roar' },
      { at: 0.14, kind: 'hazard', damageShare: 0.15, atTarget: true, hazardKind: 'lantern_dark', radius: 260, hazardDelay: 0.05, hazardDuration: 2.0, status: 'blind', statusDuration: 2.4, vfx: 'ink' },
      { at: 0.32, kind: 'blink', damageShare: 0.25, blinkMode: 'behind', slashKind: 'claw', radius: 135, status: 'frostbite', statusDuration: 2.8, sfx: 'slash', vfx: 'shards' },
      { at: 0.56, kind: 'blink', damageShare: 0.25, blinkMode: 'front', slashKind: 'flurry', radius: 145, lifesteal: 0.25, sfx: 'hit', vfx: 'ink' },
      { at: 0.8, kind: 'roar', damageShare: 0.35, radius: 360, status: 'nightmare', statusDuration: 3.2, shake: 0.85, hitstop: 0.12, sfx: 'explosion', vfx: 'starburst' },
    ],
  },

  // 10. Morvane, Hollow-Crowned
  morvane_crown_edict: {
    signature: 'morvane_crown_edict',
    poseAs: 'static_halo',
    beats: [
      { at: 0.14, kind: 'proj', damageShare: 0.45, projKind: 'crown_shard', projCount: 8, radial: true, projSpeed: 540, projRadius: 12, status: 'cripple', statusDuration: 2.8, sfx: 'magic', vfx: 'runes' },
      { at: 0.56, kind: 'slam', damageShare: 0.55, radius: 230, knockbackMult: 1.3, status: 'knockdown', statusDuration: 1.8, shake: 0.6, hitstop: 0.08, sfx: 'explosion', vfx: 'pillar' },
    ],
  },
  morvane_obsidian_spire: {
    signature: 'morvane_obsidian_spire',
    poseAs: 'bone_eruption',
    beats: [
      { at: 0.16, kind: 'rain', damageShare: 0.72, atTarget: true, hazardKind: 'ice_spire', count: 4, spacing: 75, stagger: 0.08, radius: 62, hazardDelay: 0.22, hazardDuration: 0.65, status: 'armor_break', statusDuration: 2.6, vfx: 'shards', sfx: 'explosion' },
      { at: 0.64, kind: 'lift', damageShare: 0.28, atTarget: true, radius: 140, vy: -420, shake: 0.4, vfx: 'runes', sfx: 'hit' },
    ],
  },
  morvane_regent_tether: {
    signature: 'morvane_regent_tether',
    poseAs: 'nm_void_possess',
    beats: [
      { at: 0.15, kind: 'tether', damageShare: 0.7, radius: 420, window: 1.5, pullStrength: 360, lifesteal: 0.3, status: 'soul_drain', statusDuration: 3.0, vfx: 'chains', sfx: 'magic' },
      { at: 0.72, kind: 'roar', damageShare: 0.3, radius: 200, status: 'curse', statusDuration: 2.8, vfx: 'glyphs', sfx: 'warp' },
    ],
  },
  ult_morvane_hollow_decree: {
    signature: 'morvane_ult_hollow_decree',
    poseAs: 'orbital_strike',
    cinematic: true,
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 3.5, shield: 3.0, vfx: 'runes', sfx: 'roar' },
      { at: 0.16, kind: 'hazard', damageShare: 0.25, allEnemies: true, hazardKind: 'mandala_seal', radius: 150, hazardDelay: 0.22, hazardDuration: 1.8, status: 'curse', statusDuration: 3.6, vfx: 'glyphs' },
      { at: 0.44, kind: 'rain', damageShare: 0.4, allEnemies: true, hazardKind: 'omega_meteor', count: 2, spacing: 95, radius: 78, hazardDelay: 0.28, hazardDuration: 0.5, status: 'armor_break', statusDuration: 3.0, vfx: 'shards', sfx: 'explosion' },
      { at: 0.78, kind: 'slam', damageShare: 0.35, radius: 420, knockbackMult: 1.4, status: 'knockdown', statusDuration: 2.0, shake: 0.95, hitstop: 0.12, sfx: 'explosion', vfx: 'pillar' },
    ],
  },

  // 11. Vhal Tern, Ashen Archon
  vhal_ashen_feint: {
    signature: 'vhal_tern_ashen_feint',
    poseAs: 'dash_slash',
    continuousDash: {
      vx: 490,
      particle: 'dust',
      afterimageRate: 10,
      hitRadius: 82,
      damageShare: 0.45,
    },
    beats: [
      { at: 0.12, kind: 'gust', damageShare: 0.15, radius: 150, vfx: 'smoke', sfx: 'slash' },
      { at: 0.65, kind: 'slash', damageShare: 0.4, radius: 150, slashKind: 'thrust', knockbackMult: 1.25, status: 'armor_break', statusDuration: 2.4, shake: 0.45, sfx: 'hit', vfx: 'sparks' },
    ],
  },
  vhal_cinder_pinion: {
    signature: 'vhal_tern_cinder_pinion',
    poseAs: 'wing_gust',
    beats: [
      { at: 0.14, kind: 'proj', damageShare: 0.6, projKind: 'feather_blade', projCount: 5, projSpread: 0.34, projSpeed: 680, projRadius: 11, piercing: true, status: 'bleed', statusDuration: 2.6, sfx: 'slash', vfx: 'shards' },
      { at: 0.62, kind: 'proj', damageShare: 0.4, projKind: 'judgement_blade', projCount: 2, projSpread: 0.15, projSpeed: 620, projRadius: 13, fromSky: true, vfx: 'sparks', sfx: 'hit' },
    ],
  },
  vhal_sever_arc: {
    signature: 'vhal_tern_sever_arc',
    poseAs: 'spear_wall',
    beats: [
      { at: 0.02, kind: 'counter', damageShare: 0.65, window: 0.9, slashKind: 'counter', status: 'stun', statusDuration: 1.3, sfx: 'slash', vfx: 'starburst' },
      { at: 0.56, kind: 'slash', damageShare: 0.35, radius: 155, slashKind: 'overhead', knockbackMult: 1.2, status: 'wind_shear', statusDuration: 2.0, shake: 0.4, sfx: 'hit', vfx: 'ring' },
    ],
  },
  ult_vhal_emberless_fall: {
    signature: 'vhal_tern_ult_emberless_fall',
    poseAs: 'lich_dive',
    cinematic: true,
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 3.0, invuln: 0.65, vfx: 'smoke', sfx: 'roar' },
      { at: 0.15, kind: 'blink', damageShare: 0.25, blinkMode: 'above', slashKind: 'uppercut', radius: 145, status: 'wind_shear', statusDuration: 2.4, sfx: 'slash', vfx: 'shards' },
      { at: 0.42, kind: 'proj', damageShare: 0.35, projKind: 'feather_blade', projCount: 8, projSpread: 0.6, projSpeed: 660, projRadius: 12, fromSky: true, piercing: true, sfx: 'slash', vfx: 'sparks' },
      { at: 0.76, kind: 'slam', damageShare: 0.4, radius: 240, knockbackMult: 1.4, status: 'armor_break', statusDuration: 3.4, shake: 0.85, hitstop: 0.12, sfx: 'explosion', vfx: 'starburst' },
    ],
  },

  // 12. Orryx Mal, the Ash-Sovereign
  orryx_cinder_cleave: {
    signature: 'orryx_mal_cinder_cleave',
    poseAs: 'crescent_wave',
    beats: [
      { at: 0.22, kind: 'slash', damageShare: 0.55, radius: 165, slashKind: 'overhead', knockbackMult: 1.25, status: 'burn', statusDuration: 2.8, shake: 0.45, sfx: 'slash', vfx: 'embers' },
      { at: 0.48, kind: 'proj', damageShare: 0.45, projKind: 'crescent', projCount: 2, projSpread: 0.12, projSpeed: 660, projRadius: 24, piercing: true, status: 'burn', statusDuration: 2.4, sfx: 'explosion', vfx: 'sparks' },
    ],
  },
  orryx_sovereign_step: {
    signature: 'orryx_mal_sovereign_step',
    poseAs: 'launcher_slam',
    beats: [
      { at: 0.1, kind: 'blink', damageShare: 0.35, blinkMode: 'front', slashKind: 'uppercut', radius: 135, status: 'hellfire', statusDuration: 2.4, sfx: 'slash', vfx: 'embers' },
      { at: 0.42, kind: 'lift', damageShare: 0.3, radius: 145, vy: -520, vfx: 'starburst', sfx: 'hit' },
      { at: 0.76, kind: 'slam', damageShare: 0.35, radius: 160, knockbackMult: 1.3, shake: 0.55, hitstop: 0.08, sfx: 'explosion', vfx: 'ring' },
    ],
  },
  orryx_ash_torrent: {
    signature: 'orryx_mal_ash_torrent',
    poseAs: 'whirlwind',
    beats: [
      { at: 0.12, kind: 'channel', damageShare: 0.55, channel: 'whirl', radius: 175, status: 'burn', statusDuration: 2.6, sfx: 'slash', vfx: 'embers' },
      { at: 0.68, kind: 'roar', damageShare: 0.45, radius: 220, knockbackMult: 1.25, status: 'fear', statusDuration: 2.0, shake: 0.5, sfx: 'roar', vfx: 'starburst' },
    ],
  },
  ult_orryx_black_coronation: {
    signature: 'orryx_mal_ult_black_coronation',
    poseAs: 'demon_dive',
    cinematic: true,
    beats: [
      { at: 0.0, kind: 'buff', damageShare: 0, unstoppable: 3.2, invuln: 0.75, vfx: 'embers', sfx: 'roar' },
      { at: 0.16, kind: 'lift', damageShare: 0.2, radius: 220, vy: -540, status: 'hellfire', statusDuration: 3.2, vfx: 'starburst', sfx: 'slash' },
      { at: 0.42, kind: 'blink', damageShare: 0.25, blinkMode: 'above', slashKind: 'spin', radius: 185, sfx: 'slash', vfx: 'embers' },
      { at: 0.64, kind: 'rain', damageShare: 0.25, allEnemies: true, hazardKind: 'hell_rift', count: 2, spacing: 95, radius: 75, hazardDelay: 0.18, hazardDuration: 0.7, vfx: 'runes' },
      { at: 0.84, kind: 'slam', damageShare: 0.3, radius: 340, knockbackMult: 1.45, status: 'hellfire', statusDuration: 3.4, shake: 0.95, hitstop: 0.13, sfx: 'explosion', vfx: 'ring' },
    ],
  },
};
