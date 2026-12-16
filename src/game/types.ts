export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type TeamId = 'crimson' | 'azure' | 'emerald' | 'amber';

export type ToolMode = 'spawn' | 'grab' | 'inspect';

export type FighterTier = 'basic' | 'specialist' | 'elite';

export type FighterCategory = 'basic' | 'melee' | 'ranged' | 'magic' | 'heavy' | 'kombat';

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
  | 'ki_gi'
  | 'saiyan_armor'
  | 'majin_flesh'
  | 'straw_weave'
  | 'cursed_silk'
  | 'devil_hide'
  | 'cyborg_plating'
  | 'nika_clouds';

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
  | 'pyromancer'
  | 'titan'
  | 'sniper'
  | 'assassin'
  | 'monk'
  | 'reaper'
  // 16 Specialist & Heavy Warriors
  | 'barbarian'
  | 'paladin'
  | 'frost_mage'
  | 'storm_caller'
  | 'alchemist'
  | 'necromancer'
  | 'samurai'
  | 'gladiator'
  | 'berserker'
  | 'druid'
  | 'engineer'
  | 'vampire'
  | 'executioner'
  | 'crusader'
  | 'shaman'
  | 'warden'
  // 16 Ferocious & Apex Monsters
  | 'orc_brute'
  | 'werewolf'
  | 'gargoyle'
  | 'harpy'
  | 'ghoul'
  | 'minotaur'
  | 'frost_yeti'
  | 'magma_elemental'
  | 'wendigo'
  | 'wyvern'
  | 'hydra'
  | 'void_behemoth'
  | 'lich_dragon'
  | 'kraken_spawn'
  | 'abyss_demon'
  | 'elder_golem'
  // 6 Original Iconic Mortal Kombat Champions
  | 'mk_scorpion'
  | 'mk_subzero'
  | 'mk_raiden'
  | 'mk_liukang'
  | 'mk_kitana'
  | 'mk_shaokahn'
  // 14 Newly Requested MK & Horror Legends
  | 'mk_shangtsung'
  | 'mk_jade'
  | 'mk_scorpion_hellspawn'
  | 'mk_sindel'
  | 'mk_shinnok'
  | 'mk_reptile'
  | 'mk_noobsaibot'
  | 'mk_kenshi'
  | 'mk_kano'
  | 'mk_johnnycage'
  | 'guest_jason'
  | 'mk_erronblack'
  | 'mk_fujin'
  | 'guest_freddy'
  // 22 Terrifying Nightmare Entities
  | 'nm_pale_butcher'
  | 'nm_weeping_bride'
  | 'nm_hollow_king'
  | 'nm_skin_stealer'
  | 'nm_plague_doctor'
  | 'nm_abyssal_maiden'
  | 'nm_flesh_weaver'
  | 'nm_clockwork_fiend'
  | 'nm_marrow_stalker'
  | 'nm_drowned_sailor'
  | 'nm_mirror_wraith'
  | 'nm_ash_widow'
  | 'nm_hungry_maw'
  | 'nm_needle_hag'
  | 'nm_bell_ringer'
  | 'nm_eyeless_choir'
  | 'nm_crawl_mother'
  | 'nm_carrion_angel'
  | 'nm_blood_countess'
  | 'nm_night_stalker'
  | 'nm_void_parasite'
  | 'nm_dread_leviathan'
  // 12 Iconic Dragon Ball Z Powerhouses
  | 'dbz_goku'
  | 'dbz_vegeta'
  | 'dbz_gohan'
  | 'dbz_piccolo'
  | 'dbz_trunks'
  | 'dbz_frieza'
  | 'dbz_cell'
  | 'dbz_buu'
  | 'dbz_broly'
  | 'dbz_vegito'
  | 'dbz_gogeta'
  | 'dbz_gotenks'
  // 16 Iconic Anime Crossover Fighters (One Piece, Chainsaw Man, One Punch Man, Jujutsu Kaisen)
  | 'op_luffy'
  | 'op_zoro'
  | 'op_sanji'
  | 'op_kaido'
  | 'csm_denji'
  | 'csm_makima'
  | 'csm_power'
  | 'csm_aki'
  | 'opm_saitama'
  | 'opm_genos'
  | 'opm_tatsumaki'
  | 'opm_garou'
  | 'jjk_gojo'
  | 'jjk_sukuna'
  | 'jjk_yuji'
  | 'jjk_megumi';

