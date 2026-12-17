import { ab, bf, bl, bm, ch, cl, cn, co, da, de, gr, gu, hz, lf, lp, move, MoveDef, native, ob, pj, pl, rf, rn, ro, ru, sl, sm, step, su, te, wv } from './rosterKit';
import type { ArchetypeId, ComboStepDef, SpecialAttackDef } from './types';

/**
 * Roster v2 additions for the fighters who stayed: three more specials each (six in total) and two more
 * combo strings (three chains, 10+ distinct basic attacks). Reused choreographies from retired fighters
 * are re-themed here with new names and owners; everything else is new.
 */

export const EXTRA_MOVES: MoveDef[] = [];
const reg = (m: MoveDef): SpecialAttackDef => {
  EXTRA_MOVES.push(m);
  return m.special;
};
const re = native;

type KeptId =
  | 'azathoth' | 'nyarlathotep' | 'cthulhu' | 'valak' | 'grinmaw' | 'hook_abbot' | 'somnus' | 'mirelle' | 'marsh_butcher' | 'assimilant'
  | 'aurel_vane' | 'veyran_korr' | 'calen_vey' | 'zuri_en' | 'serakai' | 'myx_4' | 'gumori' | 'tala_voss' | 'axi_9' | 'brakka_orr' | 'rillo_venn' | 'oryx_ten'
  | 'solenne_arc' | 'gorrin_vale' | 'imani_okafor' | 'ryota_hanabira' | 'vessa_thorne' | 'tomo_brask' | 'shiori_kagenui' | 'ilya_marsh' | 'pip_sprocket' | 'yuna_hollowell';

