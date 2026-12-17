import type { KitHost } from './attackKit';
import { ArchetypeId, ComboKit, ComboPose, FinaleFx, ImpactFx } from './types';

/**
 * Combo identity. Every fighter's basic string gets:
 *  - a pose per hit (height, reach, lean, crouch, arc of the strike path, tempo) that the physics rig layers
 *    on top of the hit's animStyle, so two "slash" hits on different fighters move differently;
 *  - its own impact effect on every connecting hit, and a closing flourish on the last hit.
 */

type PoseRow = [h: number, r: number, l: number, c: number, a: number, t: number];
const P = (...rows: PoseRow[]): ComboPose[] => rows.map(([h, r, l, c, a, t]) => ({ h, r, l, c, a, t }));

export interface ComboKitDef extends ComboKit {
  poses: ComboPose[];
}

export const COMBO_KITS: Partial<Record<ArchetypeId, ComboKitDef>> = {
  azathoth: { impact: 'chaos_flare', finale: 'cosmic_rend', poses: P([0.3, 1.3, 0.5, 0.2, 1, 1.0], [0.6, 1.1, 0.1, 0, 0.9, 1.05], [0.4, 1.15, 0, 0.1, 0.6, 1.0], [1, 1.25, 0.6, 0.2, 0.7, 1.3], [-0.6, 1.3, 0.4, 0.5, 1, 1.15]) },
  nyarlathotep: { impact: 'mask_flicker', finale: 'pharaoh_eye', poses: P([0.4, 1.05, 0.5, 0.1, 0.6, 0.85], [0.3, 1.25, 0.8, 0.2, 0.2, 0.9], [0.5, 1.0, 0.6, 0.3, 1, 0.8], [1, 1.1, 0.5, 0.1, 0.4, 1.2]) },
  cthulhu: { impact: 'tide_slap', finale: 'abyss_tide', poses: P([0.5, 1.3, 0.6, 0.2, 0.7, 1.15], [0.2, 1.35, 0.8, 0.3, 0.3, 1.1], [0.6, 1.2, 0.2, 0.1, 0.8, 1.2], [1, 1.25, 0.6, 0.2, 0.4, 1.4], [0.3, 1.3, 0.3, 0.3, 0.6, 1.2]) },
  valak: { impact: 'serpent_coil', finale: 'dragon_coil', poses: P([0.5, 1.2, 0.5, 0.1, 0.9, 0.9], [0.1, 1.25, 0.8, 0.4, 0.6, 0.85], [0.3, 1.15, 0.2, 0.2, 1, 1.0], [0.6, 1.2, -0.1, 0, 0.4, 1.2]) },
  grinmaw: { impact: 'confetti_pop', finale: 'jack_spring', poses: P([0.6, 1.1, 0.7, 0.3, 0.9, 0.75], [0.5, 1.15, 0.9, 0.2, 0.6, 0.8], [-0.7, 1.1, 0.6, 0.8, 1, 0.85], [0.4, 1.0, 0.3, 0.1, 0.8, 0.9], [1, 1.05, 0.5, 0.6, 0.5, 1.1]) },
  hook_abbot: { impact: 'bell_ring', finale: 'penance_toll', poses: P([1, 1.1, 0.3, 0.1, 0.2, 1.2], [-0.6, 1.25, 0.4, 0.6, 0.5, 1.1], [0.4, 1.15, 0.5, 0.3, 0.6, 1.0], [0.6, 1.2, 0.2, 0.1, 0.4, 1.3]) },
  somnus: { impact: 'moth_dust', finale: 'dream_shatter', poses: P([0.3, 1.3, 0.8, 0.4, 0.3, 0.75], [0.5, 1.15, 0.9, 0.5, 0.8, 0.8], [0.4, 1.05, 0.7, 0.6, 1, 0.75], [0.2, 1.2, 1, 0.2, 0.4, 1.1]) },
  mirelle: { impact: 'reed_whip', finale: 'well_ripple', poses: P([-0.6, 1.35, 0.4, 0.5, 0.9, 1.0], [0.4, 1.3, 0.5, 0.1, 0.8, 0.95], [0.2, 1.35, 0.7, 0.2, 0.3, 0.9], [0.3, 1.25, 0.2, 0.3, 1, 1.2]) },
  marsh_butcher: { impact: 'mud_thud', finale: 'hook_reap', poses: P([1, 1.15, 0.2, 0.1, 0.2, 1.35], [0.3, 1.25, 0.5, 0.3, 0.1, 1.2], [0.4, 1.2, 0.3, 0.2, 0.9, 1.25], [1, 1.1, 0.7, 0.4, 0.3, 1.4], [0.5, 1.3, 0.9, 0.2, 0.5, 1.3]) },
  // Original energy-warrior / skirmisher block
  aurel_vane: { impact: 'sun_flare', finale: 'cyclone_pop', poses: P([0.7, 1.35, 0.6, 0.1, 0.8, 0.85], [-0.4, 1.3, 0.5, 0.5, 0.6, 0.85], [0.9, 1.2, 0.3, 0.2, 1, 0.9], [0.5, 1.4, 0.9, 0, 0.4, 1.15]) },
  veyran_korr: { impact: 'royal_sigil', finale: 'crown_burst', poses: P([0.4, 1.05, 0.9, 0.2, 0.2, 0.8], [0.6, 1.0, 1, 0.3, 0.4, 0.8], [0.2, 1.15, 0.8, 0.1, 0.1, 0.85], [0.9, 1.1, 1, 0.4, 0.3, 1.2]) },
  calen_vey: { impact: 'gust_feather', finale: 'shadow_split', poses: P([0.3, 1.2, 0.7, 0.3, 0.3, 0.75], [0.1, 1.25, 0.8, 0.4, 0.5, 0.75], [0.6, 1.1, 0.5, 0.2, 0.7, 0.8], [0.4, 1.3, 0.9, 0.1, 0.2, 1.1]) },
  zuri_en: { impact: 'serpent_coil', finale: 'dragon_coil', poses: P([0.3, 1.45, 0.2, 0, 0.3, 1.05], [0.5, 1.4, 0.3, 0.2, 0.9, 1.1], [-0.3, 1.45, 0.4, 0.4, 0.5, 1.0], [0.6, 1.5, 0.5, 0.1, 0.7, 1.25]) },
  serakai: { impact: 'void_ripple', finale: 'singularity_pop', poses: P([0.5, 1.15, -0.4, 0, 0.1, 0.95], [0.7, 1.2, -0.3, 0.1, 0.2, 0.9], [0.3, 1.1, -0.5, 0, 0.6, 1.0], [0.8, 1.25, -0.2, 0.2, 0.3, 1.3]) },
  myx_4: { impact: 'bile_burst', finale: 'devour_snap', poses: P([0.2, 1.3, 0.8, 0.5, 0.9, 0.8], [0.6, 1.2, 0.6, 0.4, 0.5, 0.85], [-0.5, 1.3, 0.9, 0.7, 0.7, 0.9], [0.9, 1.2, 0.7, 0.3, 0.4, 1.2]) },
  gumori: { impact: 'confetti_pop', finale: 'jack_spring', poses: P([0.8, 0.95, 0.5, 0.6, 0.7, 1.05], [0.1, 1.1, 0.7, 0.5, 0.4, 1.0], [1, 1.0, 0.4, 0.7, 0.9, 1.1], [0.6, 1.15, 0.8, 0.4, 0.6, 1.3]) },
  tala_voss: { impact: 'sand_tick', finale: 'hourglass_flip', poses: P([0.6, 1.35, 0.6, 0.1, 0.4, 1.0], [0.1, 1.4, 0.7, 0.3, 0.8, 0.95], [0.9, 1.3, 0.5, 0.2, 0.2, 1.05], [0.4, 1.45, 1, 0.2, 0.6, 1.3]) },
  axi_9: { impact: 'cog_spark', finale: 'piston_strike', poses: P([0.4, 1.15, 0.4, 0.2, 0.1, 0.7], [0.7, 1.2, 0.5, 0.1, 0.3, 0.7], [0.2, 1.1, 0.6, 0.3, 0.5, 0.72], [0.8, 1.25, 0.8, 0.2, 0.2, 1.0]) },
  brakka_orr: { impact: 'rock_burst', finale: 'quake_dome', poses: P([1, 1.1, 0.9, 0.3, 0.4, 1.2], [0.5, 1.15, 1, 0.5, 0.6, 1.1], [0.9, 1.05, 0.8, 0.6, 0.3, 1.25], [1, 1.2, 1, 0.4, 0.5, 1.45]) },
  rillo_venn: { impact: 'mask_flicker', finale: 'shatter_lace', poses: P([0.5, 1.1, 0.4, 0.4, 1, 0.8], [0.9, 1.05, 0.3, 0.6, 0.8, 0.8], [0.2, 1.2, 0.6, 0.2, 0.9, 0.85], [0.7, 1.25, 0.7, 0.5, 0.7, 1.15]) },
  oryx_ten: { impact: 'chaos_flare', finale: 'cosmic_rend', poses: P([0.4, 0.9, -0.1, 0, 0.1, 1.2], [0.5, 0.95, 0, 0, 0.2, 1.25], [0.3, 1.0, 0.1, 0.1, 0.3, 1.2], [0.6, 1.05, 0.2, 0, 0.1, 1.5]) },
  solenne_arc: { impact: 'glass_shard', finale: 'aegis_nova', poses: P([0.3, 1.2, 0.5, 0.1, 0.4, 0.9], [0.5, 1.15, 0.4, 0.1, 0.7, 0.85], [0.2, 1.25, 0.6, 0.2, 1, 0.95], [0.9, 1.1, 0.4, 0.3, 0.3, 1.0], [0.6, 1.3, 0.7, 0.1, 0.5, 1.25]) },
  gorrin_vale: { impact: 'brine_splash', finale: 'abyss_tide', poses: P([0.4, 1.1, 0.8, 0.2, 0.2, 0.8], [0.5, 1.05, 0.9, 0.3, 0.5, 0.85], [0.2, 1.15, 0.7, 0.4, 0.3, 0.9], [0.6, 1.0, 0.6, 0.3, 0.6, 1.0], [1, 1.1, 0.9, 0.2, 0.2, 1.3]) },
  imani_okafor: { impact: 'moth_dust', finale: 'singularity_pop', poses: P([0.6, 1.2, 0.5, 0.1, 0.8, 0.85], [0.5, 1.1, 0.4, 0.2, 0.9, 0.8], [-0.4, 1.25, 0.5, 0.5, 1, 0.9], [0.9, 1.05, 0.3, 0.3, 0.4, 1.0], [1, 1.1, 0.7, 0.2, 0.2, 1.3]) },
  ryota_hanabira: { impact: 'confetti_pop', finale: 'cyclone_pop', poses: P([0.4, 1.05, 0.8, 0.3, 0.3, 0.75], [0.6, 1.1, 0.7, 0.2, 0.8, 0.75], [0.1, 1.2, 0.8, 0.4, 0.4, 0.85], [0.9, 1.0, 0.4, 0.4, 0.2, 0.95], [0.6, 1.25, 0.9, 0.2, 0.6, 1.25]) },
  vessa_thorne: { impact: 'gear_clang', finale: 'gate_slam', poses: P([0.2, 1.4, 0.7, 0.1, 0, 1.05], [0.5, 1.0, 0.5, 0.2, 0.3, 1.0], [-0.5, 1.35, 0.5, 0.5, 0.4, 1.1], [0.8, 1.1, 0.9, 0.3, 0.2, 1.35]) },
  tomo_brask: { impact: 'stone_chip', finale: 'war_cry_burst', poses: P([0.5, 1.0, 0.6, 0.2, 0, 0.75], [0.5, 1.1, 0.8, 0.2, 0.2, 0.8], [0.2, 1.0, 0.7, 0.5, 0.4, 0.85], [0.6, 1.15, 1, 0.3, 0.3, 1.3]) },
  shiori_kagenui: { impact: 'shadow_cut', finale: 'shadow_split', poses: P([0.3, 1.0, -0.2, 0.1, 0.1, 0.8], [0.4, 1.0, -0.3, 0.1, 0.2, 0.8], [0.6, 1.1, -0.2, 0.2, 0.6, 0.85], [0.5, 1.2, 0.2, 0.3, 0.8, 1.1]) },
  ilya_marsh: { impact: 'petal_cut', finale: 'crescent_bloom', poses: P([0.2, 1.1, 0.4, 0.1, 0.2, 0.9], [0.3, 1.15, 0.6, 0.2, 0.4, 0.9], [0.1, 1.3, 0.8, 0.1, 0, 0.95], [0.9, 1.05, 0.3, 0.3, 0.6, 1.2]) },
  pip_sprocket: { impact: 'cog_spark', finale: 'gear_fountain', poses: P([0.3, 0.95, -0.3, 0.2, 0.3, 0.85], [0.4, 0.95, -0.2, 0.2, 0.4, 0.85], [0.7, 1.0, 0.1, 0.3, 0.7, 0.95], [1, 0.9, 0.5, 0.4, 0.2, 1.2]) },
  yuna_hollowell: { impact: 'gust_feather', finale: 'jack_spring', poses: P([0.4, 1.0, -0.4, 0.1, 0, 0.85], [0.5, 1.0, -0.4, 0.1, 0.1, 0.85], [0.3, 1.15, -0.3, 0.2, 0, 1.0], [0.6, 1.1, 0.4, 0.4, 0.8, 1.15]) },
  assimilant: { impact: 'tendril_lash', finale: 'hive_burst', poses: P([-0.6, 1.3, 0.5, 0.6, 1, 0.95], [0.4, 1.2, 0.2, 0.2, 0.9, 1.0], [0.6, 1.15, 0.8, 0.4, 0.5, 0.85], [0.5, 1.25, 0.9, 0.5, 0.8, 0.9], [0.9, 1.1, 0.5, 0.3, 0.6, 1.2]) },
  // ---- The Ascended ----
  ren_aldarae: { impact: 'dawn_flare', finale: 'holy_cross', poses: P([0.76, 0.98, 0.39, 0.72, 0.79, 1.28], [-0.49, 1.03, 0.9, 0.43, 0.01, 1.14], [0.57, 0.96, 0.51, 0.24, 0.64, 0.92], [0.23, 0.87, 0.24, 0.09, 0.88, 0.83], [0.34, 1.08, 0.01, 0.66, 0.64, 1.06]) },
  kestrel_morrow: { impact: 'storm_arc', finale: 'thunder_crown', poses: P([0.82, 1.05, 0.56, 0.3, 0.86, 1.04], [0.32, 1.21, 0.34, 0.6, 0.89, 1.09], [-0.18, 1.2, 0.45, 0.55, 0.92, 1.24], [0.73, 1.27, 0.41, 0.3, 0.68, 1.04], [0.01, 1.23, 0.23, 0.6, 0.36, 1.12]) },
  ashra_veil: { impact: 'ember_crown', finale: 'flame_spiral', poses: P([-0.4, 0.96, 0.15, 0.42, 0.47, 0.79], [-0.42, 1.34, 0.62, 0.07, 0.2, 1.16], [0.23, 0.86, 0.68, 0.36, 0.7, 1.1], [0.71, 1.02, 0.19, 0.19, 0.7, 0.89], [-0.14, 1.3, 0.4, 0.54, 0.35, 1.22]) },
  doran_kesh: { impact: 'bedrock_crack', finale: 'statue_crack', poses: P([0.74, 1.02, 0.17, 0.41, 0.9, 0.83], [-0.27, 0.92, 0.51, 0.29, 0.33, 1.13], [-0.4, 1.21, 0.89, 0.63, 0.35, 1.25], [-0.08, 1.29, 0.67, 0.73, 0.51, 0.91], [0.17, 0.93, 0.33, 0.45, 0.75, 0.95]) },
  nyx_calloran: { impact: 'eclipse_cut', finale: 'scythe_eclipse', poses: P([0.45, 1.11, 0.13, 0.2, 0.99, 0.97], [-0.42, 1.31, 0.42, 0.39, 0.94, 0.89], [0.37, 1.24, 0.13, 0.12, 0.56, 1.05], [-0.19, 1.0, 0.83, 0.65, 0.07, 0.95], [0.01, 1.24, 0.96, 0.06, 0.43, 1.18]) },
  talin_frost: { impact: 'rime_glint', finale: 'ice_bloom', poses: P([0.57, 1.27, 0.89, 0.24, 0.35, 0.75], [-0.33, 1.16, 0.31, 0.24, 0.62, 1.17], [0.16, 1.0, 0.6, 0.73, 0.09, 1.28], [0.91, 1.2, 0.04, 0.41, 0.38, 1.1], [-0.41, 1.2, 0.73, 0.5, 0.35, 1.11]) },
  mireya_quell: { impact: 'bloom_burst', finale: 'thorn_ring', poses: P([0.73, 1.15, 0.54, 0.56, 0.24, 1.16], [0.54, 1.17, 0.36, 0.59, 0.34, 1.03], [0.45, 0.92, 0.0, 0.59, 0.22, 0.87], [0.54, 1.05, 0.62, 0.68, 0.13, 1.03], [0.88, 1.29, 0.04, 0.51, 0.31, 1.13]) },
  caspian_rook: { impact: 'tick_flash', finale: 'overcharge_pop', poses: P([0.47, 1.35, 0.91, 0.18, 0.87, 1.23], [0.44, 0.95, 0.15, 0.33, 0.44, 1.22], [0.94, 0.87, 0.42, 0.24, 0.24, 1.16], [0.58, 1.25, 0.8, 0.36, 0.14, 1.08], [0.19, 0.88, 0.85, 0.29, 0.39, 1.27]) },
  zahra_kade: { impact: 'boom_ring', finale: 'wail_ring', poses: P([0.8, 1.03, 0.72, 0.11, 0.86, 0.79], [-0.52, 1.31, 0.24, 0.15, 0.66, 0.89], [0.33, 1.17, 0.96, 0.44, 0.26, 0.79], [-0.15, 1.19, 0.74, 0.21, 0.98, 0.75], [-0.52, 1.13, 0.42, 0.79, 0.53, 1.16]) },
  vael_oruun: { impact: 'world_crack', finale: 'lava_geyser', poses: P([0.09, 0.96, 0.14, 0.72, 0.71, 1.24], [0.27, 0.99, 0.67, 0.49, 0.37, 1.17], [0.96, 1.07, 0.75, 0.27, 0.53, 1.07], [0.68, 1.16, 0.76, 0.72, 0.92, 1.3], [-0.44, 1.31, 0.23, 0.03, 0.74, 0.92]) },
  // ---- Creatures ----
  // Creatures
  sicklefang_raptor: { impact: 'claw_rake', finale: 'triple_snap', poses: P([-0.18, 1.13, 0.46, 0.48, 0.27, 1.03], [-0.31, 1.11, 0.1, 0.38, 0.81, 1.06], [0.33, 1.17, 0.31, 0.11, 0.36, 1.14], [0.45, 1.16, 0.35, 0.53, 0.39, 1.19]) },
  razorgill_piranha: { impact: 'brine_splash', finale: 'devour_snap', poses: P([0.37, 1.24, 0.85, 0.22, 0.93, 0.94], [0.47, 1.31, 0.66, 0.05, 0.71, 1.16], [-0.44, 1.03, 0.44, 0.01, 0.92, 1.0], [-0.16, 1.11, 0.24, 0.42, 0.45, 1.01]) },
  pale_crawler: { impact: 'tendril_lash', finale: 'shadow_split', poses: P([0.76, 1.26, 0.22, 0.09, 0.16, 0.88], [-0.14, 1.25, 0.32, 0.59, 0.74, 0.87], [-0.24, 1.17, 0.4, 0.01, 0.54, 1.06], [-0.39, 1.07, 0.35, 0.42, 0.95, 1.23]) },
  crestwing_pterosaur: { impact: 'gust_feather', finale: 'cyclone_pop', poses: P([0.76, 1.04, 0.79, 0.13, 0.43, 1.02], [0.06, 1.15, 0.6, 0.18, 0.58, 0.99], [0.13, 1.08, 0.21, 0.16, 0.35, 0.91], [0.95, 1.25, 0.61, 0.44, 0.73, 0.93]) },
  frilled_spitter: { impact: 'venom_spit', finale: 'thorn_ring', poses: P([-0.37, 1.31, 0.2, 0.37, 0.53, 0.94], [-0.01, 1.11, 0.2, 0.26, 0.86, 0.93], [-0.57, 1.01, 0.65, 0.11, 0.71, 1.18], [0.01, 1.29, 0.81, 0.1, 0.07, 0.98]) },
  greyfin_shark: { impact: 'brine_splash', finale: 'harpoon_twist', poses: P([-0.22, 1.02, 0.26, 0.29, 0.28, 0.95], [-0.36, 1.21, 0.22, 0.5, 0.86, 0.85], [0.13, 1.21, 0.62, 0.6, 0.39, 1.03], [-0.47, 1.24, 0.43, 0.12, 0.65, 0.96]) },
  stormcoil_eel: { impact: 'static_fork', finale: 'thunder_crown', poses: P([0.23, 1.1, 0.05, 0.2, 0.2, 0.94], [0.01, 1.25, 0.88, 0.11, 0.76, 1.21], [0.92, 1.29, 0.12, 0.32, 0.27, 0.94], [0.97, 1.01, 0.45, 0.49, 0.02, 1.18]) },
  still_mannequin: { impact: 'glass_shard', finale: 'statue_crack', poses: P([0.89, 1.01, 0.71, 0.45, 0.73, 1.13], [-0.57, 1.24, 0.09, 0.54, 0.29, 0.95], [0.03, 1.15, 0.56, 0.18, 0.17, 0.87], [0.76, 1.05, 0.69, 0.37, 0.35, 1.23]) },
  umbral_wraith: { impact: 'veil_wisp', finale: 'wail_ring', poses: P([0.8, 1.28, 0.82, 0.24, 0.15, 1.0], [-0.2, 1.0, 0.13, 0.01, 0.09, 1.12], [0.5, 1.05, 0.85, 0.05, 0.91, 1.06], [0.71, 1.03, 0.19, 0.33, 0.35, 0.88]) },
  spikeback_stegosaur: { impact: 'horn_dust', finale: 'thorn_ring', poses: P([0.35, 1.14, 0.14, 0.55, 0.77, 1.22], [-0.46, 1.17, 0.04, 0.33, 0.18, 1.05], [0.99, 1.12, 0.06, 0.55, 0.91, 1.21], [0.05, 1.05, 0.44, 0.46, 0.82, 1.18]) },
  clubtail_ankylosaur: { impact: 'stone_chip', finale: 'quake_dome', poses: P([-0.24, 1.33, 0.03, 0.08, 0.86, 0.94], [-0.13, 1.05, 0.39, 0.28, 0.12, 0.92], [0.57, 1.2, 0.95, 0.09, 0.82, 1.17], [0.62, 1.1, 0.24, 0.01, 0.55, 0.94]) },
  anvilhead_shark: { impact: 'tide_slap', finale: 'gate_slam', poses: P([1.0, 1.33, 0.86, 0.39, 0.34, 1.11], [0.71, 1.34, 0.05, 0.43, 0.09, 0.91], [-0.28, 1.31, 0.27, 0.57, 0.91, 1.12], [0.05, 1.33, 0.36, 0.39, 0.8, 1.1]) },
  abyss_angler: { impact: 'void_ripple', finale: 'devour_snap', poses: P([-0.51, 1.17, 0.28, 0.15, 0.4, 1.14], [-0.49, 1.28, 0.22, 0.17, 0.39, 0.87], [-0.57, 1.01, 0.87, 0.36, 0.84, 1.19], [0.08, 1.35, 0.44, 0.41, 0.62, 1.01]) },
  faceless_stalker: { impact: 'shadow_cut', finale: 'shadow_split', poses: P([-0.03, 1.01, 0.98, 0.14, 0.16, 1.14], [-0.06, 1.22, 0.88, 0.28, 0.15, 1.2], [0.05, 1.13, 0.84, 0.57, 0.24, 1.23], [0.84, 1.13, 0.12, 0.51, 0.02, 1.09]) },
  the_shrieker: { impact: 'mask_flicker', finale: 'wail_ring', poses: P([0.71, 1.21, 0.9, 0.54, 0.16, 1.03], [0.82, 1.17, 0.78, 0.09, 0.31, 1.14], [-0.17, 1.08, 0.18, 0.36, 0.98, 0.87], [0.01, 1.22, 0.04, 0.48, 0.97, 1.06]) },
  trihorn_charger: { impact: 'horn_dust', finale: 'gore_toss', poses: P([0.25, 1.0, 0.96, 0.19, 0.74, 0.88], [0.4, 1.32, 0.09, 0.24, 0.5, 0.9], [-0.56, 1.08, 0.51, 0.47, 0.26, 0.88], [0.62, 1.05, 0.75, 0.49, 0.13, 0.87]) },
  river_sailback: { impact: 'brine_splash', finale: 'abyss_tide', poses: P([0.61, 1.03, 0.44, 0.55, 0.83, 0.97], [0.16, 1.06, 0.88, 0.51, 0.14, 1.01], [0.5, 1.14, 0.33, 0.0, 0.85, 0.98], [0.84, 1.17, 0.82, 0.56, 0.6, 1.22]) },
  deepgrasp_squid: { impact: 'tendril_lash', finale: 'harpoon_twist', poses: P([-0.31, 1.06, 0.11, 0.5, 0.58, 1.15], [0.65, 1.34, 0.3, 0.5, 0.37, 1.18], [0.48, 1.22, 0.62, 0.13, 0.01, 1.1], [-0.24, 1.3, 0.53, 0.35, 0.51, 0.97]) },
  bog_mother: { impact: 'mud_thud', finale: 'well_ripple', poses: P([-0.04, 1.31, 0.37, 0.51, 0.45, 0.89], [0.12, 1.15, 1.0, 0.16, 0.22, 0.89], [-0.41, 1.16, 0.75, 0.13, 0.46, 1.19], [0.74, 1.2, 0.3, 0.23, 0.64, 0.94]) },
  skin_mimic: { impact: 'mask_flicker', finale: 'dream_shatter', poses: P([0.54, 1.05, 0.27, 0.09, 0.26, 0.85], [-0.08, 1.02, 0.97, 0.32, 0.9, 1.23], [0.35, 1.1, 0.54, 0.34, 0.73, 0.99], [0.18, 1.11, 0.12, 0.13, 0.61, 1.23]) },
  gravejaw_tyrant: { impact: 'bedrock_crack', finale: 'devour_snap', poses: P([0.03, 1.32, 0.32, 0.55, 0.87, 1.22], [0.6, 1.0, 0.91, 0.53, 0.6, 1.17], [0.4, 1.27, 0.95, 0.33, 0.42, 1.14], [-0.52, 1.02, 0.65, 0.26, 0.18, 1.09]) },
  tidewyrm_mosasaur: { impact: 'tide_slap', finale: 'abyss_tide', poses: P([-0.5, 1.05, 0.41, 0.42, 0.26, 1.08], [0.52, 1.18, 0.59, 0.11, 0.62, 0.87], [0.96, 1.01, 0.44, 0.54, 0.33, 1.18], [0.0, 1.21, 0.92, 0.24, 0.56, 1.12]) },
  megatooth_leviathan: { impact: 'brine_splash', finale: 'devour_snap', poses: P([-0.59, 1.29, 0.73, 0.15, 0.29, 0.88], [0.75, 1.18, 0.29, 0.39, 0.94, 1.12], [-0.34, 1.04, 0.91, 0.11, 0.27, 1.18], [-0.41, 1.09, 0.78, 0.09, 0.51, 0.85]) },
  endless_night: { impact: 'void_ripple', finale: 'shadow_split', poses: P([0.72, 1.07, 0.35, 0.23, 0.05, 1.07], [-0.31, 1.16, 0.89, 0.02, 0.84, 0.88], [-0.15, 1.29, 0.51, 0.58, 0.17, 0.92], [0.51, 1.34, 0.55, 0.04, 0.95, 0.99]) },
};