export type WeaponType =
  | 'katana'
  | 'shield_spear'
  | 'staff'
  | 'greathammer'
  | 'railgun'
  | 'daggers'
  | 'gauntlets'
  | 'scythe'
  | 'pitchfork'
  | 'shortsword'
  | 'club'
  | 'bow'
  | 'crossbow'
  | 'spear'
  | 'axe'
  | 'halberd'
  | 'wand'
  | 'tome'
  | 'wrench'
  | 'mace'
  | 'greatsword'
  | 'claws'
  | 'fangs'
  | 'tentacles'
  | 'breath_maw'
  | 'orb_eye'
  | 'greataxe'
  | 'kunai_katana'
  | 'ice_blade'
  | 'steel_fans'
  | 'dragon_fists'
  | 'wrath_hammer'
  // 14 New Signature Weapons
  | 'soul_bracers'
  | 'tri_staff'
  | 'hellfire_chain'
  | 'banshee_orbs'
  | 'bone_amulet'
  | 'acid_claws'
  | 'shadow_sickle'
  | 'sento_katana'
  | 'cyber_knives'
  | 'shadow_fists'
  | 'machete'
  | 'dual_revolvers'
  | 'wind_sword'
  | 'razor_glove'
  // 10 Nightmare Horror Weapons
  | 'butcher_cleaver'
  | 'bone_saw'
  | 'cursed_censer'
  | 'rib_scythe'
  | 'sewing_shears'
  | 'anchor_hook'
  | 'mire_claws'
  | 'mirror_shard'
  | 'iron_bell'
  | 'eldritch_maw'
  // Dragon Ball Z Signature Weapons & Limbs
  | 'ki_fists'
  | 'z_sword'
  | 'spirit_sword'
  | 'bio_claws'
  | 'frieza_tail'
  | 'bio_stinger'
  | 'majin_limbs'
  | 'namek_stretch'
  | 'broly_gauntlets'
  | 'fusion_aura'
  // 16 Anime Crossover Signature Weapons
  | 'gum_fists'
  | 'three_swords'
  | 'diable_legs'
  | 'hassaikai_kanabo'
  | 'chainsaw_arms'
  | 'control_chains'
  | 'blood_scythe'
  | 'fox_curse_blade'
  | 'red_gloves'
  | 'incinerator_arms'
  | 'psychic_orbs'
  | 'cosmic_fists'
  | 'limitless_orbs'
  | 'shrine_cleaver'
  | 'cursed_fists'
  | 'shadow_shikigami';