export const EXTRA_SPECIALS: Record<KeptId, SpecialAttackDef[]> = {
  // ======================== Eldritch & Horror
  azathoth: [
    re('void_portal', 'Rift of the Nucleus', 'A tear opens toward the centre of all things, dragging foes in and spitting them out', { cd: 9, dmg: 40, range: [80, 420], color: '#e879f9', status: 'silence', sdur: 1.4 }),
    re('throne_gravity', 'Gravity of the Blind God', 'The space around the target folds under the weight of something vast', { cd: 9.5, dmg: 42, range: [80, 460], color: '#a21caf', status: 'cripple', sdur: 1.6 }),
    re('soul_orb_volley', 'Spawn of Stars', 'Sheds a ring of gibbering star-spawn that home in on the living', { cd: 7, dmg: 34, range: [90, 560], color: '#f0abfc', status: 'daze', sdur: 1.4 }),
  ],
  nyarlathotep: [
    re('mist_step', 'Thousand-Form Drift', 'Dissolves into black sand and reforms behind the target', { cd: 6.4, dmg: 30, range: [90, 400], color: '#7c3aed', status: 'fear', sdur: 1.2 }),
    re('void_clone_tag', 'Faceless Double', 'Sends a faceless copy of itself sprinting at the target; on contact it binds', { cd: 7.2, dmg: 32, range: [80, 460], color: '#a855f7', status: 'shadow_bind', sdur: 1.4 }),
    re('dominion_beam', "Pharaoh's Decree", 'A ray of black-pharaoh will that silences and burns', { cd: 8.2, dmg: 42, range: [120, 680], color: '#fbbf24', status: 'silence', sdur: 1.6 }),
  ],
  cthulhu: [
    re('summon_wraiths', 'Deep Ones Rise', 'Three drowned servants climb out of the floor and hunt its enemies', { cd: 11, dmg: 26, range: [0, 600], color: '#22c55e', status: 'fear', sdur: 1.4 }),
    re('ult_monsoon', 'Storm Over the Sunken City', 'A drowned sky opens: gales and stinging brine tear across the arena', { cd: 12, dmg: 46, range: [0, 900], color: '#4ade80', status: 'wind_shear', sdur: 1.4, timing: [0.5, 1.4, 0.5] }),
    reg(move('x_cthulhu_abyssal_grasp', 'Abyssal Grasp', 'Face-tentacles lash out, seize the nearest foe and squeeze it against the sea floor', { cd: 8, dmg: 44, range: [0, 160], color: '#16a34a', status: 'nightmare', sdur: 1.4 }, 'kraken_crush', [te(0.05, 0.3, { radius: 200, window: 0.9, pullStrength: 360, vfx: 'ink' }), gr(0.45, 0.5), sm(0.75, 0.2, 110, { vfx: 'splash' })])),
  ],
  valak: [
    re('seed_barrage', 'Viper Eggs', 'Lobs five serpent eggs that hatch on impact in a spray of venom', { cd: 7.4, dmg: 44, range: [90, 480], color: '#f59e0b', status: 'poison', sdur: 1.6 }),
    reg(move('x_valak_gilded_wing', 'Gilded Wingbeat', 'His small angel wings flare gold and throw a storm of coins and feathers', { cd: 6.8, dmg: 42, range: [0, 300], color: '#facc15', status: 'curse', sdur: 1.2 }, 'wing_gust', [gu(0.1, 0.5, { radius: 260, vfx: 'confetti' }), pj(0.4, 0.5, 'crown_shard', 5, { projSpread: 0.5, projSpeed: 520 })])),
    reg(move('x_valak_dragon_mount_charge', 'Dragon Mount Charge', 'Spurs the two-headed dragon forward in a fire-trailing charge', { cd: 7.6, dmg: 50, range: [60, 360], color: '#f97316', status: 'burn', sdur: 1.4 }, 'bull_stampede', [da(0.04, 640), cn(0.35, 0.4, 'twin_breath', 0.5)], { dash: { vx: 640, particle: 'ember', afterimageRate: 0.05, hitRadius: 60, damageShare: 0.5, carry: true } })),
  ],
  grinmaw: [
    re('trap_line', 'Tack Spill', 'Throws a bag of carnival tacks across the floor', { cd: 7.2, dmg: 34, range: [40, 300], color: '#c084fc', status: 'bleed', sdur: 1.6 }),
    re('deploy_turret', 'Clown Cannon', 'Wheels out a little cannon that fires pies at anything near', { cd: 11, dmg: 10, range: [0, 520], color: '#facc15' }),
    reg(move('x_grinmaw_balloon_animals', 'Balloon Animals', 'Twists three balloon animals that waddle at the target and pop like firecrackers', { cd: 8.2, dmg: 46, range: [0, 520], color: '#f472b6', status: 'daze', sdur: 1 }, 'soul_wisps', [su(0.15, 0.7, 'confetti_blade', 3, { homing: true, vfx: 'confetti' }), ro(0.75, 0.3, 'daze', 150, { vfx: 'confetti', sfx: 'explosion' })])),
  ],
  hook_abbot: [
    re('dread_pull', 'Condemned Hook', 'A barbed chain that drags the condemned to the bell', { cd: 7, dmg: 38, range: [120, 460], color: '#ea580c', status: 'cripple', sdur: 1.4 }),
    re('bola_snare', 'Weighted Rosary', 'Whirls and throws a rosary of iron beads that wraps legs', { cd: 7.4, dmg: 36, range: [100, 480], color: '#a8a29e', status: 'root', sdur: 1.4 }),
    reg(move('x_abbot_iron_procession', 'Iron Procession', 'Walks forward ringing the bell; each toll pulls hooks up out of the floor in front of him', { cd: 8.6, dmg: 54, range: [0, 400], color: '#f97316', status: 'bleed', sdur: 1.4 }, 'nm_tendril_impale', [ro(0.05, 0.15, 'daze', 160, { vfx: 'chains', sfx: 'roar' }), rn(0.3, 0.45, 'hook_pit', 3, { atTarget: false, offsetX: 80, spacing: 90, stagger: 0.12 }), ro(0.75, 0.4, 'cripple', 200, { vfx: 'chains' })])),
  ],
  somnus: [
    re('time_stop_field', 'Lucid Stillness', 'A dome where the dream stops moving and everyone inside hangs in the air', { cd: 9.4, dmg: 30, range: [80, 420], color: '#c4b5fd', status: 'tele_hold', sdur: 1.2 }),
    re('temporal_echo', 'Recurring Dream', 'A drowsy orb strikes now, and again a moment later as if it never happened', { cd: 7.4, dmg: 40, range: [100, 520], color: '#f0abfc', status: 'sleep', sdur: 1 }),
    reg(move('x_somnus_night_terror', 'Night Terror', 'Steps through the target\'s shadow and screams in its ear', { cd: 7.8, dmg: 42, range: [60, 380], color: '#e11d48', status: 'nightmare', sdur: 1.6 }, 'shadow_step', [bl(0.1, 0.3, 'behind', { slashKind: 'claw', vfx: 'moths' }), ro(0.4, 0.4, 'fear', 160, { vfx: 'madness', sfx: 'roar' }), pj(0.7, 0.3, 'moth', 4, { radial: true, projSpeed: 380 })])),
  ],
  mirelle: [
    re('ice_mirror', 'Still-Water Mirror', 'Leaves a reflection on the water that bursts when struck while she slips away', { cd: 8.2, dmg: 38, range: [0, 200], color: '#99f6e4', status: 'frostbite', sdur: 1.4 }),
    re('frost_riposte', 'Well-Cold Riposte', 'Waits still as well-water; a parried blow is answered with a freezing thrust', { cd: 8, dmg: 46, range: [0, 120], color: '#5eead4', status: 'freeze', sdur: 1 }),
    reg(move('x_mirelle_bucket_drop', 'Bucket Drop', 'A rotten well-bucket on a chain swings down from nowhere and drags its catch up', { cd: 7.4, dmg: 44, range: [80, 420], color: '#2dd4bf', status: 'cripple', sdur: 1.2 }, 'chain_hook', [pj(0.1, 0.3, 'harpoon', 1, { fromSky: true }), lf(0.45, 0.4, 140, { vy: -460, vfx: 'splash' }), hz(0.7, 0.3, 'well_portal', { radius: 70, hazardDelay: 0.05, hazardDuration: 1 })])),
  ],
  marsh_butcher: [
    re('blood_frenzy', 'Swamp Frenzy', 'A roaring charge through the reeds that hacks everything in the line', { cd: 7.6, dmg: 40, range: [60, 300], color: '#84cc16', status: 'bleed', sdur: 1.4 }),
    re('axe_boomerang', 'Cleaver Boomerang', 'Throws a meat cleaver that cuts out and back', { cd: 6.8, dmg: 36, range: [100, 460], color: '#fbbf24', status: 'bleed', sdur: 1.4 }),
    reg(move('x_butcher_hog_tie', 'Hog-Tie', 'Snags a foe with a rope hook, drags it into the mud and stomps', { cd: 8.4, dmg: 46, range: [80, 360], color: '#65a30d', status: 'root', sdur: 1.2 }, 'nm_flesh_hook', [te(0.05, 0.3, { radius: 340, window: 0.8, pullStrength: 480 }), hz(0.45, 0.3, 'reed_snare', { radius: 70, hazardDelay: 0.05, hazardDuration: 1 }), sm(0.7, 0.4, 100, { atTarget: true, shake: 0.4, vfx: 'splash' })])),
  ],
  assimilant: [
    reg(move('x_assim_spore_vent', 'Spore Vent', 'Its nodes vent a cyan spore cloud that infects anyone inside', { cd: 7.6, dmg: 38, range: [0, 260], color: '#22d3ee', status: 'poison', sdur: 1.6 }, 'nm_blood_rain', [ro(0.05, 0, 'daze', 120, { vfx: 'ink' }), hz(0.2, 1.0, 'spore_cloud', { atTarget: false, offsetX: 40, radius: 120, hazardDelay: 0.1, hazardDuration: 1.6 })])),
    reg(move('x_assim_absorb_lunge', 'Absorbing Lunge', 'Lunges and wraps around a foe, drinking it in before it is torn loose', { cd: 7.2, dmg: 44, range: [0, 220], color: '#67e8f9', status: 'weakness', sdur: 1.4 }, 'pounce_maul', [da(0.03, 560), gr(0.3, 0.5, { lifesteal: 0.4 }), ro(0.7, 0.5, 'weakness', 130, { lifesteal: 0.3, vfx: 'ink' })])),
    reg(move('x_assim_tendril_web', 'Tendril Web', 'Shoots tendrils to every foe in reach and pulls them together', { cd: 8.6, dmg: 46, range: [0, 360], color: '#0891b2', status: 'root', sdur: 1 }, 'nm_flesh_hook', [ch(0.1, 0.4, 4, 'whisper', { vfx: 'ink' }), pl(0.45, 0.3, 360, { pullStrength: 600 }), sl(0.7, 0.3, 'spin', 120)])),
  ],
  // ======================== Anime-style originals
  aurel_vane: [
    re('fan_gale', 'Kite-Line Gale', 'Snaps the kite-spar like a whip and throws a crescent of compressed wind', { cd: 6, dmg: 34, range: [100, 520], color: '#fdba74', status: 'wind_shear', sdur: 1.4 }),
    re('updraft_waltz', 'Rooftop Updraft', 'Spins up a column of rooftop wind that lifts every nearby foe', { cd: 7.4, dmg: 38, range: [0, 180], color: '#fde047', status: 'wind_shear', sdur: 1.4 }),
    re('tornado_kick', 'Pinwheel Kick', 'A rising cyclone of spinning kicks off the end of the spar', { cd: 6.2, dmg: 40, range: [0, 110], color: '#fb923c' }),
  ],
  veyran_korr: [
    re('wrench_overdrive', 'Steam Overdrive', 'Vents every valve on the gauntlets: haste and armour for a few seconds', { cd: 12, dmg: 0, range: [0, 200], color: '#f97316' }),
    re('shield_charge', 'Bulkhead Charge', 'Raises both gauntlets like a ship bulkhead and charges', { cd: 7, dmg: 40, range: [80, 300], color: '#fdba74', status: 'stun', sdur: 1 }),
    re('gear_grinder', 'Rivet Wheel', 'Kicks a red-hot rivet wheel rolling along the dock floor', { cd: 7.2, dmg: 38, range: [80, 520], color: '#ea580c', status: 'bleed', sdur: 1.4 }),
  ],
  calen_vey: [
    re('iai_counter', 'Brush Riposte', 'Holds the brush-blade still; any strike in the window is answered with one clean stroke', { cd: 7.8, dmg: 50, range: [0, 120], color: '#ef4444', status: 'bleed', sdur: 1.4 }),
    re('launcher_slam', 'Rising Stroke', 'A rising brushstroke into a falling one, like signing a name', { cd: 6.8, dmg: 46, range: [0, 115], color: '#fca5a5' }),
    reg(move('x_calen_calligraphy_wall', 'Calligraphy Wall', 'Writes one huge character in the air; it hardens into a wall of ink that shreds whoever crosses it', { cd: 8.4, dmg: 42, range: [40, 320], color: '#1f2937', status: 'armor_break', sdur: 1.2 }, 'spear_wall', [sl(0.1, 0.2, 'slash', 100, { vfx: 'ink' }), hz(0.3, 0.8, 'pike_wall', { radius: 30, hazardDelay: 0.05, hazardDuration: 2.2 })])),
  ],
  zuri_en: [
    reg(move('x_zuri_carillon_cascade', 'Carillon Cascade', 'Throws three bells high; they fall around the target and ring it in place', { cd: 8, dmg: 46, range: [100, 520], color: '#fcd34d', status: 'daze', sdur: 1.2 }, 'storm_call', [pj(0.15, 0.6, 'piper_drone', 3, { fromSky: true, spacing: 60 }), wv(0.6, 0.4, 'bell', { atTarget: true, speed: 380 })])),
    reg(move('x_zuri_chime_counter', 'Chime Counter', 'Holds a bell out like a shield; a blow that lands rings it into a stunning peal', { cd: 8.4, dmg: 44, range: [0, 140], color: '#fde68a', status: 'stun', sdur: 0.8 }, 'stone_gaze', [co(0.05, 0.85, { vfx: 'ring' })])),
    reg(move('x_zuri_harmonic_link', 'Harmonic Link', 'Chains a bell to the target; every swing of hers rings through the chain', { cd: 7.6, dmg: 40, range: [0, 320], color: '#facc15', status: 'sonic_ring', sdur: 1.4 }, 'chain_hook', [te(0.05, 0.6, { window: 1.6, pullStrength: 200, vfx: 'chains' }), ro(0.6, 0.4, 'sonic_ring', 160, { vfx: 'ring' })])),
  ],
  serakai: [
    re('coil_beam', 'Lens Beam', 'Focuses sunlight through an orrery lens into a crackling beam', { cd: 7, dmg: 40, range: [100, 520], color: '#facc15', status: 'burn', sdur: 1.2 }),
    reg(move('x_serakai_moon_orbit', 'Moon Orbit', 'Sets three brass moons orbiting her that clip anyone who closes in', { cd: 8.2, dmg: 38, range: [0, 220], color: '#fde047', status: 'bleed', sdur: 1 }, 'static_halo', [ob(0.05, 1.0, 'orbit_gear', 3, { radius: 72, window: 3.4, vfx: 'runes' })])),
    reg(move('x_serakai_comet_lob', 'Comet Lob', 'Lobs a tiny burning comet in a high arc; it bursts into a ring of sparks', { cd: 6.8, dmg: 44, range: [140, 620], color: '#f97316', status: 'burn', sdur: 1.4 }, 'meteor_call', [pj(0.2, 0.7, 'lava_bomb', 1, { projSpeed: 520, gravity: 600 }), rn(0.6, 0.3, 'hell_sparks', 1, { radius: 80 })])),
  ],
  myx_4: [
    re('petal_cyclone', 'Bramble Twister', 'Plants a roaming twister of razor thorns over the target', { cd: 7.4, dmg: 38, range: [90, 460], color: '#a3e635', status: 'bleed', sdur: 1.4 }),
    reg(move('x_thistle_burr_spray', 'Burr Spray', 'Shakes out a spray of sticky burrs that cling and itch', { cd: 6.4, dmg: 36, range: [60, 360], color: '#d9f99d', status: 'cripple', sdur: 1.2 }, 'backflip_scatter', [pj(0.15, 1.0, 'seed_pod', 5, { projSpread: 0.6, projSpeed: 480, gravity: 400 })])),
    reg(move('x_thistle_root_ambush', 'Root Ambush', 'Sinks into the ground and erupts beneath the target in a burst of roots', { cd: 7.8, dmg: 46, range: [80, 420], color: '#65a30d', status: 'root', sdur: 1.2 }, 'vine_snare', [bf(0.02, { stealth: 0.5, vfx: 'petals' }), bl(0.35, 0.4, 'front', { slashKind: 'uppercut' }), hz(0.5, 0.6, 'root_eruption', { radius: 80, hazardDelay: 0.05 })])),
  ],
  gumori: [
    re('crusader_ram', 'Anchor Ram', 'Hoists the buoy-mallets like a ship\'s prow and rams', { cd: 6.8, dmg: 40, range: [60, 300], color: '#38bdf8', status: 'stun', sdur: 1 }),
    reg(move('x_pell_foghorn', 'Foghorn', 'Blows a foghorn so loud it shoves everyone across the dock', { cd: 7.8, dmg: 30, range: [0, 280], color: '#7dd3fc', status: 'daze', sdur: 1.2 }, 'fear_howl', [gu(0.15, 0.5, { radius: 280, vfx: 'ring' }), ro(0.4, 0.5, 'daze', 220, { sfx: 'roar', vfx: 'ring' })])),
    reg(move('x_pell_net_cast', 'Net Cast', 'Throws a fishing net over the target and hauls it in', { cd: 7.6, dmg: 38, range: [100, 440], color: '#bae6fd', status: 'root', sdur: 1.2 }, 'chain_hook', [pj(0.1, 0.4, 'web_net', 1, { projSpeed: 520 }), pl(0.5, 0.6, 440, { pullStrength: 640, vfx: 'splash' })])),
  ],
  tala_voss: [
    re('holy_smite', 'Beacon Smite', 'Swings the lantern-glaive overhead and a beam of lighthouse light comes down on the target', { cd: 7.2, dmg: 40, range: [80, 480], color: '#fde68a', status: 'blind', sdur: 1.2 }),
    reg(move('x_sable_foghorn_sweep', 'Fog Lantern Sweep', 'Swings a long arc of lantern light that blinds anyone caught in it', { cd: 7, dmg: 36, range: [0, 320], color: '#fbbf24', status: 'blind', sdur: 1.4 }, 'eyebeam', [cn(0.1, 0.7, 'sweep_beam', 0.7), sl(0.85, 0.3, 'sweep', 120)])),
    reg(move('x_sable_tide_bell', 'Storm Bell', 'Rings the lighthouse bell; a ring of brine waves rolls out both ways', { cd: 7.6, dmg: 40, range: [0, 420], color: '#38bdf8', status: 'knockdown', sdur: 1 }, 'solar_nova', [wv(0.15, 0.7, 'frost', { offsetX: 0, speed: 460, vfx: 'splash' }), ro(0.6, 0.3, 'daze', 140, { vfx: 'ring' })])),
  ],
  axi_9: [
    re('glacier_lunge', 'Breakaway Glide', 'Kicks off and glides on her skates through the pack, slicing as she passes', { cd: 6.2, dmg: 38, range: [70, 320], color: '#4ade80', status: 'cripple', sdur: 1.2 }),
    reg(move('x_juno_whip_assist', 'Whip Assist', 'Grabs the target by the arm and whips it around her into the wall', { cd: 7.4, dmg: 42, range: [0, 140], color: '#86efac', status: 'daze', sdur: 1 }, 'colossus_throw', [gr(0.15, 0.7), gu(0.6, 0.3, { radius: 200 })])),
    reg(move('x_juno_track_loop', 'Track Loop', 'Laps the target twice at full speed, clipping it each pass', { cd: 6.8, dmg: 40, range: [60, 360], color: '#bbf7d0', status: 'knockdown', sdur: 0.8 }, 'tornado_kick', [da(0.04, 700), bl(0.35, 0.3, 'behind', { slashKind: 'kick' }), da(0.5, -700), bl(0.75, 0.3, 'front', { slashKind: 'dropkick' })], { dash: { vx: 700, particle: 'spark', afterimageRate: 0.04, hitRadius: 50, damageShare: 0.2 } })),
  ],
  brakka_orr: [
    re('sky_vault', 'Scaffold Vault', 'Pole-vaults off his chisel-mallet onto a distant target and drives the spike down', { cd: 7.4, dmg: 46, range: [120, 420], color: '#fde68a', status: 'stun', sdur: 1 }),
    reg(move('x_tavish_quarry_wall', 'Quarry Wall', 'Stamps up a row of cut stone blocks in front of him that crush anything on top', { cd: 8.4, dmg: 44, range: [0, 300], color: '#a8a29e', status: 'knockdown', sdur: 1.2 }, 'earthshaker', [rn(0.15, 0.7, 'labyrinth_wall', 2, { atTarget: false, offsetX: 90, spacing: 80, stagger: 0.12 }), sm(0.6, 0.3, 140, { shake: 0.4 })])),
    reg(move('x_tavish_mortar_toss', 'Mortar Toss', 'Lobs a bucket of wet mortar that sets hard around the target\'s feet', { cd: 7.2, dmg: 38, range: [100, 480], color: '#d6d3d1', status: 'root', sdur: 1.4 }, 'meteor_call', [pj(0.15, 0.5, 'mud_surge', 1, { projSpeed: 460, gravity: 700 }), hz(0.5, 0.5, 'rubble_field', { radius: 90, hazardDuration: 1.6 })])),
  ],
  rillo_venn: [
    re('rewind_step', 'Rewind Trick', 'Snaps his fingers and he was never hit: back where he stood, with the wounds undone', { cd: 12, dmg: 0, range: [0, 200], color: '#fecaca' }),
    reg(move('x_lark_dove_flourish', 'Dove Flourish', 'Opens his coat and a flock of doves bursts out at the target', { cd: 7, dmg: 36, range: [60, 460], color: '#f8fafc', status: 'blind', sdur: 1.2 }, 'bat_swarm', [su(0.1, 1.0, 'feather_dart', 4, { homing: true, vfx: 'confetti' })])),
    reg(move('x_lark_sawn_in_half', 'Sawn in Half', 'Ta-da: a magician\'s saw appears in the air and runs straight through the target', { cd: 8.4, dmg: 48, range: [40, 260], color: '#fca5a5', status: 'daze', sdur: 1.2 }, 'guillotine_chop', [hz(0.1, 0.2, 'big_top', { radius: 70, hazardDelay: 0.05, hazardDuration: 0.6 }), sl(0.5, 0.8, 'sweep', 130, { atTarget: true, vfx: 'confetti', shake: 0.3 })])),
  ],
  oryx_ten: [
    re('vow_of_steel', 'Vow of Silence', 'Takes a vow mid-fight: for a moment no blow can move her, and every hit is halved', { cd: 12, dmg: 0, range: [0, 200], color: '#99f6e4' }),
    re('ancestral_mend', 'Lamp Vigil', 'Sits still and the lamp burns brighter, cleansing curses and mending wounds', { cd: 13, dmg: 0, range: [0, 200], color: '#5eead4' }),
    reg(move('x_noor_wick_snuff', 'Wick Snuff', 'Pinches the air and every lamp in the arena gutters; the target is left blind and silent', { cd: 8.2, dmg: 42, range: [80, 460], color: '#134e4a', status: 'silence', sdur: 1.4 }, 'stone_gaze', [hz(0.1, 0.4, 'lantern_dark', { radius: 110, hazardDelay: 0.05, hazardDuration: 1.4 }), bl(0.5, 0.6, 'front', { slashKind: 'counter', vfx: 'smoke' })])),
  ],
  solenne_arc: [
    re('ult_sky_spears', 'Prism Spears', 'Rises on light and rains a storm of refracted spears before crashing down', { cd: 11, dmg: 50, range: [0, 560], color: '#e9d5ff', status: 'blind', sdur: 1.2, timing: [0.5, 1.4, 0.5] }),
    reg(move('x_solenne_mirror_lattice', 'Mirror Lattice', 'Builds a lattice of glass in front of her that bounces projectiles home', { cd: 8.6, dmg: 32, range: [0, 260], color: '#c4b5fd' }, 'bastion_heal', [rf(0.05, 1.4, { vfx: 'shards' }), pj(0.7, 0.5, 'lens_shard', 6, { radial: true, projSpeed: 520 })])),
    reg(move('x_solenne_rainbow_bridge', 'Rainbow Bridge', 'Runs up a ribbon of light and drops onto the target from the top of the arc', { cd: 7.2, dmg: 46, range: [100, 460], color: '#f0abfc', status: 'daze', sdur: 1 }, 'gargoyle_drop', [lp(0.02, -660, 360), bl(0.35, 0, 'above', { vfx: 'shards' }), sm(0.65, 1.0, 120, { atTarget: true, shake: 0.4, vfx: 'starburst' })])),
  ],
  gorrin_vale: [
    reg(move('x_gorrin_waterfall_drop', 'Waterfall Drop', 'Leaps into the air and comes down inside a column of falling water', { cd: 7.2, dmg: 46, range: [80, 420], color: '#22d3ee', status: 'knockdown', sdur: 1 }, 'gargoyle_drop', [lp(0.02, -600, 260), hz(0.4, 0.6, 'waterspout', { radius: 70, hazardDelay: 0.1, hazardDuration: 0.6 }), sm(0.6, 0.4, 110, { atTarget: true, vfx: 'splash' })])),
    reg(move('x_gorrin_surf_rush', 'Surf Rush', 'Vanishes in a splash and reappears mid-punch three times', { cd: 6.8, dmg: 44, range: [60, 400], color: '#a5f3fc', status: 'cripple', sdur: 1 }, 'thunderclap_dash', [ru(0.08, 0.3, { vfx: 'splash' }), ru(0.3, 0.3, { vfx: 'splash' }), ru(0.52, 0.4, { slashKind: 'uppercut', vfx: 'splash', shake: 0.35 })])),
    reg(move('x_gorrin_tidal_ring', 'Tidal Ring', 'His aura churns into a ring of surf that shoves everyone back', { cd: 7.8, dmg: 36, range: [0, 220], color: '#67e8f9', status: 'daze', sdur: 1 }, 'solar_nova', [ab(0.15, 1.0, 200, { vfx: 'splash' })])),
  ],
  imani_okafor: [
    reg(move('x_imani_zero_g_spin', 'Zero-G Spin', 'Lifts off the floor and spins weightlessly through the target', { cd: 6.8, dmg: 42, range: [0, 200], color: '#f472b6', status: 'wind_shear', sdur: 1.2 }, 'tornado_kick', [lf(0.05, 0.2, 140, { vy: -360 }), cn(0.2, 0.8, 'aerial_spin', 0.7)])),
    reg(move('x_imani_crush_point', 'Crush Point', 'Points at the floor under the target and gravity doubles there', { cd: 8, dmg: 46, range: [80, 460], color: '#be185d', status: 'cripple', sdur: 1.4 }, 'void_vortex', [hz(0.15, 0.6, 'gravity_well', { radius: 90, hazardDelay: 0.2, hazardDuration: 1.2 }), sm(0.6, 0.4, 100, { atTarget: true, shake: 0.4 })])),
    reg(move('x_imani_slingshot', 'Slingshot Orbit', 'Grabs the target, whirls it around her like a moon and lets go', { cd: 7.6, dmg: 44, range: [0, 140], color: '#fbcfe8', status: 'knockdown', sdur: 1 }, 'colossus_throw', [gr(0.1, 0.3), ob(0.3, 0.3, 'purple_orb', 2, { radius: 60, window: 1.2 }), gu(0.7, 0.4, { radius: 220, shake: 0.3 })])),
  ],
  ryota_hanabira: [
    reg(move('x_ryota_sparkler_rush', 'Sparkler Rush', 'Teleports in bursts of sparkler light, popping a firecracker on each arrival', { cd: 6.8, dmg: 44, range: [60, 400], color: '#fbbf24', status: 'burn', sdur: 1 }, 'blink_ember', [ru(0.08, 0.3, { vfx: 'confetti' }), ru(0.3, 0.3, { vfx: 'confetti' }), ru(0.52, 0.4, { slashKind: 'spin', vfx: 'sparks', shake: 0.3 })])),
    reg(move('x_ryota_rocket_rise', 'Rocket Rise', 'Launches off the floor like a rocket, carrying the target up and bursting at the top', { cd: 7.2, dmg: 46, range: [0, 140], color: '#f97316', status: 'burn', sdur: 1.2 }, 'shock_uppercut', [lf(0.1, 0.5, 130, { vy: -640, vfx: 'embers' }), lp(0.12, -640, 40), ro(0.6, 0.5, 'burn', 140, { vfx: 'confetti', sfx: 'explosion' })])),
    reg(move('x_ryota_dud_mine', 'Dud Shell', 'Leaves a firework shell on the floor that everyone thinks is a dud. It is not.', { cd: 7.8, dmg: 42, range: [40, 300], color: '#fde68a', status: 'daze', sdur: 1 }, 'arc_mine', [hz(0.1, 1.0, 'spring_box', { atTarget: false, offsetX: 60, radius: 60, hazardDelay: 0.8, hazardDuration: 0.4 })])),
  ],
  vessa_thorne: [
    re('spear_wall', 'Aura Phalanx', 'A rapid barrage of pike thrusts forming a wall of aura-steel', { cd: 7, dmg: 40, range: [0, 130], color: '#f87171', status: 'cripple', sdur: 1.2 }),
    reg(move('x_vessa_oath_banner', 'Oath Banner', 'Plants her pike like a banner; allies near it harden and she becomes unstoppable', { cd: 11, dmg: 0, range: [0, 260], color: '#fecaca' }, 'rally_cry', [bf(0.1, { shield: 2.2, unstoppable: 2, allies: true, radius: 240, vfx: 'pillar', sfx: 'magic' })])),
    reg(move('x_vessa_lance_line', 'Lance Line', 'Throws three aura-pikes in a line that pin the ground', { cd: 7.6, dmg: 44, range: [120, 560], color: '#ef4444', status: 'root', sdur: 1 }, 'lance_throw', [pj(0.1, 0.6, 'light_spear', 3, { projSpread: 0.08, projSpeed: 760, piercing: true }), rn(0.5, 0.4, 'pike_wall', 1, { radius: 26, hazardDuration: 1.4 })])),
  ],
  tomo_brask: [
    reg(move('x_tomo_suplex', 'Back-Alley Suplex', 'Grabs the target around the waist and drops it over his shoulder', { cd: 7, dmg: 36, range: [0, 120], color: '#93c5fd', status: 'knockdown', sdur: 1 }, 'colossus_throw', [gr(0.15, 0.7), sm(0.6, 0.3, 90, { shake: 0.35 })])),
    reg(move('x_tomo_bottle_rain', 'Bottle Rain', 'Hurls three empty bottles in high arcs; they shatter around the target', { cd: 6.4, dmg: 30, range: [100, 460], color: '#bfdbfe', status: 'bleed', sdur: 1 }, 'fireball_volley', [pj(0.1, 1.0, 'pebble', 3, { projSpread: 0.25, projSpeed: 480, gravity: 600 })])),
    reg(move('x_tomo_second_wind', 'Second Wind', 'Wipes his nose, cracks his neck and gets angry', { cd: 12, dmg: 0, range: [0, 200], color: '#60a5fa' }, 'rally_cry', [bf(0.1, { haste: 2, status: 'rage', statusDuration: 3, vfx: 'sparks', sfx: 'roar' })])),
  ],
  shiori_kagenui: [
    re('umbral_drop', 'Rooftop Drop', 'Vanishes, reappears above the target and drops through a ring of kunai', { cd: 7, dmg: 36, range: [60, 460], color: '#f87171', status: 'knockdown', sdur: 1 }),
    reg(move('x_shiori_paper_bomb', 'Paper Bomb', 'Sticks an explosive tag on the target on the way past', { cd: 7.2, dmg: 34, range: [60, 300], color: '#fca5a5', status: 'mark', sdur: 3 }, 'shadow_step', [bl(0.08, 0.3, 'behind', { slashKind: 'thrust' }), de(0.75, 0.7, { vfx: 'sparks' })])),
    reg(move('x_shiori_courier_relay', 'Courier Relay', 'Three quick smoke-hops around the target, a kunai thrown from each', { cd: 6.6, dmg: 32, range: [60, 400], color: '#fecaca', status: 'bleed', sdur: 1 }, 'thunderclap_dash', [ru(0.08, 0.3, { vfx: 'smoke' }), ru(0.3, 0.3, { vfx: 'smoke' }), pj(0.5, 0.4, 'shuriken', 3, { projSpread: 0.2, projSpeed: 760 })])),
  ],
  ilya_marsh: [
    re('dash_slash', 'Practice Draw', 'The drill she has done ten thousand times: a dashing draw-cut through the line', { cd: 6.4, dmg: 34, range: [70, 270], color: '#60a5fa', status: 'bleed', sdur: 1 }),
    reg(move('x_ilya_fifth_form', 'Fifth Form: Falling Leaf', 'A leaping cut that drifts down like a leaf and lands on the head', { cd: 6.8, dmg: 36, range: [60, 300], color: '#bfdbfe', status: 'daze', sdur: 1 }, 'lich_dive', [lp(0.02, -560, 240), sl(0.5, 1.0, 'overhead', 110, { vfx: 'petals' })])),
    reg(move('x_ilya_sixth_form', 'Sixth Form: Whirlpool', 'Plants her feet and spins the practice blade in a full circle twice', { cd: 7, dmg: 38, range: [0, 140], color: '#93c5fd', status: 'cripple', sdur: 1 }, 'whirlwind', [cn(0.1, 1.0, 'whirl', 0.7)])),
  ],
  pip_sprocket: [
    re('shock_mine', 'Zap Puck', 'Slides a hockey-puck mine that arms and stuns', { cd: 7, dmg: 26, range: [60, 340], color: '#5eead4', status: 'stun', sdur: 1 }),
    reg(move('x_pip_magnet_glove', 'Magnet Glove', 'Points a giant magnet glove at the target and reels it in', { cd: 7.4, dmg: 28, range: [100, 420], color: '#99f6e4', status: 'cripple', sdur: 1 }, 'chain_hook', [pl(0.15, 0.5, 420, { pullStrength: 600, vfx: 'sparks' }), sl(0.55, 0.5, 'backhand', 90)])),
    reg(move('x_pip_rocket_skates', 'Rocket Skates', 'Fires up the rocket skates and crashes into the target, mostly on purpose', { cd: 6.8, dmg: 30, range: [80, 360], color: '#2dd4bf', status: 'knockdown', sdur: 0.8 }, 'shield_charge', [da(0.04, 760)], { dash: { vx: 760, particle: 'spark', afterimageRate: 0.04, hitRadius: 54, damageShare: 1.0, launch: true } })),
  ],
  yuna_hollowell: [
    reg(move('x_yuna_kitsune_fire', 'Kitsune Fire', 'Three blue fox-fires drift out and chase the target down', { cd: 7, dmg: 32, range: [90, 520], color: '#60a5fa', status: 'burn', sdur: 1.2 }, 'soul_wisps', [su(0.15, 1.0, 'spark_orb', 3, { homing: true, vfx: 'embers' })])),
    reg(move('x_yuna_torii_gate', 'Torii Gate', 'Raises a red shrine gate between her and the target; anything that crosses is marked', { cd: 8.4, dmg: 30, range: [40, 320], color: '#ef4444', status: 'mark', sdur: 3 }, 'spear_wall', [hz(0.15, 0.5, 'mandala_seal', { atTarget: false, offsetX: 90, radius: 70, hazardDelay: 0.05, hazardDuration: 2.2 }), pj(0.6, 0.5, 'arrow', 1, { projSpeed: 900, piercing: true })])),
    reg(move('x_yuna_moon_volley', 'Moon Volley', 'Fires an arrow straight up; it splits into a rain of moonlight arrows over the target', { cd: 7.6, dmg: 38, range: [120, 620], color: '#fed7aa', status: 'cripple', sdur: 1 }, 'meteor_call', [pj(0.2, 1.0, 'arrow', 5, { fromSky: true, spacing: 36 })])),
  ],
};