const TAU = Math.PI * 2;

/** The fighter's per-hit impact effect, played where a combo hit connects. */
export function playImpactFx(host: KitHost, fx: ImpactFx, x: number, y: number, dir: 1 | -1, color: string) {
  const P2 = host.spawnParticle.bind(host);
  const fan = (n: number, kind: Parameters<KitHost['spawnParticle']>[7], col: string, speed: number, spread = 1.2, g = 0, size = 3) => {
    for (let i = 0; i < n; i++) {
      const a = (dir === 1 ? 0 : Math.PI) + (Math.random() - 0.5) * spread;
      const v = speed * (0.5 + Math.random() * 0.7);
      P2(x, y, Math.cos(a) * v, Math.sin(a) * v - 40, col, size + Math.random() * 2, 0.45 + Math.random() * 0.3, kind, g);
    }
  };
  const radial = (n: number, kind: Parameters<KitHost['spawnParticle']>[7], col: string, speed: number, g = 0, size = 3) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      P2(x, y, Math.cos(a) * speed, Math.sin(a) * speed, col, size, 0.5, kind, g);
    }
  };
  switch (fx) {
    case 'petal_cut': fan(6, 'petal', '#fbcfe8', 200, 1.6, 60); host.spawnSlashArc(x, y, 34, '#ffffff', dir, 'slash'); break;
    case 'sun_flare': host.spawnStarburst(x, y, 46, '#fde047', 6, 0.18); break;
    case 'rock_burst': fan(7, 'shard', '#78716c', 260, 2.2, 700, 4); host.spawnGroundDust(x, y + 30, dir, 4, '#a8a29e'); break;
    case 'tracer_pop': host.spawnRing(x, y, 22, color, 0.15, 1.5); fan(4, 'spark', '#e0f2fe', 420, 0.4); break;
    case 'static_fork': host.spawnLightning(x, y, x + dir * 40, y - 20 + Math.random() * 40, '#bfdbfe', 1.6); break;
    case 'soul_tear': fan(6, 'ember', '#c4b5fd', 140, 3, -80); break;
    case 'axe_chips': fan(6, 'shard', '#a16207', 300, 1.4, 600, 2.5); break;
    case 'halo_ring': host.spawnRing(x, y - 10, 30, '#fde68a', 0.25, 2); break;
    case 'blood_line': host.spawnBloodSpray(x, y, dir, 5, false, false); host.spawnSlashArc(x, y, 30, '#7f1d1d', dir, 'slash'); break;
    case 'pike_jolt': fan(4, 'spark', '#cbd5e1', 380, 0.3); host.spawnImpactFlash(x + dir * 8, y, '#e2e8f0', 0.5); break;
    case 'cinder_puff': fan(7, 'ember', '#fb923c', 160, 2.4, -60); break;
    case 'frost_crack': fan(5, 'shard', '#bae6fd', 220, 2.4, 300); radial(4, 'star', '#e0f2fe', 60); break;
    case 'leaf_whirl': radial(6, 'leaf', '#4ade80', 120, 40); break;
    case 'cog_spark': fan(5, 'spark', '#fde68a', 340, 1.6, 500); P2(x, y, dir * 80, -160, '#94a3b8', 3, 0.6, 'cog', 600); break;
    case 'spirit_drum': host.spawnRing(x, y, 28, '#86efac', 0.22, 3); host.spawnRing(x, y, 16, '#f0fdf4', 0.22, 2); break;
    case 'bat_flit': fan(3, 'feather', '#1c1917', 180, 2, -40, 4); host.spawnBloodSpray(x, y, dir, 3, false, false); break;
    case 'claw_rake': for (let k = 0; k < 3; k++) host.spawnSlashArc(x + k * 4 * dir, y - 8 + k * 8, 26, color, dir, 'claw'); break;
    case 'stone_chip': fan(6, 'dust', '#a8a29e', 160, 2.6, 100, 4); break;
    case 'horn_dust': host.spawnGroundDust(x, y + 34, dir, 8, '#a8a29e'); break;
    case 'magma_splat': fan(6, 'droplet', '#f97316', 220, 2, 700); break;
    case 'venom_spit': fan(5, 'droplet', '#a3e635', 200, 1.8, 500); break;
    case 'void_ripple': host.spawnRing(x, y, 34, '#7c3aed', 0.3, 2); radial(6, 'ink', '#0b0614', 80); break;
    case 'grave_mist': fan(4, 'smoke', '#cbd5e1', 60, 3, -10, 7); break;
    case 'brine_splash': fan(7, 'droplet', '#5eead4', 240, 2.2, 800); break;
    case 'hell_brand': host.spawnStarburst(x, y, 30, '#dc2626', 5, 0.2); fan(4, 'ember', '#1c1917', 120, 2, -40); break;
    case 'veil_wisp': fan(4, 'smoke', '#e2e8f0', 90, 2.4, -30, 6); break;
    case 'stitch_snap': host.spawnSlashArc(x, y, 22, '#991b1b', dir, 'thrust'); fan(3, 'link', '#e5e7eb', 160, 1.5, 300); break;
    case 'gear_clang': host.spawnImpactFlash(x, y, '#d6d3d1', 0.7); P2(x, y, dir * -60, -200, '#78716c', 4, 0.7, 'cog', 700); break;
    case 'bile_burst': radial(6, 'bubble', '#84cc16', 90, -20, 3.5); break;
    case 'shadow_cut': host.spawnSlashArc(x, y, 30, '#4c1d95', dir, 'flurry'); fan(3, 'smoke', '#0b0a1f', 80, 2, 0, 5); break;
    case 'chain_rattle': fan(4, 'link', '#a8a29e', 200, 1.6, 500); break;
    case 'glass_shard': fan(6, 'shard', '#f0f9ff', 300, 0.9, 200, 2.5); break;
    case 'gust_feather': fan(5, 'feather', '#ecfeff', 260, 0.8, 0); break;
    case 'sand_tick': fan(6, 'dust', '#fde68a', 120, 3, 200, 2); break;
    case 'royal_sigil': host.spawnRing(x, y, 26, '#facc15', 0.25, 1.5); P2(x, y - 10, 0, -40, '#fde68a', 4, 0.5, 'star', 0); break;
    case 'chaos_flare': radial(5, 'glyph', ['#a855f7', '#22d3ee', '#f472b6'][Math.floor(Math.random() * 3)], 110); break;
    case 'mask_flicker': P2(x, y - 10, dir * 40, -60, '#fde68a', 5, 0.5, 'scale', 200); host.spawnImpactFlash(x, y, '#05030a', 0.5); break;
    case 'tide_slap': host.spawnSlashArc(x, y, 34, '#0d9488', dir, 'sweep'); fan(4, 'droplet', '#ccfbf1', 200, 1.6, 700); break;
    case 'serpent_coil': radial(6, 'scale', '#84cc16', 70); break;
    case 'confetti_pop': fan(8, 'confetti', ['#facc15', '#a855f7', '#f472b6', '#22d3ee'][Math.floor(Math.random() * 4)], 220, 2.4, 220); break;
    case 'bell_ring': host.spawnRing(x, y, 24, '#a16207', 0.3, 2.5); host.spawnRing(x, y, 40, '#fbbf24', 0.36, 1.2); break;
    case 'moth_dust': fan(3, 'moth', '#c4b5fd', 80, 3, -30, 3); break;
    case 'reed_whip': host.spawnSlashArc(x, y, 30, '#65a30d', dir, 'backhand'); fan(3, 'droplet', '#ccfbf1', 160, 1.5, 600); break;
    case 'mud_thud': fan(5, 'droplet', '#57534e', 160, 2, 700, 4); break;
    case 'tendril_lash': host.spawnSlashArc(x, y, 28, '#22d3ee', dir, 'claw'); fan(3, 'ink', '#be123c', 100, 2, 0); break;
    // The Ascended
    case 'dawn_flare': host.spawnStarburst(x, y, 52, '#fde047', 8, 0.2); host.spawnRing(x, y, 26, '#fffbeb', 0.18, 2); break;
    case 'storm_arc': host.spawnLightning(x - dir * 10, y - 30, x + dir * 30, y + 10, '#bfdbfe', 2); fan(4, 'spark', '#93c5fd', 380, 0.8); break;
    case 'ember_crown': radial(6, 'ember', '#fb923c', 140, -80); host.spawnRing(x, y - 6, 22, '#f97316', 0.2, 2); break;
    case 'bedrock_crack': fan(6, 'shard', '#57534e', 280, 1.8, 800, 5); host.spawnGroundDust(x, y + 32, dir, 6, '#78716c'); break;
    case 'eclipse_cut': host.spawnSlashArc(x, y, 36, '#a855f7', dir, 'slash'); radial(5, 'ink', '#1e1b4b', 90); break;
    case 'rime_glint': radial(6, 'star', '#e0f2fe', 110); fan(3, 'shard', '#bae6fd', 200, 1.2, 300); break;
    case 'bloom_burst': radial(7, 'petal', '#86efac', 130, 60); break;
    case 'tick_flash': host.spawnRing(x, y, 18, '#fbbf24', 0.12, 2); host.spawnRing(x, y, 30, '#fef3c7', 0.2, 1.2); break;
    case 'boom_ring': host.spawnRing(x, y, 40, '#ccfbf1', 0.16, 3); fan(4, 'dust', '#f0fdfa', 300, 0.6, 0, 5); break;
    case 'world_crack': host.spawnStarburst(x, y, 60, '#facc15', 6, 0.22); fan(5, 'shard', '#18181b', 300, 2, 700, 4); break;
    default: break;
  }
}