export type HeadgearStyle =
  | 'kasa'
  | 'winged_helm'
  | 'flame_cowl'
  | 'horned_helm'
  | 'cyber_visor'
  | 'shinobi_hood'
  | 'spiky_band'
  | 'skull_hood'
  | 'straw_hat'
  | 'iron_pot'
  | 'squire_cap'
  | 'scout_hood'
  | 'acolyte_hood'
  | 'bandana'
  | 'headband'
  | 'ranger_hood'
  | 'viking_helm'
  | 'templar_helm'
  | 'frost_crown'
  | 'storm_crest'
  | 'goggles'
  | 'lich_crown'
  | 'kabuto'
  | 'gladiator_helm'
  | 'wild_mane'
  | 'antler_hood'
  | 'noble_crest'
  | 'executioner_hood'
  | 'feathered_mask'
  | 'warden_crown'
  | 'monster_none'
  | 'mk_scorpion_hood'
  | 'mk_subzero_hood'
  | 'mk_raiden_kasa'
  | 'mk_liukang_band'
  | 'mk_kitana_mask'
  | 'mk_shao_helm'
  // 14 New Signature Headgear
  | 'mk_shangtsung_crown'
  | 'mk_jade_hood'
  | 'mk_hellspawn_skull'
  | 'mk_sindel_mane'
  | 'mk_shinnok_mitre'
  | 'mk_reptile_mask'
  | 'mk_noob_hood'
  | 'mk_kenshi_blindfold'
  | 'mk_kano_cyber'
  | 'mk_johnny_shades'
  | 'guest_jason_mask'
  | 'mk_erron_hat'
  | 'mk_fujin_ponytail'
  | 'guest_freddy_fedora'
  // 10 Nightmare Horror Headgear
  | 'nm_butcher_sack'
  | 'nm_weeping_veil'
  | 'nm_hollow_crown'
  | 'nm_plague_beak'
  | 'nm_stitch_mask'
  | 'nm_porcelain_crack'
  | 'nm_eyeless_wrap'
  | 'nm_flayed_skull'
  | 'nm_lantern_cage'
  | 'nm_halo_thorns'
  // 12 Dragon Ball Z Character Head Styles
  | 'dbz_goku_ssj'
  | 'dbz_vegeta_ssj'
  | 'dbz_gohan_ssj2'
  | 'dbz_piccolo'
  | 'dbz_trunks'
  | 'dbz_frieza'
  | 'dbz_cell'
  | 'dbz_buu'
  | 'dbz_broly'
  | 'dbz_vegito'
  | 'dbz_gogeta'
  | 'dbz_gotenks'
  // 16 Anime Crossover Signature Headgear
  | 'op_luffy_hat'
  | 'op_zoro_bandana'
  | 'op_sanji_swirl'
  | 'op_kaido_horns'
  | 'csm_denji_head'
  | 'csm_makima_braid'
  | 'csm_power_horns'
  | 'csm_aki_topknot'
  | 'opm_saitama_bald'
  | 'opm_genos_cyborg'
  | 'opm_tatsumaki_curls'
  | 'opm_garou_hair'
  | 'jjk_gojo_blindfold'
  | 'jjk_sukuna_marks'
  | 'jjk_yuji_spiky'
  | 'jjk_megumi_spiky';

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
  | 'charge'
  | 'recovery'
  | 'ragdoll'
  | 'dead';

