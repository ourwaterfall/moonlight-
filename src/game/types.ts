export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type TeamId = 'crimson' | 'azure' | 'emerald' | 'amber';

export type ToolMode = 'spawn' | 'grab' | 'inspect';

export type FighterTier = 'basic' | 'specialist' | 'elite';

export type FighterCategory = 'basic' | 'melee' | 'ranged' | 'magic' | 'heavy';

export type FighterPersonality = 'cowardly' | 'proud' | 'chaotic' | 'stoic' | 'feral';

export type SurfaceTextureKind =
  | 'damascus_steel'
  | 'obsidian_plate'
  | 'gold_filigree'
  | 'ninja_weave'
  | 'royal_brocade'
  | 'reptile_scales'
  | 'dragon_scales'
  | 'tattered_wool'
  | 'weathered_leather'
  | 'chiseled_stone'
  | 'magma_crust'
  | 'cryo_crystal'
  | 'necrotic_bone'
  | 'shadow_mist'
  | 'flayed_flesh'
  | 'rusted_iron'
  | 'straw_weave'
  | 'cursed_silk'
  | 'devil_hide'
  | 'cyborg_plating'
  // Eldritch & Horror surfaces
  | 'cosmic_void'
  | 'pondweed'
  | 'burlap'
  | 'patchwork'
  | 'parasite_flesh';

// 32 distinct, mechanically active combat status effects
export type StatusEffectType =
  | 'burn'
  | 'hellfire'
  | 'freeze'
  | 'frostbite'
  | 'stun'
  | 'poison'
  | 'acid'
  | 'shock'
  | 'bleed'
  | 'hemorrhage'
  | 'root'
  | 'daze'
  | 'fear'
  | 'blind'
  | 'curse'
  | 'soul_drain'
  | 'shadow_bind'
  | 'sleep'
  | 'nightmare'
  | 'wind_shear'
  | 'sonic_ring'
  | 'tele_hold'
  | 'armor_break'
  | 'cripple'
  | 'silence'
  | 'weakness'
  | 'mark'
  | 'knockdown'
  | 'rage'
  | 'haste'
  | 'regen'
  | 'unstoppable';

export type MonsterBodyStyle =
  | 'slime'
  | 'goblin'
  | 'quadruped'
  | 'arachnid'
  | 'winged_fiend'
  | 'fungus'
  | 'floating_orb'
  | 'minotaur'
  | 'werewolf'
  | 'dragon'
  | 'hydra'
  | 'kraken'
  | 'magma'
  | 'golem'
  | 'nm_stalker'
  | 'nm_crawler'
  | 'nm_wraith'
  | 'nm_maw_horror';

export type ArchetypeId =
  | 'ronin'
  | 'valkyrie'
  | 'titan'
  | 'sniper'
  | 'monk'
  | 'reaper'
  | 'barbarian'
  | 'paladin'
  | 'executioner'
  | 'warden'
  | 'pyromancer'
  | 'frost_mage'
  | 'druid'
  | 'engineer'
  | 'shaman'
  | 'vampire'
  | 'werewolf'
  | 'gargoyle'
  | 'minotaur'
  | 'magma_elemental'
  | 'hydra'
  | 'void_behemoth'
  | 'lich_dragon'
  | 'kraken_spawn'
  | 'abyss_demon'
  | 'nm_weeping_bride'
  | 'nm_flesh_weaver'
  | 'nm_clockwork_fiend'
  | 'nm_hungry_maw'
  | 'umbra'
  | 'harrow'
  | 'rime'
  | 'zephyra'
  | 'seren'
  | 'vharos'
  // Eldritch & Horror
  | 'azathoth'
  | 'nyarlathotep'
  | 'cthulhu'
  | 'valak'
  | 'grinmaw'
  | 'hook_abbot'
  | 'somnus'
  | 'mirelle'
  | 'marsh_butcher'
  | 'assimilant'
  // Original anime-style fighters
  | 'aurel_vane'
  | 'veyran_korr'
  | 'calen_vey'
  | 'zuri_en'
  | 'serakai'
  | 'myx_4'
  | 'gumori'
  | 'tala_voss'
  | 'axi_9'
  | 'brakka_orr'
  | 'rillo_venn'
  | 'oryx_ten'
  | 'solenne_arc'
  | 'gorrin_vale'
  | 'imani_okafor'
  | 'ryota_hanabira'
  | 'vessa_thorne'
  | 'tomo_brask'
  | 'shiori_kagenui'
  | 'ilya_marsh'
  | 'pip_sprocket'
  | 'yuna_hollowell'
  // 12 Original Villains
  | 'vesper_kain'
  | 'morvane'
  | 'kharza_briar_maw'
  | 'caligo_vey'
  | 'dreadmarshal_odran'
  | 'nm_nerezza_coil'
  | 'eryx_vanta'
  | 'nm_sable_noct'
  | 'vhal_tern'
  | 'ygrette_mourne'
  | 'thessel'
  | 'orryx_mal'
  | 'vael_oruun'
  | 'ren_aldarae'
  | 'ashra_veil'
  | 'nyx_calloran'
  | 'caspian_rook'
  | 'doran_kesh'
  | 'kestrel_morrow'
  | 'zahra_kade'
  | 'talin_frost'
  | 'mireya_quell'
  | 'gloop_slime'
  | 'ashwing_drake'
  | 'rimebone_wyrm'
  | 'starfall_titan'
  | 'ember_mite'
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
  | 'void_stalker'
  | 'trench_kraken';

export type WeaponType =
  | 'axe'
  | 'breath_maw'
  | 'chain_spear'
  | 'claws'
  | 'cursed_censer'
  | 'daggers'
  | 'eldritch_maw'
  | 'gauntlets'
  | 'greataxe'
  | 'greathammer'
  | 'greatsword'
  | 'halberd'
  | 'hourglass_staff'
  | 'ice_blade'
  | 'iron_bell'
  | 'katana'
  | 'mace'
  | 'orb_eye'
  | 'railgun'
  | 'scepter_orbs'
  | 'scythe'
  | 'sewing_shears'
  | 'shield_spear'
  | 'staff'
  | 'steel_fans'
  | 'tentacles'
  | 'void_kunai'
  | 'wrench'
  // Eldritch & Horror weapons
  | 'chaos_tendrils'
  | 'shadow_ankh'
  | 'abyssal_claws'
  | 'serpent_staff'
  | 'confetti_fan'
  | 'penitent_bell'
  | 'needle_fingers'
  | 'reed_lash'
  | 'billhook'
  | 'tendril_mass'
  // Anime-Inspired Original weapons
  | 'sky_quarterstaff'
  | 'pulse_gauntlets'
  | 'chrono_sabre'
  | 'harmonic_bracers'
  | 'halo_discs'
  | 'lattice_blades'
  | 'elastic_mallets'
  | 'rift_claymore'
  | 'photon_rings'
  | 'seismic_cestus'
  | 'phantom_chakram'
  | 'null_spheres'
  | 'prism_blades'
  | 'tide_knuckles'
  | 'gravity_anklets'
  | 'firework_gloves'
  | 'aura_pike'
  | 'brawler_tape'
  | 'kunai_bandolier'
  | 'practice_katana'
  | 'gadget_wrench'
  | 'spirit_bow'
  // 12 Original Villain weapons
  | 'dusk_rapier'
  | 'prism_glaive'
  | 'orbit_astrolabe'
  | 'hex_spool'
  | 'siege_caestus'
  | 'thorn_claws'
  | 'furnace_mauls'
  | 'chime_censer'
  | 'cold_lantern'
  | 'obsidian_scepter'
  | 'ashen_estoc'
  | 'calamity_odachi';

