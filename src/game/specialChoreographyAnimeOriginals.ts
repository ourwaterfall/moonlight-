import type { SpecialChoreoEntry } from './specialChoreography';
import type { SpecialVisualStyle } from './types';

/** Beat choreography for every special and ultimate of the original anime-style fighters. */
export const ANIME_ORIGINALS_CHOREOGRAPHY: Partial<Record<SpecialVisualStyle, SpecialChoreoEntry>> = {
  vane_pole_vault: {
    "signature": "vane_vaulting_pole_lash",
    "poseAs": "launcher_slam",
    "beats": [
      {
        "at": 0.02,
        "kind": "leap",
        "damageShare": 0,
        "vy": -420,
        "vx": 300,
        "vfx": "sparks"
      },
      {
        "at": 0.3,
        "kind": "slash",
        "damageShare": 0.45,
        "radius": 135,
        "slashKind": "sweep",
        "sfx": "slash",
        "vfx": "ring"
      },
      {
        "at": 0.65,
        "kind": "lift",
        "damageShare": 0.55,
        "radius": 150,
        "vy": -560,
        "status": "wind_shear",
        "statusDuration": 1.8,
        "shake": 0.4,
        "sfx": "hit",
        "vfx": "starburst"
      }
    ]
  },
  vane_dawn_volley: {
    "signature": "kiriha_lantern_barrage",
    "poseAs": "blink_ember",
    "beats": [
      {
        "at": 0.08,
        "kind": "proj",
        "damageShare": 0.55,
        "projKind": "fireball",
        "projCount": 3,
        "projSpread": 0.2,
        "projSpeed": 380,
        "projRadius": 13,
        "status": "burn",
        "statusDuration": 1.6,
        "sfx": "zap",
        "vfx": "confetti"
      },
      {
        "at": 0.5,
        "kind": "blink",
        "damageShare": 0.45,
        "blinkMode": "behind",
        "slashKind": "backhand",
        "radius": 110,
        "shake": 0.3,
        "sfx": "hit",
        "vfx": "embers"
      }
    ]
  },
  vane_sunchord: {
    "signature": "kiriha_updraft_ribbon",
    "poseAs": "storm_call",
    "beats": [
      {
        "at": 0.05,
        "kind": "buff",
        "damageShare": 0,
        "haste": 1.6,
        "vfx": "petals",
        "sfx": "magic"
      },
      {
        "at": 0.25,
        "kind": "rain",
        "damageShare": 0.7,
        "atTarget": true,
        "hazardKind": "wind_cyclone",
        "count": 3,
        "spacing": 70,
        "radius": 60,
        "hazardDelay": 0.2,
        "hazardDuration": 0.6,
        "status": "knockdown",
        "statusDuration": 1.4,
        "vfx": "petals",
        "sfx": "warp"
      },
      {
        "at": 0.6,
        "kind": "proj",
        "damageShare": 0.3,
        "projKind": "feather_blade",
        "projCount": 2,
        "projSpread": 0.12,
        "projSpeed": 700,
        "projRadius": 11,
        "vfx": "sparks"
      }
    ]
  },
  ult_vane_zenith: {
    "signature": "kiriha_thousand_kite_festival",
    "poseAs": "wing_gust",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 3.0,
        "invuln": 0.7,
        "vfx": "petals",
        "sfx": "roar"
      },
      {
        "at": 0.15,
        "kind": "proj",
        "damageShare": 0.35,
        "projKind": "feather_blade",
        "projCount": 7,
        "projSpread": 0.5,
        "projSpeed": 620,
        "projRadius": 12,
        "homing": true,
        "vfx": "confetti",
        "sfx": "zap"
      },
      {
        "at": 0.5,
        "kind": "rain",
        "damageShare": 0.25,
        "allEnemies": true,
        "hazardKind": "petal_cyclone",
        "count": 2,
        "spacing": 90,
        "radius": 64,
        "hazardDelay": 0.2,
        "hazardDuration": 0.5,
        "vfx": "petals"
      },
      {
        "at": 0.75,
        "kind": "slam",
        "damageShare": 0.4,
        "radius": 340,
        "knockbackMult": 1.3,
        "status": "knockdown",
        "statusDuration": 1.6,
        "shake": 0.8,
        "hitstop": 0.1,
        "sfx": "explosion",
        "vfx": "ring"
      }
    ]
  },
  korr_sovereign_rush: {
    "signature": "korr_sovereign_gauntlet",
    "poseAs": "crusader_ram",
    "continuousDash": {
      "vx": 420,
      "particle": "spark",
      "afterimageRate": 10,
      "hitRadius": 86,
      "damageShare": 0.55
    },
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 1.4,
        "vfx": "lightning",
        "sfx": "roar"
      },
      {
        "at": 0.72,
        "kind": "slash",
        "damageShare": 0.45,
        "radius": 130,
        "slashKind": "uppercut",
        "knockbackMult": 1.25,
        "status": "armor_break",
        "statusDuration": 2.2,
        "shake": 0.5,
        "hitstop": 0.06,
        "sfx": "hit",
        "vfx": "starburst"
      }
    ]
  },
  korr_starfall_salvo: {
    "signature": "okoro_hot_rivet_spray",
    "poseAs": "fireball_volley",
    "beats": [
      {
        "at": 0.1,
        "kind": "proj",
        "damageShare": 0.5,
        "projKind": "bullet",
        "projCount": 6,
        "projSpread": 0.28,
        "projSpeed": 820,
        "projRadius": 8,
        "sfx": "zap",
        "vfx": "sparks"
      },
      {
        "at": 0.45,
        "kind": "proj",
        "damageShare": 0.5,
        "projKind": "lava_bomb",
        "projCount": 2,
        "projSpread": 0.18,
        "projSpeed": 520,
        "projRadius": 13,
        "gravity": 500,
        "status": "burn",
        "statusDuration": 2.0,
        "sfx": "explosion",
        "vfx": "embers"
      }
    ]
  },
  korr_gravity_crush: {
    "signature": "okoro_hydraulic_press",
    "poseAs": "earthshaker",
    "beats": [
      {
        "at": 0.08,
        "kind": "hazard",
        "damageShare": 0.4,
        "atTarget": true,
        "hazardKind": "gravity_well",
        "radius": 120,
        "hazardDelay": 0.2,
        "hazardDuration": 1.6,
        "status": "cripple",
        "statusDuration": 2.0,
        "vfx": "smoke",
        "sfx": "warp"
      },
      {
        "at": 0.45,
        "kind": "leap",
        "damageShare": 0,
        "vy": -460,
        "vx": 360
      },
      {
        "at": 0.8,
        "kind": "slam",
        "damageShare": 0.6,
        "radius": 140,
        "knockbackMult": 1.15,
        "shake": 0.6,
        "hitstop": 0.07,
        "sfx": "explosion",
        "vfx": "sparks"
      }
    ]
  },
  ult_korr_astral_flare: {
    "signature": "okoro_dry_dock_collapse",
    "poseAs": "colossus_throw",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 3.5,
        "vfx": "sparks",
        "sfx": "roar"
      },
      {
        "at": 0.2,
        "kind": "rain",
        "damageShare": 0.35,
        "allEnemies": true,
        "hazardKind": "rubble_field",
        "count": 2,
        "spacing": 80,
        "radius": 70,
        "hazardDelay": 0.25,
        "hazardDuration": 0.5,
        "vfx": "shards",
        "sfx": "explosion"
      },
      {
        "at": 0.55,
        "kind": "proj",
        "damageShare": 0.25,
        "projKind": "gear_saw",
        "projCount": 6,
        "radial": true,
        "projSpeed": 560,
        "projRadius": 13,
        "vfx": "sparks"
      },
      {
        "at": 0.8,
        "kind": "slam",
        "damageShare": 0.4,
        "radius": 320,
        "knockbackMult": 1.35,
        "status": "armor_break",
        "statusDuration": 2.4,
        "shake": 0.9,
        "hitstop": 0.11,
        "sfx": "explosion",
        "vfx": "smoke"
      }
    ]
  },
  calen_flash_step: {
    "signature": "calen_scholar_flash_step",
    "poseAs": "dash_slash",
    "beats": [
      {
        "at": 0,
        "kind": "counter",
        "damageShare": 1,
        "window": 1.05,
        "slashKind": "counter",
        "knockbackMult": 1.2,
        "status": "stun",
        "statusDuration": 1.2,
        "shake": 0.45,
        "hitstop": 0.08,
        "sfx": "slash",
        "vfx": "ring"
      }
    ]
  },
  calen_surge_wave: {
    "signature": "calen_latent_surge_wave",
    "poseAs": "crescent_wave",
    "beats": [
      {
        "at": 0.1,
        "kind": "leap",
        "damageShare": 0,
        "vy": -340,
        "vx": 300,
        "vfx": "sparks"
      },
      {
        "at": 0.45,
        "kind": "slash",
        "damageShare": 0.45,
        "radius": 130,
        "slashKind": "overhead",
        "sfx": "slash",
        "vfx": "ring"
      },
      {
        "at": 0.52,
        "kind": "proj",
        "damageShare": 0.55,
        "projKind": "ground_wave",
        "projSpeed": 620,
        "projRadius": 24,
        "piercing": true,
        "status": "armor_break",
        "statusDuration": 1.8,
        "sfx": "explosion",
        "vfx": "shards"
      }
    ]
  },
  calen_emerald_gale: {
    "signature": "calder_seal_stamp",
    "poseAs": "shock_uppercut",
    "beats": [
      {
        "at": 0.1,
        "kind": "slash",
        "damageShare": 0.4,
        "radius": 110,
        "slashKind": "uppercut",
        "sfx": "slash",
        "vfx": "ink"
      },
      {
        "at": 0.3,
        "kind": "lift",
        "damageShare": 0.2,
        "radius": 120,
        "vy": -420,
        "vfx": "ink"
      },
      {
        "at": 0.6,
        "kind": "hazard",
        "damageShare": 0.4,
        "atTarget": true,
        "hazardKind": "mandala_seal",
        "radius": 90,
        "hazardDelay": 0.15,
        "hazardDuration": 1.2,
        "status": "root",
        "statusDuration": 1.6,
        "sfx": "magic",
        "vfx": "glyphs"
      }
    ]
  },
  ult_calen_horizon: {
    "signature": "calder_grand_scroll",
    "poseAs": "crescent_wave",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "invuln": 0.6,
        "vfx": "ink",
        "sfx": "magic"
      },
      {
        "at": 0.2,
        "kind": "proj",
        "damageShare": 0.3,
        "projKind": "ground_wave",
        "projCount": 2,
        "projSpread": 0.0,
        "projSpeed": 620,
        "projRadius": 22,
        "piercing": true,
        "vfx": "ink",
        "sfx": "slash"
      },
      {
        "at": 0.5,
        "kind": "rain",
        "damageShare": 0.3,
        "allEnemies": true,
        "hazardKind": "reed_snare",
        "count": 2,
        "spacing": 70,
        "radius": 60,
        "hazardDelay": 0.2,
        "hazardDuration": 0.8,
        "status": "root",
        "statusDuration": 1.2,
        "vfx": "ink"
      },
      {
        "at": 0.8,
        "kind": "slam",
        "damageShare": 0.4,
        "radius": 300,
        "knockbackMult": 1.2,
        "status": "bleed",
        "statusDuration": 2.0,
        "shake": 0.7,
        "hitstop": 0.1,
        "sfx": "explosion",
        "vfx": "glyphs"
      }
    ]
  },
  zuri_coiled_lash: {
    "signature": "reedsong_bell_chain_lash",
    "poseAs": "chain_hook",
    "beats": [
      {
        "at": 0.1,
        "kind": "proj",
        "damageShare": 0.5,
        "projKind": "bola",
        "projSpeed": 760,
        "projRadius": 12,
        "status": "cripple",
        "statusDuration": 1.4,
        "sfx": "slash",
        "vfx": "chains"
      },
      {
        "at": 0.45,
        "kind": "pull",
        "damageShare": 0.5,
        "radius": 420,
        "pullStrength": 760,
        "shake": 0.3,
        "sfx": "hit",
        "vfx": "chains"
      }
    ]
  },
  zuri_drill_lance: {
    "signature": "reedsong_resonant_peal",
    "poseAs": "fear_howl",
    "beats": [
      {
        "at": 0.1,
        "kind": "hazard",
        "damageShare": 0.6,
        "hazardKind": "sonic_cone",
        "radius": 220,
        "offsetX": 120,
        "hazardDelay": 0.1,
        "hazardDuration": 0.4,
        "status": "daze",
        "statusDuration": 1.6,
        "vfx": "ring",
        "sfx": "roar"
      },
      {
        "at": 0.45,
        "kind": "roar",
        "damageShare": 0.4,
        "radius": 150,
        "status": "knockdown",
        "statusDuration": 1.0,
        "shake": 0.4,
        "vfx": "ring",
        "sfx": "hit"
      }
    ]
  },
  zuri_tri_echo: {
    "signature": "reedsong_echo_bells",
    "poseAs": "totem_shock",
    "beats": [
      {
        "at": 0.1,
        "kind": "rain",
        "damageShare": 1.0,
        "atTarget": true,
        "hazardKind": "shock_wave",
        "count": 3,
        "spacing": 80,
        "radius": 58,
        "hazardDelay": 0.3,
        "hazardDuration": 0.35,
        "stagger": 0.25,
        "status": "daze",
        "statusDuration": 1.2,
        "vfx": "ring",
        "sfx": "magic"
      }
    ]
  },
  ult_zuri_world_chime: {
    "signature": "reedsong_carillon_of_stillness",
    "poseAs": "static_halo",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "shield": 3.0,
        "vfx": "ring",
        "sfx": "magic"
      },
      {
        "at": 0.2,
        "kind": "roar",
        "damageShare": 0.35,
        "radius": 420,
        "status": "daze",
        "statusDuration": 2.0,
        "shake": 0.5,
        "vfx": "ring",
        "sfx": "roar"
      },
      {
        "at": 0.55,
        "kind": "proj",
        "damageShare": 0.3,
        "projKind": "ground_wave",
        "projCount": 2,
        "radial": true,
        "projSpeed": 560,
        "projRadius": 24,
        "piercing": true,
        "vfx": "splash"
      },
      {
        "at": 0.85,
        "kind": "slam",
        "damageShare": 0.35,
        "radius": 280,
        "knockbackMult": 1.2,
        "shake": 0.7,
        "hitstop": 0.1,
        "sfx": "explosion",
        "vfx": "starburst"
      }
    ]
  },
  serakai_pinpoint: {
    "signature": "varga_planet_shot",
    "poseAs": "lance_throw",
    "beats": [
      {
        "at": 0.12,
        "kind": "proj",
        "damageShare": 0.65,
        "projKind": "orbit_gear",
        "projSpeed": 600,
        "projRadius": 16,
        "returning": true,
        "piercing": true,
        "sfx": "zap",
        "vfx": "sparks"
      },
      {
        "at": 0.5,
        "kind": "proj",
        "damageShare": 0.35,
        "projKind": "lens_shard",
        "projCount": 2,
        "projSpread": 0.1,
        "projSpeed": 900,
        "projRadius": 9,
        "status": "blind",
        "statusDuration": 1.2,
        "vfx": "starburst"
      }
    ]
  },
  serakai_saw_halo: {
    "signature": "varga_gear_ring_halo",
    "poseAs": "backflip_scatter",
    "beats": [
      {
        "at": 0.12,
        "kind": "proj",
        "damageShare": 1.0,
        "projKind": "razor_glaive",
        "projCount": 2,
        "projSpread": 0.3,
        "projSpeed": 640,
        "projRadius": 14,
        "returning": true,
        "piercing": true,
        "status": "bleed",
        "statusDuration": 1.8,
        "sfx": "slash",
        "vfx": "sparks"
      }
    ]
  },
  serakai_tele_crush: {
    "signature": "varga_gravity_lens",
    "poseAs": "void_vortex",
    "beats": [
      {
        "at": 0.1,
        "kind": "pull",
        "damageShare": 0.2,
        "radius": 360,
        "pullStrength": 520,
        "vfx": "runes",
        "sfx": "warp"
      },
      {
        "at": 0.35,
        "kind": "lift",
        "damageShare": 0.3,
        "radius": 130,
        "vy": -520,
        "atTarget": true,
        "vfx": "runes"
      },
      {
        "at": 0.7,
        "kind": "slam",
        "damageShare": 0.5,
        "radius": 130,
        "atTarget": true,
        "knockbackMult": 1.1,
        "status": "cripple",
        "statusDuration": 1.8,
        "shake": 0.55,
        "hitstop": 0.07,
        "sfx": "explosion",
        "vfx": "starburst"
      }
    ]
  },
  ult_serakai_cold_star: {
    "signature": "varga_grand_orrery_alignment",
    "poseAs": "orbital_strike",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "invuln": 0.6,
        "vfx": "runes",
        "sfx": "magic"
      },
      {
        "at": 0.2,
        "kind": "proj",
        "damageShare": 0.3,
        "projKind": "crown_shard",
        "projCount": 8,
        "radial": true,
        "projSpeed": 520,
        "projRadius": 12,
        "vfx": "starburst",
        "sfx": "zap"
      },
      {
        "at": 0.55,
        "kind": "rain",
        "damageShare": 0.7,
        "allEnemies": true,
        "hazardKind": "meteor",
        "count": 1,
        "radius": 110,
        "hazardDelay": 0.35,
        "hazardDuration": 0.4,
        "status": "stun",
        "statusDuration": 1.4,
        "shake": 0.9,
        "vfx": "pillar",
        "sfx": "explosion"
      }
    ]
  },
  myx_stinger_drain: {
    "signature": "thistle_briar_lash",
    "poseAs": "vine_snare",
    "beats": [
      {
        "at": 0.1,
        "kind": "slash",
        "damageShare": 0.55,
        "radius": 150,
        "slashKind": "sweep",
        "status": "bleed",
        "statusDuration": 2.2,
        "sfx": "slash",
        "vfx": "petals"
      },
      {
        "at": 0.45,
        "kind": "hazard",
        "damageShare": 0.45,
        "atTarget": true,
        "hazardKind": "thorn_hedge",
        "radius": 80,
        "hazardDelay": 0.15,
        "hazardDuration": 1.0,
        "status": "cripple",
        "statusDuration": 1.6,
        "vfx": "petals",
        "sfx": "hit"
      }
    ]
  },
  myx_lattice_mirror: {
    "signature": "thistle_seedpod_decoy",
    "poseAs": "backflip_scatter",
    "beats": [
      {
        "at": 0.05,
        "kind": "clone",
        "damageShare": 0.4,
        "vfx": "petals",
        "sfx": "warp"
      },
      {
        "at": 0.35,
        "kind": "proj",
        "damageShare": 0.6,
        "projKind": "seed_pod",
        "projCount": 3,
        "projSpread": 0.35,
        "projSpeed": 460,
        "projRadius": 11,
        "gravity": 600,
        "status": "poison",
        "statusDuration": 2.0,
        "vfx": "petals"
      }
    ]
  },
  myx_cyclone_burst: {
    "signature": "thistle_bramble_cyclone",
    "poseAs": "vine_snare",
    "beats": [
      {
        "at": 0.1,
        "kind": "hazard",
        "damageShare": 0.5,
        "atTarget": true,
        "hazardKind": "vine_trap",
        "radius": 90,
        "hazardDelay": 0.15,
        "hazardDuration": 0.9,
        "status": "root",
        "statusDuration": 1.2,
        "vfx": "petals",
        "sfx": "magic"
      },
      {
        "at": 0.55,
        "kind": "lift",
        "damageShare": 0.5,
        "radius": 140,
        "atTarget": true,
        "vy": -560,
        "shake": 0.4,
        "vfx": "smoke",
        "sfx": "hit"
      }
    ]
  },
  ult_myx_omega_core: {
    "signature": "thistle_overgrowth",
    "poseAs": "bone_eruption",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "heal": 0.1,
        "vfx": "petals",
        "sfx": "roar"
      },
      {
        "at": 0.2,
        "kind": "rain",
        "damageShare": 0.55,
        "allEnemies": true,
        "hazardKind": "root_eruption",
        "count": 2,
        "spacing": 70,
        "radius": 66,
        "hazardDelay": 0.25,
        "hazardDuration": 0.6,
        "status": "root",
        "statusDuration": 1.4,
        "vfx": "petals",
        "sfx": "explosion"
      },
      {
        "at": 0.7,
        "kind": "roar",
        "damageShare": 0.45,
        "radius": 360,
        "status": "poison",
        "statusDuration": 2.4,
        "shake": 0.7,
        "hitstop": 0.1,
        "vfx": "petals",
        "sfx": "roar"
      }
    ]
  },
  gumori_rubber_rebound: {
    "signature": "gumori_rubber_meteor_bounce",
    "poseAs": "bull_stampede",
    "continuousDash": {
      "vx": 440,
      "particle": "spark",
      "afterimageRate": 10,
      "hitRadius": 90,
      "damageShare": 0.6
    },
    "beats": [
      {
        "at": 0.05,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 1.8,
        "vfx": "ring",
        "sfx": "roar"
      },
      {
        "at": 0.5,
        "kind": "slam",
        "damageShare": 0.4,
        "radius": 145,
        "knockbackMult": 1.25,
        "status": "knockdown",
        "statusDuration": 1.6,
        "shake": 0.55,
        "sfx": "explosion",
        "vfx": "confetti"
      }
    ]
  },
  gumori_sugar_spark: {
    "signature": "haddock_barnacle_toss",
    "poseAs": "colossus_throw",
    "beats": [
      {
        "at": 0.12,
        "kind": "proj",
        "damageShare": 0.55,
        "projKind": "pebble",
        "projCount": 4,
        "projSpread": 0.3,
        "projSpeed": 520,
        "projRadius": 12,
        "gravity": 650,
        "status": "daze",
        "statusDuration": 1.2,
        "sfx": "hit",
        "vfx": "splash"
      },
      {
        "at": 0.5,
        "kind": "proj",
        "damageShare": 0.45,
        "projKind": "tide_wave",
        "projSpeed": 560,
        "projRadius": 20,
        "piercing": true,
        "vfx": "splash",
        "sfx": "warp"
      }
    ]
  },
  gumori_vapor_mend: {
    "signature": "haddock_second_wind",
    "poseAs": "bastion_heal",
    "beats": [
      {
        "at": 0.1,
        "kind": "buff",
        "damageShare": 0,
        "heal": 0.14,
        "shield": 2.0,
        "vfx": "splash",
        "sfx": "heal"
      },
      {
        "at": 0.5,
        "kind": "roar",
        "damageShare": 1.0,
        "radius": 150,
        "knockbackMult": 1.3,
        "shake": 0.35,
        "vfx": "splash",
        "sfx": "roar"
      }
    ]
  },
  ult_gumori_pink_tempest: {
    "signature": "haddock_rogue_wave",
    "poseAs": "kraken_crush",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "roar",
        "damageShare": 0.15,
        "radius": 220,
        "vfx": "splash",
        "sfx": "roar"
      },
      {
        "at": 0.2,
        "kind": "rain",
        "damageShare": 0.4,
        "allEnemies": true,
        "hazardKind": "rising_water",
        "count": 1,
        "radius": 120,
        "hazardDelay": 0.3,
        "hazardDuration": 0.8,
        "status": "cripple",
        "statusDuration": 2.0,
        "vfx": "splash"
      },
      {
        "at": 0.6,
        "kind": "proj",
        "damageShare": 0.45,
        "projKind": "tide_wave",
        "projCount": 2,
        "radial": true,
        "projSpeed": 600,
        "projRadius": 26,
        "piercing": true,
        "shake": 0.8,
        "vfx": "splash",
        "sfx": "explosion"
      }
    ]
  },
  tala_flash_draw: {
    "signature": "aranda_beacon_draw",
    "poseAs": "dash_slash",
    "continuousDash": {
      "vx": 520,
      "particle": "spark",
      "afterimageRate": 12,
      "hitRadius": 70,
      "damageShare": 0.4
    },
    "beats": [
      {
        "at": 0.05,
        "kind": "buff",
        "damageShare": 0,
        "haste": 1.0,
        "vfx": "sparks",
        "sfx": "warp"
      },
      {
        "at": 0.7,
        "kind": "slash",
        "damageShare": 0.6,
        "radius": 120,
        "slashKind": "thrust",
        "status": "bleed",
        "statusDuration": 1.8,
        "shake": 0.4,
        "hitstop": 0.06,
        "sfx": "slash",
        "vfx": "pillar"
      }
    ]
  },
  tala_chrono_cage: {
    "signature": "aranda_fog_lamp",
    "poseAs": "nm_maddening_gaze",
    "beats": [
      {
        "at": 0.1,
        "kind": "hazard",
        "damageShare": 0.4,
        "atTarget": true,
        "hazardKind": "eclipse_shroud",
        "radius": 110,
        "hazardDelay": 0.1,
        "hazardDuration": 1.4,
        "status": "blind",
        "statusDuration": 1.8,
        "vfx": "smoke",
        "sfx": "magic"
      },
      {
        "at": 0.5,
        "kind": "proj",
        "damageShare": 0.6,
        "projKind": "light_spear",
        "projSpeed": 900,
        "projRadius": 12,
        "piercing": true,
        "vfx": "pillar",
        "sfx": "zap"
      }
    ]
  },
  tala_blazing_rain: {
    "signature": "aranda_lighthouse_sweep",
    "poseAs": "railbeam",
    "beats": [
      {
        "at": 0.15,
        "kind": "beam",
        "damageShare": 0.5,
        "beamWidth": 26,
        "beamDuration": 0.45,
        "status": "blind",
        "statusDuration": 1.0,
        "vfx": "pillar",
        "sfx": "zap"
      },
      {
        "at": 0.6,
        "kind": "beam",
        "damageShare": 0.5,
        "beamWidth": 34,
        "beamDuration": 0.35,
        "knockbackMult": 1.2,
        "shake": 0.4,
        "vfx": "sparks",
        "sfx": "explosion"
      }
    ]
  },
  ult_tala_rift_finale: {
    "signature": "aranda_storm_beacon",
    "poseAs": "storm_call",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 3.0,
        "vfx": "lightning",
        "sfx": "roar"
      },
      {
        "at": 0.25,
        "kind": "rain",
        "damageShare": 0.6,
        "allEnemies": true,
        "hazardKind": "lightning_pillar",
        "count": 3,
        "spacing": 60,
        "radius": 54,
        "hazardDelay": 0.2,
        "hazardDuration": 0.35,
        "stagger": 0.15,
        "status": "shock",
        "statusDuration": 1.6,
        "vfx": "lightning",
        "sfx": "zap"
      },
      {
        "at": 0.75,
        "kind": "roar",
        "damageShare": 0.4,
        "radius": 300,
        "status": "blind",
        "statusDuration": 1.6,
        "shake": 0.8,
        "hitstop": 0.1,
        "vfx": "pillar",
        "sfx": "explosion"
      }
    ]
  },
  axi_impulse_kick: {
    "signature": "axi_zero_decay_impulse",
    "poseAs": "thunderclap_dash",
    "continuousDash": {
      "vx": 450,
      "particle": "spark",
      "afterimageRate": 12,
      "hitRadius": 80,
      "damageShare": 0.5
    },
    "beats": [
      {
        "at": 0.45,
        "kind": "slash",
        "damageShare": 0.25,
        "radius": 115,
        "slashKind": "kick",
        "sfx": "hit",
        "vfx": "sparks"
      },
      {
        "at": 0.8,
        "kind": "slash",
        "damageShare": 0.25,
        "radius": 125,
        "slashKind": "dropkick",
        "knockbackMult": 1.2,
        "status": "armor_break",
        "statusDuration": 2,
        "shake": 0.45,
        "sfx": "hit",
        "vfx": "ring"
      }
    ]
  },
  axi_barrier_counter: {
    "signature": "axi_photon_barrier_counter",
    "poseAs": "bastion_heal",
    "beats": [
      {
        "at": 0,
        "kind": "counter",
        "damageShare": 1,
        "window": 1.1,
        "slashKind": "counter",
        "knockbackMult": 1.25,
        "status": "shock",
        "statusDuration": 2,
        "shake": 0.5,
        "hitstop": 0.07,
        "sfx": "zap",
        "vfx": "ring"
      }
    ]
  },
  axi_photon_fan: {
    "signature": "axi_arcing_photon_fan",
    "poseAs": "backflip_scatter",
    "beats": [
      {
        "at": 0.1,
        "kind": "leap",
        "damageShare": 0,
        "vy": -260,
        "vx": -180
      },
      {
        "at": 0.35,
        "kind": "proj",
        "damageShare": 1,
        "projKind": "razor_glaive",
        "projCount": 5,
        "projSpread": 0.2,
        "projSpeed": 640,
        "projRadius": 11,
        "homing": true,
        "status": "shock",
        "statusDuration": 2.2,
        "sfx": "zap",
        "vfx": "sparks"
      }
    ]
  },
  ult_axi_infinite_cascade: {
    "signature": "halcyon_final_lap",
    "poseAs": "thunderclap_dash",
    "cinematic": true,
    "continuousDash": {
      "vx": 620,
      "particle": "spark",
      "afterimageRate": 16,
      "hitRadius": 80,
      "damageShare": 0.35
    },
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "haste": 3.0,
        "unstoppable": 2.0,
        "vfx": "sparks",
        "sfx": "roar"
      },
      {
        "at": 0.55,
        "kind": "proj",
        "damageShare": 0.3,
        "projKind": "razor_glaive",
        "projCount": 5,
        "projSpread": 0.4,
        "projSpeed": 700,
        "projRadius": 12,
        "homing": true,
        "vfx": "sparks",
        "sfx": "zap"
      },
      {
        "at": 0.85,
        "kind": "slam",
        "damageShare": 0.35,
        "radius": 260,
        "knockbackMult": 1.25,
        "status": "shock",
        "statusDuration": 1.6,
        "shake": 0.7,
        "hitstop": 0.1,
        "sfx": "explosion",
        "vfx": "ring"
      }
    ]
  },
  brakka_shackle_dash: {
    "signature": "greyholm_chisel_rush",
    "poseAs": "bull_stampede",
    "continuousDash": {
      "vx": 340,
      "particle": "smoke",
      "afterimageRate": 6,
      "hitRadius": 90,
      "damageShare": 0.55
    },
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 1.6,
        "vfx": "shards",
        "sfx": "roar"
      },
      {
        "at": 0.8,
        "kind": "slam",
        "damageShare": 0.45,
        "radius": 120,
        "knockbackMult": 1.2,
        "status": "armor_break",
        "statusDuration": 2.0,
        "shake": 0.5,
        "sfx": "explosion",
        "vfx": "shards"
      }
    ]
  },
  brakka_crater_drag: {
    "signature": "brakka_crater_wall_slam",
    "poseAs": "colossus_throw",
    "beats": [
      {
        "at": 0.15,
        "kind": "grab",
        "damageShare": 0.45,
        "radius": 125,
        "vx": 520,
        "vy": -420,
        "knockbackMult": 1.3,
        "status": "armor_break",
        "statusDuration": 2.4,
        "sfx": "hit",
        "vfx": "shards"
      },
      {
        "at": 0.65,
        "kind": "slam",
        "damageShare": 0.55,
        "atTarget": true,
        "radius": 145,
        "shake": 0.75,
        "hitstop": 0.09,
        "sfx": "explosion",
        "vfx": "starburst"
      }
    ]
  },
  brakka_seismic_roar: {
    "signature": "greyholm_stone_song",
    "poseAs": "earthshaker",
    "beats": [
      {
        "at": 0.1,
        "kind": "slam",
        "damageShare": 0.4,
        "radius": 150,
        "shake": 0.5,
        "vfx": "shards",
        "sfx": "hit"
      },
      {
        "at": 0.4,
        "kind": "rain",
        "damageShare": 0.6,
        "atTarget": true,
        "hazardKind": "fissure",
        "count": 2,
        "spacing": 90,
        "radius": 60,
        "hazardDelay": 0.2,
        "hazardDuration": 0.5,
        "status": "daze",
        "statusDuration": 1.5,
        "vfx": "shards",
        "sfx": "explosion"
      }
    ]
  },
  ult_brakka_cataclysm: {
    "signature": "greyholm_the_mountain_moves",
    "poseAs": "magma_eruption",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 4.0,
        "vfx": "shards",
        "sfx": "roar"
      },
      {
        "at": 0.2,
        "kind": "hazard",
        "damageShare": 0.3,
        "atTarget": true,
        "hazardKind": "rubble_field",
        "radius": 160,
        "hazardDelay": 0.2,
        "hazardDuration": 0.8,
        "vfx": "shards"
      },
      {
        "at": 0.5,
        "kind": "slam",
        "damageShare": 0.35,
        "radius": 320,
        "knockbackMult": 1.3,
        "status": "knockdown",
        "statusDuration": 1.8,
        "shake": 0.9,
        "hitstop": 0.1,
        "sfx": "explosion",
        "vfx": "smoke"
      },
      {
        "at": 0.75,
        "kind": "proj",
        "damageShare": 0.35,
        "projKind": "boulder",
        "projCount": 3,
        "projSpread": 0.3,
        "projSpeed": 520,
        "projRadius": 20,
        "vfx": "shards"
      }
    ]
  },
  rillo_sprite_tag: {
    "signature": "mendez_pick_a_card",
    "poseAs": "backflip_scatter",
    "beats": [
      {
        "at": 0.1,
        "kind": "proj",
        "damageShare": 1.0,
        "projKind": "shuriken",
        "projCount": 3,
        "projSpread": 0.25,
        "projSpeed": 620,
        "projRadius": 10,
        "homing": true,
        "status": "mark",
        "statusDuration": 3.0,
        "sfx": "slash",
        "vfx": "confetti"
      }
    ]
  },
  rillo_kite_ring: {
    "signature": "rillo_spinning_kite_ring",
    "poseAs": "vine_snare",
    "beats": [
      {
        "at": 0.15,
        "kind": "proj",
        "damageShare": 0.55,
        "projKind": "web_net",
        "projCount": 2,
        "projSpread": 0.15,
        "projSpeed": 640,
        "projRadius": 14,
        "status": "root",
        "statusDuration": 2,
        "sfx": "magic",
        "vfx": "ring"
      },
      {
        "at": 0.55,
        "kind": "hazard",
        "damageShare": 0.45,
        "atTarget": true,
        "hazardKind": "sigil_ring",
        "radius": 95,
        "hazardDelay": 0.2,
        "hazardDuration": 1.8,
        "status": "root",
        "statusDuration": 2,
        "vfx": "sparks"
      }
    ]
  },
  rillo_meteor_drop: {
    "signature": "rillo_showoff_meteor_drop",
    "poseAs": "gargoyle_drop",
    "beats": [
      {
        "at": 0,
        "kind": "blink",
        "damageShare": 0,
        "blinkMode": "above",
        "vfx": "confetti"
      },
      {
        "at": 0.55,
        "kind": "slam",
        "damageShare": 1,
        "radius": 145,
        "knockbackMult": 1.2,
        "status": "burn",
        "statusDuration": 1.8,
        "shake": 0.65,
        "hitstop": 0.08,
        "sfx": "explosion",
        "vfx": "starburst"
      }
    ]
  },
  ult_rillo_mischief_nova: {
    "signature": "mendez_vanishing_act",
    "poseAs": "bat_swarm",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "invuln": 0.8,
        "stealth": 0.8,
        "vfx": "confetti",
        "sfx": "warp"
      },
      {
        "at": 0.15,
        "kind": "summon",
        "damageShare": 0.35,
        "projKind": "feather_dart",
        "projCount": 6,
        "projSpeed": 420,
        "projRadius": 10,
        "homing": true,
        "vfx": "confetti",
        "sfx": "magic"
      },
      {
        "at": 0.5,
        "kind": "blink",
        "damageShare": 0,
        "blinkMode": "behind",
        "vfx": "smoke"
      },
      {
        "at": 0.7,
        "kind": "roar",
        "damageShare": 0.65,
        "radius": 300,
        "status": "daze",
        "statusDuration": 1.8,
        "shake": 0.7,
        "hitstop": 0.1,
        "vfx": "confetti",
        "sfx": "explosion"
      }
    ]
  },
  oryx_flick: {
    "signature": "oryx_flick_of_dismissal",
    "poseAs": "lightning_palm",
    "beats": [
      {
        "at": 0,
        "kind": "counter",
        "damageShare": 1,
        "window": 1.15,
        "slashKind": "counter",
        "knockbackMult": 1.35,
        "status": "armor_break",
        "statusDuration": 2.2,
        "shake": 0.6,
        "hitstop": 0.09,
        "sfx": "explosion",
        "vfx": "ring"
      }
    ]
  },
  oryx_ruin_sphere: {
    "signature": "noor_snuffing_lamp",
    "poseAs": "soul_wisps",
    "beats": [
      {
        "at": 0.1,
        "kind": "proj",
        "damageShare": 0.4,
        "projKind": "soul_orb",
        "projSpeed": 300,
        "projRadius": 14,
        "homing": true,
        "vfx": "runes",
        "sfx": "magic"
      },
      {
        "at": 0.5,
        "kind": "hazard",
        "damageShare": 0.6,
        "atTarget": true,
        "hazardKind": "stasis_dome",
        "radius": 100,
        "hazardDelay": 0.25,
        "hazardDuration": 1.4,
        "status": "silence",
        "statusDuration": 2.0,
        "vfx": "runes",
        "sfx": "warp"
      }
    ]
  },
  oryx_yawn_step: {
    "signature": "noor_quiet_step",
    "poseAs": "shadow_step",
    "beats": [
      {
        "at": 0.05,
        "kind": "buff",
        "damageShare": 0,
        "stealth": 1.0,
        "vfx": "smoke",
        "sfx": "warp"
      },
      {
        "at": 0.25,
        "kind": "blink",
        "damageShare": 0,
        "blinkMode": "behind",
        "vfx": "runes"
      },
      {
        "at": 0.45,
        "kind": "roar",
        "damageShare": 1.0,
        "radius": 130,
        "status": "armor_break",
        "statusDuration": 1.8,
        "shake": 0.3,
        "vfx": "runes",
        "sfx": "magic"
      }
    ]
  },
  ult_oryx_unmaking: {
    "signature": "noor_vigil_of_lamps",
    "poseAs": "solar_nova",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "invuln": 0.8,
        "heal": 0.08,
        "vfx": "runes",
        "sfx": "magic"
      },
      {
        "at": 0.25,
        "kind": "rain",
        "damageShare": 0.6,
        "allEnemies": true,
        "hazardKind": "sun_column",
        "count": 2,
        "spacing": 90,
        "radius": 60,
        "hazardDelay": 0.3,
        "hazardDuration": 0.45,
        "status": "silence",
        "statusDuration": 2.2,
        "vfx": "pillar",
        "sfx": "zap"
      },
      {
        "at": 0.75,
        "kind": "roar",
        "damageShare": 0.4,
        "radius": 320,
        "shake": 0.6,
        "hitstop": 0.1,
        "vfx": "runes",
        "sfx": "roar"
      }
    ]
  },
  prism_spectrum_lance: {
    "signature": "solenne_spectrum_lance",
    "poseAs": "railbeam",
    "beats": [
      {
        "at": 0.05,
        "kind": "buff",
        "damageShare": 0,
        "vfx": "petals",
        "sfx": "magic"
      },
      {
        "at": 0.3,
        "kind": "beam",
        "damageShare": 0.8,
        "beamWidth": 30,
        "beamDuration": 0.4,
        "status": "blind",
        "statusDuration": 1.6,
        "shake": 0.5,
        "hitstop": 0.07,
        "vfx": "starburst",
        "sfx": "zap"
      },
      {
        "at": 0.65,
        "kind": "proj",
        "damageShare": 0.2,
        "projKind": "lens_shard",
        "projCount": 5,
        "projSpread": 0.45,
        "projSpeed": 760,
        "projRadius": 8,
        "vfx": "petals"
      }
    ]
  },
  prism_refraction_rush: {
    "signature": "solenne_refraction_rush",
    "poseAs": "shadow_step",
    "beats": [
      {
        "at": 0.05,
        "kind": "blink",
        "damageShare": 0.3,
        "blinkMode": "behind",
        "slashKind": "slash",
        "radius": 100,
        "vfx": "petals",
        "sfx": "warp"
      },
      {
        "at": 0.35,
        "kind": "blink",
        "damageShare": 0.3,
        "blinkMode": "front",
        "slashKind": "backhand",
        "radius": 100,
        "vfx": "starburst",
        "sfx": "slash"
      },
      {
        "at": 0.65,
        "kind": "blink",
        "damageShare": 0.4,
        "blinkMode": "above",
        "slashKind": "uppercut",
        "radius": 110,
        "shake": 0.4,
        "hitstop": 0.06,
        "vfx": "pillar",
        "sfx": "hit"
      }
    ]
  },
  prism_bulwark: {
    "signature": "solenne_rainbow_bulwark",
    "poseAs": "static_halo",
    "beats": [
      {
        "at": 0.05,
        "kind": "buff",
        "damageShare": 0,
        "shield": 2.6,
        "invuln": 0.4,
        "vfx": "ring",
        "sfx": "magic"
      },
      {
        "at": 0.55,
        "kind": "roar",
        "damageShare": 1.0,
        "radius": 170,
        "status": "daze",
        "statusDuration": 1.4,
        "shake": 0.4,
        "vfx": "petals",
        "sfx": "explosion"
      }
    ]
  },
  ult_prism_full_spectrum: {
    "signature": "solenne_full_spectrum_collapse",
    "poseAs": "solar_nova",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 3.5,
        "invuln": 0.8,
        "haste": 3.0,
        "vfx": "petals",
        "sfx": "roar"
      },
      {
        "at": 0.2,
        "kind": "proj",
        "damageShare": 0.3,
        "projKind": "lens_shard",
        "projCount": 12,
        "radial": true,
        "projSpeed": 640,
        "projRadius": 9,
        "vfx": "starburst",
        "sfx": "zap"
      },
      {
        "at": 0.55,
        "kind": "rain",
        "damageShare": 0.7,
        "allEnemies": true,
        "hazardKind": "sun_column",
        "count": 1,
        "radius": 96,
        "hazardDelay": 0.3,
        "hazardDuration": 0.5,
        "status": "blind",
        "statusDuration": 2.0,
        "shake": 0.9,
        "hitstop": 0.11,
        "vfx": "pillar",
        "sfx": "explosion"
      }
    ]
  },
  tide_riptide_rush: {
    "signature": "gorrin_riptide_rush",
    "poseAs": "crusader_ram",
    "continuousDash": {
      "vx": 460,
      "particle": "smoke",
      "afterimageRate": 10,
      "hitRadius": 84,
      "damageShare": 0.5
    },
    "beats": [
      {
        "at": 0.02,
        "kind": "blink",
        "damageShare": 0,
        "blinkMode": "front",
        "vfx": "splash",
        "sfx": "warp"
      },
      {
        "at": 0.75,
        "kind": "slash",
        "damageShare": 0.5,
        "radius": 120,
        "slashKind": "overhead",
        "knockbackMult": 1.2,
        "shake": 0.4,
        "hitstop": 0.06,
        "vfx": "splash",
        "sfx": "hit"
      }
    ]
  },
  tide_undertow_palm: {
    "signature": "gorrin_undertow_palm",
    "poseAs": "chain_hook",
    "beats": [
      {
        "at": 0.1,
        "kind": "pull",
        "damageShare": 0.3,
        "radius": 440,
        "pullStrength": 820,
        "status": "cripple",
        "statusDuration": 1.6,
        "vfx": "splash",
        "sfx": "warp"
      },
      {
        "at": 0.5,
        "kind": "slash",
        "damageShare": 0.7,
        "radius": 110,
        "slashKind": "thrust",
        "knockbackMult": 1.25,
        "shake": 0.4,
        "vfx": "ring",
        "sfx": "hit"
      }
    ]
  },
  tide_geyser_uppercut: {
    "signature": "gorrin_geyser_uppercut",
    "poseAs": "shock_uppercut",
    "beats": [
      {
        "at": 0.1,
        "kind": "hazard",
        "damageShare": 0.5,
        "atTarget": true,
        "hazardKind": "waterspout",
        "radius": 70,
        "hazardDelay": 0.2,
        "hazardDuration": 0.5,
        "vfx": "splash",
        "sfx": "explosion"
      },
      {
        "at": 0.45,
        "kind": "leap",
        "damageShare": 0,
        "vy": -520,
        "vx": 280
      },
      {
        "at": 0.7,
        "kind": "lift",
        "damageShare": 0.5,
        "radius": 130,
        "vy": -480,
        "status": "knockdown",
        "statusDuration": 1.4,
        "shake": 0.4,
        "vfx": "splash",
        "sfx": "hit"
      }
    ]
  },
  ult_tide_maelstrom: {
    "signature": "gorrin_maelstrom_ascension",
    "poseAs": "kraken_crush",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 3.5,
        "invuln": 0.6,
        "vfx": "splash",
        "sfx": "roar"
      },
      {
        "at": 0.15,
        "kind": "hazard",
        "damageShare": 0.25,
        "atTarget": true,
        "hazardKind": "whirlpool",
        "radius": 170,
        "hazardDelay": 0.1,
        "hazardDuration": 1.4,
        "status": "cripple",
        "statusDuration": 2.0,
        "vfx": "splash"
      },
      {
        "at": 0.4,
        "kind": "blink",
        "damageShare": 0.2,
        "blinkMode": "behind",
        "slashKind": "overhead",
        "radius": 110,
        "vfx": "splash",
        "sfx": "hit"
      },
      {
        "at": 0.6,
        "kind": "blink",
        "damageShare": 0.2,
        "blinkMode": "front",
        "slashKind": "uppercut",
        "radius": 110,
        "vfx": "ring",
        "sfx": "hit"
      },
      {
        "at": 0.85,
        "kind": "slam",
        "damageShare": 0.35,
        "radius": 320,
        "knockbackMult": 1.3,
        "status": "stun",
        "statusDuration": 1.6,
        "shake": 0.9,
        "hitstop": 0.11,
        "vfx": "splash",
        "sfx": "explosion"
      }
    ]
  },
  grav_heavy_step: {
    "signature": "imani_heavy_step",
    "poseAs": "earthshaker",
    "beats": [
      {
        "at": 0.15,
        "kind": "slam",
        "damageShare": 0.7,
        "radius": 170,
        "status": "cripple",
        "statusDuration": 1.6,
        "shake": 0.6,
        "hitstop": 0.07,
        "vfx": "runes",
        "sfx": "explosion"
      },
      {
        "at": 0.45,
        "kind": "hazard",
        "damageShare": 0.3,
        "hazardKind": "gravity_well",
        "radius": 150,
        "hazardDelay": 0.05,
        "hazardDuration": 0.8,
        "vfx": "runes",
        "sfx": "warp"
      }
    ]
  },
  grav_float_lock: {
    "signature": "imani_float_lock",
    "poseAs": "void_vortex",
    "beats": [
      {
        "at": 0.1,
        "kind": "lift",
        "damageShare": 0.3,
        "radius": 120,
        "atTarget": true,
        "vy": -420,
        "status": "wind_shear",
        "statusDuration": 1.4,
        "vfx": "runes",
        "sfx": "magic"
      },
      {
        "at": 0.45,
        "kind": "leap",
        "damageShare": 0,
        "vy": -380,
        "vx": 360
      },
      {
        "at": 0.7,
        "kind": "slash",
        "damageShare": 0.7,
        "radius": 130,
        "slashKind": "spin",
        "knockbackMult": 1.1,
        "shake": 0.4,
        "vfx": "petals",
        "sfx": "slash"
      }
    ]
  },
  grav_orbit_rush: {
    "signature": "imani_orbit_rush",
    "poseAs": "lich_dive",
    "beats": [
      {
        "at": 0.05,
        "kind": "blink",
        "damageShare": 0,
        "blinkMode": "above",
        "vfx": "runes",
        "sfx": "warp"
      },
      {
        "at": 0.3,
        "kind": "slam",
        "damageShare": 0.45,
        "radius": 120,
        "atTarget": true,
        "knockbackMult": 1.0,
        "vfx": "ring",
        "sfx": "hit"
      },
      {
        "at": 0.55,
        "kind": "blink",
        "damageShare": 0,
        "blinkMode": "behind",
        "vfx": "runes"
      },
      {
        "at": 0.75,
        "kind": "slam",
        "damageShare": 0.55,
        "radius": 130,
        "atTarget": true,
        "status": "knockdown",
        "statusDuration": 1.4,
        "shake": 0.5,
        "hitstop": 0.07,
        "vfx": "starburst",
        "sfx": "explosion"
      }
    ]
  },
  ult_grav_event_horizon: {
    "signature": "imani_event_horizon_waltz",
    "poseAs": "orbital_strike",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 3.5,
        "invuln": 0.8,
        "vfx": "runes",
        "sfx": "roar"
      },
      {
        "at": 0.15,
        "kind": "pull",
        "damageShare": 0.2,
        "radius": 900,
        "pullStrength": 900,
        "allEnemies": true,
        "vfx": "runes",
        "sfx": "warp"
      },
      {
        "at": 0.4,
        "kind": "lift",
        "damageShare": 0.3,
        "radius": 260,
        "vy": -720,
        "vfx": "petals",
        "sfx": "magic"
      },
      {
        "at": 0.8,
        "kind": "slam",
        "damageShare": 0.5,
        "radius": 340,
        "knockbackMult": 1.3,
        "status": "cripple",
        "statusDuration": 2.0,
        "shake": 0.9,
        "hitstop": 0.11,
        "vfx": "starburst",
        "sfx": "explosion"
      }
    ]
  },
  fw_roman_candle: {
    "signature": "ryota_roman_candle_jabs",
    "poseAs": "fireball_volley",
    "beats": [
      {
        "at": 0.05,
        "kind": "proj",
        "damageShare": 0.35,
        "projKind": "spark_orb",
        "projCount": 2,
        "projSpread": 0.1,
        "projSpeed": 700,
        "projRadius": 9,
        "vfx": "sparks",
        "sfx": "zap"
      },
      {
        "at": 0.3,
        "kind": "proj",
        "damageShare": 0.35,
        "projKind": "spark_orb",
        "projCount": 2,
        "projSpread": 0.14,
        "projSpeed": 720,
        "projRadius": 9,
        "vfx": "confetti",
        "sfx": "zap"
      },
      {
        "at": 0.55,
        "kind": "proj",
        "damageShare": 0.3,
        "projKind": "fireball",
        "projSpeed": 760,
        "projRadius": 12,
        "status": "burn",
        "statusDuration": 1.8,
        "vfx": "embers",
        "sfx": "explosion"
      }
    ]
  },
  fw_starburst_rush: {
    "signature": "ryota_starburst_rush",
    "poseAs": "thunderclap_dash",
    "continuousDash": {
      "vx": 500,
      "particle": "ember",
      "afterimageRate": 12,
      "hitRadius": 80,
      "damageShare": 0.4
    },
    "beats": [
      {
        "at": 0.02,
        "kind": "blink",
        "damageShare": 0,
        "blinkMode": "front",
        "vfx": "starburst",
        "sfx": "explosion"
      },
      {
        "at": 0.7,
        "kind": "roar",
        "damageShare": 0.6,
        "radius": 140,
        "knockbackMult": 1.2,
        "status": "burn",
        "statusDuration": 1.4,
        "shake": 0.5,
        "hitstop": 0.07,
        "vfx": "confetti",
        "sfx": "explosion"
      }
    ]
  },
  fw_chrysanthemum_shell: {
    "signature": "ryota_chrysanthemum_shell",
    "poseAs": "meteor_call",
    "beats": [
      {
        "at": 0.1,
        "kind": "proj",
        "damageShare": 0.3,
        "projKind": "lava_bomb",
        "projSpeed": 520,
        "projRadius": 14,
        "gravity": 700,
        "vfx": "embers",
        "sfx": "zap"
      },
      {
        "at": 0.5,
        "kind": "rain",
        "damageShare": 0.7,
        "atTarget": true,
        "hazardKind": "hell_sparks",
        "count": 3,
        "spacing": 60,
        "radius": 54,
        "hazardDelay": 0.2,
        "hazardDuration": 0.4,
        "stagger": 0.12,
        "status": "daze",
        "statusDuration": 1.4,
        "vfx": "confetti",
        "sfx": "explosion"
      }
    ]
  },
  ult_fw_grand_finale: {
    "signature": "ryota_grand_finale_barrage",
    "poseAs": "meteor_call",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 3.5,
        "haste": 3.0,
        "vfx": "confetti",
        "sfx": "roar"
      },
      {
        "at": 0.15,
        "kind": "proj",
        "damageShare": 0.3,
        "projKind": "spark_orb",
        "projCount": 10,
        "radial": true,
        "projSpeed": 560,
        "projRadius": 10,
        "vfx": "sparks",
        "sfx": "zap"
      },
      {
        "at": 0.45,
        "kind": "rain",
        "damageShare": 0.35,
        "allEnemies": true,
        "hazardKind": "hell_sparks",
        "count": 2,
        "spacing": 80,
        "radius": 64,
        "hazardDelay": 0.2,
        "hazardDuration": 0.4,
        "vfx": "confetti",
        "sfx": "explosion"
      },
      {
        "at": 0.8,
        "kind": "roar",
        "damageShare": 0.35,
        "radius": 340,
        "status": "burn",
        "statusDuration": 2.2,
        "shake": 0.9,
        "hitstop": 0.11,
        "vfx": "starburst",
        "sfx": "explosion"
      }
    ]
  },
  aura_pike_throw: {
    "signature": "vessa_aura_pike_throw",
    "poseAs": "lance_throw",
    "beats": [
      {
        "at": 0.15,
        "kind": "proj",
        "damageShare": 0.8,
        "projKind": "judgement_blade",
        "projSpeed": 880,
        "projRadius": 14,
        "piercing": true,
        "status": "root",
        "statusDuration": 1.4,
        "vfx": "shards",
        "sfx": "slash"
      },
      {
        "at": 0.55,
        "kind": "hazard",
        "damageShare": 0.2,
        "atTarget": true,
        "hazardKind": "pike_wall",
        "radius": 60,
        "hazardDelay": 0.1,
        "hazardDuration": 0.6,
        "vfx": "sparks"
      }
    ]
  },
  aura_bastion_charge: {
    "signature": "vessa_bastion_charge",
    "poseAs": "shield_charge",
    "continuousDash": {
      "vx": 400,
      "particle": "spark",
      "afterimageRate": 6,
      "hitRadius": 90,
      "damageShare": 0.5
    },
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 1.8,
        "shield": 1.5,
        "vfx": "shards",
        "sfx": "roar"
      },
      {
        "at": 0.75,
        "kind": "slam",
        "damageShare": 0.5,
        "radius": 130,
        "knockbackMult": 1.3,
        "status": "knockdown",
        "statusDuration": 1.2,
        "shake": 0.55,
        "hitstop": 0.07,
        "vfx": "sparks",
        "sfx": "explosion"
      }
    ]
  },
  aura_clash_ring: {
    "signature": "vessa_clash_ring",
    "poseAs": "spear_wall",
    "beats": [
      {
        "at": 0.02,
        "kind": "counter",
        "damageShare": 1.0,
        "window": 1.1,
        "vfx": "ring",
        "sfx": "hit"
      }
    ]
  },
  ult_aura_sovereign_armor: {
    "signature": "vessa_sovereign_armor_awakening",
    "poseAs": "guillotine_chop",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 4.0,
        "shield": 3.0,
        "vfx": "shards",
        "sfx": "roar"
      },
      {
        "at": 0.2,
        "kind": "proj",
        "damageShare": 0.3,
        "projKind": "judgement_blade",
        "projCount": 3,
        "projSpread": 0.25,
        "projSpeed": 820,
        "projRadius": 14,
        "piercing": true,
        "vfx": "sparks",
        "sfx": "slash"
      },
      {
        "at": 0.55,
        "kind": "leap",
        "damageShare": 0,
        "vy": -520,
        "vx": 320
      },
      {
        "at": 0.85,
        "kind": "slam",
        "damageShare": 0.7,
        "radius": 300,
        "knockbackMult": 1.35,
        "status": "armor_break",
        "statusDuration": 2.4,
        "shake": 0.95,
        "hitstop": 0.12,
        "vfx": "pillar",
        "sfx": "explosion"
      }
    ]
  },
  brawl_shoulder_tackle: {
    "signature": "tomo_shoulder_tackle",
    "poseAs": "crusader_ram",
    "continuousDash": {
      "vx": 430,
      "particle": "smoke",
      "afterimageRate": 6,
      "hitRadius": 80,
      "damageShare": 0.6
    },
    "beats": [
      {
        "at": 0.75,
        "kind": "slash",
        "damageShare": 0.4,
        "radius": 100,
        "slashKind": "backhand",
        "knockbackMult": 1.15,
        "shake": 0.35,
        "vfx": "smoke",
        "sfx": "hit"
      }
    ]
  },
  brawl_trash_lid: {
    "signature": "tomo_trash_lid_toss",
    "poseAs": "lance_throw",
    "beats": [
      {
        "at": 0.15,
        "kind": "proj",
        "damageShare": 1.0,
        "projKind": "steel_fan",
        "projSpeed": 640,
        "projRadius": 14,
        "returning": true,
        "status": "cripple",
        "statusDuration": 1.4,
        "vfx": "sparks",
        "sfx": "slash"
      }
    ]
  },
  brawl_haymaker_hook: {
    "signature": "tomo_haymaker_hook",
    "poseAs": "launcher_slam",
    "beats": [
      {
        "at": 0.05,
        "kind": "buff",
        "damageShare": 0,
        "shield": 0.8,
        "vfx": "smoke",
        "sfx": "roar"
      },
      {
        "at": 0.55,
        "kind": "slash",
        "damageShare": 1.0,
        "radius": 120,
        "slashKind": "overhead",
        "knockbackMult": 1.35,
        "status": "knockdown",
        "statusDuration": 1.4,
        "shake": 0.6,
        "hitstop": 0.08,
        "vfx": "starburst",
        "sfx": "hit"
      }
    ]
  },
  ult_brawl_market_rumble: {
    "signature": "tomo_night_market_rumble",
    "poseAs": "colossus_throw",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "unstoppable": 2.5,
        "vfx": "smoke",
        "sfx": "roar"
      },
      {
        "at": 0.2,
        "kind": "proj",
        "damageShare": 0.4,
        "projKind": "rubble",
        "projCount": 5,
        "projSpread": 0.4,
        "projSpeed": 560,
        "projRadius": 12,
        "gravity": 500,
        "vfx": "confetti",
        "sfx": "hit"
      },
      {
        "at": 0.6,
        "kind": "dash",
        "damageShare": 0,
        "vx": 520
      },
      {
        "at": 0.8,
        "kind": "slash",
        "damageShare": 0.6,
        "radius": 140,
        "slashKind": "overhead",
        "knockbackMult": 1.4,
        "status": "daze",
        "statusDuration": 1.8,
        "shake": 0.8,
        "hitstop": 0.1,
        "vfx": "starburst",
        "sfx": "explosion"
      }
    ]
  },
  kunai_smoke_bomb: {
    "signature": "shiori_smoke_bomb",
    "poseAs": "backflip_scatter",
    "beats": [
      {
        "at": 0.05,
        "kind": "hazard",
        "damageShare": 0.2,
        "hazardKind": "spore_cloud",
        "radius": 90,
        "hazardDelay": 0.0,
        "hazardDuration": 0.8,
        "status": "blind",
        "statusDuration": 1.4,
        "vfx": "smoke",
        "sfx": "warp"
      },
      {
        "at": 0.15,
        "kind": "blink",
        "damageShare": 0,
        "blinkMode": "away",
        "vfx": "smoke"
      },
      {
        "at": 0.45,
        "kind": "proj",
        "damageShare": 0.8,
        "projKind": "bolt",
        "projSpeed": 900,
        "projRadius": 8,
        "vfx": "sparks",
        "sfx": "slash"
      }
    ]
  },
  kunai_wire_trap: {
    "signature": "shiori_wire_trap",
    "poseAs": "arc_mine",
    "beats": [
      {
        "at": 0.15,
        "kind": "hazard",
        "damageShare": 1.0,
        "atTarget": true,
        "hazardKind": "laser_trip",
        "radius": 70,
        "hazardDelay": 0.3,
        "hazardDuration": 2.4,
        "status": "knockdown",
        "statusDuration": 1.2,
        "vfx": "chains",
        "sfx": "slash"
      }
    ]
  },
  kunai_shadow_stitch: {
    "signature": "shiori_shadow_stitch",
    "poseAs": "shadow_step",
    "beats": [
      {
        "at": 0.1,
        "kind": "proj",
        "damageShare": 0.4,
        "projKind": "bolt",
        "projSpeed": 1000,
        "projRadius": 8,
        "status": "root",
        "statusDuration": 1.2,
        "vfx": "smoke",
        "sfx": "slash"
      },
      {
        "at": 0.45,
        "kind": "blink",
        "damageShare": 0.6,
        "blinkMode": "behind",
        "slashKind": "backhand",
        "radius": 100,
        "shake": 0.3,
        "vfx": "smoke",
        "sfx": "hit"
      }
    ]
  },
  ult_kunai_hundred_letters: {
    "signature": "shiori_hundred_letters",
    "poseAs": "hydra_barrage",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "stealth": 1.0,
        "invuln": 0.8,
        "vfx": "smoke",
        "sfx": "warp"
      },
      {
        "at": 0.2,
        "kind": "proj",
        "damageShare": 0.5,
        "projKind": "shuriken",
        "projCount": 12,
        "radial": true,
        "projSpeed": 700,
        "projRadius": 8,
        "vfx": "sparks",
        "sfx": "slash"
      },
      {
        "at": 0.55,
        "kind": "blink",
        "damageShare": 0,
        "blinkMode": "above",
        "vfx": "smoke"
      },
      {
        "at": 0.75,
        "kind": "proj",
        "damageShare": 0.5,
        "projKind": "bolt",
        "projCount": 6,
        "projSpread": 0.6,
        "projSpeed": 900,
        "projRadius": 8,
        "status": "bleed",
        "statusDuration": 2.2,
        "shake": 0.6,
        "vfx": "sparks",
        "sfx": "explosion"
      }
    ]
  },
  student_rising_cut: {
    "signature": "ilya_rising_dawn_cut",
    "poseAs": "shock_uppercut",
    "beats": [
      {
        "at": 0.2,
        "kind": "slash",
        "damageShare": 0.6,
        "radius": 110,
        "slashKind": "uppercut",
        "sfx": "slash",
        "vfx": "petals"
      },
      {
        "at": 0.45,
        "kind": "lift",
        "damageShare": 0.4,
        "radius": 110,
        "vy": -460,
        "vfx": "ring",
        "sfx": "hit"
      }
    ]
  },
  student_dash_cut: {
    "signature": "ilya_corridor_dash",
    "poseAs": "dash_slash",
    "continuousDash": {
      "vx": 520,
      "particle": "spark",
      "afterimageRate": 10,
      "hitRadius": 70,
      "damageShare": 0.7
    },
    "beats": [
      {
        "at": 0.8,
        "kind": "slash",
        "damageShare": 0.3,
        "radius": 90,
        "slashKind": "slash",
        "vfx": "sparks",
        "sfx": "slash"
      }
    ]
  },
  student_drilled_counter: {
    "signature": "ilya_drilled_counter",
    "poseAs": "crescent_wave",
    "beats": [
      {
        "at": 0.02,
        "kind": "counter",
        "damageShare": 1.0,
        "window": 0.9,
        "vfx": "petals",
        "sfx": "slash"
      }
    ]
  },
  ult_student_hundred_forms: {
    "signature": "ilya_every_form_at_once",
    "poseAs": "scythe_reap",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "haste": 2.5,
        "invuln": 0.6,
        "vfx": "petals",
        "sfx": "magic"
      },
      {
        "at": 0.2,
        "kind": "slash",
        "damageShare": 0.25,
        "radius": 130,
        "slashKind": "slash",
        "vfx": "sparks",
        "sfx": "slash"
      },
      {
        "at": 0.35,
        "kind": "slash",
        "damageShare": 0.2,
        "radius": 130,
        "slashKind": "backhand",
        "vfx": "sparks",
        "sfx": "slash"
      },
      {
        "at": 0.5,
        "kind": "slash",
        "damageShare": 0.2,
        "radius": 140,
        "slashKind": "thrust",
        "vfx": "sparks",
        "sfx": "slash"
      },
      {
        "at": 0.8,
        "kind": "slam",
        "damageShare": 0.35,
        "radius": 240,
        "knockbackMult": 1.3,
        "status": "bleed",
        "statusDuration": 2.0,
        "shake": 0.7,
        "hitstop": 0.1,
        "vfx": "pillar",
        "sfx": "explosion"
      }
    ]
  },
  gadget_drone_biscuit: {
    "signature": "pip_go_biscuit",
    "poseAs": "totem_shock",
    "beats": [
      {
        "at": 0.1,
        "kind": "summon",
        "damageShare": 0.7,
        "projKind": "piper_drone",
        "projCount": 1,
        "projSpeed": 380,
        "projRadius": 12,
        "homing": true,
        "vfx": "sparks",
        "sfx": "zap"
      },
      {
        "at": 0.5,
        "kind": "proj",
        "damageShare": 0.3,
        "projKind": "spark_orb",
        "projCount": 3,
        "projSpread": 0.2,
        "projSpeed": 600,
        "projRadius": 7,
        "status": "shock",
        "statusDuration": 1.4,
        "vfx": "lightning"
      }
    ]
  },
  gadget_spring_trap: {
    "signature": "pip_spring_trap",
    "poseAs": "arc_mine",
    "beats": [
      {
        "at": 0.12,
        "kind": "hazard",
        "damageShare": 0.5,
        "atTarget": true,
        "hazardKind": "spring_box",
        "radius": 60,
        "hazardDelay": 0.35,
        "hazardDuration": 1.8,
        "vfx": "sparks",
        "sfx": "hit"
      },
      {
        "at": 0.6,
        "kind": "lift",
        "damageShare": 0.5,
        "radius": 90,
        "atTarget": true,
        "vy": -600,
        "vfx": "ring",
        "sfx": "warp"
      }
    ]
  },
  gadget_bubble_shield: {
    "signature": "pip_bubble_shield",
    "poseAs": "bastion_heal",
    "beats": [
      {
        "at": 0.05,
        "kind": "buff",
        "damageShare": 0,
        "shield": 2.2,
        "vfx": "splash",
        "sfx": "heal"
      },
      {
        "at": 0.4,
        "kind": "roar",
        "damageShare": 1.0,
        "radius": 140,
        "knockbackMult": 1.4,
        "status": "cripple",
        "statusDuration": 1.4,
        "vfx": "splash",
        "sfx": "warp"
      }
    ]
  },
  ult_gadget_science_fair: {
    "signature": "pip_science_fair_meltdown",
    "poseAs": "orbital_strike",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "shield": 2.5,
        "vfx": "sparks",
        "sfx": "roar"
      },
      {
        "at": 0.15,
        "kind": "summon",
        "damageShare": 0.3,
        "projKind": "piper_drone",
        "projCount": 3,
        "projSpeed": 420,
        "projRadius": 12,
        "homing": true,
        "vfx": "sparks",
        "sfx": "zap"
      },
      {
        "at": 0.45,
        "kind": "proj",
        "damageShare": 0.3,
        "projKind": "gear_saw",
        "projCount": 8,
        "radial": true,
        "projSpeed": 520,
        "projRadius": 11,
        "vfx": "sparks"
      },
      {
        "at": 0.75,
        "kind": "roar",
        "damageShare": 0.4,
        "radius": 300,
        "status": "shock",
        "statusDuration": 1.8,
        "shake": 0.8,
        "hitstop": 0.1,
        "vfx": "lightning",
        "sfx": "explosion"
      }
    ]
  },
  spirit_fox_guide: {
    "signature": "yuna_fox_guide",
    "poseAs": "soul_wisps",
    "beats": [
      {
        "at": 0.1,
        "kind": "summon",
        "damageShare": 0.4,
        "projKind": "spirit_bull",
        "projCount": 1,
        "projSpeed": 520,
        "projRadius": 14,
        "homing": true,
        "status": "mark",
        "statusDuration": 3.0,
        "vfx": "embers",
        "sfx": "magic"
      },
      {
        "at": 0.5,
        "kind": "proj",
        "damageShare": 0.6,
        "projKind": "arrow",
        "projSpeed": 1000,
        "projRadius": 8,
        "piercing": true,
        "vfx": "petals",
        "sfx": "slash"
      }
    ]
  },
  spirit_arrow_rain: {
    "signature": "yuna_arrow_rain",
    "poseAs": "storm_call",
    "beats": [
      {
        "at": 0.1,
        "kind": "proj",
        "damageShare": 0,
        "projKind": "feather_dart",
        "projCount": 3,
        "projSpread": 0.2,
        "projSpeed": 700,
        "projRadius": 6,
        "vy": -700,
        "vfx": "embers"
      },
      {
        "at": 0.45,
        "kind": "rain",
        "damageShare": 1.0,
        "atTarget": true,
        "hazardKind": "caltrops",
        "count": 4,
        "spacing": 50,
        "radius": 40,
        "hazardDelay": 0.3,
        "hazardDuration": 0.4,
        "stagger": 0.08,
        "status": "cripple",
        "statusDuration": 1.6,
        "vfx": "petals",
        "sfx": "slash"
      }
    ]
  },
  spirit_step_shot: {
    "signature": "yuna_step_back_shot",
    "poseAs": "backflip_scatter",
    "beats": [
      {
        "at": 0.05,
        "kind": "leap",
        "damageShare": 0,
        "vy": -360,
        "vx": -380
      },
      {
        "at": 0.55,
        "kind": "proj",
        "damageShare": 1.0,
        "projKind": "light_spear",
        "projSpeed": 1050,
        "projRadius": 10,
        "status": "knockdown",
        "statusDuration": 1.0,
        "shake": 0.3,
        "vfx": "embers",
        "sfx": "zap"
      }
    ]
  },
  ult_spirit_thousand_foxes: {
    "signature": "yuna_shrine_of_thousand_foxes",
    "poseAs": "rally_cry",
    "cinematic": true,
    "beats": [
      {
        "at": 0,
        "kind": "buff",
        "damageShare": 0,
        "invuln": 0.6,
        "vfx": "embers",
        "sfx": "magic"
      },
      {
        "at": 0.15,
        "kind": "summon",
        "damageShare": 0.45,
        "projKind": "spirit_bull",
        "projCount": 5,
        "projSpeed": 520,
        "projRadius": 14,
        "homing": true,
        "status": "mark",
        "statusDuration": 3.0,
        "vfx": "embers",
        "sfx": "roar"
      },
      {
        "at": 0.6,
        "kind": "proj",
        "damageShare": 0.55,
        "projKind": "light_spear",
        "projSpeed": 1100,
        "projRadius": 18,
        "piercing": true,
        "shake": 0.7,
        "hitstop": 0.09,
        "vfx": "pillar",
        "sfx": "explosion"
      }
    ]
  },
};