export type SpecialVisualStyle = | 'pitchfork_lunge' | 'blood_frenzy' | 'rally_cry' | 'pocket_sand' | 'arrow_volley' | 'piercing_arrow' | 'heavy_bolt' | 'club_bonk' | 'spark_bolt' | 'slime_splash' | 'spore_burst' | 'goblin_rush' | 'venom_spit' | 'web_shot' | 'eyebeam' | 'novice_ward' | 'bat_drain' | 'imp_blink' | 'smoke_escape' | 'evasive_leap' | 'eye_shock' | 'plague_lunge' | 'panic_flail' | 'spear_wall' | 'rapid_jabs' 
  | 'dash_slash'
  | 'crescent_wave'
  | 'flurry'
  | 'launcher_slam'
  | 'shield_charge'
  | 'sun_slam'
  | 'bastion_heal'
  | 'lance_throw'
  | 'fireball_volley'
  | 'meteor_call'
  | 'flame_jet'
  | 'blink_ember'
  | 'solar_nova'
  | 'earthshaker'
  | 'whirlwind'
  | 'colossus_throw'
  | 'railbeam'
  | 'backflip_scatter'
  | 'arc_mine'
  | 'orbital_strike'
  | 'shadow_step'
  | 'shuriken_fan'
  | 'chain_hook'
  | 'void_vortex'
  | 'execution_dive'
  | 'lightning_palm'
  | 'tornado_kick'
  | 'thunderclap_dash'
  | 'shock_uppercut'
  | 'static_halo'
  | 'tempest_beam'
  | 'scythe_reap'
  | 'bone_eruption'
  | 'soul_wisps'
  | 'dread_harvest'
  | 'frost_nova'
  | 'ice_lance'
  | 'storm_call'
  | 'acid_flask'
  | 'smoke_bomb'
  | 'vampire_bite'
  | 'bat_swarm'
  | 'guillotine_chop'
  | 'vine_snare'
  | 'totem_shock'
  | 'blood_frenzy'
  // Monster Specials
  | 'wing_gust'
  | 'pounce_maul'
  | 'dragon_fire'
  | 'ice_breath'
  | 'hydra_barrage'
  | 'kraken_crush'
  | 'rock_slam'
  | 'fear_howl'
  | 'magma_eruption'
  | 'stone_gaze'
  // Original 6 Mortal Kombat Specials
  | 'mk_spear_pull'
  | 'mk_ice_ball'
  | 'mk_ice_slide'
  | 'mk_electric_fly'
  | 'mk_bicycle_kick'
  | 'mk_dragon_kick'
  | 'mk_fan_toss'
  | 'mk_fan_lift'
  | 'mk_shao_charge'
  | 'mk_wrath_throw'
  // 14 New MK & Horror Exact Signature Specials
  | 'mk_soul_steal'
  | 'mk_skull_volley'
  | 'mk_ground_eruption'
  | 'mk_razorrang'
  | 'mk_nitro_kick'
  | 'mk_shadow_cloak'
  | 'mk_hellfire_summon'
  | 'mk_demon_dash'
  | 'mk_inferno_breath'
  | 'mk_banshee_scream'
  | 'mk_hair_whip'
  | 'mk_star_screamer'
  | 'mk_amulet_beam'
  | 'mk_bone_hands'
  | 'mk_hell_sparks'
  | 'mk_acid_spit'
  | 'mk_force_ball'
  | 'mk_reptile_slide'
  | 'mk_stealth_pounce'
  | 'mk_shadow_clone'
  | 'mk_portal_slam'
  | 'mk_ghost_ball'
  | 'mk_tele_flurry'
  | 'mk_spirit_charge'
  | 'mk_tele_slam'
  | 'mk_eye_laser'
  | 'mk_kano_ball'
  | 'mk_choke_molotov'
  | 'mk_shadow_kick'
  | 'mk_nut_punch'
  | 'mk_green_forceball'
  | 'guest_machete_cleave'
  | 'guest_tight_squeeze'
  | 'guest_jason_resurrect'
  | 'mk_revolver_fan'
  | 'mk_rifle_snipe'
  | 'mk_caltrops_toss'
  | 'mk_sand_grenade'
  | 'mk_sky_wakka'
  | 'mk_wind_tornado'
  | 'mk_wind_crossbow'
  | 'guest_glove_slash'
  | 'guest_hell_spikes'
  | 'guest_dream_shift'
  // 10 Terrifying Nightmare Specials
  | 'nm_tendril_impale'
  | 'nm_abyssal_maw'
  | 'nm_blood_rain'
  | 'nm_bone_prison'
  | 'nm_soul_harvest'
  | 'nm_maddening_gaze'
  | 'nm_void_possess'
  | 'nm_screaming_choir'
  | 'nm_flesh_hook'
  | 'nm_eclipse_terror'
  // 25 Canon Dragon Ball Z Special Attacks
  | 'dbz_kamehameha'
  | 'dbz_instant_transmission'
  | 'dbz_kaioken_rush'
  | 'dbz_spirit_bomb'
  | 'dbz_galick_gun'
  | 'dbz_big_bang'
  | 'dbz_final_flash'
  | 'dbz_final_explosion'
  | 'dbz_father_son_kamehameha'
  | 'dbz_masenko'
  | 'dbz_lightning_rush'
  | 'dbz_rage_wave'
  | 'dbz_special_beam_cannon'
  | 'dbz_hellzone_grenade'
  | 'dbz_light_grenade'
  | 'dbz_regeneration'
  | 'dbz_burning_attack'
  | 'dbz_shining_sword'
  | 'dbz_heat_dome'
  | 'dbz_finish_buster'
  | 'dbz_death_beam'
  | 'dbz_death_saucer'
  | 'dbz_death_ball'
  | 'dbz_nova_strike'
  | 'dbz_solar_kamehameha'
  | 'dbz_perfect_barrier'
  | 'dbz_planet_burst'
  | 'dbz_candy_beam'
  | 'dbz_vanishing_ball'
  | 'dbz_eraser_cannon'
  | 'dbz_omega_blaster'
  | 'dbz_gigantic_lariat'
  | 'dbz_gigantic_meteor'
  | 'dbz_final_kamehameha'
  | 'dbz_spirit_sword'
  | 'dbz_banshee_blast'
  | 'dbz_stardust_breaker'
  | 'dbz_punisher_drive'
  | 'dbz_stardust_fall'
  | 'dbz_ghost_kamikaze'
  | 'dbz_galactic_donut'
  | 'dbz_missile_barrage'
  | 'dbz_buu_buu_spike'
  | 'dbz_cell_juniors_rush'
  | 'dbz_bio_absorption'
  | 'dbz_ill_rain'
  | 'dbz_savage_counter'
  | 'dbz_meteor_explosion'
  // Deduplicated Unique Specials Across Warriors, Monsters, Kombat & Nightmares
  | 'savage_roar'
  | 'mk_shao_taunt'
  | 'crimson_iaido'
  | 'zealot_dash'
  | 'mk_kit_squarewave'
  | 'crusader_ram'
  | 'arena_rush'
  | 'orc_charge'
  | 'bull_stampede'
  | 'gj_temple'
  | 'seed_barrage'
  | 'feather_fan'
  | 'mk_kano_knife'
  | 'mk_raid_bolt'
  | 'sanctuary_mend'
  | 'elixir_chug'
  | 'natures_bloom'
  | 'vow_of_steel'
  | 'ancestral_mend'
  | 'hydra_regen'
  | 'golem_bastion'
  | 'blossom_flurry'
  | 'wolf_frenzy'
  | 'ghoul_flurry'
  | 'mk_scorp_spin'
  | 'wrench_overdrive'
  | 'trident_skewer'
  | 'judgement_lance'
  | 'pilum_hurl'
  | 'wind_slash'
  | 'solar_cleave'
  | 'mk_ken_blade'
  | 'mk_sub_hammer'
  | 'mk_liu_uppercut'
  | 'mk_shao_upcharge'
  | 'mk_jade_slam'
  | 'mk_jc_flipkick'
  | 'raider_leap'
  | 'sky_vault'
  | 'gargoyle_drop'
  | 'glacier_slam'
  | 'lich_dive'
  | 'demon_dive'
  | 'mk_liu_fireball'
  | 'meteor_toss'
  | 'demon_meteor'
  | 'mk_scorp_demonfire'
  | 'mk_shang_corpse'
  | 'hydra_cone'
  | 'blizzard_ring'
  | 'beholder_blink'
  | 'solar_burst'
  | 'mk_sin_lev'
  | 'warden_quake'
  | 'minotaur_quake'
  | 'golem_quake'
  | 'mk_shao_quake'
  | 'nm_cf_quake'
  | 'axe_cyclone'
  | 'red_cyclone'
  | 'iron_sweep'
  | 'halberd_sweep'
  | 'orc_cleave'
  | 'hydra_thrash'
  | 'kraken_storm'
  | 'mk_fuj_gust'
  | 'bull_toss'
  | 'coil_beam'
  | 'shock_mine'
  | 'holy_smite'
  | 'mist_step'
  | 'mk_scorp_teleport'
  | 'mk_raid_tele'
  | 'mk_kit_throat'
  | 'gf_tele'
  | 'dread_pull'
  | 'kraken_hook'
  | 'beholder_vortex'
  | 'feral_pounce'
  | 'talon_dive'
  | 'wyvern_swoop'
  | 'chain_arc'
  | 'mk_raid_shocker'
  | 'storm_halo'
  | 'life_siphon'
  | 'grave_spikes'
  | 'lich_spikes'
  | 'wisp_swarm'
  | 'spirit_fire'
  | 'beholder_wisps'
  | 'mk_shin_blast'
  | 'wendigo_chill'
  | 'lich_nova'
  | 'mk_sub_klone'
  | 'mk_sub_blizzard'
  | 'mk_raid_sky'
  | 'wyvern_acid'
  | 'nm_pd_flask'
  | 'ghoul_feast'
  | 'wendigo_pounce'
  | 'nm_pb_chop'
  | 'grave_spit'
  | 'wolf_maul'
  | 'nm_ss_maul'
  | 'nm_ms_pounce'
  | 'orc_roar'
  | 'moon_howl'
  | 'wendigo_howl'
  | 'demon_roar'
  | 'harpy_gale'
  | 'wyvern_gale'
  | 'beholder_beam'
  | 'lich_breath'
  | 'snowball_hurl'
  | 'mk_scorp_toasty'
  | 'mk_hs_spear'
  | 'mk_noob_slide'
  | 'nm_pd_hook'
  | 'nm_fw_hook'
  | 'nm_ds_hook'
  | 'nm_hm_hook'
  | 'nm_nh_hook'
  | 'nm_pb_maw'
  | 'nm_cf_maw'
  | 'nm_ds_maw'
  | 'nm_cm_maw'
  | 'nm_vp_maw'
  | 'nm_dl_maw'
  | 'nm_wb_choir'
  | 'nm_cf_bell'
  | 'nm_ms_howl'
  | 'nm_br_choir'
  | 'nm_wb_harvest'
  | 'nm_hk_harvest'
  | 'nm_mw_harvest'
  | 'nm_hm_harvest'
  | 'nm_ec_harvest'
  | 'nm_vp_harvest'
  | 'nm_wb_rain'
  | 'nm_pd_blood'
  | 'nm_ds_rain'
  | 'nm_aw_rain'
  | 'nm_ec_blood'
  | 'nm_ca_rain'
  | 'nm_fw_prison'
  | 'nm_ms_prison'
  | 'nm_aw_prison'
  | 'nm_br_prison'
  | 'nm_dl_prison'
  | 'nm_aw_eclipse'
  | 'nm_br_eclipse'
  | 'nm_ca_eclipse'
  | 'nm_dl_eclipse'
  | 'nm_ss_possess'
  | 'nm_am_possess'
  | 'nm_mw_possess'
  | 'nm_cm_possess'
  | 'nm_bc_possess'
  | 'nm_ss_tendril'
  | 'nm_am_tendril'
  | 'nm_fw_tendril'
  | 'nm_nh_tendril'
  | 'nm_ns_tendril'
  | 'nm_am_gaze'
  | 'nm_mw_gaze'
  | 'nm_nh_gaze'
  | 'nm_ca_gaze'
  | 'nm_ns_gaze'
  | 'nm_vp_gaze'
  // 64 Unique Anime Crossover Specials
  | 'op_gum_gatling'
  | 'op_red_hawk'
  | 'op_king_kong_gun'
  | 'op_bajrang_gun'
  | 'op_oni_giri'
  | 'op_tatsumaki_slash'
  | 'op_king_of_hell'
  | 'op_ashura_dead_mans_game'
  | 'op_diable_jambe'
  | 'op_concasse'
  | 'op_ifrit_boef_burst'
  | 'op_sky_walk_barrage'
  | 'op_thunder_bagua'
  | 'op_baku_blast_breath'
  | 'op_conqueror_roar'
  | 'op_flame_bagua_dragon'
  | 'csm_rip_cord_rev'
  | 'csm_chainsaw_eviscerate'
  | 'csm_pochita_heart_chain'
  | 'csm_hero_of_hell_blitz'
  | 'csm_finger_bang'
  | 'csm_crush_ritual'
  | 'csm_control_chains_bind'
  | 'csm_thousand_spear_halo'
  | 'csm_blood_hammer'
  | 'csm_blood_rain_spears'
  | 'csm_fiend_bite_feast'
  | 'csm_true_blood_maiden'
  | 'csm_kon_fox_devour'
  | 'csm_curse_nail_count'
  | 'csm_future_sight_parry'
  | 'csm_iaido_demon_slash'
  | 'opm_normal_punch'
  | 'opm_consec_punches'
  | 'opm_serious_table_flip'
  | 'opm_serious_punch'
  | 'opm_machine_gun_blows'
  | 'opm_incinerate_beam'
  | 'opm_rocket_stomp'
  | 'opm_spiral_incineration'
  | 'opm_psychic_bind'
  | 'opm_debris_barrage'
  | 'opm_psychic_tornado'
  | 'opm_meteor_pull_crash'
  | 'opm_water_stream_deflect'
  | 'opm_whirlwind_iron_cut'
  | 'opm_monster_calamity_fist'
  | 'opm_gamma_ray_burst'
  | 'jjk_lapse_blue'
  | 'jjk_reversal_red'
  | 'jjk_hollow_purple'
  | 'jjk_unlimited_void'
  | 'jjk_dismantle_barrage'
  | 'jjk_cleave_render'
  | 'jjk_fuga_flame_arrow'
  | 'jjk_malevolent_shrine'
  | 'jjk_divergent_fist'
  | 'jjk_black_flash_chain'
  | 'jjk_piercing_blood_manji'
  | 'jjk_soul_split_black_flash'
  | 'jjk_divine_dogs_rush'
  | 'jjk_nue_lightning_dive'
  | 'jjk_max_elephant_drop'
  | 'jjk_chimera_shadow_garden';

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
  accentColor: string;
  unblockable?: boolean;
  status?: StatusEffectType;
  statusDuration?: number;
}