export type HeadgearStyle =
  | 'antler_hood'
  | 'cyber_visor'
  | 'executioner_hood'
  | 'feathered_mask'
  | 'flame_cowl'
  | 'frost_circlet'
  | 'frost_crown'
  | 'goggles'
  | 'halo_dial'
  | 'horned_helm'
  | 'hunter_mask'
  | 'jade_hairpin'
  | 'kasa'
  | 'monster_none'
  | 'nm_flayed_skull'
  | 'nm_lantern_cage'
  | 'nm_stitch_mask'
  | 'nm_weeping_veil'
  | 'noble_crest'
  | 'skull_hood'
  | 'sovereign_crown'
  | 'spiky_band'
  | 'templar_helm'
  | 'viking_helm'
  | 'void_cowl'
  | 'warden_crown'
  | 'winged_helm'
  // Eldritch & Horror heads
  | 'chaos_nucleus'
  | 'faceless_pharaoh'
  | 'octopus_head'
  | 'imp_horns'
  | 'jester_grin'
  | 'iron_halo_hood'
  | 'porcelain_mask'
  | 'drowned_hair'
  | 'sack_hood'
  | 'parasite_bloom'
  // Anime-Inspired Original headgear
  | 'suncrest_band'
  | 'vanguard_crown'
  | 'scholar_ribbon'
  | 'jade_turban'
  | 'prism_crest'
  | 'chimera_carapace'
  | 'puffy_hood'
  | 'chrono_visor'
  | 'optic_halo'
  | 'rage_collar'
  | 'plume_crest'
  | 'arbiter_mask'
  | 'prism_tiara'
  | 'tide_topknot'
  | 'gravity_braids'
  | 'firework_bandana'
  | 'aura_visor_helm'
  | 'street_cap'
  | 'ninja_hood_mask'
  | 'student_ponytail'
  | 'goggle_mop'
  | 'fox_ear_hood'
  // 12 Original Villain headgear
  | 'eclipse_veil'
  | 'mirror_visor_crown'
  | 'orbit_mitre'
  | 'velvet_wimple'
  | 'ash_greathelm'
  | 'briar_antlers'
  | 'furnace_brazier'
  | 'bell_shroud'
  | 'lantern_cowl'
  | 'hollow_crown'
  | 'ashen_sallet'
  | 'ash_diadem';

export type BehaviorPolicy =
  | 'duelist'
  | 'tank'
  | 'kiter'
  | 'juggernaut'
  | 'sniper'
  | 'flanker'
  | 'rushdown'
  | 'bruiser'
  | 'timid';

export type FighterActionState =
  | 'idle'
  | 'advance'
  | 'retreat'
  | 'evade'
  | 'beg'
  | 'getup'
  | 'block'
  | 'parry_flash'
  | 'basic_windup'
  | 'basic_active'
  | 'special_windup'
  | 'special_active'
  | 'grab_hold'
  | 'grab_drag'
  | 'grab_beatdown'
  | 'grab_bite'
  | 'grab_throw'
  | 'air_slam'
  | 'air_shoot'
  | 'finisher_active'
  | 'taunt'
  | 'charge'
  | 'recovery'
  | 'ragdoll'
  | 'dead';

export type GrappleThrowKind =
  | 'collar'
  | 'chokeslam'
  | 'suplex'
  | 'wall_hurl'
  | 'spin'
  | 'air_slam'
  | 'crowd_bowl'
  | 'drag_slam'
  | 'bite_maul'
  | 'beatdown_launch'
  | 'powerbomb'
  | 'izuna_drop'
  | 'meteor_throw';

export interface FighterAiProfile {
  /** Tactical intellect (0.20 = instinctual brute, 0.98 = grandmaster tactician). */
  intelligence: number;
  /** Decision/reflex interval in seconds (0.04s lightning fast .. 0.39s deliberate). */
  reactionTime: number;
  /** Individualized locomotion/action tempo multiplier (0.82 .. 1.26). */
  speedProfile: number;
  /** Individualized attack windup/cooldown tempo multiplier (0.78 .. 1.28; higher = faster strikes). */
  attackTempo: number;
  /** Propensity to chase, cancel, air-juggle, and extend combos indefinitely (0.25 .. 0.96). */
  comboExtendBias: number;
  /** Propensity to initiate grabs, chokeholds, suplexes & wall throws (0.06 .. 0.65). */
  grappleTendency: number;
  /** Propensity to clamp-bite held targets (feral, vampire, dragon, horror) (0.04 .. 0.85). */
  biteTendency: number;
  /** Propensity to drag held targets across the arena floor before slamming (0.06 .. 0.75). */
  dragTendency: number;
  /** Propensity to jump-chase airborne foes, juggle & spike downward (0.10 .. 0.88). */
  aerialAggression: number;
  /** Probability of deflecting projectiles or parrying close strikes (0.08 .. 0.88). */
  deflectSkill: number;
  /** Brutality bias for ground-and-pound, heavy slams & relentless pursuit (0.10 .. 0.96). */
  brutality: number;
  /** Preferred throw finish when holding an enemy. */
  preferredThrow: GrappleThrowKind;
  /** Hand-authored fight personality (spacing, temperament, dodging, special/ultimate habits, signature tactic). */
  personality: AiPersonality;
}

/** How a fighter prefers to spend specials. */
export type SpecialPattern = 'opener' | 'punisher' | 'combo_ender' | 'zoner' | 'trapper' | 'reactive';
/** When a fighter cashes in a full super meter. */
export type UltPattern = 'execute' | 'opener' | 'comeback' | 'combo' | 'crowd';
/** The one behaviour that makes a fighter recognisable at a glance. */
export type SignatureTactic =
  | 'counter_wait' // patient; blocks and waits for a whiff, then punishes
  | 'aerial' // lives in the air: jump-ins, air strikes, hops over
  | 'armor_walk' // walks straight through hits, rarely blocks or dodges
  | 'snipe' // holds max range and backs off when approached
  | 'rushdown' // relentless short-range pressure with short hops
  | 'footsies' // dances on the edge of its reach and whiff-punishes
  | 'berserk' // gets wilder and more aggressive as health drops
  | 'guard_advance' // advances behind its guard, shoves to open space
  | 'grapple_hunt' // closes in for grabs, shoves and body checks
  | 'pressure_wall' // herds opponents into the corner
  | 'kite' // backpedals while firing, never lets foes settle
  | 'zone_control' // holds the middle, slow, area specials, makes foes come to it
  | 'summoner' // keeps distance while minions and totems work
  | 'turret_nest' // plants traps/turrets and fights near them
  | 'blink_behind' // flanks and crosses up behind the target
  | 'pounce' // leaps onto targets from mid range
  | 'dive_bomb' // jumps high and stomps down onto targets
  | 'charge_bull' // backs off to get a run-up, then charges
  | 'feint' // fake approaches and retreats to draw a whiff
  | 'hit_and_run' // darts in, strikes, darts back out
  | 'stalk' // never retreats, walks the target down relentlessly
  | 'hook_pull' // pulls targets in from range, then punishes
  | 'fog_ambush' // fogs/hangs back, then bursts in for an ambush
  | 'trap_bait' // sets traps then retreats to lure foes across them
  | 'juggle' // launches and chases into the air
  | 'orbit'; // circles at mid range, switching sides with hops

export interface AiPersonality {
  /** 0 = waits for the opponent, 1 = constant pressure. */
  aggression: number;
  /** Preferred horizontal distance to the target, px. */
  idealRange: number;
  /** 0 = acts on impulse, 1 = waits for openings (hesitates longer before committing). */
  patience: number;
  /** Chance to react correctly to a read threat (projectile, zone, wind-up). */
  dodgeSkill: number;
  /** Seconds a threat must be visible before the fighter can react to it. */
  dodgeReaction: number;
  /** 0..1 how often it hops, jumps in and jumps over. */
  jumpFrequency: number;
  /** 0..1 how hard it chases combos instead of resetting to neutral. */
  comboGreed: number;
  /** HP ratio below which it starts backing off (0 = never retreats). */
  retreatHp: number;
  specialPattern: SpecialPattern;
  ultPattern: UltPattern;
  signature: SignatureTactic;
}

