import { ab, bf, bl, cl, cn, co, da, gr, gu, hz, lf, lp, move, MoveDef, native, ob, pj, pl, rf, rn, ro, ru, sl, sm, step, su, te, wv, ch } from './rosterKit';
import type { ArchetypeDef, ArchetypeId, ComboStepDef, MonsterBodyStyle, SpecialAttackDef } from './types';

/**
 * MONSTERS — 33 original spawnable creatures from swarm critters to boss titans. Every monster has its own
 * body, attacks, combo strings and behaviour profile, and a rarity. Swarm critters are cheap: they take half
 * a fighter slot under the live cap and skip capes, trails and heavy rendering.
 */

type MonsterId =
  | 'gloop_slime' | 'ember_mite' | 'thornback_rat' | 'duskwing_bat' | 'spore_puff' | 'scrap_goblin'
  | 'mire_toad' | 'ashfang_wolf' | 'shardshell_crab' | 'hexcap_goblin' | 'lantern_wisp' | 'silkfang_spider'
  | 'moonhide_ravager' | 'mazehorn_brute' | 'cinder_golem' | 'mossback_golem' | 'lidless_watcher' | 'spirestone_gargoyle' | 'hollow_stalker' | 'grave_wraith'
  | 'fen_hydra' | 'trench_kraken' | 'sinew_crawler' | 'bile_maw' | 'rimebone_wyrm' | 'basalt_juggernaut' | 'thunderhoof_behemoth'
  | 'ashwing_drake' | 'hellmaw_fiend' | 'ironroot_titan'
  | 'ninefold_hydra' | 'starfall_titan' | 'sunken_leviathan';

export const MONSTER_MOVES: MoveDef[] = [];
const reg = (m: MoveDef): SpecialAttackDef => {
  MONSTER_MOVES.push(m);
  return m.special;
};
/** A reused choreographed or native style, re-themed for this monster. */
const re = native;

interface MonSeed {
  id: MonsterId;
  name: string;
  title: string;
  role: string;
  about: string;
  body: MonsterBodyStyle;
  tier: ArchetypeDef['tier'];
  category: ArchetypeDef['category'];
  personality: ArchetypeDef['personality'];
  policy: ArchetypeDef['policy'];
  hp: number;
  speed: number;
  basic: [damage: number, range: number, cooldown: number];
  mass: number;
  scale: number;
  colors: [primary: string, secondary: string, glow: string, aura: string];
  weaponType: ArchetypeDef['weaponType'];
  accessories: ArchetypeDef['accessories'];
  surfaceTexture?: ArchetypeDef['surfaceTexture'];
  headStyle?: ArchetypeDef['headStyle'];
  chains: [ComboStepDef[], ComboStepDef[], ComboStepDef[]];
  specials: SpecialAttackDef[];
  ultimate: SpecialAttackDef;
  finisher: ArchetypeDef['finisher'];
  swarm?: boolean;
  canFly?: boolean;
  rangedBasicKind?: ArchetypeDef['rangedBasicKind'];
  trim?: ArchetypeDef['trimPattern'];
}

function mon(s: MonSeed): ArchetypeDef {
  return {
    id: s.id,
    name: s.name,
    shortName: s.name.length > 14 ? s.name.split(' ').slice(-1)[0] : s.name,
    title: s.title,
    role: s.role,
    about: s.about,
    tier: s.tier,
    category: s.category,
    isMonster: true,
    monsterBody: s.body,
    swarm: s.swarm,
    capWeight: s.swarm ? 0.5 : 1,
    canFly: s.canFly,
    personality: s.personality,
    mercyChance: 0,
    evadeChance: s.swarm ? 0.3 : 0.22,
    maxHp: s.hp,
    moveSpeed: s.speed,
    jumpForce: s.swarm ? 520 : 560,
    mass: s.mass,
    scale: s.scale,
    preferredMinRange: 30,
    preferredMaxRange: s.rangedBasicKind ? 300 : 150,
    blockChance: s.swarm ? 0.05 : 0.18,
    blockReduction: 0.55,
    parryWindow: 0.16,
    retreatHpRatio: 0,
    basicDamage: s.basic[0],
    basicRange: s.basic[1],
    basicCooldown: s.basic[2],
    basicWindup: 0.4,
    basicActive: 0.42,
    basicKnockback: 240,
    basicCombo: s.chains[0],
    comboChains: [s.chains[1], s.chains[2]],
    weaponType: s.weaponType,
    headStyle: s.headStyle ?? 'monster_none',
    primaryColor: s.colors[0],
    secondaryColor: s.colors[1],
    glowColor: s.colors[2],
    auraColor: s.colors[3],
    policy: s.policy,
    specials: s.specials,
    ultimate: s.ultimate,
    finisher: s.finisher,
    accessories: s.accessories,
    trimPattern: s.trim ?? 'claw_marks',
    surfaceTexture: s.surfaceTexture,
    rangedBasicKind: s.rangedBasicKind,
  };
}

const U: [number, number, number] = [0.6, 1.5, 0.6];