export interface ArchetypeDef {
  id: ArchetypeId;
  name: string;
  title: string;
  role: string;
  about: string;
  tier: FighterTier;
  category: FighterCategory;
  isMonster?: boolean;
  isKombat?: boolean;
  isNightmare?: boolean;
  isDbz?: boolean;
  isAnime?: boolean;
  animeSeries?: 'one_piece' | 'chainsaw_man' | 'one_punch_man' | 'jujutsu_kaisen';
  canFly?: boolean;
  avatarUrl?: string;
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
  weaponType: WeaponType;
  headStyle: HeadgearStyle;
  isClothBody?: boolean;
  rangedBasicKind?: Projectile['kind'];
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  policy: BehaviorPolicy;
  specials: SpecialAttackDef[];
}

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
  // Super/Krushing Blow, Flight & Ki Charge Mechanics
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
  isBoss?: boolean;
  damageMultiplier?: number;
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
    | 'wrath_hammer'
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
    | 'ki_orb'
    | 'death_beam'
    | 'death_saucer'
    | 'spirit_bomb'
    | 'death_ball'
    | 'eraser_orb'
    | 'stardust_orb'
    | 'ki_ghost'
    | 'hellzone_orb'
    | 'candy_beam_orb'
    | 'cell_jr'
    | 'ill_rain_bolt'
    // Anime Crossover Projectiles
    | 'gum_fist'
    | 'sword_slash_arc'
    | 'fire_kick'
    | 'baku_blast'
    | 'chainsaw_disc'
    | 'blood_spear'
    | 'control_spear'
    | 'cursing_fox'
    | 'shockwave_fist'
    | 'incinerate_bolt'
    | 'psychic_debris'
    | 'cosmic_gamma'
    | 'hollow_purple'
    | 'dismantle_slash'
    | 'black_flash_orb'
    | 'nue_bolt';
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
    | 'dream_spikes'
    | 'wind_cyclone'
    | 'sonic_cone'
    | 'hell_sparks'
    | 'abyssal_maw_trap'
    | 'bone_cage_trap'
    | 'blood_rain_cloud'
    | 'void_tendril_pit'
    | 'eclipse_shroud'
    | 'ki_beam'
    | 'corkscrew_beam'
    | 'final_explosion'
    | 'galactic_donut'
    | 'hellzone_converge'
    | 'omega_meteor'
    | 'counter_barrier'
    | 'meteor_pillar'
    // Anime Crossover Domains & Hazards
    | 'bajrang_fist'
    | 'ashura_slashes'
    | 'flame_bagua'
    | 'control_ritual'
    | 'blood_rain_spears'
    | 'curse_nail_pin'
    | 'serious_table_flip'
    | 'tatsumaki_meteor'
    | 'gamma_ray_burst'
    | 'unlimited_void'
    | 'malevolent_shrine'
    | 'chimera_shadow_garden';
  triggered: boolean;
  endX?: number;
  endY?: number;
  status?: StatusEffectType;
  statusDuration?: number;
  hitIds: Set<number>;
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
  kind: 'spark' | 'smoke' | 'ember' | 'ring' | 'shard' | 'slash' | 'blood' | 'gore';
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
  hellfire: { label: 'Hellfire', color: '#f97316', summary: 'Netherrealm blaze DoT + +15% damage taken' },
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