export type SpecialVisualStyle =
  // Bespoke engine handlers
  | 'arc_mine'
  | 'backflip_scatter'
  | 'bastion_heal'
  | 'bat_swarm'
  | 'blink_ember'
  | 'blood_frenzy'
  | 'bone_eruption'
  | 'bull_stampede'
  | 'chain_hook'
  | 'colossus_throw'
  | 'crescent_wave'
  | 'crusader_ram'
  | 'dash_slash'
  | 'demon_dive'
  | 'dragon_fire'
  | 'dread_harvest'
  | 'earthshaker'
  | 'eyebeam'
  | 'fear_howl'
  | 'fireball_volley'
  | 'flame_jet'
  | 'frost_nova'
  | 'gargoyle_drop'
  | 'guillotine_chop'
  | 'hydra_barrage'
  | 'hydra_cone'
  | 'hydra_thrash'
  | 'ice_breath'
  | 'ice_lance'
  | 'kraken_crush'
  | 'lance_throw'
  | 'launcher_slam'
  | 'lich_dive'
  | 'lightning_palm'
  | 'magma_eruption'
  | 'meteor_call'
  | 'nm_abyssal_maw'
  | 'nm_blood_rain'
  | 'nm_bone_prison'
  | 'nm_flesh_hook'
  | 'nm_maddening_gaze'
  | 'nm_screaming_choir'
  | 'nm_soul_harvest'
  | 'nm_tendril_impale'
  | 'nm_void_possess'
  | 'orbital_strike'
  | 'pounce_maul'
  | 'railbeam'
  | 'rally_cry'
  | 'scythe_reap'
  | 'shadow_step'
  | 'shield_charge'
  | 'shock_uppercut'
  | 'solar_nova'
  | 'soul_wisps'
  | 'spear_wall'
  | 'static_halo'
  | 'stone_gaze'
  | 'storm_call'
  | 'sun_slam'
  | 'tempest_beam'
  | 'thunderclap_dash'
  | 'tornado_kick'
  | 'totem_shock'
  | 'vampire_bite'
  | 'vine_snare'
  | 'void_vortex'
  | 'whirlwind'
  | 'wing_gust'
  | 'wolf_frenzy'
  // Beat-choreographed specials & ultimates (see specialChoreography.ts)
  | 'iai_counter'
  | 'ult_petal_storm'
  | 'ult_sky_spears'
  | 'ult_world_breaker'
  | 'ult_killzone'
  | 'ult_heavenfall'
  | 'ult_final_toll'
  | 'axe_boomerang'
  | 'war_leap'
  | 'ult_ragnarok'
  | 'holy_smite'
  | 'sanctuary_mend'
  | 'vow_of_steel'
  | 'ult_dawnbreaker'
  | 'iron_sweep'
  | 'dread_pull'
  | 'ult_verdict'
  | 'warden_quake'
  | 'halberd_sweep'
  | 'sky_vault'
  | 'ult_citadel'
  | 'ult_inferno_sigil'
  | 'blizzard_ring'
  | 'ult_absolute_zero'
  | 'natures_bloom'
  | 'seed_barrage'
  | 'thorn_wall'
  | 'ult_grove'
  | 'shock_mine'
  | 'coil_beam'
  | 'wrench_overdrive'
  | 'deploy_turret'
  | 'ult_overclock'
  | 'ancestral_mend'
  | 'ult_stampede'
  | 'mist_step'
  | 'ult_crimson_eclipse'
  | 'ult_blood_moon'
  | 'ult_cathedral'
  | 'minotaur_quake'
  | 'bull_toss'
  | 'ult_labyrinth'
  | 'meteor_toss'
  | 'ult_caldera'
  | 'hydra_regen'
  | 'ult_nine_fangs'
  | 'beholder_wisps'
  | 'beholder_blink'
  | 'ult_singularity_gaze'
  | 'lich_spikes'
  | 'lich_nova'
  | 'ult_frostwyrm'
  | 'kraken_hook'
  | 'kraken_storm'
  | 'ult_maelstrom'
  | 'demon_meteor'
  | 'demon_roar'
  | 'ult_apocalypse'
  | 'veil_drift'
  | 'ult_drowned_wedding'
  | 'ult_sinew_cocoon'
  | 'gear_grinder'
  | 'ult_iron_maiden'
  | 'devour_lunge'
  | 'bile_geyser'
  | 'ult_endless_hunger'
  | 'void_clone_tag'
  | 'umbral_drop'
  | 'void_portal'
  | 'ult_echoes'
  | 'bola_snare'
  | 'harpoon_vault'
  | 'trap_line'
  | 'ult_great_hunt'
  | 'frost_riposte'
  | 'glacier_lunge'
  | 'shardstorm'
  | 'ice_mirror'
  | 'ult_winter_waltz'
  | 'fan_gale'
  | 'updraft_waltz'
  | 'petal_cyclone'
  | 'ult_monsoon'
  | 'time_stop_field'
  | 'rewind_step'
  | 'haste_sigil'
  | 'temporal_echo'
  | 'ult_hour_of_ruin'
  | 'soul_orb_volley'
  | 'throne_gravity'
  | 'summon_wraiths'
  | 'dominion_beam'
  | 'ult_imperial_cataclysm'
  // Eldritch & Horror
  | 'piper_chorus'
  | 'reality_tear'
  | 'chaos_nova'
  | 'blind_gravity'
  | 'ult_daemon_sultan'
  | 'mask_swap'
  | 'madness_whisper'
  | 'shadow_tendril_grab'
  | 'pharaoh_blink'
  | 'ult_crawling_chaos'
  | 'tentacle_face_grab'
  | 'rlyeh_tide'
  | 'wing_buffet'
  | 'dream_pulse'
  | 'ult_sunken_city'
  | 'twin_dragon_breath'
  | 'serpent_swarm'
  | 'treasure_curse'
  | 'dive_bite'
  | 'ult_goetic_host'
  | 'spring_trap'
  | 'confetti_fan_toss'
  | 'hypno_lantern'
  | 'funhouse_mirrors'
  | 'ult_last_carnival'
  | 'portal_hooks'
  | 'bell_toll'
  | 'penance_brand'
  | 'chain_cage'
  | 'ult_litany_iron'
  | 'sleep_fog'
  | 'dream_drag'
  | 'moth_swarm'
  | 'false_waking'
  | 'ult_endless_night'
  | 'water_lash'
  | 'reed_binding'
  | 'well_ambush'
  | 'reflection_curse'
  | 'ult_deep_well'
  | 'relentless_walk'
  | 'billhook_hurl'
  | 'lantern_vanish'
  | 'butcher_cleave'
  | 'ult_harvest'
  | 'tendril_burst'
  | 'mimicry'
  | 'crawler_split'
  | 'infest'
  | 'ult_total_assimilation'
  // Anime-Inspired Originals (48 distinct choreographies)
  | 'vane_pole_vault'
  | 'vane_dawn_volley'
  | 'vane_sunchord'
  | 'ult_vane_zenith'
  | 'korr_sovereign_rush'
  | 'korr_starfall_salvo'
  | 'korr_gravity_crush'
  | 'ult_korr_astral_flare'
  | 'calen_flash_step'
  | 'calen_surge_wave'
  | 'calen_emerald_gale'
  | 'ult_calen_horizon'
  | 'zuri_coiled_lash'
  | 'zuri_drill_lance'
  | 'zuri_tri_echo'
  | 'ult_zuri_world_chime'
  | 'serakai_pinpoint'
  | 'serakai_saw_halo'
  | 'serakai_tele_crush'
  | 'ult_serakai_cold_star'
  | 'myx_stinger_drain'
  | 'myx_lattice_mirror'
  | 'myx_cyclone_burst'
  | 'ult_myx_omega_core'
  | 'gumori_rubber_rebound'
  | 'gumori_sugar_spark'
  | 'gumori_vapor_mend'
  | 'ult_gumori_pink_tempest'
  | 'tala_flash_draw'
  | 'tala_chrono_cage'
  | 'tala_blazing_rain'
  | 'ult_tala_rift_finale'
  | 'axi_impulse_kick'
  | 'axi_barrier_counter'
  | 'axi_photon_fan'
  | 'ult_axi_infinite_cascade'
  | 'brakka_shackle_dash'
  | 'brakka_crater_drag'
  | 'brakka_seismic_roar'
  | 'ult_brakka_cataclysm'
  | 'rillo_sprite_tag'
  | 'rillo_kite_ring'
  | 'rillo_meteor_drop'
  | 'ult_rillo_mischief_nova'
  | 'oryx_flick'
  | 'oryx_ruin_sphere'
  | 'oryx_yawn_step'
  | 'ult_oryx_unmaking'
  | 'prism_spectrum_lance'
  | 'prism_refraction_rush'
  | 'prism_bulwark'
  | 'ult_prism_full_spectrum'
  | 'tide_riptide_rush'
  | 'tide_undertow_palm'
  | 'tide_geyser_uppercut'
  | 'ult_tide_maelstrom'
  | 'grav_heavy_step'
  | 'grav_float_lock'
  | 'grav_orbit_rush'
  | 'ult_grav_event_horizon'
  | 'fw_roman_candle'
  | 'fw_starburst_rush'
  | 'fw_chrysanthemum_shell'
  | 'ult_fw_grand_finale'
  | 'aura_pike_throw'
  | 'aura_bastion_charge'
  | 'aura_clash_ring'
  | 'ult_aura_sovereign_armor'
  | 'brawl_shoulder_tackle'
  | 'brawl_trash_lid'
  | 'brawl_haymaker_hook'
  | 'ult_brawl_market_rumble'
  | 'kunai_smoke_bomb'
  | 'kunai_wire_trap'
  | 'kunai_shadow_stitch'
  | 'ult_kunai_hundred_letters'
  | 'student_rising_cut'
  | 'student_dash_cut'
  | 'student_drilled_counter'
  | 'ult_student_hundred_forms'
  | 'gadget_drone_biscuit'
  | 'gadget_spring_trap'
  | 'gadget_bubble_shield'
  | 'ult_gadget_science_fair'
  | 'spirit_fox_guide'
  | 'spirit_arrow_rain'
  | 'spirit_step_shot'
  | 'ult_spirit_thousand_foxes'
  // 12 Original Villains (48 distinct choreographies)
  | 'kain_eclipse_lunge'
  | 'kain_dusk_riposte'
  | 'kain_veil_step'
  | 'ult_kain_umbra_eclipse'
  | 'caligo_mirror_split'
  | 'caligo_prism_barrage'
  | 'caligo_refract_counter'
  | 'ult_caligo_hall_of_mirrors'
  | 'eryx_black_orbit'
  | 'eryx_gravity_shear'
  | 'eryx_aphelion_ray'
  | 'ult_eryx_singularity_well'
  | 'ygrette_velvet_snare'
  | 'ygrette_hex_needle'
  | 'ygrette_crimson_curtsy'
  | 'ult_ygrette_grand_covin'
  | 'odran_ash_rampart'
  | 'odran_siege_breaker'
  | 'odran_banner_rally'
  | 'ult_odran_cinder_bastion'
  | 'kharza_briar_lash'
  | 'kharza_root_snare'
  | 'kharza_thorn_pounce'
  | 'ult_kharza_bramble_cataclysm'
  | 'thessel_furnace_vent'
  | 'thessel_grief_slam'
  | 'thessel_cinder_chain'
  | 'ult_thessel_soul_kiln'
  | 'nerezza_silent_toll'
  | 'nerezza_chime_echo'
  | 'nerezza_shroud_drift'
  | 'ult_nerezza_requiem_peal'
  | 'sable_lantern_lure'
  | 'sable_shadow_reach'
  | 'sable_snuff_ambush'
  | 'ult_sable_cold_hunger'
  | 'morvane_crown_edict'
  | 'morvane_obsidian_spire'
  | 'morvane_regent_tether'
  | 'ult_morvane_hollow_decree'
  | 'vhal_ashen_feint'
  | 'vhal_cinder_pinion'
  | 'vhal_sever_arc'
  | 'ult_vhal_emberless_fall'
  | 'orryx_cinder_cleave'
  | 'orryx_sovereign_step'
  | 'orryx_ash_torrent'
  | 'ult_orryx_black_coronation'
  | (string & {});