/** The closing flourish on the last hit of a fighter's combo string. */
export function playFinaleFx(host: KitHost, fx: FinaleFx, x: number, y: number, dir: 1 | -1, color: string, floorY: number) {
  const P2 = host.spawnParticle.bind(host);
  const radial = (n: number, kind: Parameters<KitHost['spawnParticle']>[7], col: string, speed: number, g = 0, size = 3.5) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      P2(x, y, Math.cos(a) * speed, Math.sin(a) * speed, col, size, 0.7, kind, g);
    }
  };
  host.hitstopTimer = Math.max(host.hitstopTimer, 0.05);
  switch (fx) {
    case 'crescent_bloom': host.spawnSlashArc(x, y, 90, '#ffffff', dir, 'overhead'); radial(10, 'petal', '#fbcfe8', 160, 40); break;
    case 'aegis_nova': host.spawnRing(x, y, 80, '#fde047', 0.35, 5); host.spawnStarburst(x, y, 70, '#fef9c3', 8, 0.24); break;
    case 'quake_dome': host.spawnRing(x, floorY - 6, 130, '#a8a29e', 0.4, 6); host.trauma = Math.min(1, host.trauma + 0.3); break;
    case 'overcharge_pop': host.spawnBloom(x, y, 90, color, 0.3, 0.9); radial(8, 'spark', '#e0f2fe', 320, 400); break;
    case 'thunder_crown': for (let i = 0; i < 3; i++) host.spawnLightning(x + (i - 1) * 30, y - 160, x, y, '#bfdbfe', 2.6); break;
    case 'scythe_eclipse': host.spawnSlashArc(x, y, 100, '#4c1d95', dir, 'spin'); host.spawnBloom(x, y, 80, '#000000', 0.4, 0.6); break;
    case 'war_cry_burst': host.spawnRing(x, y, 100, '#fca5a5', 0.35, 4); radial(8, 'shard', '#a16207', 300, 600); break;
    case 'holy_cross': host.spawnStarburst(x, y, 90, '#fffbeb', 4, 0.3); host.spawnPillarBurst(x, 30, '#fde68a', 0.4); break;
    case 'guillotine_line': host.spawnSlashArc(x, y - 30, 120, '#7f1d1d', dir, 'overhead'); host.spawnBloodSpray(x, y, dir, 12, true, false); break;
    case 'gate_slam': host.spawnRing(x, floorY - 6, 100, color, 0.3, 5); host.spawnGroundDust(x, floorY, 0, 12, '#a8a29e'); break;
    case 'flame_spiral': for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU * 1.5; P2(x + Math.cos(a) * i * 3, y - i * 4, -Math.sin(a) * 80, -60, i % 2 ? '#fb923c' : '#fde047', 4, 0.7, 'ember', -40); } break;
    case 'ice_bloom': radial(8, 'shard', '#bae6fd', 220, 200, 5); host.spawnRing(x, y, 60, '#e0f2fe', 0.3, 3); break;
    case 'thorn_ring': radial(10, 'leaf', '#166534', 200, 100); host.spawnRing(x, floorY - 4, 70, '#4ade80', 0.3, 3); break;
    case 'gear_fountain': for (let i = 0; i < 6; i++) P2(x, y, (Math.random() - 0.5) * 240, -260 - Math.random() * 120, '#94a3b8', 4, 1.0, 'cog', 800); break;
    case 'totem_pulse': for (let i = 0; i < 3; i++) host.spawnRing(x, y, 40 + i * 30, '#86efac', 0.3 + i * 0.1, 2.5); break;
    case 'blood_crescent': host.spawnSlashArc(x, y, 90, '#b91c1c', dir, 'uppercut'); host.spawnBloodSpray(x, y, dir, 10, true, false); break;
    case 'moon_slash': host.spawnSlashArc(x, y, 110, '#fef2f2', dir, 'spin'); host.spawnBloom(x, y - 30, 90, '#fecaca', 0.35, 0.6); break;
    case 'statue_crack': host.spawnBurst(x, y, '#a8a29e', 16, 260, 'shard'); host.spawnImpactFlash(x, y, '#d6d3d1', 1.2); break;
    case 'gore_toss': host.spawnSlashArc(x, y + 10, 90, color, dir, 'uppercut'); host.spawnGroundDust(x, floorY, dir, 10, '#a8a29e'); break;
    case 'lava_geyser': for (let i = 0; i < 12; i++) P2(x + (Math.random() - 0.5) * 30, floorY - 6, (Math.random() - 0.5) * 120, -340 - Math.random() * 160, '#f97316', 4, 0.9, 'ember', 700); break;
    case 'triple_snap': for (let k = 0; k < 3; k++) host.spawnSlashArc(x, y - 24 + k * 24, 50, ['#fb923c', '#a3e635', '#7dd3fc'][k], dir, 'claw'); break;
    case 'singularity_pop': radial(12, 'ink', '#7c3aed', -120); host.spawnImpactFlash(x, y, '#000000', 1.4); break;
    case 'rime_burst': radial(10, 'smoke', '#e0f2fe', 120, -10, 7); break;
    case 'ink_wave': for (let i = 0; i < 12; i++) P2(x - dir * 40 + i * dir * 8, floorY - 8, dir * 160, -200, '#0f172a', 5, 0.7, 'ink', 700); break;
    case 'infernal_x': host.spawnSlashArc(x, y, 80, '#dc2626', dir, 'slash'); host.spawnSlashArc(x, y, 80, '#1c1917', (-dir) as 1 | -1, 'backhand'); break;
    case 'wail_ring': for (let i = 0; i < 3; i++) host.spawnRing(x, y, 50 + i * 35, '#e2e8f0', 0.4 + i * 0.1, 1.5); break;
    case 'suture_burst': radial(8, 'link', '#991b1b', 220, 400); host.spawnBloodSpray(x, y, dir, 8, false, false); break;
    case 'piston_strike': host.spawnImpactFlash(x, y, '#e5e7eb', 1.3); radial(8, 'smoke', '#e5e7eb', 140, -20, 6); break;
    case 'devour_snap': host.spawnSlashArc(x, y - 20, 70, '#65a30d', 1, 'claw'); host.spawnSlashArc(x, y + 20, 70, '#65a30d', -1, 'claw'); break;
    case 'shadow_split': for (let i = 0; i < 3; i++) host.spawnSlashArc(x + (i - 1) * 24, y, 60, '#4c1d95', dir, 'flurry'); break;
    case 'harpoon_twist': host.spawnRing(x, y, 50, '#e7e5e4', 0.3, 3); radial(6, 'link', '#a8a29e', 180, 500); break;
    case 'shatter_lace': radial(14, 'shard', '#f0f9ff', 280, 100, 2.5); break;
    case 'cyclone_pop': for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; P2(x + Math.cos(a) * 30, y + 20 - i * 6, -Math.sin(a) * 200, -120, '#ecfeff', 3, 0.7, 'feather', 0); } break;
    case 'hourglass_flip': host.spawnRing(x, y - 30, 30, '#fde68a', 0.4, 2); host.spawnRing(x, y + 10, 30, '#fde68a', 0.4, 2); radial(8, 'dust', '#fde68a', 80, 200, 2); break;
    case 'crown_burst': radial(8, 'star', '#facc15', 200, 0); host.spawnRing(x, y, 70, color, 0.3, 3); break;
    case 'cosmic_rend': host.spawnLightning(x - 60, y - 60, x + 60, y + 60, '#a855f7', 3); radial(10, 'glyph', '#22d3ee', 160); break;
    case 'pharaoh_eye': host.spawnRing(x, y - 50, 24, '#fde68a', 0.5, 2.5); host.spawnBloom(x, y - 50, 60, '#05030a', 0.5, 0.8); break;
    case 'abyss_tide': for (let i = 0; i < 14; i++) P2(x + (i - 7) * 10, floorY - 8, dir * 60, -260 - Math.random() * 120, '#5eead4', 3, 0.8, 'droplet', 900); break;
    case 'dragon_coil': for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU * 1.5; P2(x + Math.cos(a) * 34, y + 20 - i * 5, 0, 0, i % 2 ? '#f97316' : '#84cc16', 4, 0.7, 'scale', 0); } break;
    case 'jack_spring': host.spawnStarburst(x, y, 70, '#f472b6', 8, 0.24); radial(10, 'confetti', '#facc15', 260, 220); break;
    case 'penance_toll': host.spawnRing(x, y, 90, '#a16207', 0.45, 4); radial(6, 'link', '#a8a29e', 200, 500); break;
    case 'dream_shatter': radial(10, 'moth', '#c4b5fd', 140, -30); host.spawnImpactFlash(x, y, '#ddd6fe', 1); break;
    case 'well_ripple': for (let i = 0; i < 3; i++) host.spawnRing(x, floorY - 4, 30 + i * 30, '#5eead4', 0.35 + i * 0.1, 2); break;
    case 'hook_reap': host.spawnSlashArc(x, y, 90, '#78716c', dir, 'sweep'); radial(6, 'droplet', '#57534e', 200, 700); break;
    case 'hive_burst': radial(10, 'bubble', '#22d3ee', 200, 300, 4); host.spawnBurst(x, y, '#be123c', 8, 200, 'ink'); break;
    default: break;
  }
}