/** Two more combo strings for every kept fighter (chain 0 is its original basic combo). */
const c = step;
export const EXTRA_CHAINS: Record<KeptId, [ComboStepDef[], ComboStepDef[]]> = {
  azathoth: [[c('Pipe Note Lash', 'thrust', 1.0, 220, -120, 0.15, { status: 'daze', statusDuration: 0.6 }), c('Flute Shriek', 'burst', 1.2, 300, -200, 0.35, { aoeRadius: 100 }), c('Idiot Gravity', 'slam', 1.4, 240, -360, 0.6, { aoeRadius: 110 })], [c('Pseudopod Sweep', 'sweep', 1.05, 180, -300, 0.4), c('Boiling Grasp', 'claw', 1.2, 240, -160, 0.3, { status: 'burn', statusDuration: 0.8 }), c('Star Spit', 'shot', 1.15, 200, -100, 0.2, { projCount: 3, projSpread: 0.3 })]],
  nyarlathotep: [[c('Mask Slap', 'backhand', 1.0, 240, -140, 0.2, { status: 'fear', statusDuration: 0.5 }), c('Pharaoh Sweep', 'sweep', 1.15, 180, -300, 0.35), c('Black Sand Burst', 'burst', 1.35, 320, -220, 0.5, { aoeRadius: 100 })], [c('Shadow Claw', 'claw', 1.0, 220, -140, 0.18, { hitCount: 2 }), c('Faceless Kick', 'kick', 1.15, 260, -200, 0.3), c('Herald Drop', 'dropkick', 1.4, 400, -240, 0.7)]],
  cthulhu: [[c('Wing Shove', 'thrust', 1.0, 320, -160, 0.35), c('Abyss Spin', 'spin', 1.2, 340, -240, 0.5), c('Sunken Uppercut', 'uppercut', 1.45, 260, -560, 0.8)], [c('Tentacle Flurry', 'flurry', 1.0, 180, -110, 0.15, { hitCount: 4 }), c('Dream Bite', 'bite', 1.25, 280, -200, 0.4, { status: 'nightmare', statusDuration: 0.8 }), c('Tide Overhead', 'overhead', 1.5, 460, -240, 0.85)]],
  valak: [[c('Viper Flick', 'shot', 1.0, 180, -90, 0.1, { projCount: 2, projSpread: 0.15, status: 'poison', statusDuration: 0.8 }), c('Staff Uppercut', 'uppercut', 1.2, 200, -480, 0.5), c('Dragon Tail', 'sweep', 1.35, 200, -320, 0.5)], [c('Gold Coin Toss', 'backhand', 1.0, 220, -120, 0.15, { status: 'curse', statusDuration: 0.6 }), c('Coil Squeeze', 'claw', 1.15, 240, -160, 0.3), c('Wing Dive', 'dropkick', 1.4, 380, -240, 0.65)]],
  grinmaw: [[c('Seltzer Spray', 'shot', 1.0, 160, -90, 0.08, { projCount: 3, projSpread: 0.3 }), c('Pie Smash', 'overhead', 1.2, 300, -180, 0.35, { status: 'blind', statusDuration: 0.6 }), c('Spring Shoe Kick', 'dropkick', 1.4, 380, -260, 0.6)], [c('Juggling Pins', 'flurry', 0.95, 160, -100, 0.1, { hitCount: 3 }), c('Bow-Tie Spin', 'spin', 1.15, 260, -200, 0.3), c('Rubber Chicken', 'backhand', 1.3, 320, -200, 0.45, { status: 'daze', statusDuration: 0.6 })]],
  hook_abbot: [[c('Censer Swing', 'spin', 1.0, 280, -180, 0.3, { status: 'blind', statusDuration: 0.5 }), c('Hook Thrust', 'thrust', 1.2, 300, -160, 0.35, { pullX: 160 }), c('Penitent Slam', 'slam', 1.45, 260, -360, 0.7, { aoeRadius: 110 })], [c('Bell Clap', 'burst', 1.05, 300, -200, 0.3, { aoeRadius: 90, status: 'daze', statusDuration: 0.6 }), c('Chain Uppercut', 'uppercut', 1.25, 220, -520, 0.6), c('Iron Kick', 'kick', 1.35, 360, -220, 0.55)]],
  somnus: [[c('Moth Kiss', 'shot', 1.0, 160, -90, 0.08, { status: 'sleep', statusDuration: 0.4 }), c('Wing Sweep', 'sweep', 1.15, 180, -300, 0.35), c('Lullaby Burst', 'burst', 1.35, 300, -220, 0.5, { aoeRadius: 100, status: 'nightmare', statusDuration: 0.8 })], [c('Needle Backhand', 'backhand', 1.0, 240, -140, 0.2), c('Dream Spin', 'spin', 1.15, 260, -200, 0.3), c('Waking Uppercut', 'uppercut', 1.4, 220, -520, 0.65)]],
  mirelle: [[c('Splash Kick', 'kick', 1.0, 240, -160, 0.2), c('Reed Flurry', 'flurry', 1.0, 160, -100, 0.1, { hitCount: 3, status: 'cripple', statusDuration: 0.5 }), c('Wellspring Burst', 'burst', 1.35, 320, -220, 0.5, { aoeRadius: 100 })], [c('Drowned Grasp', 'claw', 1.0, 220, -140, 0.18, { status: 'frostbite', statusDuration: 0.8 }), c('Bucket Chain', 'backhand', 1.2, 300, -180, 0.35), c('Flood Overhead', 'overhead', 1.45, 420, -220, 0.7)]],
  marsh_butcher: [[c('Lantern Bash', 'backhand', 1.0, 280, -160, 0.3, { status: 'fear', statusDuration: 0.4 }), c('Hook Uppercut', 'uppercut', 1.25, 240, -520, 0.6), c('Bog Burst', 'burst', 1.4, 340, -240, 0.6, { aoeRadius: 100 })], [c('Cleaver Flurry', 'flurry', 1.0, 180, -100, 0.15, { hitCount: 3, status: 'bleed', statusDuration: 0.8 }), c('Mud Kick', 'kick', 1.15, 280, -200, 0.35), c('Gutting Sweep', 'sweep', 1.4, 220, -340, 0.6)]],
  assimilant: [[c('Node Spit', 'shot', 1.0, 180, -90, 0.1, { status: 'poison', statusDuration: 0.6 }), c('Mass Slam', 'slam', 1.25, 240, -340, 0.55, { aoeRadius: 100 }), c('Copycat Kick', 'kick', 1.35, 320, -220, 0.5)], [c('Tendril Flurry', 'flurry', 0.95, 160, -100, 0.1, { hitCount: 4 }), c('Shapeless Thrust', 'thrust', 1.2, 280, -160, 0.3, { rangeBonus: 24 }), c('Absorb Spin', 'spin', 1.35, 300, -220, 0.5, { lifestealRatio: 0.2 })]],
  aurel_vane: [[c('Ribbon Thrust', 'thrust', 1.0, 220, -120, 0.12, { rangeBonus: 20 }), c('Lantern Backhand', 'backhand', 1.15, 260, -150, 0.25, { status: 'burn', statusDuration: 0.6 }), c('Courier Sweep', 'sweep', 1.3, 180, -320, 0.45)], [c('Kite Shot', 'shot', 1.0, 160, -90, 0.08, { projCount: 2, projSpread: 0.14 }), c('Spar Overhead', 'overhead', 1.25, 360, -200, 0.4), c('Gust Burst', 'burst', 1.4, 340, -240, 0.55, { aoeRadius: 100, status: 'wind_shear', statusDuration: 0.8 })]],
  veyran_korr: [[c('Rivet Gun', 'shot', 1.0, 180, -90, 0.1, { projCount: 3, projSpread: 0.12, status: 'burn', statusDuration: 0.5 }), c('Hull Breaker', 'thrust', 1.25, 340, -180, 0.4), c('Drydock Slam', 'slam', 1.45, 260, -360, 0.65, { aoeRadius: 100 })], [c('Crane Hook', 'claw', 1.05, 240, -160, 0.2, { pullX: 140 }), c('Boiler Spin', 'spin', 1.2, 300, -220, 0.4), c('Keel Overhead', 'overhead', 1.45, 440, -220, 0.75)]],
  calen_vey: [[c('Ink Flick', 'shot', 1.0, 160, -90, 0.08, { status: 'blind', statusDuration: 0.4 }), c('Stroke Slash', 'slash', 1.15, 240, -140, 0.2), c('Seal Spin', 'spin', 1.35, 300, -220, 0.45)], [c('Brush Backhand', 'backhand', 1.0, 240, -140, 0.18), c('Signature Sweep', 'sweep', 1.2, 180, -300, 0.4, { status: 'armor_break', statusDuration: 0.8 }), c('Final Dot Uppercut', 'uppercut', 1.4, 220, -520, 0.6)]],
  zuri_en: [[c('Chime Shot', 'shot', 1.0, 170, -90, 0.08, { status: 'sonic_ring', statusDuration: 0.5 }), c('Bell Spin', 'spin', 1.2, 280, -200, 0.35), c('Clapper Drop', 'dropkick', 1.4, 380, -240, 0.6)], [c('Bracer Flurry', 'flurry', 1.0, 160, -100, 0.1, { hitCount: 3 }), c('Peal Uppercut', 'uppercut', 1.25, 220, -500, 0.55, { status: 'daze', statusDuration: 0.6 }), c('Toll Overhead', 'overhead', 1.4, 420, -220, 0.7)]],
  serakai: [[c('Gear Toss', 'shot', 1.0, 180, -90, 0.1, { projCount: 2, projSpread: 0.2 }), c('Ring Sweep', 'sweep', 1.15, 180, -300, 0.35), c('Planet Drop', 'slam', 1.4, 240, -340, 0.55, { aoeRadius: 100 })], [c('Halo Thrust', 'thrust', 1.0, 220, -120, 0.15, { rangeBonus: 20 }), c('Sextant Backhand', 'backhand', 1.2, 280, -170, 0.3), c('Eclipse Uppercut', 'uppercut', 1.4, 220, -520, 0.6, { status: 'burn', statusDuration: 0.6 })]],
  myx_4: [[c('Burr Shot', 'shot', 1.0, 160, -90, 0.08, { projCount: 2, projSpread: 0.2, status: 'cripple', statusDuration: 0.5 }), c('Bramble Spin', 'spin', 1.2, 280, -200, 0.35, { status: 'bleed', statusDuration: 0.8 }), c('Thorn Drop', 'dropkick', 1.4, 380, -240, 0.6)], [c('Wild Kick', 'kick', 1.0, 240, -150, 0.2), c('Vine Backhand', 'backhand', 1.15, 260, -160, 0.25, { pullX: 120 }), c('Overgrowth Overhead', 'overhead', 1.45, 420, -220, 0.7)]],
  gumori: [[c('Buoy Thrust', 'thrust', 1.0, 300, -160, 0.3), c('Rope Burn Sweep', 'sweep', 1.2, 200, -320, 0.45), c('Mallet Uppercut', 'uppercut', 1.45, 240, -540, 0.7)], [c('Bilge Shot', 'shot', 1.0, 180, -100, 0.12, { status: 'frostbite', statusDuration: 0.5 }), c('Dock Kick', 'kick', 1.2, 300, -200, 0.35), c('Harbor Overhead', 'overhead', 1.5, 460, -240, 0.8)]],
  tala_voss: [[c('Lamp Shot', 'shot', 1.0, 170, -90, 0.08, { status: 'blind', statusDuration: 0.4 }), c('Glaive Thrust', 'thrust', 1.15, 260, -140, 0.2, { rangeBonus: 24 }), c('Beacon Burst', 'burst', 1.4, 340, -240, 0.55, { aoeRadius: 100, status: 'burn', statusDuration: 0.6 })], [c('Keeper Kick', 'kick', 1.0, 240, -160, 0.2), c('Foghorn Backhand', 'backhand', 1.2, 280, -170, 0.3, { status: 'daze', statusDuration: 0.5 }), c('Lighthouse Drop', 'dropkick', 1.45, 400, -240, 0.65)]],
  axi_9: [[c('Skate Sweep', 'sweep', 1.0, 180, -300, 0.35), c('Derby Thrust', 'thrust', 1.15, 280, -150, 0.25), c('Ring Spin', 'spin', 1.35, 300, -220, 0.45, { status: 'shock', statusDuration: 0.5 })], [c('Whistle Flurry', 'flurry', 0.95, 160, -100, 0.1, { hitCount: 3 }), c('Jammer Uppercut', 'uppercut', 1.25, 220, -500, 0.55), c('Penalty Overhead', 'overhead', 1.4, 420, -220, 0.65)]],
  brakka_orr: [[c('Chisel Thrust', 'thrust', 1.0, 300, -160, 0.3), c('Masonry Spin', 'spin', 1.25, 340, -240, 0.5), c('Cornerstone Uppercut', 'uppercut', 1.5, 260, -560, 0.8)], [c('Grit Shot', 'shot', 1.0, 180, -100, 0.12, { projCount: 3, projSpread: 0.25 }), c('Plumb-Line Sweep', 'sweep', 1.2, 200, -320, 0.45, { status: 'knockdown', statusDuration: 0.6 }), c('Foundation Burst', 'burst', 1.45, 380, -260, 0.65, { aoeRadius: 110 })]],
  rillo_venn: [[c('Wand Thrust', 'thrust', 1.0, 220, -120, 0.12), c('Hat Toss', 'shot', 1.1, 180, -100, 0.1, { status: 'daze', statusDuration: 0.4 }), c('Abracadabra Burst', 'burst', 1.35, 320, -220, 0.5, { aoeRadius: 100, status: 'blind', statusDuration: 0.6 })], [c('Card Sweep', 'sweep', 1.0, 180, -300, 0.3), c('Rabbit Uppercut', 'uppercut', 1.25, 220, -500, 0.55), c('Disappearing Slam', 'slam', 1.4, 240, -340, 0.55, { aoeRadius: 90 })]],
  oryx_ten: [[c('Wick Shot', 'shot', 1.0, 170, -90, 0.08, { status: 'silence', statusDuration: 0.4 }), c('Lantern Spin', 'spin', 1.2, 280, -200, 0.35), c('Prayer Slam', 'slam', 1.4, 240, -340, 0.55, { aoeRadius: 100 })], [c('Silent Sweep', 'sweep', 1.0, 180, -300, 0.3), c('Vow Uppercut', 'uppercut', 1.25, 220, -500, 0.55), c('Ember Overhead', 'overhead', 1.4, 420, -220, 0.65, { status: 'burn', statusDuration: 0.6 })]],
  solenne_arc: [[c('Prism Shot', 'shot', 1.0, 170, -90, 0.08, { projCount: 3, projSpread: 0.18 }), c('Refract Thrust', 'thrust', 1.15, 260, -140, 0.2), c('Spectrum Overhead', 'overhead', 1.4, 420, -220, 0.65, { status: 'blind', statusDuration: 0.6 })], [c('Glass Kick', 'kick', 1.0, 240, -160, 0.2), c('Shard Backhand', 'backhand', 1.2, 280, -170, 0.3, { status: 'bleed', statusDuration: 0.6 }), c('Rainbow Drop', 'dropkick', 1.45, 400, -240, 0.65)]],
  gorrin_vale: [[c('Riptide Shot', 'shot', 1.0, 170, -90, 0.08, { status: 'frostbite', statusDuration: 0.4 }), c('Wave Spin', 'spin', 1.2, 280, -200, 0.35), c('Tsunami Uppercut', 'uppercut', 1.45, 240, -540, 0.7)], [c('Surf Flurry', 'flurry', 1.0, 160, -100, 0.1, { hitCount: 4 }), c('Undertow Sweep', 'sweep', 1.2, 180, -320, 0.4, { status: 'cripple', statusDuration: 0.6 }), c('Breaker Drop', 'dropkick', 1.45, 400, -240, 0.65)]],
  imani_okafor: [[c('Gravity Shot', 'shot', 1.0, 170, -90, 0.08, { status: 'cripple', statusDuration: 0.4 }), c('Pirouette Thrust', 'thrust', 1.15, 260, -150, 0.2), c('Event Burst', 'burst', 1.4, 340, -240, 0.55, { aoeRadius: 100 })], [c('Weightless Backhand', 'backhand', 1.0, 240, -140, 0.18), c('Plié Sweep', 'sweep', 1.2, 180, -300, 0.4), c('Grand Jeté Drop', 'dropkick', 1.45, 400, -260, 0.65)]],
  ryota_hanabira: [[c('Roman Shot', 'shot', 1.0, 170, -90, 0.08, { projCount: 2, projSpread: 0.12, status: 'burn', statusDuration: 0.5 }), c('Fountain Spin', 'spin', 1.2, 280, -200, 0.35), c('Mortar Slam', 'slam', 1.45, 260, -360, 0.6, { aoeRadius: 100 })], [c('Fuse Backhand', 'backhand', 1.0, 240, -140, 0.18), c('Pinwheel Sweep', 'sweep', 1.2, 180, -300, 0.4), c('Skyrocket Overhead', 'overhead', 1.45, 420, -220, 0.7, { status: 'burn', statusDuration: 0.6 })]],
  vessa_thorne: [[c('Pike Shot', 'shot', 1.0, 180, -90, 0.1, { status: 'root', statusDuration: 0.3 }), c('Aura Kick', 'kick', 1.2, 300, -200, 0.35), c('Knight Uppercut', 'uppercut', 1.45, 240, -540, 0.7)], [c('Gauntlet Flurry', 'flurry', 1.0, 170, -110, 0.12, { hitCount: 3 }), c('Plate Drop', 'dropkick', 1.3, 380, -240, 0.6), c('Oath Burst', 'burst', 1.5, 380, -260, 0.7, { aoeRadius: 110, status: 'armor_break', statusDuration: 0.8 })]],
  tomo_brask: [[c('Low Kick', 'kick', 1.0, 200, -140, 0.15), c('Elbow Drop', 'overhead', 1.15, 280, -180, 0.3), c('Shoulder Toss', 'uppercut', 1.35, 220, -480, 0.55)], [c('Body Flurry', 'flurry', 1.0, 150, -90, 0.1, { hitCount: 3 }), c('Leg Sweep', 'sweep', 1.15, 160, -300, 0.35, { status: 'knockdown', statusDuration: 0.6 }), c('Headbutt', 'thrust', 1.3, 300, -160, 0.4, { status: 'daze', statusDuration: 0.5 })]],
  shiori_kagenui: [[c('Smoke Kick', 'kick', 1.0, 200, -140, 0.15, { status: 'blind', statusDuration: 0.3 }), c('Wire Backhand', 'backhand', 1.15, 240, -140, 0.2, { pullX: 120 }), c('Shadow Drop', 'dropkick', 1.35, 360, -220, 0.55)], [c('Tanto Thrust', 'thrust', 1.0, 220, -120, 0.12), c('Courier Sweep', 'sweep', 1.15, 160, -300, 0.35), c('Rooftop Uppercut', 'uppercut', 1.35, 200, -480, 0.55, { status: 'bleed', statusDuration: 0.6 })]],
  ilya_marsh: [[c('Footwork Kick', 'kick', 1.0, 200, -140, 0.15), c('Low Form Sweep', 'sweep', 1.15, 160, -300, 0.35), c('Overhead Form', 'overhead', 1.35, 380, -200, 0.55)], [c('Drill Flurry', 'flurry', 1.0, 150, -90, 0.1, { hitCount: 3 }), c('Spin Form', 'spin', 1.15, 260, -190, 0.3), c('Counter Form', 'counter', 1.35, 360, -220, 0.5, { status: 'bleed', statusDuration: 0.6 })]],
  pip_sprocket: [[c('Spring Kick', 'kick', 1.0, 200, -140, 0.15), c('Gizmo Spin', 'spin', 1.1, 240, -180, 0.25, { status: 'shock', statusDuration: 0.4 }), c('Toolbox Drop', 'slam', 1.3, 220, -320, 0.45, { aoeRadius: 80 })], [c('Bolt Flurry', 'flurry', 0.95, 140, -90, 0.08, { hitCount: 3 }), c('Gadget Uppercut', 'uppercut', 1.2, 200, -460, 0.5), c('Battery Burst', 'burst', 1.3, 300, -200, 0.4, { aoeRadius: 90, status: 'shock', statusDuration: 0.5 })]],
  yuna_hollowell: [[c('Bow Bash', 'backhand', 1.0, 220, -130, 0.15), c('Fox Kick', 'kick', 1.15, 240, -170, 0.25), c('Shrine Drop', 'dropkick', 1.35, 360, -220, 0.55)], [c('Triple Shot', 'shot', 1.0, 160, -90, 0.08, { projCount: 3, projSpread: 0.16, status: 'mark', statusDuration: 1.5 }), c('Spirit Sweep', 'sweep', 1.15, 160, -300, 0.35), c('Moon Uppercut', 'uppercut', 1.35, 200, -480, 0.55)]],
};