export interface ComboStepDef {
  name: string;
  animStyle:
    | 'slash'
    | 'uppercut'
    | 'slam'
    | 'thrust'
    | 'spin'
    | 'bite'
    | 'claw'
    | 'shot'
    | 'burst'
    | 'kick'
    | 'sweep'
    | 'flurry'
    | 'backhand'
    | 'dropkick'
    | 'overhead'
    | 'counter';
  damageMult: number;
  knockbackX: number;
  knockbackY: number;
  ragdollForce: number;
  rangeBonus?: number;
  status?: StatusEffectType;
  statusDuration?: number;
  hitCount?: number;
  lungeVx?: number;
  lungeVy?: number;
  projCount?: number;
  projSpread?: number;
  aoeRadius?: number;
  lifestealRatio?: number;
  pullX?: number;
  piercing?: boolean;
  homing?: boolean;
  returning?: boolean;
  /** Per-hit motion shaping applied on top of the animStyle pose (see physics.applyComboPose). */
  pose?: ComboPose;
  /** Impact effect for this hit (defaults to the fighter's combo kit impact). */
  fx?: ImpactFx;
}

/** h: strike height (-1 low .. 1 high), r: reach scale, l: body lean, c: crouch, a: hand arc during the strike, t: tempo (windup scale). */
export interface ComboPose {
  h: number;
  r: number;
  l: number;
  c: number;
  a: number;
  t: number;
}

export type ImpactFx =
  | 'petal_cut'
  | 'sun_flare'
  | 'rock_burst'
  | 'tracer_pop'
  | 'static_fork'
  | 'soul_tear'
  | 'axe_chips'
  | 'halo_ring'
  | 'blood_line'
  | 'pike_jolt'
  | 'cinder_puff'
  | 'frost_crack'
  | 'leaf_whirl'
  | 'cog_spark'
  | 'spirit_drum'
  | 'bat_flit'
  | 'claw_rake'
  | 'stone_chip'
  | 'horn_dust'
  | 'magma_splat'
  | 'venom_spit'
  | 'void_ripple'
  | 'grave_mist'
  | 'brine_splash'
  | 'hell_brand'
  | 'veil_wisp'
  | 'stitch_snap'
  | 'gear_clang'
  | 'bile_burst'
  | 'shadow_cut'
  | 'chain_rattle'
  | 'glass_shard'
  | 'gust_feather'
  | 'sand_tick'
  | 'royal_sigil'
  | 'chaos_flare'
  | 'mask_flicker'
  | 'tide_slap'
  | 'serpent_coil'
  | 'confetti_pop'
  | 'bell_ring'
  | 'moth_dust'
  | 'reed_whip'
  | 'mud_thud'
  | 'tendril_lash';

export type FinaleFx =
  | 'crescent_bloom'
  | 'aegis_nova'
  | 'quake_dome'
  | 'overcharge_pop'
  | 'thunder_crown'
  | 'scythe_eclipse'
  | 'war_cry_burst'
  | 'holy_cross'
  | 'guillotine_line'
  | 'gate_slam'
  | 'flame_spiral'
  | 'ice_bloom'
  | 'thorn_ring'
  | 'gear_fountain'
  | 'totem_pulse'
  | 'blood_crescent'
  | 'moon_slash'
  | 'statue_crack'
  | 'gore_toss'
  | 'lava_geyser'
  | 'triple_snap'
  | 'singularity_pop'
  | 'rime_burst'
  | 'ink_wave'
  | 'infernal_x'
  | 'wail_ring'
  | 'suture_burst'
  | 'piston_strike'
  | 'devour_snap'
  | 'shadow_split'
  | 'harpoon_twist'
  | 'shatter_lace'
  | 'cyclone_pop'
  | 'hourglass_flip'
  | 'crown_burst'
  | 'cosmic_rend'
  | 'pharaoh_eye'
  | 'abyss_tide'
  | 'dragon_coil'
  | 'jack_spring'
  | 'penance_toll'
  | 'dream_shatter'
  | 'well_ripple'
  | 'hook_reap'
  | 'hive_burst';