export const MONSTER_ARCHETYPES: Record<MonsterId, ArchetypeDef> = {
  // ============================================================ COMMON (swarm critters)
  gloop_slime: mon({
    id: 'gloop_slime', name: 'Gloop', title: 'Puddle That Bites', role: 'Bouncing Swarm Slime', body: 'slime', tier: 'basic', category: 'basic', personality: 'feral', policy: 'rushdown', swarm: true,
    about: 'A wobbling blob of pond goo that hops at anything warm. One is a nuisance; six is a flood.',
    hp: 190, speed: 230, basic: [9, 60, 1.1], mass: 0.6, scale: 0.62, colors: ['#4ade80', '#14532d', '#86efac', '#bbf7d0'], weaponType: 'claws', accessories: ['moss', 'water_drips'],
    chains: [
      [step('Splat', 'slam', 1.0, 160, -120, 0.1), step('Wobble Bump', 'burst', 1.1, 200, -140, 0.15, { aoeRadius: 40 }), step('Goo Bounce', 'dropkick', 1.25, 240, -200, 0.25)],
      [step('Sticky Lick', 'bite', 1.0, 140, -100, 0.08, { status: 'poison', statusDuration: 0.6 }), step('Ooze Slap', 'backhand', 1.1, 200, -120, 0.12)],
      [step('Blob Spit', 'shot', 0.9, 120, -80, 0.05, { projCount: 1 }), step('Pond Splash', 'sweep', 1.15, 120, -220, 0.2)],
    ],
    specials: [
      reg(move('x_gloop_bounce_pounce', 'Bounce Pounce', 'Springs high and lands on a foe with a wet slap', { cd: 5.5, dmg: 14, range: [50, 260], color: '#4ade80', status: 'poison', sdur: 1 }, 'pounce_maul', [lp(0.02, -520, 260), sm(0.6, 1.0, 70, { atTarget: true, vfx: 'splash' })])),
      reg(move('x_gloop_goo_spit', 'Goo Spit', 'Spits a glob of slime that slows', { cd: 4.8, dmg: 12, range: [80, 360], color: '#86efac', status: 'frostbite', sdur: 1.2 }, 'fireball_volley', [pj(0.2, 1.0, 'slime_glob', 1, { projSpeed: 480, gravity: 600 })])),
    ],
    ultimate: reg(move('x_ult_gloop_flood', 'Pond Flood', 'Bursts into a puddle that splashes everyone nearby, then reforms', { cd: 4, dmg: 30, range: [0, 220], color: '#4ade80', status: 'poison', sdur: 1.4, timing: U }, 'nm_blood_rain', [sm(0.2, 0.5, 120, { vfx: 'splash' }), hz(0.4, 0.5, 'acid_pool', { atTarget: false, offsetX: 0, radius: 100, hazardDelay: 0.05, hazardDuration: 1.4 })], { ultimate: true })),
    finisher: { name: 'Absorbed', style: 'devour', color: '#4ade80', description: 'Swallowed into the goo' },
  }),
  ember_mite: mon({
    id: 'ember_mite', name: 'Ember Mite', title: 'Spark in the Ash', role: 'Exploding Swarm Bug', body: 'arachnid', tier: 'basic', category: 'basic', personality: 'chaotic', policy: 'rushdown', swarm: true,
    about: 'A coal-backed beetle that skitters out of campfires in dozens. It lays sparking eggs and pops when it dies angry.',
    hp: 160, speed: 260, basic: [8, 58, 1.0], mass: 0.5, scale: 0.55, colors: ['#ea580c', '#1c1917', '#fb923c', '#fdba74'], weaponType: 'claws', accessories: ['lava_cracks', 'scale_ridges'], surfaceTexture: 'magma_crust',
    chains: [
      [step('Hot Nip', 'bite', 1.0, 140, -100, 0.06, { status: 'burn', statusDuration: 0.6 }), step('Cinder Scratch', 'claw', 1.1, 160, -110, 0.08), step('Coal Headbutt', 'thrust', 1.2, 220, -140, 0.14)],
      [step('Spark Kick', 'kick', 1.0, 160, -130, 0.08), step('Ember Roll', 'spin', 1.15, 200, -160, 0.12)],
      [step('Soot Spit', 'shot', 0.9, 120, -80, 0.05), step('Flare Pop', 'burst', 1.2, 220, -160, 0.15, { aoeRadius: 50, status: 'burn', statusDuration: 0.8 })],
    ],
    specials: [
      re('arc_mine', 'Spark Egg', 'Lays a sparking egg that pops when a foe steps near', { cd: 6, dmg: 18, range: [0, 260], color: '#fb923c', status: 'burn', sdur: 1 }),
      reg(move('x_mite_cinder_dash', 'Cinder Scuttle', 'Scuttles through a foe leaving a line of embers', { cd: 5, dmg: 12, range: [40, 260], color: '#fdba74', status: 'burn', sdur: 1 }, 'dash_slash', [da(0.04, 620), pj(0.5, 0.3, 'spark_orb', 2, { radial: true, projSpeed: 300 })], { dash: { vx: 620, particle: 'ember', afterimageRate: 0.08, hitRadius: 40, damageShare: 0.7 } })),
    ],
    ultimate: reg(move('x_ult_mite_flashover', 'Flashover', 'Glows white-hot and bursts in a shower of sparks', { cd: 4, dmg: 28, range: [0, 180], color: '#f97316', status: 'burn', sdur: 1.6, timing: U }, 'solar_nova', [ab(0.3, 1.0, 140, { shake: 0.2, vfx: 'embers' })], { ultimate: true })),
    finisher: { name: 'Snuffed', style: 'incinerate', color: '#fb923c', description: 'Burned out like a spent match' },
  }),
  thornback_rat: mon({
    id: 'thornback_rat', name: 'Thornback Rat', title: 'Hedge Gnawer', role: 'Quilled Swarm Rodent', body: 'quadruped', tier: 'basic', category: 'basic', personality: 'cowardly', policy: 'flanker', swarm: true,
    about: 'A hedge rat with a back full of thorns. It bites ankles, curls into a spiky ball and runs the moment it is hurt.',
    hp: 170, speed: 280, basic: [8, 56, 1.0], mass: 0.5, scale: 0.55, colors: ['#78716c', '#292524', '#a3e635', '#d9f99d'], weaponType: 'claws', accessories: ['fur_mantle', 'obsidian_spikes'], surfaceTexture: 'weathered_leather',
    chains: [
      [step('Ankle Bite', 'bite', 1.0, 140, -100, 0.06, { status: 'bleed', statusDuration: 0.6 }), step('Gnaw', 'flurry', 0.9, 120, -80, 0.05, { hitCount: 2 }), step('Tail Whip', 'sweep', 1.2, 140, -220, 0.15)],
      [step('Scratch', 'claw', 1.0, 150, -110, 0.07), step('Quill Toss', 'shot', 1.05, 130, -80, 0.05, { projCount: 2, projSpread: 0.2 })],
      [step('Hop Nip', 'kick', 1.0, 160, -140, 0.08), step('Thorn Curl', 'spin', 1.2, 200, -160, 0.12, { status: 'bleed', statusDuration: 0.8 })],
    ],
    specials: [
      reg(move('x_rat_quill_burst', 'Quill Burst', 'Puffs up and fires every thorn on its back', { cd: 5.5, dmg: 14, range: [0, 220], color: '#a3e635', status: 'bleed', sdur: 1 }, 'backflip_scatter', [pj(0.2, 1.0, 'feather_dart', 6, { radial: true, projSpeed: 460, projRadius: 6 })])),
      reg(move('x_rat_burrow_dash', 'Hedge Burrow', 'Dives under the floor and pops up behind its target', { cd: 6, dmg: 12, range: [60, 300], color: '#d9f99d', status: 'cripple', sdur: 1 }, 'shadow_step', [bf(0.02, { stealth: 0.4, vfx: 'smoke' }), bl(0.4, 1.0, 'behind', { slashKind: 'claw' })])),
    ],
    ultimate: reg(move('x_ult_rat_thorn_ball', 'Thorn Ball', 'Curls into a spiked ball and bowls through everything', { cd: 4, dmg: 26, range: [0, 360], color: '#a3e635', status: 'bleed', sdur: 1.4, timing: U }, 'tornado_kick', [da(0.05, 680), cn(0.1, 0.6, 'whirl', 0.8)], { ultimate: true, dash: { vx: 680, particle: 'shard', afterimageRate: 0.06, hitRadius: 46, damageShare: 0.4 } })),
    finisher: { name: 'Gnawed', style: 'erode', color: '#a3e635', description: 'Nibbled away to nothing' },
  }),
  duskwing_bat: mon({
    id: 'duskwing_bat', name: 'Duskwing Bat', title: 'Cave Shriek', role: 'Flying Swarm Biter', body: 'winged_fiend', tier: 'basic', category: 'basic', personality: 'feral', policy: 'flanker', swarm: true, canFly: true,
    about: 'A cave bat the size of a dog that hunts in shrieking flocks and drinks from anything that stands still.',
    hp: 150, speed: 290, basic: [8, 60, 1.0], mass: 0.45, scale: 0.55, colors: ['#3f3f46', '#18181b', '#f43f5e', '#fda4af'], weaponType: 'claws', accessories: ['bone_wings', 'fur_mantle'],
    chains: [
      [step('Needle Nip', 'bite', 1.0, 140, -100, 0.06, { lifestealRatio: 0.3 }), step('Wing Slap', 'backhand', 1.1, 180, -120, 0.08), step('Dive Rake', 'dropkick', 1.25, 220, -160, 0.15)],
      [step('Claw Flutter', 'flurry', 0.9, 120, -80, 0.05, { hitCount: 3 }), step('Shriek Burst', 'burst', 1.1, 180, -120, 0.1, { aoeRadius: 50, status: 'daze', statusDuration: 0.5 })],
      [step('Hook Claw', 'claw', 1.0, 150, -120, 0.06), step('Loop Kick', 'kick', 1.15, 200, -180, 0.12)],
    ],
    specials: [
      re('vampire_bite', 'Needle Fangs', 'Darts in and drinks a mouthful of blood', { cd: 6, dmg: 14, range: [0, 240], color: '#f43f5e', status: 'bleed', sdur: 1.2 }),
      reg(move('x_bat_shriek', 'Echo Shriek', 'A piercing shriek that dazes everyone close', { cd: 6.5, dmg: 10, range: [0, 200], color: '#fda4af', status: 'daze', sdur: 1 }, 'fear_howl', [ro(0.2, 1.0, 'daze', 170, { vfx: 'ring', sfx: 'roar' })])),
    ],
    ultimate: reg(move('x_ult_bat_colony', 'Colony Swarm', 'Calls the rest of the colony to dive at the target', { cd: 4, dmg: 26, range: [0, 500], color: '#f43f5e', status: 'bleed', sdur: 1.4, timing: U }, 'bat_swarm', [su(0.15, 1.0, 'bat', 4, { homing: true })], { ultimate: true })),
    finisher: { name: 'Drained', style: 'drain', color: '#f43f5e', description: 'The flock finishes the job' },
  }),
  spore_puff: mon({
    id: 'spore_puff', name: 'Spore Puff', title: 'Walking Mushroom', role: 'Toxic Swarm Fungus', body: 'fungus', tier: 'basic', category: 'basic', personality: 'cowardly', policy: 'kiter', swarm: true,
    about: 'A waddling toadstool that sneezes poison clouds and plants little copies of itself in the dirt.',
    hp: 200, speed: 190, basic: [8, 64, 1.15], mass: 0.6, scale: 0.6, colors: ['#be185d', '#fef3c7', '#a3e635', '#ecfccb'], weaponType: 'claws', accessories: ['moss', 'swamp_moss'], rangedBasicKind: 'spore_pod',
    chains: [
      [step('Cap Bonk', 'overhead', 1.0, 160, -120, 0.08), step('Spore Sneeze', 'shot', 0.95, 120, -80, 0.05, { status: 'poison', statusDuration: 0.8 }), step('Stem Shove', 'thrust', 1.2, 220, -140, 0.12)],
      [step('Root Trip', 'sweep', 1.0, 120, -220, 0.12), step('Puff Burst', 'burst', 1.15, 200, -140, 0.12, { aoeRadius: 60, status: 'poison', statusDuration: 0.8 })],
      [step('Gill Slap', 'backhand', 1.0, 180, -110, 0.08), step('Mycel Lash', 'claw', 1.1, 160, -130, 0.08)],
    ],
    specials: [
      reg(move('x_puff_spore_cloud', 'Sneeze Cloud', 'Sneezes a lingering cloud of poison spores at the target', { cd: 6, dmg: 14, range: [60, 320], color: '#a3e635', status: 'poison', sdur: 1.6 }, 'nm_blood_rain', [hz(0.2, 1.0, 'spore_cloud', { radius: 80, hazardDuration: 1.6 })])),
      reg(move('x_puff_sporeling', 'Sporelings', 'Pops two tiny spore-pods that waddle after foes', { cd: 7, dmg: 12, range: [0, 400], color: '#ecfccb', status: 'poison', sdur: 1 }, 'soul_wisps', [su(0.2, 1.0, 'spore_pod', 2, { homing: true })])),
    ],
    ultimate: reg(move('x_ult_puff_fairy_ring', 'Fairy Ring', 'Spreads a ring of mushrooms that spew spores around every foe', { cd: 4, dmg: 26, range: [0, 520], color: '#a3e635', status: 'sleep', sdur: 1.2, timing: U }, 'vine_snare', [rn(0.2, 1.0, 'spore_cloud', 1, { allEnemies: true, radius: 70, hazardDuration: 1.4 })], { ultimate: true })),
    finisher: { name: 'Mulched', style: 'bloom', color: '#a3e635', description: 'Becomes fertiliser for the next batch' },
  }),
  scrap_goblin: mon({
    id: 'scrap_goblin', name: 'Scrap Goblin', title: 'Junkyard Raider', role: 'Bomb-Tossing Skirmisher', body: 'goblin', tier: 'basic', category: 'basic', personality: 'chaotic', policy: 'kiter',
    about: 'A tin-helmeted goblin who builds bombs from whatever it found this morning, then throws them before checking what they do.',
    hp: 330, speed: 250, basic: [12, 80, 1.2], mass: 0.75, scale: 0.78, colors: ['#65a30d', '#44403c', '#facc15', '#fef08a'], weaponType: 'wrench', accessories: ['tool_belt', 'goggles_up'], rangedBasicKind: 'pebble',
    chains: [
      [step('Wrench Bonk', 'overhead', 1.0, 200, -130, 0.1), step('Junk Jab', 'thrust', 1.05, 200, -110, 0.08), step('Spanner Spin', 'spin', 1.2, 240, -170, 0.15)],
      [step('Pebble Flick', 'shot', 0.95, 140, -80, 0.05, { projCount: 2, projSpread: 0.2 }), step('Dirty Kick', 'kick', 1.1, 200, -150, 0.1)],
      [step('Bite', 'bite', 1.0, 160, -100, 0.06), step('Tin Bash', 'backhand', 1.15, 240, -140, 0.12, { status: 'daze', statusDuration: 0.5 })],
    ],
    specials: [
      re('backflip_scatter', 'Junk Scatter', 'Backflips away and sprays a fistful of scrap', { cd: 6, dmg: 22, range: [0, 240], color: '#facc15' }),
      reg(move('x_goblin_fizz_bomb', 'Fizz Bomb', 'Lobs a hissing bomb that bounces once and blows', { cd: 5.6, dmg: 24, range: [100, 420], color: '#fef08a', status: 'daze', sdur: 0.8 }, 'fireball_volley', [pj(0.2, 1.0, 'acid_flask', 1, { projSpeed: 440, gravity: 700, vfx: 'sparks' })])),
    ],
    ultimate: reg(move('x_ult_goblin_scrap_barrage', 'Scrap Barrage', 'Empties its whole sack: bombs, bolts and a frying pan rain on the target', { cd: 4, dmg: 46, range: [80, 520], color: '#facc15', status: 'daze', sdur: 1, timing: U }, 'meteor_call', [pj(0.2, 1.0, 'lava_bomb', 4, { fromSky: true, spacing: 40 })], { ultimate: true })),
    finisher: { name: 'Scrapped', style: 'scatter', color: '#facc15', description: 'Ends up in the junk pile with the rest' },
  }),
  // ============================================================ UNCOMMON
  mire_toad: mon({
    id: 'mire_toad', name: 'Mire Toad', title: 'Bog Gulper', role: 'Tongue-Lash Brute', body: 'slime', tier: 'specialist', category: 'heavy', personality: 'feral', policy: 'bruiser',
    about: 'A toad as big as a rain barrel that lashes its tongue across the swamp and belly-flops anything it drags in.',
    hp: 520, speed: 210, basic: [16, 90, 1.35], mass: 1.2, scale: 0.95, colors: ['#4d7c0f', '#1a2e05', '#bef264', '#ecfccb'], weaponType: 'tentacles', accessories: ['swamp_moss', 'water_drips'],
    chains: [
      [step('Tongue Snap', 'thrust', 1.0, 220, -120, 0.12, { rangeBonus: 30 }), step('Gulp Bite', 'bite', 1.15, 200, -140, 0.18), step('Belly Flop', 'slam', 1.35, 260, -260, 0.45, { aoeRadius: 80 })],
      [step('Webbed Slap', 'backhand', 1.0, 240, -140, 0.15), step('Bog Kick', 'kick', 1.15, 260, -200, 0.25)],
      [step('Mud Spit', 'shot', 0.95, 160, -90, 0.08, { status: 'frostbite', statusDuration: 0.8 }), step('Croak Burst', 'burst', 1.2, 300, -200, 0.3, { aoeRadius: 80, status: 'daze', statusDuration: 0.6 })],
    ],
    specials: [
      reg(move('x_toad_tongue_lash', 'Tongue Lash', 'Shoots its tongue out, grabs a foe and reels it in', { cd: 6.5, dmg: 26, range: [100, 380], color: '#bef264', status: 'root', sdur: 0.8 }, 'chain_hook', [te(0.1, 0.4, { window: 0.8, pullStrength: 520 }), gr(0.6, 0.6)])),
      reg(move('x_toad_belly_quake', 'Belly Quake', 'Leaps and belly-flops, sending a mud wave both ways', { cd: 7, dmg: 30, range: [0, 300], color: '#4d7c0f', status: 'knockdown', sdur: 1 }, 'gargoyle_drop', [lp(0.02, -560, 160), wv(0.55, 1.0, 'quake', { offsetX: 0, speed: 420, vfx: 'splash' })])),
      reg(move('x_toad_croak', 'Bog Croak', 'A booming croak that makes the ground ripple', { cd: 7.5, dmg: 18, range: [0, 220], color: '#ecfccb', status: 'daze', sdur: 1.2 }, 'fear_howl', [ro(0.2, 1.0, 'daze', 200, { vfx: 'splash', sfx: 'roar' })])),
    ],
    ultimate: reg(move('x_ult_toad_swamp_king', 'Swamp King', 'Swallows the nearest foe whole and spits it across the arena', { cd: 4, dmg: 60, range: [0, 160], color: '#bef264', status: 'poison', sdur: 1.4, timing: U }, 'kraken_crush', [gr(0.2, 0.6), sm(0.6, 0.4, 120, { vfx: 'splash' })], { ultimate: true })),
    finisher: { name: 'Gulped', style: 'devour', color: '#bef264', description: 'Swallowed with a satisfied croak' },
  }),
  ashfang_wolf: mon({
    id: 'ashfang_wolf', name: 'Ashfang Wolf', title: 'Cinder Pack Hunter', role: 'Pouncing Pack Beast', body: 'quadruped', tier: 'specialist', category: 'melee', personality: 'feral', policy: 'flanker',
    about: 'A grey wolf with ember-lit eyes that hunts burned forests in packs. It circles, howls, and goes for the legs.',
    hp: 470, speed: 300, basic: [15, 82, 1.15], mass: 0.95, scale: 0.85, colors: ['#57534e', '#1c1917', '#f97316', '#fed7aa'], weaponType: 'claws', accessories: ['fur_mantle', 'bone_charms'], surfaceTexture: 'weathered_leather',
    chains: [
      [step('Snap', 'bite', 1.0, 200, -120, 0.1), step('Rake', 'claw', 1.1, 220, -130, 0.14, { status: 'bleed', statusDuration: 0.8 }), step('Hamstring', 'sweep', 1.25, 160, -260, 0.3, { status: 'cripple', statusDuration: 0.8 })],
      [step('Lunge Bite', 'thrust', 1.05, 240, -140, 0.14, { rangeBonus: 20 }), step('Maul Shake', 'flurry', 1.0, 160, -100, 0.1, { hitCount: 3 })],
      [step('Pounce Kick', 'dropkick', 1.2, 300, -200, 0.3), step('Throat Rip', 'uppercut', 1.3, 200, -420, 0.45, { status: 'bleed', statusDuration: 1 })],
    ],
    specials: [
      re('pounce_maul', 'Ash Pounce', 'Leaps onto prey and mauls it', { cd: 6, dmg: 32, range: [80, 320], color: '#f97316', status: 'bleed', sdur: 1.4 }),
      re('fear_howl', 'Cinder Howl', 'A howl that panics nearby foes', { cd: 8, dmg: 10, range: [0, 240], color: '#fed7aa', status: 'fear', sdur: 1.2 }),
    ],
    ultimate: reg(move('x_ult_wolf_pack_call', 'Pack Call', 'Calls two shadow wolves that run the target down', { cd: 4, dmg: 54, range: [0, 520], color: '#f97316', status: 'bleed', sdur: 1.6, timing: U }, 'wolf_frenzy', [ro(0.05, 0, 'fear', 160, { vfx: 'embers' }), cl(0.25, 0.5), cl(0.45, 0.5)], { ultimate: true })),
    finisher: { name: 'Run Down', style: 'devour', color: '#f97316', description: 'The pack drags it off into the ash' },
  }),
  shardshell_crab: mon({
    id: 'shardshell_crab', name: 'Shardshell Crab', title: 'Crystal Pincer', role: 'Armoured Counter-Puncher', body: 'arachnid', tier: 'specialist', category: 'heavy', personality: 'stoic', policy: 'tank',
    about: 'A crab whose shell grew crystal in a cave of quartz. It blocks with one claw and snips with the other.',
    hp: 560, speed: 200, basic: [16, 84, 1.4], mass: 1.25, scale: 0.88, colors: ['#0891b2', '#164e63', '#a5f3fc', '#ecfeff'], weaponType: 'claws', accessories: ['barnacles', 'ice_crystals'], surfaceTexture: 'cryo_crystal',
    chains: [
      [step('Pinch', 'claw', 1.0, 220, -120, 0.12), step('Double Snip', 'flurry', 1.0, 180, -100, 0.1, { hitCount: 2 }), step('Shell Ram', 'thrust', 1.3, 320, -160, 0.35)],
      [step('Claw Guard Bash', 'counter', 1.2, 300, -180, 0.3), step('Crystal Cleave', 'overhead', 1.35, 360, -220, 0.45, { status: 'armor_break', statusDuration: 0.8 })],
      [step('Sideways Swipe', 'sweep', 1.05, 180, -260, 0.25), step('Spike Spin', 'spin', 1.2, 280, -200, 0.3)],
    ],
    specials: [
      re('guillotine_chop', 'Claw Guillotine', 'Raises one huge claw and snaps it shut on the target', { cd: 7, dmg: 40, range: [0, 140], color: '#a5f3fc', status: 'hemorrhage', sdur: 1.2 }),
      reg(move('x_crab_shell_guard', 'Shell Guard', 'Hunkers into its shell; any strike is clamped and answered', { cd: 7.5, dmg: 30, range: [0, 120], color: '#ecfeff', status: 'stun', sdur: 0.8 }, 'stone_gaze', [bf(0.02, { shield: 1.2 }), co(0.06, 0.9, { vfx: 'shards' })])),
      reg(move('x_crab_crystal_spray', 'Crystal Spray', 'Flicks shards of its shell in a wide fan', { cd: 6, dmg: 26, range: [60, 360], color: '#67e8f9', status: 'bleed', sdur: 1 }, 'backflip_scatter', [pj(0.2, 1.0, 'lens_shard', 5, { projSpread: 0.5, projSpeed: 560 })])),
    ],
    ultimate: reg(move('x_ult_crab_quartz_tide', 'Quartz Tide', 'Crystal spikes erupt from the floor in a rolling wave', { cd: 4, dmg: 60, range: [0, 520], color: '#a5f3fc', status: 'armor_break', sdur: 1.4, timing: U }, 'bone_eruption', [rn(0.15, 1.0, 'bone_spikes', 4, { atTarget: false, offsetX: 80, spacing: 90, stagger: 0.1, vfx: 'shards' })], { ultimate: true })),
    finisher: { name: 'Snipped', style: 'sever', color: '#a5f3fc', description: 'Clipped clean in two' },
  }),
  hexcap_goblin: mon({
    id: 'hexcap_goblin', name: 'Hexcap Goblin', title: 'Mushroom Witch', role: 'Totem & Hex Caster', body: 'goblin', tier: 'specialist', category: 'magic', personality: 'cowardly', policy: 'kiter',
    about: 'A goblin hedge-witch in a toadstool hat who hides behind totems and pelts foes with ghost lights.',
    hp: 430, speed: 230, basic: [14, 96, 1.3], mass: 0.8, scale: 0.82, colors: ['#7c3aed', '#3f6212', '#c4b5fd', '#ede9fe'], weaponType: 'staff', accessories: ['bone_charms', 'floating_runes'], rangedBasicKind: 'purple_orb',
    chains: [
      [step('Staff Poke', 'thrust', 1.0, 200, -110, 0.08), step('Hex Bolt', 'shot', 1.05, 160, -90, 0.06, { status: 'curse', statusDuration: 0.8 }), step('Toadstool Bonk', 'overhead', 1.2, 240, -160, 0.15)],
      [step('Curse Flick', 'backhand', 1.0, 220, -120, 0.1, { status: 'weakness', statusDuration: 0.8 }), step('Wisp Pop', 'burst', 1.2, 260, -160, 0.15, { aoeRadius: 70 })],
      [step('Spore Sweep', 'sweep', 1.05, 150, -240, 0.2), step('Hop Kick', 'kick', 1.1, 220, -150, 0.12)],
    ],
    specials: [
      re('totem_shock', 'Hex Totem', 'Plants a crooked totem that zaps foes nearby', { cd: 8, dmg: 30, range: [0, 260], color: '#c4b5fd', status: 'shock', sdur: 1 }),
      re('soul_wisps', 'Ghost Lights', 'Three homing will-o-wisps that curse', { cd: 6.5, dmg: 26, range: [90, 520], color: '#ede9fe', status: 'curse', sdur: 1.4 }),
    ],
    ultimate: reg(move('x_ult_hexcap_toadstool_ring', 'Hex Ring', 'Draws a hex circle around the target; it flares and curses everyone inside', { cd: 4, dmg: 50, range: [80, 520], color: '#7c3aed', status: 'curse', sdur: 2, timing: U }, 'totem_shock', [hz(0.15, 1.0, 'sigil_ring', { radius: 100, hazardDelay: 0.5, hazardDuration: 0.6 })], { ultimate: true })),
    finisher: { name: 'Hexed', style: 'banish', color: '#7c3aed', description: 'Turned into a very surprised toad' },
  }),
  lantern_wisp: mon({
    id: 'lantern_wisp', name: 'Lantern Wisp', title: 'Marsh Light', role: 'Floating Spark Zoner', body: 'floating_orb', tier: 'specialist', category: 'magic', personality: 'chaotic', policy: 'kiter', canFly: true,
    about: 'A ball of cold light that lures travellers off the path. It orbits sparks around itself and blinks away when cornered.',
    hp: 400, speed: 240, basic: [14, 100, 1.25], mass: 0.6, scale: 0.8, colors: ['#22d3ee', '#083344', '#67e8f9', '#cffafe'], weaponType: 'orb_eye', accessories: ['orbiting_orbs', 'fog_wisps'], rangedBasicKind: 'spark_orb',
    chains: [
      [step('Flicker Zap', 'shot', 1.0, 150, -90, 0.06, { status: 'shock', statusDuration: 0.5 }), step('Glow Pulse', 'burst', 1.1, 220, -140, 0.1, { aoeRadius: 60 }), step('Lure Lash', 'thrust', 1.2, 240, -140, 0.12, { rangeBonus: 20 })],
      [step('Cold Touch', 'claw', 1.0, 160, -110, 0.07, { status: 'frostbite', statusDuration: 0.6 }), step('Orbit Spin', 'spin', 1.15, 220, -160, 0.12)],
      [step('Blink Bump', 'backhand', 1.0, 200, -120, 0.08), step('Flare', 'uppercut', 1.2, 180, -360, 0.3, { status: 'blind', statusDuration: 0.6 })],
    ],
    specials: [
      re('static_halo', 'Spark Halo', 'Surrounds itself with zapping sparks', { cd: 7, dmg: 16, range: [0, 220], color: '#67e8f9', status: 'shock', sdur: 1 }),
      reg(move('x_wisp_will_o_lure', "Will-o'-Lure", 'Flickers away and leaves a lure light that drags foes toward it', { cd: 7.5, dmg: 22, range: [80, 400], color: '#cffafe', status: 'daze', sdur: 1 }, 'blink_ember', [bl(0.1, 0, 'away', { vfx: 'sparks' }), pl(0.35, 0.5, 320, { pullStrength: 420 }), ch(0.6, 0.5, 2, 'arc')])),
    ],
    ultimate: reg(move('x_ult_wisp_marsh_lights', 'Thousand Marsh Lights', 'The whole marsh lights up; sparks fall on every foe', { cd: 4, dmg: 50, range: [0, 640], color: '#22d3ee', status: 'shock', sdur: 1.4, timing: U }, 'static_halo', [pj(0.15, 1.0, 'spark_orb', 3, { fromSky: true, allEnemies: true, spacing: 40 })], { ultimate: true })),
    finisher: { name: 'Lost', style: 'banish', color: '#22d3ee', description: 'Follows the light into the marsh and never comes back' },
  }),
  silkfang_spider: mon({
    id: 'silkfang_spider', name: 'Silkfang Spider', title: 'Rafter Weaver', role: 'Web-Trap Ambusher', body: 'arachnid', tier: 'specialist', category: 'melee', personality: 'cowardly', policy: 'flanker',
    about: 'A long-legged spider that strings the arena with silk and drops onto whatever gets stuck.',
    hp: 450, speed: 270, basic: [15, 86, 1.2], mass: 0.9, scale: 0.85, colors: ['#1e1b4b', '#020617', '#e2e8f0', '#f8fafc'], weaponType: 'claws', accessories: ['spider_legs', 'thread_spools'], rangedBasicKind: 'web_net',
    chains: [
      [step('Fang Stab', 'bite', 1.0, 200, -110, 0.08, { status: 'poison', statusDuration: 0.8 }), step('Leg Rake', 'flurry', 1.1, 200, -130, 0.1, { hitCount: 2 }), step('Silk Yank', 'thrust', 1.2, 200, -120, 0.1, { pullX: 140 })],
      [step('Web Shot', 'shot', 0.95, 130, -80, 0.05, { status: 'frostbite', statusDuration: 0.6 }), step('Drop Bite', 'dropkick', 1.25, 260, -200, 0.25)],
      [step('Spinneret Sweep', 'sweep', 1.05, 150, -240, 0.2, { status: 'root', statusDuration: 0.4 }), step('Venom Flurry', 'flurry', 1.0, 140, -90, 0.06, { hitCount: 3, status: 'poison', statusDuration: 0.6 })],
    ],
    specials: [
      re('nm_bone_prison', 'Silk Cocoon', 'Wraps the target in a cage of silk', { cd: 8, dmg: 24, range: [80, 420], color: '#e2e8f0', status: 'root', sdur: 1.4 }),
      reg(move('x_spider_web_snare', 'Web Snare', 'Spits a web that sticks to the floor under the target', { cd: 6, dmg: 20, range: [80, 420], color: '#f8fafc', status: 'root', sdur: 1 }, 'vine_snare', [pj(0.1, 0.3, 'web_net', 1, { projSpeed: 520 }), hz(0.3, 0.7, 'web_snare', { radius: 70, hazardDuration: 1.6 })])),
      reg(move('x_spider_rafter_drop', 'Rafter Drop', 'Climbs out of sight and drops fang-first', { cd: 7, dmg: 28, range: [60, 400], color: '#a5b4fc', status: 'poison', sdur: 1.2 }, 'lich_dive', [bf(0.02, { stealth: 0.5 }), bl(0.35, 0, 'above'), sm(0.65, 1.0, 80, { atTarget: true })])),
    ],
    ultimate: reg(move('x_ult_spider_brood', 'Brood Burst', 'A sac bursts and a dozen spiderlings swarm the target', { cd: 4, dmg: 54, range: [0, 520], color: '#e2e8f0', status: 'poison', sdur: 1.6, timing: U }, 'nm_flesh_hook', [su(0.15, 1.0, 'crawler', 5, { homing: true })], { ultimate: true })),
    finisher: { name: 'Wrapped', style: 'erode', color: '#e2e8f0', description: 'Rolled up in silk for later' },
  }),
  // ============================================================ RARE
  moonhide_ravager: mon({
    id: 'moonhide_ravager', name: 'Moonhide Ravager', title: 'Midnight Shredder', role: 'Frenzied Beast Bruiser', body: 'werewolf', tier: 'specialist', category: 'melee', personality: 'feral', policy: 'rushdown',
    about: 'A hulking two-legged beast with a pelt the colour of moonlight on snow. It goes berserk under any light at all.',
    hp: 720, speed: 290, basic: [21, 92, 1.2], mass: 1.12, scale: 1.08, colors: ['#cbd5e1', '#1e293b', '#ef4444', '#fecaca'], weaponType: 'claws', accessories: ['fur_mantle', 'torn_trousers', 'chain_wrap'],
    chains: [
      [step('Swipe', 'claw', 1.0, 220, -130, 0.14), step('Cross Rake', 'claw', 1.1, 240, -150, 0.18, { hitCount: 2, status: 'bleed', statusDuration: 0.8 }), step('Gut Bite', 'bite', 1.25, 260, -180, 0.28, { lifestealRatio: 0.2 }), step('Moon Toss', 'uppercut', 1.4, 220, -560, 0.65)],
      [step('Shoulder Barge', 'thrust', 1.1, 320, -160, 0.3), step('Pounce Slam', 'slam', 1.35, 260, -320, 0.55, { aoeRadius: 80 })],
      [step('Feral Flurry', 'flurry', 0.95, 160, -100, 0.1, { hitCount: 4 }), step('Back Rake', 'backhand', 1.2, 300, -180, 0.3), step('Howling Spin', 'spin', 1.3, 300, -220, 0.4)],
    ],
    specials: [
      re('wolf_frenzy', 'Moon Frenzy', 'A whirlwind of claws', { cd: 6.5, dmg: 42, range: [0, 120], color: '#ef4444', status: 'hemorrhage', sdur: 1.4 }),
      re('scythe_reap', 'Moon Rend', 'One huge reaping swipe that drinks blood', { cd: 7, dmg: 44, range: [0, 145], color: '#fecaca', status: 'soul_drain', sdur: 1.4 }),
      reg(move('x_ravager_moonlit_leap', 'Moonlit Leap', 'Bounds off the wall of the arena and comes down claws-first', { cd: 7, dmg: 40, range: [100, 420], color: '#e2e8f0', status: 'bleed', sdur: 1.2 }, 'pounce_maul', [lp(0.02, -620, 420), sl(0.55, 0.6, 'claw', 110, { offsetY: 10 }), sm(0.7, 0.4, 90)])),
    ],
    ultimate: re('ult_blood_moon', 'Blood Moon Hunt', 'Drops to all fours and blitzes from foe to foe, mauling each one in turn', { cd: 4, dmg: 100, range: [0, 700], color: '#ef4444', status: 'hemorrhage', sdur: 2, timing: U }),
    finisher: { name: 'Moonlit Feast', style: 'devour', color: '#ef4444', description: 'Torn apart under a cold moon' },
  }),
  mazehorn_brute: mon({
    id: 'mazehorn_brute', name: 'Mazehorn Brute', title: 'Labyrinth Bull', role: 'Charging Heavy', body: 'minotaur', tier: 'elite', category: 'heavy', personality: 'feral', policy: 'juggernaut',
    about: 'A bull-headed giant that has been lost in a stone maze so long it has forgotten there is an outside. It charges every wall it sees, including you.',
    hp: 800, speed: 240, basic: [23, 100, 1.45], mass: 1.9, scale: 1.2, colors: ['#b45309', '#291509', '#f59e0b', '#fde68a'], weaponType: 'greataxe', accessories: ['nose_ring', 'belt_plate', 'chain_wrap'],
    chains: [
      [step('Horn Hook', 'thrust', 1.0, 280, -160, 0.25), step('Axe Chop', 'overhead', 1.2, 340, -200, 0.4), step('Hoof Stomp', 'slam', 1.35, 220, -360, 0.6, { aoeRadius: 90, status: 'knockdown', statusDuration: 0.8 })],
      [step('Axe Sweep', 'sweep', 1.1, 200, -320, 0.45), step('Bull Spin', 'spin', 1.3, 360, -240, 0.5)],
      [step('Head Butt', 'backhand', 1.05, 320, -180, 0.3, { status: 'daze', statusDuration: 0.6 }), step('Gore Toss', 'uppercut', 1.45, 240, -600, 0.8)],
    ],
    specials: [
      re('bull_stampede', 'Maze Charge', 'Lowered-horn charge that runs foes over', { cd: 6.5, dmg: 36, range: [80, 340], color: '#f59e0b', status: 'stun', sdur: 1 }),
      re('minotaur_quake', 'Labyrinth Quake', 'Hoof stomp that sends a fissure forward', { cd: 7, dmg: 36, range: [0, 400], color: '#b45309', status: 'knockdown', sdur: 1.2 }),
      re('bull_toss', 'Horn Toss', 'Hooks a foe on its horns and flings it skyward', { cd: 7.5, dmg: 34, range: [0, 120], color: '#fde68a', status: 'cripple', sdur: 1.4 }),
    ],
    ultimate: re('ult_labyrinth', 'Labyrinth Rampage', 'Bellows and charges wall-to-wall three times, goring everything in the way', { cd: 4, dmg: 92, range: [0, 900], color: '#f59e0b', status: 'stun', sdur: 1.4, timing: U }),
    finisher: { name: 'Gored', style: 'impale', color: '#f59e0b', description: 'Carried into the maze on its horns' },
  }),
  cinder_golem: mon({
    id: 'cinder_golem', name: 'Cinder Golem', title: 'Forge-Heart', role: 'Lava Zone Heavy', body: 'magma', tier: 'elite', category: 'heavy', personality: 'stoic', policy: 'juggernaut',
    about: 'A slag-heap from a dead foundry that cooled into a body and never cooled down inside. Everything it touches starts to burn.',
    hp: 820, speed: 200, basic: [23, 98, 1.55], mass: 2.0, scale: 1.18, colors: ['#fb923c', '#1c1917', '#ef4444', '#fed7aa'], weaponType: 'gauntlets', accessories: ['lava_cracks', 'obsidian_spikes'], surfaceTexture: 'magma_crust',
    chains: [
      [step('Slag Punch', 'thrust', 1.0, 280, -150, 0.25, { status: 'burn', statusDuration: 0.8 }), step('Cinder Hook', 'backhand', 1.15, 320, -180, 0.35), step('Magma Slam', 'slam', 1.4, 240, -340, 0.6, { aoeRadius: 100, status: 'burn', statusDuration: 1 })],
      [step('Ember Spit', 'shot', 1.0, 180, -100, 0.15, { projCount: 2, projSpread: 0.2 }), step('Furnace Burst', 'burst', 1.3, 360, -240, 0.5, { aoeRadius: 110 })],
      [step('Molten Sweep', 'sweep', 1.1, 200, -320, 0.45), step('Crucible Overhead', 'overhead', 1.45, 420, -220, 0.75)],
    ],
    specials: [
      re('magma_eruption', 'Eruption', 'Lava geysers burst beneath enemies', { cd: 7.5, dmg: 36, range: [80, 440], color: '#ef4444', status: 'hellfire', sdur: 1.4 }),
      re('meteor_toss', 'Molten Boulder', 'Lobs a lava boulder that leaves a burning pool', { cd: 7, dmg: 34, range: [120, 500], color: '#fb923c', status: 'burn', sdur: 1.6 }),
      re('flame_jet', 'Furnace Vent', 'Opens its chest and vents a cone of fire', { cd: 6.5, dmg: 36, range: [0, 180], color: '#f97316', status: 'burn', sdur: 1.6 }),
    ],
    ultimate: re('ult_caldera', 'Caldera Burst', 'Cracks open its own core: the arena floods with lava geysers and falling slag', { cd: 4, dmg: 90, range: [0, 640], color: '#ef4444', status: 'hellfire', sdur: 1.6, timing: U }),
    finisher: { name: 'Slagged', style: 'incinerate', color: '#ef4444', description: 'Melted into the forge floor' },
  }),
  mossback_golem: mon({
    id: 'mossback_golem', name: 'Mossback Golem', title: 'Old Wall', role: 'Overgrown Tank', body: 'golem', tier: 'elite', category: 'heavy', personality: 'stoic', policy: 'tank',
    about: 'A ruined castle wall that got up one spring, moss and flowers and all. It is slow, patient, and grows thorns where it is hit.',
    hp: 900, speed: 190, basic: [22, 100, 1.6], mass: 2.1, scale: 1.2, colors: ['#57534e', '#1c1917', '#4ade80', '#bbf7d0'], weaponType: 'gauntlets', accessories: ['moss', 'cracks'], surfaceTexture: 'chiseled_stone',
    chains: [
      [step('Boulder Fist', 'uppercut', 1.0, 300, -150, 0.3), step('Wall Swing', 'backhand', 1.2, 340, -180, 0.4), step('Rubble Drop', 'slam', 1.4, 240, -340, 0.6, { aoeRadius: 100 })],
      [step('Thorn Grab', 'claw', 1.05, 220, -140, 0.2, { status: 'bleed', statusDuration: 0.8 }), step('Root Uppercut', 'uppercut', 1.35, 220, -520, 0.6)],
      [step('Moss Sweep', 'sweep', 1.1, 200, -300, 0.4, { status: 'root', statusDuration: 0.5 }), step('Keystone Burst', 'burst', 1.3, 360, -220, 0.5, { aoeRadius: 110 })],
    ],
    specials: [
      re('natures_bloom', 'Spring Moss', 'A ring of flowers blooms around it and slowly mends it and its allies', { cd: 12, dmg: 0, range: [0, 220], color: '#4ade80' }),
      re('thorn_wall', 'Briar Rampart', 'Raises a hedge of thorns that shreds anyone crossing it', { cd: 8, dmg: 40, range: [60, 300], color: '#65a30d', status: 'bleed', sdur: 1.6 }),
      reg(move('x_mossback_landslide', 'Landslide', 'Shrugs a shoulder and the rubble on its back pours forward', { cd: 7, dmg: 38, range: [60, 380], color: '#a8a29e', status: 'knockdown', sdur: 1 }, 'colossus_throw', [pj(0.2, 0.6, 'rubble', 4, { projSpread: 0.4, projSpeed: 480, gravity: 800 }), hz(0.45, 0.4, 'rubble_field', { radius: 110, hazardDuration: 1.8 })])),
    ],
    ultimate: re('ult_grove', 'Wild Grove Awakening', 'The arena erupts into an ancient forest: roots bind, spores choke, and thorns cut', { cd: 4, dmg: 96, range: [0, 620], color: '#4ade80', status: 'root', sdur: 1.6, timing: U }),
    finisher: { name: 'Overgrown Ruin', style: 'bloom', color: '#4ade80', description: 'Buried under moss and stone' },
  }),
  lidless_watcher: mon({
    id: 'lidless_watcher', name: 'Lidless Watcher', title: 'The Eye That Never Blinks', role: 'Floating Beam Zoner', body: 'floating_orb', tier: 'elite', category: 'magic', personality: 'stoic', policy: 'kiter', canFly: true,
    about: 'A floating eye the size of a carriage wheel, ringed with smaller eyes on stalks. It watches, and then it fires.',
    hp: 760, speed: 210, basic: [20, 120, 1.4], mass: 1.5, scale: 1.12, colors: ['#a855f7', '#1e1b4b', '#e879f9', '#f5d0fe'], weaponType: 'orb_eye', accessories: ['eye_stalks', 'void_rings'], rangedBasicKind: 'eyebeam_bolt',
    chains: [
      [step('Stalk Lash', 'thrust', 1.0, 220, -120, 0.12, { rangeBonus: 20 }), step('Glare Bolt', 'shot', 1.05, 180, -90, 0.08, { status: 'daze', statusDuration: 0.5 }), step('Lens Burst', 'burst', 1.3, 320, -200, 0.4, { aoeRadius: 90 })],
      [step('Blink Bump', 'backhand', 1.05, 260, -150, 0.2), step('Gaze Sweep', 'sweep', 1.2, 180, -280, 0.35, { status: 'blind', statusDuration: 0.6 })],
      [step('Iris Spin', 'spin', 1.1, 260, -180, 0.25), step('Pupil Drop', 'slam', 1.35, 220, -320, 0.5, { aoeRadius: 80 })],
    ],
    specials: [
      re('eyebeam', 'Disintegration Ray', 'Sweeping eye-ray', { cd: 7.5, dmg: 46, range: [100, 560], color: '#e879f9', status: 'curse', sdur: 1.4 }),
      re('beholder_wisps', 'Lesser Eyes', 'Detaches homing eyes that seek and blind', { cd: 7, dmg: 28, range: [90, 520], color: '#f5d0fe', status: 'blind', sdur: 1.2 }),
      re('void_vortex', 'Pupil Singularity', 'Gravity well that pulls foes in before bursting', { cd: 8.5, dmg: 40, range: [80, 380], color: '#a855f7', status: 'silence', sdur: 1.4 }),
    ],
    ultimate: re('ult_singularity_gaze', 'Eye of the Abyss', 'Opens its central eye fully: a world-wide ray sweeps the arena', { cd: 4, dmg: 96, range: [0, 900], color: '#e879f9', status: 'silence', sdur: 1.6, timing: U }),
    finisher: { name: 'Unseen', style: 'disintegrate', color: '#e879f9', description: 'Looked at until there is nothing left' },
  }),
  spirestone_gargoyle: mon({
    id: 'spirestone_gargoyle', name: 'Spirestone Gargoyle', title: 'Rooftop Sentinel', role: 'Diving Stone Flyer', body: 'winged_fiend', tier: 'elite', category: 'heavy', personality: 'stoic', policy: 'bruiser', canFly: true,
    about: 'A grinning rooftop carving that peels itself off the cathedral when the bells stop. It dives like a dropped bell.',
    hp: 780, speed: 230, basic: [21, 96, 1.4], mass: 1.5, scale: 1.1, colors: ['#9ca3af', '#374151', '#a855f7', '#e9d5ff'], weaponType: 'claws', accessories: ['stone_wings', 'moss', 'cracks'], surfaceTexture: 'chiseled_stone',
    chains: [
      [step('Stone Claw', 'claw', 1.0, 240, -140, 0.2), step('Wing Bash', 'backhand', 1.15, 300, -170, 0.3), step('Gutter Slam', 'slam', 1.35, 240, -340, 0.55, { aoeRadius: 90 })],
      [step('Spire Kick', 'dropkick', 1.2, 340, -220, 0.45), step('Grotesque Bite', 'bite', 1.3, 260, -200, 0.4, { status: 'stun', statusDuration: 0.5 })],
      [step('Granite Sweep', 'sweep', 1.1, 200, -300, 0.4), step('Bell Spin', 'spin', 1.25, 320, -220, 0.45)],
    ],
    specials: [
      re('stone_gaze', 'Petrifying Stare', 'Turns foes in front to stone', { cd: 8, dmg: 30, range: [0, 300], color: '#e9d5ff', status: 'stun', sdur: 1 }),
      re('gargoyle_drop', 'Spire Dive', 'Launches skyward then crashes down on the target', { cd: 7, dmg: 44, range: [80, 380], color: '#a855f7', status: 'knockdown', sdur: 1.2 }),
      re('wing_gust', 'Wing Gust', 'Massive wingbeat blasting foes away', { cd: 6.5, dmg: 30, range: [0, 260], color: '#d1d5db' }),
    ],
    ultimate: re('ult_cathedral', 'Cathedral Collapse', 'Summons a falling cathedral of stone pillars that petrify and crush', { cd: 4, dmg: 96, range: [0, 600], color: '#a855f7', status: 'stun', sdur: 1.4, timing: U }),
    finisher: { name: 'Set in Stone', style: 'petrify', color: '#a855f7', description: 'Becomes one more carving on the roof' },
  }),
  hollow_stalker: mon({
    id: 'hollow_stalker', name: 'Hollow Stalker', title: 'The Thing in the Treeline', role: 'Trap-Laying Horror', body: 'nm_stalker', tier: 'elite', category: 'melee', personality: 'stoic', policy: 'flanker',
    about: 'Too tall, too thin, and always just at the edge of the lamplight. It sets jaw-traps in the dark and waits.',
    hp: 700, speed: 270, basic: [21, 104, 1.3], mass: 1.1, scale: 1.12, colors: ['#1f2937', '#030712', '#f43f5e', '#fecdd3'], weaponType: 'claws', accessories: ['tattered_cape', 'chain_wrap'], headStyle: 'nm_lantern_cage', surfaceTexture: 'shadow_mist',
    chains: [
      [step('Long Reach', 'thrust', 1.0, 240, -130, 0.15, { rangeBonus: 30 }), step('Hook Claw', 'claw', 1.15, 260, -150, 0.2, { status: 'bleed', statusDuration: 0.8 }), step('Snap Neck', 'backhand', 1.35, 340, -200, 0.45)],
      [step('Twitch Flurry', 'flurry', 0.95, 160, -100, 0.1, { hitCount: 3 }), step('Treeline Drop', 'dropkick', 1.3, 320, -220, 0.45)],
      [step('Low Sweep', 'sweep', 1.1, 180, -300, 0.35, { status: 'cripple', statusDuration: 0.6 }), step('Lantern Swing', 'spin', 1.25, 300, -220, 0.4, { status: 'fear', statusDuration: 0.5 })],
    ],
    specials: [
      re('nm_abyssal_maw', 'Jaw Trap', 'Sets a spring-jawed trap that snaps on contact', { cd: 8, dmg: 38, range: [60, 360], color: '#f43f5e', status: 'root', sdur: 1.4 }),
      re('nm_maddening_gaze', 'Lantern Stare', 'Its lantern-eye fires a ray that maddens', { cd: 7, dmg: 32, range: [100, 520], color: '#fecdd3', status: 'daze', sdur: 1.2 }),
      re('dread_harvest', 'Thrown Sickle', 'Hurls a spinning sickle that cuts out and back', { cd: 6.5, dmg: 34, range: [110, 520], color: '#f87171', status: 'bleed', sdur: 1.4 }),
    ],
    ultimate: re('ult_echoes', 'Treeline Echoes', 'A dozen of its silhouettes step out of the dark around every enemy and strike as one', { cd: 4, dmg: 94, range: [0, 720], color: '#f43f5e', status: 'shadow_bind', sdur: 1.6, timing: U }),
    finisher: { name: 'Taken', style: 'banish', color: '#f43f5e', description: 'Dragged backwards into the trees' },
  }),
  grave_wraith: mon({
    id: 'grave_wraith', name: 'Grave Wraith', title: 'Bell-Tower Wail', role: 'Soul-Draining Spirit', body: 'nm_wraith', tier: 'elite', category: 'magic', personality: 'cowardly', policy: 'kiter', canFly: true,
    about: 'A shroud with nobody in it that drifts out of the bell tower at midnight, singing. The song takes a little of you with it.',
    hp: 660, speed: 250, basic: [20, 110, 1.35], mass: 0.9, scale: 1.08, colors: ['#e2e8f0', '#1e293b', '#34d399', '#a7f3d0'], weaponType: 'scythe', accessories: ['lace_veil', 'fog_wisps'], headStyle: 'nm_weeping_veil', surfaceTexture: 'cursed_silk', rangedBasicKind: 'soul_skull',
    chains: [
      [step('Cold Grasp', 'claw', 1.0, 200, -120, 0.1, { status: 'soul_drain', statusDuration: 0.8 }), step('Shroud Lash', 'thrust', 1.1, 240, -130, 0.15, { rangeBonus: 20 }), step('Wail Burst', 'burst', 1.3, 320, -200, 0.35, { aoeRadius: 100, status: 'fear', statusDuration: 0.5 })],
      [step('Scythe Hook', 'slash', 1.05, 220, -140, 0.15), step('Grave Sweep', 'sweep', 1.25, 180, -300, 0.4)],
      [step('Soul Bolt', 'shot', 1.0, 160, -90, 0.08), step('Drifting Spin', 'spin', 1.2, 260, -180, 0.3, { lifestealRatio: 0.2 })],
    ],
    specials: [
      re('nm_screaming_choir', 'Midnight Lament', 'A shrieking lamentation ring that terrifies', { cd: 8, dmg: 30, range: [0, 230], color: '#a7f3d0', status: 'fear', sdur: 1.2 }),
      re('nm_soul_harvest', 'Soul Toll', 'Rips spirit essence from foes to mend itself', { cd: 8.5, dmg: 32, range: [55, 320], color: '#34d399', status: 'soul_drain', sdur: 1.4 }),
      re('bone_eruption', 'Graveyard Spikes', 'Jagged spectral bones erupt beneath enemies', { cd: 7.5, dmg: 38, range: [80, 420], color: '#e2e8f0', status: 'hemorrhage', sdur: 1.2 }),
    ],
    ultimate: re('ult_final_toll', 'The Final Toll', 'A spectral bell tolls; every marked soul is torn free and feeds the wraith', { cd: 4, dmg: 90, range: [0, 520], color: '#34d399', status: 'soul_drain', sdur: 1.6, timing: U }),
    finisher: { name: 'Tolled', style: 'drain', color: '#34d399', description: 'The bell rings once more and the soul goes with it' },
  }),
  // ============================================================ EPIC
  fen_hydra: mon({
    id: 'fen_hydra', name: 'Fen Hydra', title: 'Three-Headed Bog', role: 'Venom-Spitting Colossus', body: 'hydra', tier: 'elite', category: 'heavy', personality: 'feral', policy: 'juggernaut',
    about: 'A three-headed serpent the colour of fen water. Cut one head and two more grow back angrier.',
    hp: 1000, speed: 200, basic: [25, 110, 1.5], mass: 2.1, scale: 1.26, colors: ['#2dd4bf', '#042f2e', '#84cc16', '#d9f99d'], weaponType: 'breath_maw', accessories: ['swamp_moss', 'scale_ridges'], surfaceTexture: 'dragon_scales',
    chains: [
      [step('Left Head Bite', 'bite', 1.0, 260, -150, 0.25, { status: 'poison', statusDuration: 0.8 }), step('Right Head Bite', 'bite', 1.1, 280, -160, 0.3), step('Center Head Slam', 'slam', 1.4, 260, -360, 0.6, { aoeRadius: 100 })],
      [step('Venom Spit', 'shot', 1.0, 180, -100, 0.15, { projCount: 3, projSpread: 0.25, status: 'poison', statusDuration: 0.8 }), step('Tail Lash', 'sweep', 1.25, 220, -320, 0.5)],
      [step('Neck Coil', 'spin', 1.15, 320, -220, 0.4), step('Triple Strike', 'flurry', 1.1, 200, -140, 0.2, { hitCount: 3 })],
    ],
    specials: [
      re('hydra_barrage', 'Venom Barrage', 'Each head spits venom', { cd: 6.5, dmg: 40, range: [90, 480], color: '#84cc16', status: 'poison', sdur: 1.6 }),
      re('hydra_cone', 'Triple Breath', 'Three streams of corrosive breath', { cd: 7, dmg: 46, range: [0, 200], color: '#d9f99d', status: 'acid', sdur: 1.4 }),
      re('hydra_regen', 'Regrowth', 'Regrows a head and mends heavily', { cd: 14, dmg: 0, range: [0, 200], color: '#2dd4bf' }),
    ],
    ultimate: re('ult_nine_fangs', 'Nine Fang Deluge', 'Sprouts six more heads; a deluge of venom floods the arena', { cd: 4, dmg: 112, range: [0, 640], color: '#84cc16', status: 'acid', sdur: 1.6, timing: U }),
    finisher: { name: 'Three Bites', style: 'devour', color: '#84cc16', description: 'Each head takes its share' },
  }),
  trench_kraken: mon({
    id: 'trench_kraken', name: 'Trench Kraken', title: 'Ship-Breaker', role: 'Grappling Tentacle Heavy', body: 'kraken', tier: 'elite', category: 'heavy', personality: 'feral', policy: 'bruiser',
    about: 'A deep-sea kraken dragged up in a whaler\'s net. It has been breaking things ever since to get back home.',
    hp: 1020, speed: 205, basic: [25, 112, 1.5], mass: 1.95, scale: 1.24, colors: ['#38bdf8', '#0c4a6e', '#22d3ee', '#cffafe'], weaponType: 'tentacles', accessories: ['barnacles', 'tentacle_frills'],
    chains: [
      [step('Tentacle Slap', 'backhand', 1.0, 280, -150, 0.25), step('Sucker Grip', 'claw', 1.15, 220, -140, 0.2, { pullX: 160 }), step('Coil Squeeze', 'burst', 1.35, 300, -220, 0.5, { aoeRadius: 90, status: 'cripple', statusDuration: 0.8 })],
      [step('Ink Squirt', 'shot', 1.0, 160, -90, 0.1, { status: 'blind', statusDuration: 0.6 }), step('Beak Bite', 'bite', 1.3, 260, -200, 0.4)],
      [step('Arm Sweep', 'sweep', 1.15, 220, -320, 0.45), step('Undertow Slam', 'slam', 1.45, 260, -380, 0.7, { aoeRadius: 110 })],
    ],
    specials: [
      re('kraken_crush', 'Coil Crush', 'Wraps and crushes the nearest foe', { cd: 8, dmg: 56, range: [0, 150], color: '#22d3ee', status: 'cripple', sdur: 1.4 }),
      re('kraken_hook', 'Trench Hook', 'Barbed tentacle that drags prey close', { cd: 6.5, dmg: 34, range: [120, 480], color: '#38bdf8', status: 'root', sdur: 1 }),
      re('kraken_storm', 'Brine Tempest', 'Calls a storm of brine and lightning over the target', { cd: 8, dmg: 48, range: [90, 500], color: '#cffafe', status: 'shock', sdur: 1.2 }),
    ],
    ultimate: re('ult_maelstrom', 'Maelstrom', 'Opens a whirlpool across the floor that drags everything into its beak', { cd: 4, dmg: 116, range: [0, 640], color: '#22d3ee', status: 'root', sdur: 1.6, timing: U }),
    finisher: { name: 'Pulled Under', style: 'devour', color: '#22d3ee', description: 'Dragged down to the trench' },
  }),
  sinew_crawler: mon({
    id: 'sinew_crawler', name: 'Sinew Crawler', title: 'The Stitched Thing', role: 'Hooking Horror', body: 'nm_crawler', tier: 'elite', category: 'melee', personality: 'chaotic', policy: 'flanker',
    about: 'A low, many-limbed horror sewn together from things that should not have been. It hooks you, reels you, and stitches.',
    hp: 900, speed: 260, basic: [24, 104, 1.35], mass: 1.35, scale: 1.16, colors: ['#7f1d1d', '#1c0f13', '#f43f5e', '#fecdd3'], weaponType: 'sewing_shears', accessories: ['stitches', 'spider_legs', 'thread_spools'], headStyle: 'nm_stitch_mask', surfaceTexture: 'flayed_flesh',
    chains: [
      [step('Shear Snip', 'slash', 1.0, 240, -130, 0.15, { status: 'bleed', statusDuration: 0.8 }), step('Needle Stab', 'thrust', 1.1, 260, -140, 0.2, { hitCount: 2 }), step('Stitch Pull', 'claw', 1.3, 220, -160, 0.3, { pullX: 180 })],
      [step('Limb Flurry', 'flurry', 1.0, 160, -100, 0.12, { hitCount: 4 }), step('Crawl Pounce', 'dropkick', 1.35, 340, -220, 0.5)],
      [step('Thread Whip', 'sweep', 1.15, 200, -300, 0.4, { status: 'root', statusDuration: 0.4 }), step('Seam Burst', 'burst', 1.35, 320, -240, 0.5, { aoeRadius: 90, status: 'hemorrhage', statusDuration: 0.8 })],
    ],
    specials: [
      re('nm_flesh_hook', 'Sinew Hook', 'Throws a flesh hook that reels prey in', { cd: 6.5, dmg: 36, range: [120, 480], color: '#f43f5e', status: 'bleed', sdur: 1.4 }),
      re('nm_tendril_impale', 'Tendril Impale', 'Tendrils burst from the ground beneath foes', { cd: 7.5, dmg: 50, range: [80, 440], color: '#fecdd3', status: 'hemorrhage', sdur: 1.4 }),
      reg(move('x_crawler_stitch_up', 'Stitch Up', 'Threads a line through every foe nearby and pulls it tight', { cd: 8, dmg: 44, range: [0, 300], color: '#fda4af', status: 'root', sdur: 1 }, 'nm_bone_prison', [ch(0.1, 0.5, 4, 'whisper', { vfx: 'chains' }), pl(0.5, 0.5, 300, { allEnemies: true, pullStrength: 520 })])),
    ],
    ultimate: re('ult_sinew_cocoon', 'Sinew Cocoon', 'Threads shoot across the arena, stitching every foe into a writhing cocoon', { cd: 4, dmg: 112, range: [0, 640], color: '#f43f5e', status: 'root', sdur: 1.6, timing: U }),
    finisher: { name: 'Sewn Shut', style: 'erode', color: '#f43f5e', description: 'Stitched into the Crawler\'s collection' },
  }),
  bile_maw: mon({
    id: 'bile_maw', name: 'Bile Maw', title: 'Hunger With Legs', role: 'Devouring Juggernaut', body: 'nm_maw_horror', tier: 'elite', category: 'heavy', personality: 'feral', policy: 'juggernaut',
    about: 'A walking mouth wrapped around a stomach that is never full. Its ribs open like a gate and close like a trap.',
    hp: 1060, speed: 195, basic: [26, 100, 1.55], mass: 2.3, scale: 1.28, colors: ['#881337', '#1f070e', '#fb7185', '#fecdd3'], weaponType: 'eldritch_maw', accessories: ['rib_jaw', 'stitches', 'chain_wrap'], headStyle: 'nm_flayed_skull', surfaceTexture: 'flayed_flesh',
    chains: [
      [step('Jaw Snap', 'bite', 1.0, 280, -160, 0.3, { lifestealRatio: 0.2 }), step('Rib Rake', 'claw', 1.2, 300, -170, 0.35), step('Gut Slam', 'slam', 1.45, 260, -360, 0.65, { aoeRadius: 100 })],
      [step('Bile Spew', 'shot', 1.0, 180, -100, 0.15, { status: 'acid', statusDuration: 0.8 }), step('Gorge Burst', 'burst', 1.35, 340, -240, 0.55, { aoeRadius: 110 })],
      [step('Belly Barge', 'thrust', 1.15, 360, -180, 0.45), step('Swallow Toss', 'uppercut', 1.5, 240, -580, 0.8)],
    ],
    specials: [
      re('nm_void_possess', 'Possession', 'Seizes a foe from within, turning its limbs against it', { cd: 9, dmg: 30, range: [80, 400], color: '#fecdd3', status: 'nightmare', sdur: 1.4 }),
      re('devour_lunge', 'Devouring Lunge', 'Lurches forward, swallowing a foe and spitting it out', { cd: 7, dmg: 40, range: [0, 160], color: '#fb7185', status: 'acid', sdur: 1.2 }),
      re('bile_geyser', 'Bile Geyser', 'Spews a corrosive geyser that pools on the floor', { cd: 7.5, dmg: 36, range: [80, 420], color: '#a3e635', status: 'acid', sdur: 1.4 }),
    ],
    ultimate: re('ult_endless_hunger', 'Endless Hunger', 'Its chest opens wide and inhales the arena, chewing whatever reaches it', { cd: 4, dmg: 116, range: [0, 520], color: '#fb7185', status: 'acid', sdur: 1.6, timing: U }),
    finisher: { name: 'Eaten', style: 'devour', color: '#fb7185', description: 'Gone in one gulp' },
  }),
  rimebone_wyrm: mon({
    id: 'rimebone_wyrm', name: 'Rimebone Wyrm', title: 'Glacier Carcass', role: 'Frost-Breath Dragon', body: 'dragon', tier: 'elite', category: 'magic', personality: 'proud', policy: 'bruiser', canFly: true,
    about: 'The skeleton of a dragon that froze in a glacier and thawed out wrong. Its breath stops hearts and rivers.',
    hp: 980, speed: 215, basic: [24, 112, 1.5], mass: 2.0, scale: 1.26, colors: ['#7dd3fc', '#0f172a', '#38bdf8', '#e0f2fe'], weaponType: 'breath_maw', accessories: ['bone_wings', 'ice_crystals'], surfaceTexture: 'necrotic_bone', rangedBasicKind: 'ice_lance',
    chains: [
      [step('Bone Bite', 'bite', 1.0, 260, -150, 0.25, { status: 'frostbite', statusDuration: 0.8 }), step('Claw Rake', 'claw', 1.15, 280, -160, 0.3), step('Tail Club', 'spin', 1.35, 240, -340, 0.55)],
      [step('Frost Spit', 'shot', 1.0, 180, -100, 0.15, { status: 'frostbite', statusDuration: 0.8 }), step('Wing Buffet', 'burst', 1.3, 360, -240, 0.5, { aoeRadius: 110 })],
      [step('Rib Crush', 'slam', 1.3, 260, -340, 0.55, { aoeRadius: 90 }), step('Skyward Snap', 'uppercut', 1.45, 240, -560, 0.75, { status: 'freeze', statusDuration: 0.5 })],
    ],
    specials: [
      re('ice_breath', 'Grave Frost Breath', 'Freezing breath cone', { cd: 7, dmg: 40, range: [0, 210], color: '#38bdf8', status: 'freeze', sdur: 1 }),
      re('lich_spikes', 'Ossuary Spikes', 'Bone and ice spikes erupt under enemies', { cd: 7.5, dmg: 42, range: [80, 460], color: '#e0f2fe', status: 'frostbite', sdur: 1.4 }),
      re('lich_dive', 'Frostwyrm Dive', 'Soars up and crashes down', { cd: 7.5, dmg: 46, range: [90, 380], color: '#7dd3fc', status: 'freeze', sdur: 0.8 }),
    ],
    ultimate: re('ult_frostwyrm', 'Frostwyrm Cataclysm', 'Circles overhead and blankets the arena in a killing glacier breath', { cd: 4, dmg: 108, range: [0, 900], color: '#38bdf8', status: 'freeze', sdur: 1.4, timing: U }),
    finisher: { name: 'Frozen Through', style: 'shatter', color: '#38bdf8', description: 'Frozen solid, then shattered by a wingbeat' },
  }),
  basalt_juggernaut: mon({
    id: 'basalt_juggernaut', name: 'Basalt Juggernaut', title: 'The Walking Quarry', role: 'Siege Golem', body: 'golem', tier: 'elite', category: 'heavy', personality: 'stoic', policy: 'juggernaut',
    about: 'A siege golem built to knock down castle walls, still following an order nobody remembers giving.',
    hp: 1100, speed: 180, basic: [27, 108, 1.65], mass: 2.4, scale: 1.3, colors: ['#3f3f46', '#09090b', '#f97316', '#fed7aa'], weaponType: 'greathammer', accessories: ['rivets', 'cracks'], surfaceTexture: 'chiseled_stone',
    chains: [
      [step('Ram Fist', 'thrust', 1.0, 320, -160, 0.35), step('Siege Hammer', 'overhead', 1.3, 400, -220, 0.55), step('Wall Breaker', 'sweep', 1.5, 280, -380, 0.75, { aoeRadius: 120, status: 'armor_break', statusDuration: 1 })],
      [step('Hammer Sweep', 'sweep', 1.15, 220, -340, 0.5), step('Grinding Spin', 'spin', 1.35, 380, -260, 0.6)],
      [step('Shield Bash', 'backhand', 1.1, 360, -200, 0.4, { status: 'daze', statusDuration: 0.6 }), step('Rampart Burst', 'burst', 1.4, 400, -260, 0.65, { aoeRadius: 120 })],
    ],
    specials: [
      re('whirlwind', 'Siege Whirl', 'Spinning hammer cyclone that drags foes in', { cd: 7.5, dmg: 50, range: [0, 160], color: '#f97316', status: 'armor_break', sdur: 1.4 }),
      re('iron_sweep', 'Rampart Sweep', 'Low, wide hammer sweep that topples everything', { cd: 7, dmg: 48, range: [0, 170], color: '#a1a1aa', status: 'knockdown', sdur: 1.2 }),
      re('warden_quake', 'Siege Quake', 'Slams the hammer butt and sends a rolling quake along the floor', { cd: 7.5, dmg: 40, range: [0, 380], color: '#fed7aa', status: 'knockdown', sdur: 1.2 }),
    ],
    ultimate: re('ult_world_breaker', 'Wall Breaker', 'Leaps skyward and drives the hammer down, splitting the floor with three shockwaves', { cd: 4, dmg: 118, range: [0, 600], color: '#f97316', status: 'knockdown', sdur: 1.6, timing: U }),
    finisher: { name: 'Demolished', style: 'crush', color: '#f97316', description: 'Knocked down like a castle wall' },
  }),
  thunderhoof_behemoth: mon({
    id: 'thunderhoof_behemoth', name: 'Thunderhoof Behemoth', title: 'Storm of the Plains', role: 'Lightning-Charging Beast', body: 'quadruped', tier: 'elite', category: 'heavy', personality: 'feral', policy: 'bruiser',
    about: 'A great horned grazer whose herd follows the thunderstorms. When it stamps, lightning comes down to meet the hoof.',
    hp: 1000, speed: 250, basic: [25, 106, 1.45], mass: 2.1, scale: 1.22, colors: ['#1e3a8a', '#0f172a', '#60a5fa', '#dbeafe'], weaponType: 'claws', accessories: ['fur_mantle', 'antlers_vines'], surfaceTexture: 'weathered_leather',
    chains: [
      [step('Horn Jab', 'thrust', 1.0, 300, -160, 0.3), step('Hoof Kick', 'kick', 1.2, 340, -220, 0.4), step('Thunder Stamp', 'slam', 1.45, 260, -360, 0.65, { aoeRadius: 110, status: 'shock', statusDuration: 0.8 })],
      [step('Static Toss', 'uppercut', 1.35, 240, -560, 0.7, { status: 'shock', statusDuration: 0.6 }), step('Trample', 'dropkick', 1.3, 380, -220, 0.55)],
      [step('Mane Spark', 'burst', 1.1, 300, -200, 0.4, { aoeRadius: 90, status: 'shock', statusDuration: 0.5 }), step('Herd Sweep', 'sweep', 1.25, 220, -320, 0.5)],
    ],
    specials: [
      re('storm_call', 'Thunderhead', 'Calls a storm cloud that strikes the target', { cd: 7.5, dmg: 52, range: [90, 520], color: '#60a5fa', status: 'shock', sdur: 1.2 }),
      re('tempest_beam', 'Static Torrent', 'Lowers its horns and channels a torrent of lightning', { cd: 8.5, dmg: 60, range: [120, 620], color: '#dbeafe', status: 'shock', sdur: 1.4 }),
      re('lightning_palm', 'Thunder Hoof', 'A stamp that chains lightning to nearby foes', { cd: 6.5, dmg: 30, range: [0, 105], color: '#93c5fd', status: 'shock', sdur: 1 }),
    ],
    ultimate: re('ult_stampede', 'Storm Stampede', 'A herd of ghostly storm-beasts thunders across the arena, trampling every foe', { cd: 4, dmg: 112, range: [0, 900], color: '#60a5fa', status: 'daze', sdur: 1.6, timing: U }),
    finisher: { name: 'Trampled', style: 'electrocute', color: '#60a5fa', description: 'Run over by the storm itself' },
  }),
  // ============================================================ LEGENDARY
  ashwing_drake: mon({
    id: 'ashwing_drake', name: 'Ashwing Drake', title: 'Cinder Sovereign', role: 'Fire-Breathing Dragon', body: 'dragon', tier: 'elite', category: 'heavy', personality: 'proud', policy: 'bruiser', canFly: true,
    about: 'A black-scaled drake that nests in active volcanoes. Its wings shed ash, its breath melts stone, and it considers the whole arena its hoard.',
    hp: 1180, speed: 230, basic: [28, 116, 1.45], mass: 2.1, scale: 1.3, colors: ['#1c1917', '#7f1d1d', '#f97316', '#fed7aa'], weaponType: 'breath_maw', accessories: ['demon_wings', 'scale_ridges'], surfaceTexture: 'dragon_scales', rangedBasicKind: 'fireball',
    chains: [
      [step('Fang Snap', 'bite', 1.0, 300, -160, 0.3, { status: 'burn', statusDuration: 0.8 }), step('Talon Rake', 'claw', 1.2, 320, -180, 0.35, { hitCount: 2 }), step('Tail Smash', 'burst', 1.5, 280, -380, 0.7, { aoeRadius: 120 })],
      [step('Ember Spit', 'shot', 1.0, 200, -110, 0.15, { projCount: 3, projSpread: 0.22, status: 'burn', statusDuration: 0.8 }), step('Wing Gale', 'burst', 1.35, 380, -260, 0.55, { aoeRadius: 120 })],
      [step('Horn Gore', 'uppercut', 1.4, 260, -580, 0.75), step('Dive Claw', 'dropkick', 1.45, 420, -240, 0.7)],
    ],
    specials: [
      re('dragon_fire', 'Ashfire Breath', 'Torrent of volcanic fire', { cd: 7, dmg: 46, range: [0, 220], color: '#f97316', status: 'hellfire', sdur: 1.4 }),
      re('demon_meteor', 'Ash Meteor', 'Drops a burning meteor on the target', { cd: 7.5, dmg: 52, range: [100, 520], color: '#ef4444', status: 'hellfire', sdur: 1.4 }),
      re('demon_dive', 'Cinder Dive', 'Soars up and crashes down in flame', { cd: 7.5, dmg: 50, range: [80, 380], color: '#fb923c', status: 'burn', sdur: 1.4 }),
      reg(move('x_drake_hoard_tail', 'Hoard Tail', 'Spins and swings a tail heavy with fused gold', { cd: 7, dmg: 48, range: [0, 160], color: '#fbbf24', status: 'armor_break', sdur: 1.2 }, 'hydra_thrash', [cn(0.1, 0.6, 'whirl', 0.6), sm(0.8, 0.4, 150, { shake: 0.4 })])),
    ],
    ultimate: re('ult_apocalypse', 'Ashen Apocalypse', 'Tears the sky open: a rain of black meteors and a pillar of fire', { cd: 4, dmg: 140, range: [0, 700], color: '#f97316', status: 'hellfire', sdur: 1.8, timing: U }),
    finisher: { name: 'Hoarded', style: 'incinerate', color: '#f97316', description: 'Burned down to a gold coin for the pile' },
  }),
  hellmaw_fiend: mon({
    id: 'hellmaw_fiend', name: 'Hellmaw Fiend', title: 'Red-Sky Tyrant', role: 'Blood-Rain Demon Lord', body: 'winged_fiend', tier: 'elite', category: 'heavy', personality: 'proud', policy: 'bruiser', canFly: true,
    about: 'A horned fiend who rules a sky that rains red. It roars curses, calls bat-storms and drinks the rain.',
    hp: 1160, speed: 235, basic: [28, 112, 1.45], mass: 1.9, scale: 1.28, colors: ['#991b1b', '#2a0505', '#f43f5e', '#fecdd3'], weaponType: 'greatsword', accessories: ['demon_wings', 'horns_gold', 'chain_wrap'], surfaceTexture: 'devil_hide',
    chains: [
      [step('Hellblade Cut', 'slash', 1.0, 300, -160, 0.3), step('Horn Gore', 'thrust', 1.2, 340, -180, 0.4, { status: 'bleed', statusDuration: 0.8 }), step('Tyrant Cleave', 'overhead', 1.5, 460, -240, 0.8)],
      [step('Claw Rake', 'claw', 1.1, 280, -170, 0.3, { lifestealRatio: 0.15 }), step('Wing Slam', 'slam', 1.4, 280, -360, 0.65, { aoeRadius: 110 })],
      [step('Curse Spin', 'spin', 1.2, 340, -240, 0.5, { status: 'curse', statusDuration: 0.8 }), step('Infernal Rise', 'uppercut', 1.45, 260, -580, 0.75)],
    ],
    specials: [
      re('demon_roar', 'Tyrant Roar', 'A roar that curses and weakens', { cd: 8, dmg: 20, range: [0, 260], color: '#fecdd3', status: 'weakness', sdur: 1.6 }),
      re('nm_blood_rain', 'Red Rain', 'A cloud of blood that burns foes and feeds the fiend', { cd: 8.5, dmg: 34, range: [90, 420], color: '#f43f5e', status: 'hemorrhage', sdur: 1.4 }),
      re('bat_swarm', 'Night Legion', 'Unleashes a stream of homing crimson bats', { cd: 7.5, dmg: 30, range: [90, 480], color: '#991b1b', status: 'weakness', sdur: 1.2 }),
    ],
    ultimate: re('ult_crimson_eclipse', 'Crimson Eclipse', 'The moon turns red; every bleeding foe is drained in a torrent of blood', { cd: 4, dmg: 136, range: [0, 640], color: '#f43f5e', status: 'hemorrhage', sdur: 1.8, timing: U }),
    finisher: { name: 'Red Sky', style: 'drain', color: '#f43f5e', description: 'Drained to feed the red rain' },
  }),
  ironroot_titan: mon({
    id: 'ironroot_titan', name: 'Ironroot Titan', title: 'Forest Bulwark', role: 'Guardian Treant Titan', body: 'golem', tier: 'elite', category: 'heavy', personality: 'stoic', policy: 'tank',
    about: 'An oak so old its roots grew around a buried iron gate. It woke up holding the gate as a shield and has guarded the forest ever since.',
    hp: 1300, speed: 180, basic: [27, 116, 1.65], mass: 2.5, scale: 1.34, colors: ['#3f2a14', '#1c1917', '#84cc16', '#ecfccb'], weaponType: 'shield_spear', accessories: ['antlers_vines', 'leaf_mantle'], surfaceTexture: 'weathered_leather', trim: 'leaves',
    chains: [
      [step('Root Spear', 'sweep', 1.0, 320, -160, 0.35, { rangeBonus: 20 }), step('Gate Bash', 'backhand', 1.25, 380, -200, 0.5, { status: 'daze', statusDuration: 0.6 }), step('Trunk Slam', 'slam', 1.5, 280, -380, 0.75, { aoeRadius: 120 })],
      [step('Branch Sweep', 'sweep', 1.2, 240, -340, 0.55, { status: 'root', statusDuration: 0.5 }), step('Canopy Spin', 'spin', 1.35, 380, -260, 0.6)],
      [step('Bark Counter', 'counter', 1.3, 400, -240, 0.6), step('Old-Growth Overhead', 'overhead', 1.55, 480, -240, 0.85)],
    ],
    specials: [
      re('bastion_heal', 'Bark Ward', 'Hardens its bark: mends and armours itself', { cd: 14, dmg: 0, range: [0, 400], color: '#84cc16' }),
      re('rally_cry', 'Forest Bellow', 'A creaking bellow that staggers anyone close and rouses the forest', { cd: 9, dmg: 26, range: [0, 170], color: '#ecfccb', status: 'daze', sdur: 1.2 }),
      re('halberd_sweep', 'Gate Sweep', 'A full-circle sweep of the iron gate that pushes everyone back', { cd: 7, dmg: 44, range: [0, 160], color: '#a3a3a3' }),
      reg(move('x_ironroot_root_cage', 'Root Cage', 'Roots punch up around the target and close like a fist', { cd: 8, dmg: 50, range: [80, 460], color: '#65a30d', status: 'root', sdur: 1.4 }, 'vine_snare', [hz(0.15, 0.6, 'root_eruption', { radius: 90, hazardDelay: 0.3 }), hz(0.45, 0.4, 'bone_cage_trap', { radius: 70, hazardDelay: 0.2, hazardDuration: 1.2 })])),
    ],
    ultimate: re('ult_citadel', 'The Forest Never Falls', 'Plants the gate; ghostly ramparts of root and iron rise and crush everyone who rushes it', { cd: 4, dmg: 130, range: [0, 360], color: '#84cc16', status: 'stun', sdur: 1.6, timing: U }),
    finisher: { name: 'Taken Root', style: 'bloom', color: '#84cc16', description: 'Becomes part of the forest floor' },
  }),
  // ============================================================ MYTHIC (bosses)
  ninefold_hydra: mon({
    id: 'ninefold_hydra', name: 'Ninefold Hydra', title: 'Mother of Heads', role: 'Elemental Hydra Boss', body: 'hydra', tier: 'elite', category: 'heavy', personality: 'feral', policy: 'juggernaut',
    about: 'The hydra all other hydras are afraid of. Nine heads, nine breaths, and no patience for any of them.',
    hp: 1700, speed: 200, basic: [32, 124, 1.5], mass: 2.6, scale: 1.42, colors: ['#7c2d12', '#1c1917', '#f97316', '#fde68a'], weaponType: 'breath_maw', accessories: ['scale_ridges', 'horns_gold'], surfaceTexture: 'dragon_scales',
    chains: [
      [step('Head One', 'bite', 1.0, 300, -160, 0.3, { status: 'burn', statusDuration: 0.8 }), step('Head Two', 'bite', 1.1, 320, -170, 0.35, { status: 'frostbite', statusDuration: 0.8 }), step('Head Three', 'bite', 1.2, 340, -180, 0.4, { status: 'poison', statusDuration: 0.8 }), step('All Heads Slam', 'slam', 1.55, 300, -400, 0.8, { aoeRadius: 130 })],
      [step('Spit Volley', 'shot', 1.0, 220, -110, 0.15, { projCount: 3, projSpread: 0.3 }), step('Neck Whip', 'sweep', 1.35, 260, -360, 0.6)],
      [step('Coil Crush', 'spin', 1.3, 400, -260, 0.6), step('Skyward Heads', 'uppercut', 1.5, 280, -620, 0.85)],
    ],
    specials: [
      re('hydra_thrash', 'Ninefold Thrash', 'Thrashes every head in a frenzy', { cd: 7, dmg: 58, range: [0, 150], color: '#f97316', status: 'cripple', sdur: 1.4 }),
      re('blizzard_ring', 'Frost Head Breath', 'The pale head breathes a lingering blizzard over the target', { cd: 8, dmg: 52, range: [90, 460], color: '#bae6fd', status: 'frostbite', sdur: 1.6 }),
      re('ult_inferno_sigil', 'Fire Head Sigil', 'The red head burns a sigil across the floor that erupts in fire pillars', { cd: 10, dmg: 70, range: [0, 620], color: '#ef4444', status: 'hellfire', sdur: 1.4 }),
      reg(move('x_ninefold_venom_flood', 'Venom Flood', 'The green heads vomit a flood of venom that rolls both ways along the floor', { cd: 8, dmg: 56, range: [0, 480], color: '#84cc16', status: 'acid', sdur: 1.6 }, 'hydra_cone', [wv(0.15, 0.6, 'spirit', { offsetX: 0, speed: 460, vfx: 'splash' }), rn(0.45, 0.4, 'acid_pool', 2, { atTarget: false, offsetX: -90, spacing: 180, hazardDuration: 1.6 })])),
    ],
    ultimate: reg(move('x_ult_ninefold_nine_breaths', 'Nine Breaths', 'All nine heads breathe at once: fire, frost, venom and lightning sweep the arena', { cd: 4, dmg: 170, range: [0, 760], color: '#f97316', status: 'hellfire', sdur: 1.8, unblockable: true, timing: U }, 'hydra_barrage', [ab(0.02, 0.05, 220, { shake: 0.7 }), cn(0.15, 0.35, 'tri_stream', 0.6), rn(0.4, 0.3, 'lightning_pillar', 2, { allEnemies: true, spacing: 80 }), cn(0.6, 0.3, 'twin_breath', 0.5)], { ultimate: true })),
    finisher: { name: 'Ninefold', style: 'devour', color: '#f97316', description: 'Every head gets a bite' },
  }),
  starfall_titan: mon({
    id: 'starfall_titan', name: 'Starfall Titan', title: 'Born of a Fallen Star', role: 'Meteor Colossus Boss', body: 'magma', tier: 'elite', category: 'heavy', personality: 'proud', policy: 'juggernaut',
    about: 'A giant that crawled out of a meteor crater still glowing. It calls its brothers and sisters down out of the sky to help.',
    hp: 1750, speed: 190, basic: [34, 120, 1.6], mass: 2.8, scale: 1.45, colors: ['#1e1b4b', '#0f0a1f', '#fde047', '#fef9c3'], weaponType: 'gauntlets', accessories: ['lava_cracks', 'orbiting_orbs'], surfaceTexture: 'cosmic_void',
    chains: [
      [step('Comet Fist', 'thrust', 1.0, 340, -170, 0.4), step('Crater Hook', 'uppercut', 1.25, 400, -210, 0.55), step('Impact Slam', 'slam', 1.6, 300, -420, 0.85, { aoeRadius: 140, status: 'knockdown', statusDuration: 1 })],
      [step('Stardust Volley', 'shot', 1.05, 220, -120, 0.2, { projCount: 3, projSpread: 0.25 }), step('Nova Burst', 'burst', 1.45, 420, -280, 0.7, { aoeRadius: 140 })],
      [step('Orbit Sweep', 'sweep', 1.25, 260, -360, 0.6), step('Gravity Uppercut', 'uppercut', 1.55, 280, -640, 0.9)],
    ],
    specials: [
      re('meteor_call', 'Call the Brothers', 'Summons a massive meteor from the sky', { cd: 8.5, dmg: 76, range: [120, 540], color: '#fde047', status: 'hellfire', sdur: 1.4 }),
      re('war_leap', 'Crater Leap', 'Bounds high and lands fist-first, cracking the earth', { cd: 7.5, dmg: 66, range: [90, 330], color: '#fef9c3', status: 'knockdown', sdur: 1.4 }),
      re('sun_slam', 'Starflare Slam', 'An aerial slam with a golden shockwave', { cd: 7, dmg: 54, range: [0, 165], color: '#facc15', status: 'burn', sdur: 1.4 }),
      reg(move('x_starfall_gravity_lens', 'Gravity Lens', 'Bends the light around it into a lens that pulls everything in and fires it out', { cd: 9, dmg: 60, range: [0, 420], color: '#a5b4fc', status: 'tele_hold', sdur: 1 }, 'void_vortex', [pl(0.1, 0.3, 420, { allEnemies: true, pullStrength: 760 }), hz(0.3, 0.3, 'abyss_eye', { atTarget: false, offsetX: 0, radius: 120, hazardDelay: 0.1, hazardDuration: 0.8 }), gu(0.75, 0.4, { radius: 300, shake: 0.4 })])),
    ],
    ultimate: re('ult_ragnarok', 'Starfall Rampage', 'Enters a falling-star trance: five huge leaps, each ending in a crater', { cd: 4, dmg: 176, range: [0, 520], color: '#fde047', status: 'knockdown', sdur: 1.8, timing: U }),
    finisher: { name: 'Crater', style: 'crush', color: '#fde047', description: 'Flattened into a fresh crater' },
  }),
  sunken_leviathan: mon({
    id: 'sunken_leviathan', name: 'Sunken Leviathan', title: 'Warden of the Drowned Gate', role: 'Abyssal Serpent Boss', body: 'kraken', tier: 'elite', category: 'heavy', personality: 'stoic', policy: 'bruiser',
    about: 'A sea serpent wrapped around a sunken city gate, wearing the anchor chains of every ship that tried to pass.',
    hp: 1720, speed: 205, basic: [33, 126, 1.55], mass: 2.7, scale: 1.44, colors: ['#0e7490', '#042f2e', '#5eead4', '#ccfbf1'], weaponType: 'tentacles', accessories: ['barnacles', 'ground_chains'], surfaceTexture: 'reptile_scales',
    chains: [
      [step('Fin Slap', 'backhand', 1.0, 340, -170, 0.4), step('Anchor Swing', 'spin', 1.25, 400, -240, 0.55), step('Breach Slam', 'slam', 1.6, 300, -420, 0.85, { aoeRadius: 140 })],
      [step('Brine Jet', 'shot', 1.0, 220, -110, 0.2, { status: 'frostbite', statusDuration: 0.8 }), step('Coil Squeeze', 'burst', 1.45, 400, -260, 0.7, { aoeRadius: 130, status: 'cripple', statusDuration: 0.8 })],
      [step('Chain Lash', 'thrust', 1.2, 360, -180, 0.45, { pullX: 200, rangeBonus: 30 }), step('Deep Bite', 'bite', 1.5, 320, -240, 0.75, { lifestealRatio: 0.15 })],
    ],
    specials: [
      re('chain_hook', 'Anchor Chain', 'Launches an anchor chain and yanks the prey in', { cd: 7, dmg: 48, range: [130, 460], color: '#5eead4', status: 'cripple', sdur: 1.4 }),
      re('harpoon_vault', 'Breach', 'Hooks the target, then rides the chain in with a breaching body-slam', { cd: 8, dmg: 70, range: [120, 440], color: '#ccfbf1', status: 'daze', sdur: 1.2 }),
      reg(move('x_leviathan_undertow', 'Undertow', 'Floods the floor; a whirlpool opens under the target and drags it down', { cd: 8.5, dmg: 60, range: [80, 520], color: '#0e7490', status: 'root', sdur: 1.4 }, 'kraken_crush', [hz(0.15, 0.6, 'whirlpool', { radius: 120, hazardDelay: 0.2, hazardDuration: 1.6 }), te(0.5, 0.4, { window: 1.2, pullStrength: 300 })])),
      reg(move('x_leviathan_gate_wave', 'Gate Wave', 'Slams the sunken gate down and a tidal wave rolls out from it', { cd: 7.5, dmg: 58, range: [0, 520], color: '#67e8f9', status: 'knockdown', sdur: 1.2 }, 'earthshaker', [sm(0.15, 0.3, 160, { shake: 0.5, vfx: 'splash' }), pj(0.4, 0.7, 'tide_wave', 1, { projSpeed: 480 })])),
    ],
    ultimate: re('ult_drowned_wedding', 'The Drowned Gate', 'Black water floods the arena; the drowned rise from the gate to drag foes under', { cd: 4, dmg: 172, range: [0, 640], color: '#5eead4', status: 'nightmare', sdur: 1.8, timing: U }),
    finisher: { name: 'Drowned', style: 'devour', color: '#5eead4', description: 'Pulled through the gate to the city below' },
  }),
};

export const MONSTER_IDS = Object.keys(MONSTER_ARCHETYPES) as MonsterId[];
export type { MonsterId };
export const isMonsterId = (id: ArchetypeId): id is MonsterId => id in MONSTER_ARCHETYPES;