export interface ComboKit {
  impact: ImpactFx;
  finale: FinaleFx;
}

export interface SpecialAttackDef {
  id: string;
  name: string;
  description: string;
  cooldown: number;
  windupTime: number;
  activeTime: number;
  recoveryTime: number;
  rangeMin: number;
  rangeMax: number;
  damage: number;
  knockbackX: number;
  knockbackY: number;
  ragdollForce: number;
  style: SpecialVisualStyle;
  /** Original native style when a roster duplicate receives a unique display style. */
  handlerStyle?: SpecialVisualStyle;
  accentColor: string;
  unblockable?: boolean;
  status?: StatusEffectType;
  statusDuration?: number;
  /** True for the super-meter ultimate entry appended to a fighter's effective specials. */
  isUltimate?: boolean;
  /** True for evolution-upgraded versions of a base special. */
  evolved?: boolean;
}

export interface ArchetypeDef {
  id: ArchetypeId;
  name: string;
  /** Compact display name for tight UI (roster cards, dock bar). Falls back to name. */
  shortName?: string;
  title: string;
  role: string;
  about: string;
  /** Original character identity and codex metadata. */
  identity?: string;
  backstory?: string;
  visualProfile?: string;
  signatureMove?: string;
  specialMove?: string;
  ultimateMove?: string;
  vfxProfile?: string;
  tier: FighterTier;
  category: FighterCategory;
  isMonster?: boolean;
  isNightmare?: boolean;
  isNewBlood?: boolean;
  /** Eldritch & Horror roster group. */
  isEldritch?: boolean;
  /** Anime-Inspired Originals roster group. */
  isAnimeInspired?: boolean;
  /** The Ascended powerhouses group. */
  isAscended?: boolean;
  swarm?: boolean;
  capWeight?: number;
  /** Credible direct inspiration label when mapped in the project; undefined for pure originals. */
  inspiredBy?: string;
  /** Passive: rises once from a lethal blow with part of its health. */
  riseAgain?: boolean;
  /** Passive: takes reduced damage and shrugs off ragdolls while advancing. */
  relentless?: boolean;
  canFly?: boolean;
  skinTone?: string;
  surfaceTexture?: SurfaceTextureKind;
  trimTexture?: SurfaceTextureKind;
  monsterBody?: MonsterBodyStyle;
  personality: FighterPersonality;
  mercyChance: number;
  evadeChance?: number;
  maxHp: number;
  moveSpeed: number;
  jumpForce: number;
  mass: number;
  scale: number;
  preferredMinRange: number;
  preferredMaxRange: number;
  blockChance: number;
  blockReduction: number;
  parryWindow: number;
  retreatHpRatio: number;
  basicDamage: number;
  basicRange: number;
  basicCooldown: number;
  basicWindup: number;
  basicActive: number;
  basicKnockback: number;
  basicCombo: ComboStepDef[];
  /** Additional named combo chains where the fighter has multiple sequences. */
  comboChains?: ComboStepDef[][];
  weaponType: WeaponType;
  headStyle: HeadgearStyle;
  isClothBody?: boolean;
  rangedBasicKind?: Projectile['kind'];
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  policy: BehaviorPolicy;
  specials: SpecialAttackDef[];
  /** Super-meter ultimate: fires automatically once the meter is full. */
  ultimate: SpecialAttackDef;
  /** Signature KO flourish played when this fighter lands a killing special/ultimate. */
  finisher: FinisherDef;
  /** Combo identity: per-hit impact effect and closing-hit flourish (see comboKits.ts). */
  comboKit?: ComboKit;
  /** Procedural costume pieces drawn by the character renderer. */
  accessories: AccessoryStyle[];
  trimPattern: TrimPattern;
  /** Per-fighter VFX identity colour for trails and flashes. */
  auraColor: string;
  /** Optional explicit AI intellect, reflex, grapple & aerial personality overrides. */
  aiProfile?: Partial<FighterAiProfile>;
}

export type FinisherStyle =
  | 'sever'
  | 'judgement'
  | 'crush'
  | 'disintegrate'
  | 'electrocute'
  | 'drain'
  | 'incinerate'
  | 'shatter'
  | 'bloom'
  | 'banish'
  | 'devour'
  | 'petrify'
  | 'impale'
  | 'scatter'
  | 'erode';

export interface FinisherDef {
  name: string;
  style: FinisherStyle;
  color: string;
  description: string;
  /** Timed step sequence played over ~1.5s (see finishers.ts); unique per fighter. */
  sequence?: FinisherStep[];
}

export type FinisherStepKind =
  | 'petal_storm' | 'sheath_click' | 'light_split' | 'wing_lift' | 'dawn_column' | 'crater' | 'debris_rain' | 'scope_lock'
  | 'pixel_erase' | 'storm_cage' | 'bolt_crown' | 'soul_rip' | 'scythe_moon' | 'trophy_spin' | 'war_horn' | 'holy_seal'
  | 'bell_halo' | 'block_drop' | 'head_roll' | 'wall_rise' | 'shield_bash' | 'ash_spiral' | 'cinder_rise' | 'ice_encase'
  | 'frost_shatter' | 'seed_burst' | 'flower_grave' | 'circuit_web' | 'spark_pop' | 'spirit_walk' | 'drum_beat'
  | 'blood_siphon' | 'bat_cloud' | 'moon_rise' | 'rend' | 'stone_set' | 'crumble' | 'horn_gore' | 'stomp'
  | 'slag_melt' | 'lava_burst' | 'three_bites' | 'acid_melt' | 'eye_open' | 'unravel' | 'frost_breath' | 'bone_spire'
  | 'tentacle_wrap' | 'deep_drag' | 'hellgate' | 'brand_mark' | 'veil_shroud' | 'tear_rain' | 'stitch_close' | 'needle_rain'
  | 'gear_press' | 'steam_vent' | 'maw_close' | 'gulp' | 'shadow_swallow' | 'echo_fade' | 'spear_pin' | 'chain_hoist'
  | 'glass_statue' | 'shard_waltz' | 'petal_scatter' | 'gale_lift' | 'sand_fall' | 'clock_stop' | 'kneel_force' | 'crown_sigil'
  | 'star_collapse' | 'chaos_bloom' | 'mask_peel' | 'faceless_void' | 'dream_sink' | 'tide_crash' | 'coin_curse' | 'serpent_coil'
  | 'jack_pop' | 'confetti_storm' | 'hook_hoist' | 'toll' | 'moth_cocoon' | 'lullaby' | 'well_pull' | 'ripple_fade'
  | 'bog_sink' | 'lantern_out' | 'absorb' | 'cell_split'
  | 'eclipse_veil_drop' | 'mirror_shatter_ko' | 'bell_silence_ring' | 'lantern_snuff' | 'velvet_bind' | 'furnace_vent';

export interface FinisherStep {
  at: number;
  kind: FinisherStepKind;
}

export type TrimPattern =
  | 'waves'
  | 'filigree'
  | 'rivets'
  | 'circuit'
  | 'runes'
  | 'chevron'
  | 'stitch'
  | 'flames'
  | 'snowflake'
  | 'leaves'
  | 'zigzag'
  | 'claw_marks'
  | 'cracks'
  | 'scales'
  | 'stars'
  | 'lace';

export type AccessoryStyle =
  | 'scarf'
  | 'sash'
  | 'arm_wraps'
  | 'wings'
  | 'pauldrons'
  | 'tabard'
  | 'belt_plate'
  | 'chain_wrap'
  | 'shoulder_rig'
  | 'holster'
  | 'antenna'
  | 'prayer_beads'
  | 'tattered_cape'
  | 'skull_belt'
  | 'fur_mantle'
  | 'halo'
  | 'leather_apron'
  | 'robe_trim'
  | 'floating_runes'
  | 'ice_crystals'
  | 'leaf_mantle'
  | 'antlers_vines'
  | 'tool_belt'
  | 'backpack_coil'
  | 'goggles_up'
  | 'feather_mantle'
  | 'bone_charms'
  | 'high_collar_cape'
  | 'jabot'
  | 'rings'
  | 'torn_trousers'
  | 'stone_wings'
  | 'moss'
  | 'cracks'
  | 'nose_ring'
  | 'lava_cracks'
  | 'obsidian_spikes'
  | 'swamp_moss'
  | 'scale_ridges'
  | 'eye_stalks'
  | 'void_rings'
  | 'bone_wings'
  | 'barnacles'
  | 'tentacle_frills'
  | 'demon_wings'
  | 'horns_gold'
  | 'lace_veil'
  | 'stitches'
  | 'spider_legs'
  | 'thread_spools'
  | 'gears'
  | 'rivets'
  | 'lantern'
  | 'rib_jaw'
  | 'kunai_belt'
  | 'trophy_belt'
  | 'short_cape'
  | 'gorget'
  | 'silk_ribbons'
  | 'fan_tassels'
  | 'clock_gears'
  | 'orbiting_orbs'
  // Eldritch & Horror
  | 'chaos_mass'
  | 'piper_orbs'
  | 'shadow_tendrils'
  | 'pharaoh_collar'
  | 'face_tentacles'
  | 'bat_wings_great'
  | 'twin_dragon_mount'
  | 'angel_wings'
  | 'ruff_collar'
  | 'jester_bells'
  | 'iron_halo'
  | 'ground_chains'
  | 'moth_wings'
  | 'fog_wisps'
  | 'pondweed_wrap'
  | 'water_drips'
  | 'marsh_lantern'
  | 'butcher_chains'
  | 'cyan_nodes'
  | 'flesh_tendrils'
  // 12 Original Villain accessories
  | 'eclipse_motes'
  | 'mirror_facets'
  | 'black_orbit_shards'
  | 'velvet_sleeves'
  | 'banner_mantle'
  | 'briar_branches'
  | 'furnace_chimneys'
  | 'bell_halo'
  | 'shadow_limbs'
  | 'obsidian_regalia'
  | 'torn_wing_plates'
  | 'ash_imperial_cloak';

export interface EvolutionStageDef {
  stage: 1 | 2 | 3; // 1 = Stage 2, 2 = Stage 3, 3 = Final Form
  stageLabel: 'STAGE 2' | 'STAGE 3' | 'FINAL';
  name: string;
  title: string;
  hpBonusMult: number; // Added fraction of base maxHp (e.g. 0.35 = +35% maxHp)
  damageMult: number; // Total damage multiplier at this stage (e.g. 1.25)
  speedMult: number; // Total movement speed multiplier at this stage
  scaleMult: number; // Visual & reach scale multiplier
  primaryColor?: string;
  secondaryColor?: string;
  glowColor?: string;
  auraColor: string;
  hairColor?: string;
  eyeColor?: string;
  perkLabel: string;
  passiveStatus?: StatusEffectType;
  lifestealRatio?: number;
  onHitStatus?: StatusEffectType;
  unlockedSpecial: SpecialAttackDef;
  /** When set, the unlocked special replaces the base special at this index instead of being appended. */
  upgradesIndex?: number;
}

export interface VerletNode {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
  mass: number;
  radius: number;
}

export interface BoneConstraint {
  a: number;
  b: number;
  length: number;
  stiffness: number;
}

export type SkeletonPart =
  | 'head'
  | 'neck'
  | 'pelvis'
  | 'elbowL'
  | 'handL'
  | 'elbowR'
  | 'handR'
  | 'kneeL'
  | 'footL'
  | 'kneeR'
  | 'footR';

export interface Fighter {
  id: number;
  archetypeId: ArchetypeId;
  team: TeamId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  displayHp: number;
  grounded: boolean;
  action: FighterActionState;
  actionTimer: number;
  actionDuration: number;
  activeSpecialIndex: number;
  specialDidTrigger: boolean;
  specialTicksDone: number;
  basicDidHit: boolean;
  basicHitsDone: number;
  basicCooldownTimer: number;
  specialGlobalCooldown: number;
  specialCooldowns: number[];
  evolutionStage: 0 | 1 | 2 | 3;
  evolutionXp: number;
  /** Eldritch & Horror mechanics (optional so older spawn paths stay valid). */
  infestTimer?: number;
  infestOwnerId?: number;
  mirrorCurseTimer?: number;
  /** Tether: a link from another fighter that drags and drains this one. */
  tetherById?: number;
  tetherTimer?: number;
  tetherDps?: number;
  tetherPull?: number;
  tetherColor?: string;
  /** Channelled special (breath, whirl, sweeping beam...) running during the active phase. */
  channelKind?: string;
  channelTimer?: number;
  channelMax?: number;
  channelTick?: number;
  /** Projectiles that touch this fighter are sent back at their owner. */
  reflectTimer?: number;
  /** Petrify build-up from a gaze. */
  gazeBuild?: number;
  reviveUsed?: boolean;
  riseAgainFx?: boolean;
  lastSpecialUsed?: SpecialAttackDef;
  chargeMode?: boolean;
  chargedStrike?: boolean;
  aimLead?: boolean;
  comboChain?: any;
  blockTimer: number;
  blockCooldown: number;
  evadeCooldown: number;
  jumpCooldown: number;
  ragdollTimer: number;
  getupFromY: number;
  begTimer: number;
  begCooldown: number;
  speechCooldown: number;
  hitFlashTimer: number;
  invulnTimer: number;
  shieldBuffTimer: number;
  haloTimer: number;
  haloTickTimer: number;
  // Stealth / Cloak / Super Armor timers
  stealthTimer: number;
  phaseCloakTimer: number;
  // Core & Expanded 32 Status Effect Timers
  burnTimer: number;
  freezeTimer: number;
  slowTimer: number;
  poisonTimer: number;
  stunTimer: number;
  shockTimer: number;
  shockTickTimer: number;
  bleedTimer: number;
  rootTimer: number;
  dazeTimer: number;
  fearTimer: number;
  statusEffects: Partial<Record<StatusEffectType, number>>;
  staggerTimer: number;
  retreatTimer: number;
  // Super/Breaker Blow, Flight & Aura Charge Mechanics
  guardMeter: number;
  guardBreakTimer: number;
  superMeter: number;
  flightEnergy: number;
  isFlying: boolean;
  chargePower: number;
  airJuggleCount: number;
  // Multi-hit Combo state
  comboStep: number;
  comboWindowTimer: number;
  comboCount: number;
  comboDisplayTimer: number;
  lastAttackerId: number | null;
  walkCycle: number;
  squashX: number;
  squashY: number;
  kills: number;
  damageDealt: number;
  targetId: number | null;
  deathFadeTimer: number;
  nodes: VerletNode[];
  constraints: BoneConstraint[];
  capeNodes: { x: number; y: number; oldX: number; oldY: number }[];
  weaponTrail: { x: number; y: number; color: string }[];
  pendingHitTargetIds: Set<number>;
  // Choreography / counter / ultimate state
  choreoBeatIndex: number;
  choreoOriginX: number;
  choreoOriginY: number;
  counterTimer: number;
  counterSpecialIndex: number;
  lastCounterHitTimer: number;
  rewindSnapshots: { x: number; y: number; hp: number }[];
  rewindTimer: number;
  breathPhase: number;
  landingDustTimer: number;
  wasGrounded: boolean;
  isBoss?: boolean;
  damageMultiplier?: number;
  // Grapple / Throw / Hold / Injury / AI Reflex state
  grabbingTargetId: number | null;
  grabbedById: number | null;
  grabTimer: number;
  grabDuration: number;
  grabType: GrappleThrowKind | null;
  grabCooldown: number;
  grabPummelsDone: number;
  airChaseCooldown: number;
  aiThinkTimer: number;
  injurySeverity: 0 | 1 | 2 | 3;
  injuryPowerMult: number;
  wasSpiked?: boolean;
  secondWindUsed?: boolean;
  lastVaultCooldown: number;
  tauntCooldown: number;
  airJumpsUsed: number;
  finisherTargetId: number | null;
  finisherCooldown: number;
  dragDir: 1 | -1;
  comboExtendBudget: number;
}

export interface SpeechBubble {
  id: number;
  fighterId: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  kind: 'chat' | 'beg' | 'taunt' | 'flee' | 'evolve' | 'clash';
}

export interface Projectile {
  id: number;
  ownerId: number;
  team: TeamId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  knockbackX: number;
  knockbackY: number;
  ragdollForce: number;
  life: number;
  maxLife: number;
  color: string;
  kind:
    | 'crescent'
    | 'lance'
    | 'fireball'
    | 'shuriken'
    | 'scatter'
    | 'soul_wisp'
    | 'boomerang_scythe'
    | 'hook_chain'
    | 'arrow'
    | 'bolt'
    | 'ice_lance'
    | 'acid_flask'
    | 'spark_orb'
    | 'pebble'
    | 'slime_glob'
    | 'venom_glob'
    | 'web_net'
    | 'spore_pod'
    | 'eyebeam_bolt'
    | 'boulder'
    | 'feather_dart'
    | 'steel_fan'
    | 'ice_ball'
    | 'soul_skull'
    | 'razor_glaive'
    | 'purple_orb'
    | 'acid_orb'
    | 'force_ball'
    | 'shadow_ball'
    | 'green_orb'
    | 'spirit_slash'
    | 'bullet'
    | 'rifle_round'
    | 'wind_bolt'
    | 'sand_grenade'
    | 'flesh_hook'
    | 'blood_needle'
    | 'cursed_eye'
    | 'mirror_splinter'
    | 'abyss_skull'
    | 'clone_echo'
    | 'ground_wave'
    | 'bola'
    | 'ice_shard'
    | 'wind_crescent'
    | 'sand_orb'
    | 'soul_orb'
    | 'wraith'
    | 'axe_spin'
    | 'seed_pod'
    | 'gear_saw'
    | 'bile_glob'
    | 'light_spear'
    // Eldritch & Horror
    | 'piper_drone'
    | 'moth'
    | 'crawler'
    | 'confetti_blade'
    | 'billhook'
    | 'serpent'
    | 'tide_wave'
    // Attack-uniqueness pass
    | 'judgement_blade'
    | 'kraken_arm'
    | 'spirit_bull'
    | 'mud_surge'
    | 'rubble'
    | 'lava_bomb'
    | 'veil_ghost'
    | 'crown_shard'
    | 'harpoon'
    | 'noose'
    | 'bat'
    | 'orbit_gear'
    | 'feather_blade'
    | 'lens_shard';
  homing: boolean;
  piercing: boolean;
  returning?: boolean;
  gravity?: number;
  applySlow?: boolean;
  applyPoison?: boolean;
  status?: StatusEffectType;
  statusDuration?: number;
  rotation: number;
  hitIds: Set<number>;
  trail: { x: number; y: number }[];
  /** Orbiting projectile: circles its owner instead of flying free. */
  orbit?: { angle: number; radius: number; speed: number };
  /** Falls from the top of the arena onto a point; bursts on the floor. */
  skyfall?: boolean;
}

export interface HazardZone {
  id: number;
  ownerId: number;
  team: TeamId;
  x: number;
  y: number;
  radius: number;
  delay: number;
  maxDelay: number;
  duration: number;
  damage: number;
  knockbackY: number;
  ragdollForce: number;
  color: string;
  kind:
    | 'meteor'
    | 'orbital'
    | 'bone_spikes'
    | 'arc_mine'
    | 'void_vortex'
    | 'beam_line'
    | 'frost_zone'
    | 'acid_pool'
    | 'vine_trap'
    | 'lightning_pillar'
    | 'magma_pool'
    | 'web_snare'
    | 'spore_cloud'
    | 'hellfire_pillar'
    | 'bone_hand_grip'
    | 'caltrops'
    | 'wind_cyclone'
    | 'sonic_cone'
    | 'hell_sparks'
    | 'abyssal_maw_trap'
    | 'bone_cage_trap'
    | 'blood_rain_cloud'
    | 'void_tendril_pit'
    | 'eclipse_shroud'
    | 'corkscrew_beam'
    | 'omega_meteor'
    | 'counter_barrier'
    | 'meteor_pillar'
    | 'void_portal'
    | 'stasis_dome'
    | 'thorn_hedge'
    | 'turret'
    | 'gravity_well'
    | 'whirlpool'
    | 'petal_cyclone'
    | 'ice_trail'
    | 'sigil_ring'
    | 'sanctuary'
    | 'storm_field'
    | 'clash_beam'
    // Eldritch & Horror
    | 'reality_tear'
    | 'chain_cage'
    | 'dream_pit'
    | 'well_portal'
    | 'big_top'
    | 'lantern_dark'
    | 'sleep_fog'
    | 'spring_box'
    // Attack-uniqueness pass
    | 'sun_column'
    | 'pike_wall'
    | 'fissure'
    | 'rubble_field'
    | 'labyrinth_wall'
    | 'maw_strike'
    | 'abyss_eye'
    | 'ice_spire'
    | 'waterspout'
    | 'hell_rift'
    | 'bridal_pool'
    | 'iron_maiden'
    | 'clock_face'
    | 'gold_hoard'
    | 'hook_pit'
    | 'rising_water'
    | 'sunken_pillar'
    | 'root_eruption'
    | 'mandala_seal'
    | 'laser_trip'
    | 'reed_snare'
    | 'assimilant_bloom'
    | 'shock_wave'
    | 'bile_geyser';
  triggered: boolean;
  endX?: number;
  endY?: number;
  status?: StatusEffectType;
  statusDuration?: number;
  hitIds: Set<number>;
  /** Visual/behaviour variant (beam look, shockwave look). */
  style?: string;
  /** Travelling zones: horizontal speed and growth rate of the radius. */
  vx?: number;
  grow?: number;
  maxRadius?: number;
}

export interface FloatingNumber {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  kind: 'spark' | 'smoke' | 'ember' | 'ring' | 'shard' | 'slash' | 'blood' | 'gore' | 'dust' | 'moth' | 'confetti' | 'glyph' | 'link' | 'droplet' | 'ink' | 'feather' | 'leaf' | 'bubble' | 'coin' | 'petal' | 'cog' | 'bone' | 'star' | 'note' | 'scale';
  angle: number;
  spin: number;
  bounces?: number;
}

export interface BloodSplatter {
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
  alpha: number;
}

export interface LightBloom {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  intensity: number;
}

export interface Afterimage {
  active: boolean;
  points: { x: number; y: number }[];
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface SlashEffect {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  startAngle: number;
  endAngle: number;
  color: string;
  life: number;
  maxLife: number;
  thickness: number;
  facing: 1 | -1;
  kind?:
    | 'slash'
    | 'uppercut'
    | 'slam'
    | 'thrust'
    | 'spin'
    | 'claw'
    | 'kick'
    | 'sweep'
    | 'flurry'
    | 'backhand'
    | 'dropkick'
    | 'overhead'
    | 'counter';
  tilt?: number;
}

export interface LightningBolt {
  active: boolean;
  points: { x: number; y: number }[];
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

export interface ShockwaveRing {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

export interface TeamSummary {
  team: TeamId;
  aliveCount: number;
  totalHp: number;
  maxHp: number;
  kills: number;
}

export interface InspectedFighterSnapshot {
  id: number;
  archetypeId: ArchetypeId;
  name: string;
  title: string;
  team: TeamId;
  hp: number;
  maxHp: number;
  guardMeter: number;
  superMeter: number;
  flightEnergy: number;
  chargePower: number;
  action: FighterActionState;
  kills: number;
  damageDealt: number;
  comboCount: number;
  statuses: StatusEffectType[];
  specialCooldowns: number[];
  specialMaxCooldowns: number[];
  evolutionStage: 0 | 1 | 2 | 3;
  maxEvolutionStage: number;
  evolutionXp: number;
  evolutionName: string;
  nextEvolutionName: string | null;
  evolutionPerks: string[];
  unlockedSpecials: SpecialAttackDef[];
  injurySeverity: 0 | 1 | 2 | 3;
  injuryPowerMult: number;
  intelligence: number;
  reactionTime: number;
}

export interface TeamDeathmatchSlotState {
  archetypeId: ArchetypeId;
  status: 'queued' | 'active' | 'ko';
  maxHp: number;
  hp: number;
  kills: number;
  fighterId: number | null;
}

export interface TeamDeathmatchHudState {
  active: boolean;
  playerTeam: TeamDeathmatchSlotState[];
  enemyTeam: TeamDeathmatchSlotState[];
  playerCurrentIndex: number;
  enemyCurrentIndex: number;
  roundNumber: number;
  elapsed: number;
  winner: 'crimson' | 'azure' | null;
}

export interface HudSnapshot {
  totalFighters: number;
  aliveFighters: number;
  teams: TeamSummary[];
  simPaused: boolean;
  timeScale: number;
  matchMode: boolean;
  ffaMode: boolean;
  goreEnabled: boolean;
  speechEnabled: boolean;
  arenaTheme?: 'colosseum' | 'studio';
  autoEvolve?: boolean;
  winnerTeam: TeamId | null;
  winnerName: string | null;
  totalKills: number;
  inspected: InspectedFighterSnapshot | null;
  missionId: string | null;
  missionTitle: string | null;
  missionObjective: string | null;
  missionReinforcementArchetype: ArchetypeId | null;
  missionReinforcementsLeft: number;
  missionVictory: boolean | null;
  missionElapsed: number;
  missionStars: number;
  bossBattleId: string | null;
  bossBattleTitle: string | null;
  bossBattleDifficulty: string | null;
  bossBattleStarted: boolean;
  bossUnitsUsed: number;
  bossUnitsMax: number;
  bossBudgetSpent: number;
  bossBudgetTotal: number;
  bossTotalHp: number;
  bossTotalMaxHp: number;
  bossVictory: boolean | null;
  teamDeathmatch: TeamDeathmatchHudState | null;
}

export const TEAM_META: Record<
  TeamId,
  { label: string; color: string; glow: string; darkBg: string; border: string }
> = {
  crimson: {
    label: 'Crimson',
    color: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.45)',
    darkBg: 'rgba(127, 29, 29, 0.35)',
    border: '#dc2626',
  },
  azure: {
    label: 'Azure',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.45)',
    darkBg: 'rgba(12, 74, 110, 0.35)',
    border: '#0284c7',
  },
  emerald: {
    label: 'Emerald',
    color: '#10b981',
    glow: 'rgba(16, 185, 129, 0.45)',
    darkBg: 'rgba(6, 78, 59, 0.35)',
    border: '#059669',
  },
  amber: {
    label: 'Amber',
    color: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.45)',
    darkBg: 'rgba(120, 53, 15, 0.35)',
    border: '#d97706',
  },
};

export const STATUS_META: Record<
  StatusEffectType,
  { label: string; color: string; summary: string }
> = {
  burn: { label: 'Burning', color: '#fb923c', summary: 'Deals flame damage over time' },
  hellfire: { label: 'Hellfire', color: '#f97316', summary: 'Abyssal blaze DoT + +15% damage taken' },
  freeze: { label: 'Frozen', color: '#7dd3fc', summary: 'Encased in ice; heavy hits Shatter for 1.35x damage' },
  frostbite: { label: 'Frostbite', color: '#38bdf8', summary: 'Chills muscles, slowing movement & swing speed by 45%' },
  stun: { label: 'Stunned', color: '#fde047', summary: 'Completely incapacitated and open to combos' },
  poison: { label: 'Poisoned', color: '#84cc16', summary: 'Venom DoT + corrodes defense (+20% damage taken)' },
  acid: { label: 'Acid Melt', color: '#4ade80', summary: 'Heavy corrosive burn (+30% damage taken)' },
  shock: { label: 'Shocked', color: '#60a5fa', summary: 'Periodic lightning jolts stagger & arc nearby' },
  bleed: { label: 'Bleeding', color: '#ef4444', summary: 'Laceration DoT; doubles while sprinting or dashing' },
  hemorrhage: { label: 'Hemorrhage', color: '#b91c1c', summary: 'Severe arterial rupture inflicting high bleed DoT' },
  root: { label: 'Rooted', color: '#22c55e', summary: 'Locks feet in place; cannot move or evade' },
  daze: { label: 'Dazed', color: '#c084fc', summary: 'Halves block chance & breaks active combos' },
  fear: { label: 'Panicked', color: '#f472b6', summary: 'Forces uncontrolled sprint retreat away from foes' },
  blind: { label: 'Blinded', color: '#cbd5e1', summary: 'Obscures vision; strikes miss 45% of the time' },
  curse: { label: 'Cursed', color: '#a855f7', summary: 'Dark hex: -25% attack damage & +20% taken' },
  soul_drain: { label: 'Soul Drained', color: '#34d399', summary: 'Siphons vitality essence over time' },
  shadow_bind: { label: 'Shadow Bound', color: '#6366f1', summary: 'Wraith tendrils slow speed & sap Super meter' },
  sleep: { label: 'Dream Slumber', color: '#f43f5e', summary: 'Asleep until struck; wake-up hit deals 1.4x crit' },
  nightmare: { label: 'Nightmare', color: '#e11d48', summary: 'Tormented horror haze dealing psychic DoT' },
  wind_shear: { label: 'Windborne', color: '#67e8f9', summary: 'Lifting gale keeps target airborne & juggleable' },
  sonic_ring: { label: 'Sonic Ringing', color: '#e879f9', summary: 'Reverberating scream slows specials & weakens guard' },
  tele_hold: { label: 'Telekinesis', color: '#c084fc', summary: 'Psychic levitation suspending target mid-air' },
  armor_break: { label: 'Armor Broken', color: '#fbbf24', summary: 'Shatters guard; blocking disabled' },
  cripple: { label: 'Crippled', color: '#f87171', summary: 'Wounded legs: -50% speed, disables jumps & evades' },
  silence: { label: 'Silenced', color: '#94a3b8', summary: 'Seals special arts; basic attacks only' },
  weakness: { label: 'Weakened', color: '#fca5a5', summary: 'Reduces outgoing physical & special damage by 30%' },
  mark: { label: 'Death Marked', color: '#f43f5e', summary: 'Next direct hit detonates Mark for 1.35x damage' },
  knockdown: { label: 'Concussed', color: '#fb923c', summary: 'Heavy trauma slows getup & lowers poise' },
  rage: { label: 'Bloodlust', color: '#dc2626', summary: '+28% attack damage & faster aggression' },
  haste: { label: 'Quicksilver', color: '#22d3ee', summary: '+35% movement speed & faster cooldown recovery' },
  regen: { label: 'Regenerating', color: '#4ade80', summary: 'Restores health steadily each second' },
  unstoppable: { label: 'Unstoppable', color: '#f59e0b', summary: 'Super-armor ignores stagger & light knockback' },
};

export const STATUS_EFFECT_LIST: StatusEffectType[] = Object.keys(STATUS_META) as StatusEffectType[];
