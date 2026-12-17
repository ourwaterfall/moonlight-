import { ab, bf, bl, cn, co, da, gr, gu, hz, lf, lp, move, MoveDef, pj, pl, rf, ro, sl, sm, step, te, wv, mi } from './rosterKit';
import type { ArchetypeDef, ComboStepDef, CreatureBody, SpecialAttackDef } from './types';
import type { CombatIdentity } from './combatIdentity';

/**
 * CREATURES: 24 original animals and scary entities, from swarm critters to boss titans. Dinosaurs, sea
 * creatures and horrors that fight like what they are: bites, pounces, tail swipes, charges, grabs and
 * shakes, divebombs, ambushes, screams. Nothing fires a projectile except the Frilled Spitter, whose venom
 * spit is a natural trait and is aimed like any other shot.
 *
 * Sea creatures are aquatic: while one is in the arena the floor floods into a shallow tide channel; they
 * cruise submerged with only a fin showing and breach out of the water to strike.
 * Swarm creatures take half a fighter slot and draw a cheaper body.
 */

export type CreatureId =
  | 'sicklefang_raptor' | 'razorgill_piranha' | 'pale_crawler'
  | 'crestwing_pterosaur' | 'frilled_spitter' | 'greyfin_shark' | 'stormcoil_eel' | 'still_mannequin' | 'umbral_wraith'
  | 'spikeback_stegosaur' | 'clubtail_ankylosaur' | 'anvilhead_shark' | 'abyss_angler' | 'faceless_stalker' | 'the_shrieker'
  | 'trihorn_charger' | 'river_sailback' | 'deepgrasp_squid' | 'bog_mother' | 'skin_mimic'
  | 'gravejaw_tyrant' | 'tidewyrm_mosasaur'
  | 'megatooth_leviathan' | 'endless_night';

export const CREATURE_MOVES: MoveDef[] = [];
const reg = (m: MoveDef): SpecialAttackDef => {
  CREATURE_MOVES.push(m);
  return m.special;
};

interface CreatureSeed {
  id: CreatureId;
  name: string;
  title: string;
  role: string;
  about: string;
  body: CreatureBody;
  identity: CombatIdentity;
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
  chains: [ComboStepDef[], ComboStepDef[], ComboStepDef[]];
  specials: SpecialAttackDef[];
  ultimate: SpecialAttackDef;
  finisher: ArchetypeDef['finisher'];
  swarm?: boolean;
  canFly?: boolean;
  aquatic?: boolean;
  rangedBasicKind?: ArchetypeDef['rangedBasicKind'];
  surfaceTexture?: ArchetypeDef['surfaceTexture'];
  locomotion?: ArchetypeDef['locomotion'];
  jump?: number;
}

function creature(s: CreatureSeed): ArchetypeDef {
  const ranged = !!s.rangedBasicKind;
  return {
    id: s.id,
    name: s.name,
    shortName: s.name.length > 14 ? s.name.split(' ').slice(-1)[0] : s.name,
    title: s.title,
    role: s.role,
    about: s.about,
    tier: s.tier,
    category: s.category,
    isCreature: true,
    creatureBody: s.body,
    identity: s.identity,
    aquatic: s.aquatic,
    swarm: s.swarm,
    capWeight: s.swarm ? 0.5 : 1,
    canFly: s.canFly,
    locomotion: s.locomotion,
    personality: s.personality,
    mercyChance: 0,
    evadeChance: s.swarm ? 0.3 : 0.2,
    maxHp: s.hp,
    moveSpeed: s.speed,
    jumpForce: s.jump ?? (s.swarm ? 540 : 560),
    mass: s.mass,
    scale: s.scale,
    preferredMinRange: ranged ? 140 : 26,
    preferredMaxRange: ranged ? 320 : 140,
    blockChance: s.swarm ? 0.04 : 0.14,
    blockReduction: 0.55,
    parryWindow: 0.14,
    retreatHpRatio: 0,
    basicDamage: s.basic[0],
    basicRange: s.basic[1],
    basicCooldown: s.basic[2],
    basicWindup: 0.36,
    basicActive: 0.4,
    basicKnockback: 240,
    basicCombo: s.chains[0],
    comboChains: [s.chains[1], s.chains[2]],
    weaponType: 'claws',
    headStyle: 'creature_none',
    primaryColor: s.colors[0],
    secondaryColor: s.colors[1],
    glowColor: s.colors[2],
    auraColor: s.colors[3],
    policy: s.policy,
    specials: s.specials,
    ultimate: s.ultimate,
    finisher: s.finisher,
    accessories: [],
    trimPattern: 'claw_marks',
    surfaceTexture: s.surfaceTexture,
    rangedBasicKind: s.rangedBasicKind,
  };
}

const U: [number, number, number] = [0.55, 1.5, 0.6];
const ult = { ultimate: true } as const;

export const CREATURE_ARCHETYPES: Record<CreatureId, ArchetypeDef> = {
  // ============================================================ COMMON
  sicklefang_raptor: creature({
    id: 'sicklefang_raptor', name: 'Sicklefang Raptor', title: 'Pack Hunter', role: 'Pack-Hunting Swarm Raptor', body: 'raptor', identity: 'melee',
    tier: 'basic', category: 'basic', personality: 'feral', policy: 'flanker', swarm: true, jump: 600,
    about: 'A turkey-sized hunter with a hooked toe claw. Alone it circles and waits; in a pack it never stops coming.',
    hp: 190, speed: 310, basic: [9, 62, 1.0], mass: 0.55, scale: 0.7, colors: ['#b45309', '#3f2a14', '#fde047', '#fcd34d'],
    chains: [
      [step('Snap', 'bite', 1.0, 150, -100, 0.06), step('Toe Rake', 'kick', 1.1, 170, -130, 0.08, { status: 'bleed', statusDuration: 0.6 }), step('Leaping Slash', 'dropkick', 1.25, 230, -190, 0.2, { lungeVx: 220, lungeVy: -160 })],
      [step('Claw Flurry', 'flurry', 0.9, 120, -80, 0.05, { hitCount: 3 }), step('Neck Bite', 'bite', 1.2, 180, -140, 0.1, { status: 'bleed', statusDuration: 0.8 })],
      [step('Tail Flick', 'sweep', 1.0, 140, -200, 0.12), step('Pinning Pounce', 'slam', 1.2, 180, -60, 0.15)],
    ],
    specials: [
      reg(move('x_cr_raptor_sickle_pounce', 'Sickle Pounce', 'Springs onto the prey and drives the toe claw in', { cd: 5.5, dmg: 15, range: [60, 260], color: '#fcd34d', status: 'bleed', sdur: 1.2 }, 'pounce_maul', [lp(0.02, -480, 380), sl(0.55, 1.0, 'claw', 90, { vfx: 'sparks' })])),
      reg(move('x_cr_raptor_flank', 'Pack Flank', 'Ducks out of sight and strikes from the prey\'s blind side', { cd: 6.5, dmg: 13, range: [40, 300], color: '#fde047', status: 'cripple', sdur: 1 }, 'shadow_step', [bf(0.02, { stealth: 0.45, vfx: 'smoke' }), bl(0.45, 1.0, 'behind', { slashKind: 'kick' })])),
      reg(move('x_cr_raptor_rake', 'Rake and Run', 'Darts through the prey raking with both feet', { cd: 6, dmg: 14, range: [40, 260], color: '#f59e0b' }, 'dash_slash', [da(0.04, 660), sl(0.4, 1.0, 'flurry', 80, { vfx: 'shards' })], { dash: { vx: 660, particle: 'dust', afterimageRate: 0.08, hitRadius: 40, damageShare: 0.4 } })),
    ],
    ultimate: reg(move('x_ult_cr_raptor_frenzy', 'Pack Frenzy', 'Shrieks for the pack and tears into the prey in a blur of claws', { cd: 4, dmg: 30, range: [0, 260], color: '#fde047', status: 'bleed', sdur: 1.6, timing: U }, 'wolf_frenzy', [ro(0.05, 0.2, 'fear', 160, { sfx: 'roar' }), da(0.15, 600), cn(0.25, 0.8, 'flurry', 0.7)], ult)),
    finisher: { name: 'Run Down', style: 'devour', color: '#fcd34d', description: 'The pack closes in' },
  }),
  razorgill_piranha: creature({
    id: 'razorgill_piranha', name: 'Razorgill Piranha', title: 'Shoal Biter', role: 'Swarming River Fish', body: 'piranha', identity: 'melee', aquatic: true,
    tier: 'basic', category: 'basic', personality: 'feral', policy: 'rushdown', swarm: true, jump: 520,
    about: 'A dinner-plate fish with a jaw full of interlocking razors. Blood in the water turns a shoal of them into a blender.',
    hp: 160, speed: 290, basic: [8, 56, 1.0], mass: 0.45, scale: 0.55, colors: ['#94a3b8', '#7f1d1d', '#f87171', '#fecaca'], surfaceTexture: 'dragon_scales',
    chains: [
      [step('Nip', 'bite', 1.0, 120, -90, 0.05), step('Tear', 'bite', 1.1, 140, -100, 0.06, { status: 'bleed', statusDuration: 0.6 }), step('Leap Bite', 'dropkick', 1.3, 200, -200, 0.16, { lungeVx: 200, lungeVy: -260 })],
      [step('Shred', 'flurry', 0.85, 100, -70, 0.04, { hitCount: 3, lifestealRatio: 0.2 }), step('Tail Slap', 'backhand', 1.1, 180, -120, 0.08)],
      [step('Fin Cut', 'slash', 1.0, 140, -100, 0.06), step('Chomp', 'bite', 1.25, 160, -160, 0.12, { status: 'bleed', statusDuration: 0.8 })],
    ],
    specials: [
      reg(move('x_cr_piranha_shred', 'Shred', 'Latches on and shreds in a blur of teeth', { cd: 5, dmg: 13, range: [0, 120], color: '#f87171', status: 'bleed', sdur: 1.2 }, 'wolf_frenzy', [cn(0.1, 1.0, 'flurry', 0.6, { vfx: 'splash' })])),
      reg(move('x_cr_piranha_blood_scent', 'Blood Scent', 'Smells blood, speeds up and darts in for a bite', { cd: 7, dmg: 12, range: [40, 280], color: '#fecaca', status: 'bleed', sdur: 1 }, 'dash_slash', [bf(0.02, { haste: 2.5, vfx: 'splash' }), da(0.2, 640), sl(0.5, 1.0, 'thrust', 80, { vfx: 'shards' })])),
      reg(move('x_cr_piranha_leap', 'Breach Snap', 'Launches out of the water and snaps on the way down', { cd: 6, dmg: 14, range: [60, 240], color: '#fca5a5' }, 'pounce_maul', [lp(0.02, -560, 300, { vfx: 'splash' }), sl(0.6, 1.0, 'uppercut', 85, { vfx: 'splash' })])),
    ],
    ultimate: reg(move('x_ult_cr_piranha_feeding', 'Feeding Frenzy', 'The water boils as it strips everything nearby', { cd: 4, dmg: 28, range: [0, 200], color: '#ef4444', status: 'hemorrhage', sdur: 1.4, timing: U }, 'whirlwind', [hz(0.05, 0.2, 'whirlpool', { atTarget: false, radius: 90, hazardDuration: 1 }), cn(0.15, 0.8, 'whirl', 0.9, { vfx: 'splash' })], ult)),
    finisher: { name: 'Stripped', style: 'devour', color: '#f87171', description: 'Nothing left but bubbles' },
  }),
  pale_crawler: creature({
    id: 'pale_crawler', name: 'Pale Crawler', title: 'Thing on All Fours', role: 'Long-Limbed Ambush Horror', body: 'crawler', identity: 'melee', locomotion: 'crawler',
    tier: 'basic', category: 'basic', personality: 'chaotic', policy: 'flanker',
    about: 'Grey, hairless and far too long in the arms and legs. It skitters on all fours with its head turned the wrong way round.',
    hp: 230, speed: 300, basic: [10, 70, 1.0], mass: 0.7, scale: 0.82, colors: ['#d6d3d1', '#57534e', '#fafaf9', '#e7e5e4'], surfaceTexture: 'flayed_flesh',
    chains: [
      [step('Grasp', 'claw', 1.0, 140, -100, 0.06), step('Jerking Bite', 'bite', 1.1, 160, -120, 0.08, { status: 'fear', statusDuration: 0.5 }), step('Spider Lunge', 'thrust', 1.25, 240, -140, 0.16, { lungeVx: 260 })],
      [step('Limb Whip', 'backhand', 1.0, 180, -110, 0.08), step('Knee Crush', 'slam', 1.2, 160, -40, 0.15, { status: 'cripple', statusDuration: 0.8 })],
      [step('Scrabble', 'flurry', 0.9, 110, -80, 0.05, { hitCount: 3 }), step('Neck Snap', 'overhead', 1.25, 180, -160, 0.14)],
    ],
    specials: [
      reg(move('x_cr_crawler_ceiling_drop', 'Ceiling Drop', 'Scuttles up out of sight and drops onto the prey', { cd: 6.5, dmg: 15, range: [40, 280], color: '#fafaf9', status: 'fear', sdur: 1 }, 'gargoyle_drop', [bl(0.1, 0, 'above', { vfx: 'smoke' }), sm(0.55, 1.0, 90, { vfx: 'madness' })])),
      reg(move('x_cr_crawler_limb_lunge', 'Limb Snap Lunge', 'Joints crack as an arm shoots out twice its length', { cd: 5, dmg: 13, range: [40, 220], color: '#e7e5e4', status: 'cripple', sdur: 1 }, 'dash_slash', [da(0.05, 560), sl(0.35, 1.0, 'thrust', 120, { vfx: 'shards' })])),
      reg(move('x_cr_crawler_skitter', 'Skitter Ambush', 'Goes still in the dark, then is suddenly behind you', { cd: 7, dmg: 14, range: [60, 320], color: '#d6d3d1', status: 'daze', sdur: 0.8 }, 'shadow_step', [bf(0.02, { stealth: 0.6, vfx: 'ink' }), bl(0.55, 1.0, 'behind', { slashKind: 'claw', vfx: 'madness' })])),
    ],
    ultimate: reg(move('x_ult_cr_crawler_bonecrack', 'Bone-Crack Frenzy', 'Every joint snaps backwards as it tears into the prey', { cd: 4, dmg: 30, range: [0, 220], color: '#fafaf9', status: 'fear', sdur: 1.6, timing: U }, 'blood_frenzy', [ro(0.05, 0.2, 'fear', 180, { vfx: 'madness' }), da(0.18, 560), cn(0.3, 0.8, 'flurry', 0.7, { vfx: 'madness' })], ult)),
    finisher: { name: 'Dragged Off', style: 'erode', color: '#fafaf9', description: 'Pulled into the dark, scratching' },
  }),
  // ============================================================ UNCOMMON
  crestwing_pterosaur: creature({
    id: 'crestwing_pterosaur', name: 'Crestwing Pterosaur', title: 'Cliff Diver', role: 'Divebombing Sky Reptile', body: 'pterosaur', identity: 'melee', canFly: true, locomotion: 'hover',
    tier: 'specialist', category: 'melee', personality: 'proud', policy: 'flanker',
    about: 'A leather-winged reptile with a crest like a blade and a beak like a pickaxe. It folds its wings and falls on prey from the sky.',
    hp: 420, speed: 280, basic: [14, 84, 1.1], mass: 0.85, scale: 0.88, colors: ['#9a3412', '#431407', '#fb923c', '#fed7aa'], surfaceTexture: 'weathered_leather',
    chains: [
      [step('Beak Jab', 'thrust', 1.0, 180, -120, 0.08), step('Wing Clap', 'backhand', 1.1, 220, -140, 0.1), step('Talon Rake', 'dropkick', 1.25, 240, -200, 0.18, { status: 'bleed', statusDuration: 0.8 })],
      [step('Peck Peck', 'flurry', 0.9, 120, -80, 0.05, { hitCount: 2 }), step('Crest Chop', 'overhead', 1.2, 200, -60, 0.14)],
      [step('Swoop', 'sweep', 1.0, 160, -220, 0.14), step('Snatch', 'claw', 1.2, 120, -260, 0.12)],
    ],
    specials: [
      reg(move('x_cr_ptero_divebomb', 'Divebomb', 'Climbs, folds its wings and spears straight down', { cd: 6, dmg: 22, range: [40, 320], color: '#fb923c', status: 'daze', sdur: 0.8 }, 'demon_dive', [bl(0.1, 0, 'above', { vfx: 'smoke' }), sm(0.6, 1.0, 80, { vfx: 'starburst', shake: 0.25 })])),
      reg(move('x_cr_ptero_beak_spear', 'Beak Spear', 'A diving lunge led by the pickaxe beak', { cd: 5, dmg: 18, range: [60, 280], color: '#fed7aa', status: 'armor_break', sdur: 2 }, 'dash_slash', [da(0.05, 700), sl(0.35, 1.0, 'thrust', 100, { vfx: 'sparks' })])),
      reg(move('x_cr_ptero_wing_buffet', 'Wing Buffet', 'Beats its wings and blows the prey off its feet', { cd: 6.5, dmg: 12, range: [0, 220], color: '#fdba74', status: 'knockdown', sdur: 0.6 }, 'wing_gust', [gu(0.15, 1.0, { radius: 200, pullStrength: -600, vfx: 'smoke' })])),
    ],
    ultimate: reg(move('x_ult_cr_ptero_snatch', 'Sky Snatch', 'Grabs the prey in its talons, climbs, and lets go', { cd: 4, dmg: 34, range: [0, 160], color: '#fb923c', status: 'cripple', sdur: 1.6, timing: U }, 'gargoyle_drop', [gr(0.1, 0.5, { radius: 120 }), lf(0.4, 0.2, 140, { vy: -720 }), sm(0.8, 0.3, 110, { vfx: 'starburst' })], ult)),
    finisher: { name: 'Carried Off', style: 'scatter', color: '#fb923c', description: 'Taken up to the cliffs' },
  }),
  frilled_spitter: creature({
    id: 'frilled_spitter', name: 'Frilled Spitter', title: 'Venom Display', role: 'Venom-Spitting Raptor', body: 'spitter', identity: 'hybrid', rangedBasicKind: 'venom_glob',
    tier: 'specialist', category: 'ranged', personality: 'cowardly', policy: 'kiter',
    about: 'A slim hunter that flares a bright neck frill before it spits. The venom blinds first; the bite comes after.',
    hp: 400, speed: 270, basic: [13, 300, 1.25], mass: 0.75, scale: 0.8, colors: ['#4d7c0f', '#1a2e05', '#facc15', '#fef08a'],
    chains: [
      [step('Venom Spit', 'shot', 1.0, 120, -80, 0.04, { status: 'poison', statusDuration: 0.8 }), step('Snap', 'bite', 1.1, 160, -110, 0.07), step('Kick Off', 'kick', 1.2, 240, -160, 0.14)],
      [step('Double Spit', 'shot', 0.85, 110, -70, 0.04, { projCount: 2, projSpread: 0.06 }), step('Claw', 'claw', 1.1, 150, -110, 0.07)],
      [step('Frill Rattle', 'burst', 1.0, 160, -100, 0.06, { aoeRadius: 60, status: 'daze', statusDuration: 0.4 }), step('Tail Lash', 'sweep', 1.15, 150, -200, 0.12)],
    ],
    specials: [
      reg(move('x_cr_spitter_blinding_spit', 'Blinding Spit', 'Flares its frill and spits venom straight at the eyes', { cd: 6, dmg: 15, range: [100, 360], color: '#facc15', status: 'blind', sdur: 1.6 }, 'fireball_volley', [ro(0.02, 0, 'daze', 60, { vfx: 'petals' }), pj(0.35, 1.0, 'venom_glob', 1, { projSpeed: 600, projRadius: 10, gravity: 260 })])),
      reg(move('x_cr_spitter_frill_display', 'Frill Display', 'Rattles a blazing frill that makes the prey freeze', { cd: 8, dmg: 6, range: [0, 220], color: '#fef08a', status: 'fear', sdur: 1.4 }, 'fear_howl', [ro(0.2, 1.0, 'fear', 200, { vfx: 'petals', sfx: 'roar' })])),
      reg(move('x_cr_spitter_pounce_kick', 'Raking Kick', 'Hops in, rakes with both feet and springs back out', { cd: 5.5, dmg: 15, range: [40, 200], color: '#a3e635', status: 'poison', sdur: 1 }, 'tornado_kick', [lp(0.02, -420, 300), sl(0.45, 1.0, 'kick', 90, { vfx: 'shards' }), bl(0.8, 0, 'away')])),
    ],
    ultimate: reg(move('x_ult_cr_spitter_venom_bath', 'Venom Spray', 'Hoses the prey with venom that pools and burns', { cd: 4, dmg: 30, range: [100, 380], color: '#facc15', status: 'acid', sdur: 2, timing: U }, 'flame_jet', [pj(0.15, 0.6, 'venom_glob', 3, { projSpeed: 620, projRadius: 10, gravity: 260 }), hz(0.5, 0.4, 'acid_pool', { radius: 90, hazardDuration: 1.6 })], ult)),
    finisher: { name: 'Blind and Bitten', style: 'erode', color: '#facc15', description: 'The venom works fast' },
  }),
  greyfin_shark: creature({
    id: 'greyfin_shark', name: 'Greyfin Shark', title: 'Reef Prowler', role: 'Breaching Reef Shark', body: 'shark', identity: 'melee', aquatic: true,
    tier: 'specialist', category: 'melee', personality: 'feral', policy: 'flanker',
    about: 'A lean grey shark that circles with its fin cutting the surface, then bursts out of the water jaws first.',
    hp: 470, speed: 290, basic: [15, 86, 1.1], mass: 0.95, scale: 0.9, colors: ['#64748b', '#1e293b', '#e2e8f0', '#bae6fd'], surfaceTexture: 'dragon_scales',
    chains: [
      [step('Bump', 'thrust', 1.0, 200, -100, 0.08), step('Bite', 'bite', 1.15, 170, -120, 0.08, { status: 'bleed', statusDuration: 0.8 }), step('Breach Snap', 'uppercut', 1.3, 200, -320, 0.2, { lungeVy: -220 })],
      [step('Tail Smack', 'backhand', 1.05, 220, -130, 0.1), step('Thrash Bite', 'flurry', 1.0, 140, -100, 0.06, { hitCount: 2, status: 'bleed', statusDuration: 0.6 })],
      [step('Fin Slice', 'slash', 1.0, 160, -100, 0.07), step('Roll Bite', 'spin', 1.2, 200, -160, 0.14)],
    ],
    specials: [
      reg(move('x_cr_shark_breach', 'Breach Bite', 'Explodes out of the water jaws first', { cd: 6, dmg: 22, range: [60, 300], color: '#bae6fd', status: 'bleed', sdur: 1.6 }, 'pounce_maul', [hz(0.0, 0.2, 'waterspout', { atTarget: false, radius: 60, hazardDelay: 0.05, hazardDuration: 0.4 }), lp(0.05, -600, 380, { vfx: 'splash' }), sl(0.55, 0.8, 'uppercut', 100, { vfx: 'splash' })])),
      reg(move('x_cr_shark_circle', 'Circling Fin', 'Sinks out of sight, circles, and hits from the side', { cd: 7, dmg: 18, range: [60, 320], color: '#e2e8f0', status: 'cripple', sdur: 1 }, 'shadow_step', [bf(0.02, { stealth: 0.5, vfx: 'splash' }), bl(0.5, 1.0, 'behind', { slashKind: 'thrust', vfx: 'splash' })])),
      reg(move('x_cr_shark_thrash', 'Thrash', 'Bites down and thrashes its whole body', { cd: 5.5, dmg: 17, range: [0, 120], color: '#94a3b8', status: 'bleed', sdur: 1 }, 'wolf_frenzy', [sl(0.1, 0.3, 'claw', 90), cn(0.3, 0.7, 'flurry', 0.5, { vfx: 'splash' })])),
    ],
    ultimate: reg(move('x_ult_cr_shark_blood_water', 'Blood in the Water', 'Goes wild at the scent of blood: three breaching bites in a row', { cd: 4, dmg: 36, range: [0, 320], color: '#ef4444', status: 'hemorrhage', sdur: 1.6, timing: U }, 'wolf_frenzy', [bf(0.02, { haste: 3, vfx: 'splash' }), da(0.1, 620), sl(0.25, 0.3, 'thrust', 100, { vfx: 'splash' }), da(0.45, 620), sl(0.55, 0.3, 'uppercut', 100), sl(0.8, 0.4, 'overhead', 110, { vfx: 'splash', shake: 0.3 })], ult)),
    finisher: { name: 'Taken Under', style: 'devour', color: '#bae6fd', description: 'A swirl of red water' },
  }),
  stormcoil_eel: creature({
    id: 'stormcoil_eel', name: 'Stormcoil Eel', title: 'Live Wire', role: 'Electric Constrictor Eel', body: 'eel', identity: 'grappler', aquatic: true,
    tier: 'specialist', category: 'magic', personality: 'stoic', policy: 'duelist',
    about: 'A long, slick eel striped with glowing cells. It wraps around prey and lets the current do the rest.',
    hp: 440, speed: 250, basic: [14, 90, 1.15], mass: 0.85, scale: 0.88, colors: ['#1e3a8a', '#0b1120', '#67e8f9', '#a5f3fc'],
    chains: [
      [step('Zap Bite', 'bite', 1.0, 150, -100, 0.06, { status: 'shock', statusDuration: 0.5 }), step('Coil Lash', 'sweep', 1.1, 160, -180, 0.1), step('Jolt', 'burst', 1.2, 200, -140, 0.12, { aoeRadius: 60, status: 'shock', statusDuration: 0.6 })],
      [step('Tail Whip', 'backhand', 1.05, 200, -120, 0.08), step('Squeeze', 'slam', 1.2, 120, -40, 0.14, { status: 'stun', statusDuration: 0.3 })],
      [step('Lunge', 'thrust', 1.0, 200, -100, 0.07, { lungeVx: 180 }), step('Spark Snap', 'bite', 1.2, 170, -140, 0.1, { status: 'shock', statusDuration: 0.6 })],
    ],
    specials: [
      reg(move('x_cr_eel_coil_wrap', 'Coil Wrap', 'Wraps around the prey and shocks it while it squirms', { cd: 6.5, dmg: 18, range: [0, 130], color: '#67e8f9', status: 'shock', sdur: 1.4 }, 'kraken_crush', [gr(0.1, 0.6, { radius: 120, vfx: 'lightning' }), ro(0.55, 0.4, 'shock', 110, { vfx: 'lightning' })])),
      reg(move('x_cr_eel_discharge', 'Discharge', 'Lights up from nose to tail in a burst of current', { cd: 6, dmg: 16, range: [0, 180], color: '#a5f3fc', status: 'stun', sdur: 0.6 }, 'static_halo', [ab(0.25, 1.0, 160, { vfx: 'lightning', shake: 0.2 })])),
      reg(move('x_cr_eel_strike', 'Moray Strike', 'Snaps forward out of the water with a crackling bite', { cd: 5, dmg: 16, range: [40, 240], color: '#22d3ee', status: 'shock', sdur: 0.8 }, 'dash_slash', [da(0.04, 680), sl(0.35, 1.0, 'thrust', 95, { vfx: 'lightning' })])),
    ],
    ultimate: reg(move('x_ult_cr_eel_live_wire', 'Live Wire', 'Turns the water into a live wire around it', { cd: 4, dmg: 32, range: [0, 240], color: '#67e8f9', status: 'shock', sdur: 1.8, timing: U }, 'static_halo', [hz(0.05, 0.4, 'storm_field', { atTarget: false, radius: 150, hazardDelay: 0.1, hazardDuration: 1.2 }), gr(0.35, 0.3, { radius: 130 }), ab(0.7, 0.3, 200, { vfx: 'lightning', shake: 0.35 })], ult)),
    finisher: { name: 'Shorted Out', style: 'electrocute', color: '#67e8f9', description: 'One last arc of light' },
  }),
  still_mannequin: creature({
    id: 'still_mannequin', name: 'Still Mannequin', title: 'Moves When You Blink', role: 'Jointed Stalking Horror', body: 'mannequin', identity: 'melee',
    tier: 'specialist', category: 'melee', personality: 'stoic', policy: 'flanker',
    about: 'A cracked display dummy with ball joints and a painted smile. It never moves while you watch it. You always look away eventually.',
    hp: 480, speed: 300, basic: [15, 84, 1.15], mass: 0.9, scale: 0.92, colors: ['#e7d8c4', '#78716c', '#fca5a5', '#fde2e4'], surfaceTexture: 'chiseled_stone',
    chains: [
      [step('Stiff Jab', 'thrust', 1.0, 180, -100, 0.07), step('Hinge Chop', 'overhead', 1.15, 160, -60, 0.1), step('Rigid Kick', 'kick', 1.25, 240, -180, 0.16)],
      [step('Doll Grip', 'claw', 1.05, 120, -90, 0.06, { status: 'root', statusDuration: 0.4 }), step('Head Turn Bite', 'bite', 1.2, 170, -120, 0.1, { status: 'fear', statusDuration: 0.6 })],
      [step('Arm Swing', 'backhand', 1.0, 200, -120, 0.08), step('Display Stance', 'counter', 1.2, 200, -160, 0.12)],
    ],
    specials: [
      reg(move('x_cr_mannequin_snap_turn', 'Snap Turn', 'Was across the room. Now it is right behind you', { cd: 6, dmg: 18, range: [60, 360], color: '#fca5a5', status: 'fear', sdur: 1.2 }, 'shadow_step', [bl(0.3, 1.0, 'behind', { slashKind: 'backhand', vfx: 'madness' })])),
      reg(move('x_cr_mannequin_grip', 'Porcelain Grip', 'Seizes the prey with unbending fingers and slams it down', { cd: 6.5, dmg: 20, range: [0, 120], color: '#fde2e4', status: 'cripple', sdur: 1.2 }, 'colossus_throw', [gr(0.15, 1.0, { radius: 110, vfx: 'shards' })])),
      reg(move('x_cr_mannequin_pose', 'Frozen Pose', 'Holds perfectly still; anything that hits it gets hit back', { cd: 8, dmg: 16, range: [0, 160], color: '#e7d8c4', status: 'daze', sdur: 0.8 }, 'spear_wall', [co(0.05, 1.0, { vfx: 'shards' })])),
    ],
    ultimate: reg(move('x_ult_cr_mannequin_lights_out', 'Lights Out', 'The lights flicker. Every time they come back, it is closer', { cd: 4, dmg: 34, range: [0, 420], color: '#fca5a5', status: 'fear', sdur: 2, timing: U }, 'shadow_step', [hz(0.02, 0.1, 'lantern_dark', { atTarget: false, radius: 180, hazardDelay: 0.05, hazardDuration: 1.4 }), bl(0.25, 0.25, 'front', { slashKind: 'thrust' }), bl(0.5, 0.25, 'behind', { slashKind: 'overhead' }), bl(0.75, 0.4, 'front', { slashKind: 'claw', vfx: 'madness', shake: 0.3 })], ult)),
    finisher: { name: 'Put on Display', style: 'petrify', color: '#fde2e4', description: 'Posed, very still, forever' },
  }),
  umbral_wraith: creature({
    id: 'umbral_wraith', name: 'Umbral Wraith', title: 'Cold Draft', role: 'Hovering Shadow Wraith', body: 'wraith', identity: 'melee', locomotion: 'hover',
    tier: 'specialist', category: 'magic', personality: 'chaotic', policy: 'flanker',
    about: 'A rag of living shadow with two pale points for eyes. The room goes cold a moment before it passes through you.',
    hp: 410, speed: 270, basic: [14, 92, 1.15], mass: 0.6, scale: 0.92, colors: ['#1e1b4b', '#020617', '#c7d2fe', '#a5b4fc'], surfaceTexture: 'shadow_mist',
    chains: [
      [step('Cold Touch', 'claw', 1.0, 140, -90, 0.06, { status: 'frostbite', statusDuration: 0.6 }), step('Shroud Lash', 'sweep', 1.1, 160, -160, 0.1), step('Pass Through', 'thrust', 1.25, 220, -120, 0.14, { lungeVx: 260 })],
      [step('Wail Swipe', 'backhand', 1.05, 180, -120, 0.08, { status: 'fear', statusDuration: 0.4 }), step('Grave Grip', 'slam', 1.2, 140, -60, 0.12)],
      [step('Flicker', 'flurry', 0.9, 120, -80, 0.05, { hitCount: 3 }), step('Smother', 'overhead', 1.2, 160, -80, 0.12, { status: 'blind', statusDuration: 0.6 })],
    ],
    specials: [
      reg(move('x_cr_wraith_chill_pass', 'Chill Pass', 'Glides straight through the prey, freezing it from inside', { cd: 5.5, dmg: 16, range: [40, 300], color: '#c7d2fe', status: 'frostbite', sdur: 1.6 }, 'dash_slash', [da(0.04, 640), sl(0.4, 1.0, 'sweep', 90, { vfx: 'smoke' })], { dash: { vx: 640, particle: 'smoke', afterimageRate: 0.06, hitRadius: 44, damageShare: 0.4 } })),
      reg(move('x_cr_wraith_grave_grasp', 'Grave Grasp', 'Shadow fingers grip the prey and drag it closer', { cd: 7, dmg: 14, range: [0, 220], color: '#a5b4fc', status: 'root', sdur: 1 }, 'chain_hook', [te(0.15, 1.0, { radius: 210, window: 1.2, pullStrength: 300 })])),
      reg(move('x_cr_wraith_fade', 'Fade', 'Thins to nothing and reappears out of reach', { cd: 8, dmg: 10, range: [0, 200], color: '#e0e7ff', status: 'blind', sdur: 1 }, 'shadow_step', [ro(0.05, 1.0, 'blind', 120, { vfx: 'ink' }), bf(0.1, { stealth: 0.8 }), bl(0.4, 0, 'away')])),
    ],
    ultimate: reg(move('x_ult_cr_wraith_night_shroud', 'Night Shroud', 'Drops a shroud of dark and screams inside it', { cd: 4, dmg: 30, range: [0, 260], color: '#a5b4fc', status: 'fear', sdur: 2, timing: U }, 'fear_howl', [hz(0.05, 0.3, 'eclipse_shroud', { atTarget: false, radius: 170, hazardDelay: 0.05, hazardDuration: 1.4 }), ro(0.45, 0.7, 'fear', 230, { vfx: 'moths', sfx: 'roar' })], ult)),
    finisher: { name: 'Gone Cold', style: 'banish', color: '#c7d2fe', description: 'Breath fogs, then stops' },
  }),
  // ============================================================ RARE
  spikeback_stegosaur: creature({
    id: 'spikeback_stegosaur', name: 'Spikeback Stegosaur', title: 'Plated Wall', role: 'Spike-Tailed Armoured Grazer', body: 'stegosaur', identity: 'melee', locomotion: 'quadruped',
    tier: 'specialist', category: 'heavy', personality: 'stoic', policy: 'tank',
    about: 'A plated plant-eater the size of a bus. It does not chase; it turns its back, and the four-spike tail does the arguing.',
    hp: 900, speed: 190, basic: [21, 110, 1.5], mass: 2.0, scale: 1.12, colors: ['#4d7c0f', '#3f3f12', '#f97316', '#fdba74'], surfaceTexture: 'dragon_scales',
    chains: [
      [step('Tail Swipe', 'sweep', 1.0, 240, -180, 0.16, { status: 'bleed', statusDuration: 0.6 }), step('Head Shove', 'thrust', 1.1, 260, -120, 0.12), step('Spike Slam', 'overhead', 1.3, 260, -80, 0.22, { status: 'bleed', statusDuration: 1 })],
      [step('Stomp', 'slam', 1.05, 160, -60, 0.14, { status: 'daze', statusDuration: 0.4 }), step('Plate Check', 'backhand', 1.2, 300, -160, 0.18)],
      [step('Low Swing', 'sweep', 1.0, 200, -240, 0.16), step('Thagomizer', 'spin', 1.3, 280, -220, 0.24, { status: 'bleed', statusDuration: 1 })],
    ],
    specials: [
      reg(move('x_cr_stego_spike_swing', 'Spike Swing', 'Pivots and swings the spiked tail through everything behind', { cd: 5.5, dmg: 26, range: [0, 160], color: '#f97316', status: 'bleed', sdur: 1.6 }, 'hydra_thrash', [sl(0.3, 1.0, 'sweep', 150, { offsetX: 0, vfx: 'shards', shake: 0.25 })])),
      reg(move('x_cr_stego_plate_flush', 'Plate Flush', 'Flushes its plates red; blows bounce off and it shoves back', { cd: 9, dmg: 14, range: [0, 160], color: '#fdba74', status: 'daze', sdur: 0.8 }, 'shield_charge', [bf(0.02, { shield: 60, vfx: 'embers' }), co(0.1, 0.9, { vfx: 'embers' })])),
      reg(move('x_cr_stego_tail_whirl', 'Tail Whirl', 'Spins on the spot with the tail held out', { cd: 7, dmg: 22, range: [0, 140], color: '#ea580c', status: 'bleed', sdur: 1 }, 'whirlwind', [cn(0.1, 1.0, 'whirl', 0.8, { vfx: 'shards' })])),
    ],
    ultimate: reg(move('x_ult_cr_stego_stampede', 'Spike Stampede', 'Charges, stamps and finishes with a full tail spin', { cd: 4, dmg: 42, range: [0, 340], color: '#f97316', status: 'bleed', sdur: 2, timing: U }, 'bull_stampede', [da(0.05, 560), sm(0.35, 0.3, 140, { vfx: 'smoke', shake: 0.3 }), sl(0.7, 0.7, 'spin', 170, { offsetX: 0, vfx: 'shards', shake: 0.35 })], { ultimate: true, dash: { vx: 560, particle: 'dust', afterimageRate: 0.1, hitRadius: 60, damageShare: 0.2 } })),
    finisher: { name: 'Spiked', style: 'impale', color: '#f97316', description: 'Four spikes, one swing' },
  }),
  clubtail_ankylosaur: creature({
    id: 'clubtail_ankylosaur', name: 'Clubtail Ankylosaur', title: 'Living Fortress', role: 'Club-Tailed Armour Tank', body: 'ankylosaur', identity: 'melee', locomotion: 'quadruped',
    tier: 'specialist', category: 'heavy', personality: 'stoic', policy: 'juggernaut',
    about: 'Low, wide and armoured like a vault, with a bone club on its tail heavy enough to break legs.',
    hp: 960, speed: 180, basic: [22, 106, 1.6], mass: 2.2, scale: 1.1, colors: ['#78716c', '#292524', '#fbbf24', '#fde68a'], surfaceTexture: 'chiseled_stone',
    chains: [
      [step('Club Swing', 'sweep', 1.0, 280, -200, 0.2, { status: 'cripple', statusDuration: 0.6 }), step('Shell Bump', 'backhand', 1.1, 260, -100, 0.12), step('Club Smash', 'overhead', 1.35, 220, -60, 0.24, { status: 'knockdown', statusDuration: 0.5 })],
      [step('Beak Nip', 'bite', 1.0, 150, -100, 0.08), step('Low Club', 'sweep', 1.2, 200, -260, 0.18, { status: 'cripple', statusDuration: 0.8 })],
      [step('Stamp', 'slam', 1.05, 160, -40, 0.14), step('Backswing', 'backhand', 1.3, 320, -180, 0.22)],
    ],
    specials: [
      reg(move('x_cr_anky_club_smash', 'Club Smash', 'Brings the tail club down like a wrecking ball', { cd: 6, dmg: 28, range: [0, 150], color: '#fbbf24', status: 'knockdown', sdur: 0.8 }, 'launcher_slam', [sl(0.35, 0.6, 'overhead', 120, { vfx: 'shards' }), sm(0.45, 0.4, 110, { vfx: 'smoke', shake: 0.35 })])),
      reg(move('x_cr_anky_shell_brace', 'Shell Brace', 'Tucks in behind its armour; shots glance off back at the shooter', { cd: 9, dmg: 0, range: [0, 400], color: '#fde68a' }, 'bastion_heal', [bf(0.02, { shield: 80, vfx: 'runes' }), rf(0.05, 1.2)])),
      reg(move('x_cr_anky_ground_thump', 'Ground Thump', 'Rears up and drops; the ground cracks around it', { cd: 7, dmg: 22, range: [0, 180], color: '#d97706', status: 'daze', sdur: 0.8 }, 'earthshaker', [sm(0.4, 0.7, 150, { vfx: 'smoke', shake: 0.3 }), hz(0.5, 0.3, 'fissure', { atTarget: false, offsetX: 60, radius: 90, hazardDelay: 0.1 })])),
    ],
    ultimate: reg(move('x_ult_cr_anky_wrecking_ball', 'Wrecking Ball', 'Spins like a millstone, the club smashing anything in reach', { cd: 4, dmg: 42, range: [0, 220], color: '#fbbf24', status: 'cripple', sdur: 2, timing: U }, 'whirlwind', [cn(0.1, 0.7, 'whirl', 1.0, { vfx: 'smoke' }), sm(0.85, 0.3, 160, { vfx: 'starburst', shake: 0.45 })], ult)),
    finisher: { name: 'Clubbed', style: 'crush', color: '#fbbf24', description: 'One swing was enough' },
  }),
  anvilhead_shark: creature({
    id: 'anvilhead_shark', name: 'Anvilhead Shark', title: 'Hammer of the Shoals', role: 'Hammerhead Ram Hunter', body: 'hammerhead', identity: 'melee', aquatic: true,
    tier: 'specialist', category: 'melee', personality: 'proud', policy: 'bruiser',
    about: 'A hammer-headed shark that senses a heartbeat through sand and water, then rams it flat with a skull like an anvil.',
    hp: 760, speed: 270, basic: [21, 96, 1.3], mass: 1.5, scale: 1.08, colors: ['#475569', '#0f172a', '#fde68a', '#bae6fd'], surfaceTexture: 'dragon_scales',
    chains: [
      [step('Hammer Ram', 'thrust', 1.0, 300, -120, 0.16), step('Side Bite', 'bite', 1.1, 170, -120, 0.08, { status: 'bleed', statusDuration: 0.8 }), step('Skull Slam', 'overhead', 1.3, 220, -60, 0.22, { status: 'daze', statusDuration: 0.5 })],
      [step('Head Sweep', 'sweep', 1.05, 220, -220, 0.16), step('Breach Bite', 'uppercut', 1.25, 200, -340, 0.2)],
      [step('Tail Smack', 'backhand', 1.0, 240, -140, 0.12), step('Pin Bite', 'slam', 1.25, 140, -40, 0.16, { status: 'root', statusDuration: 0.5 })],
    ],
    specials: [
      reg(move('x_cr_hammer_ram', 'Hammer Ram', 'Charges and rams with the whole flat skull', { cd: 5.5, dmg: 26, range: [60, 300], color: '#fde68a', status: 'daze', sdur: 1 }, 'bull_stampede', [da(0.04, 720), sm(0.4, 1.0, 90, { vfx: 'splash', shake: 0.3 })], { dash: { vx: 720, particle: 'smoke', afterimageRate: 0.08, hitRadius: 52, damageShare: 0.3, carry: true } })),
      reg(move('x_cr_hammer_sense', 'Electrosense', 'Feels the heartbeat, slips under and bites from below', { cd: 7, dmg: 22, range: [60, 340], color: '#bae6fd', status: 'bleed', sdur: 1.2 }, 'shadow_step', [bf(0.02, { stealth: 0.4, vfx: 'splash' }), bl(0.45, 1.0, 'front', { slashKind: 'uppercut', vfx: 'lightning' })])),
      reg(move('x_cr_hammer_pin', 'Head Pin', 'Pins the prey under its hammer and bites', { cd: 7, dmg: 24, range: [0, 120], color: '#94a3b8', status: 'root', sdur: 1 }, 'kraken_crush', [gr(0.1, 0.6, { radius: 110 }), sm(0.6, 0.4, 80, { vfx: 'splash' })])),
    ],
    ultimate: reg(move('x_ult_cr_hammer_hunt', 'Shoal Hunt', 'Rams, wheels round and rams again, then breaches through', { cd: 4, dmg: 40, range: [0, 360], color: '#fde68a', status: 'bleed', sdur: 1.8, timing: U }, 'bull_stampede', [da(0.05, 700), sl(0.25, 0.3, 'thrust', 110, { vfx: 'splash' }), bl(0.45, 0, 'behind'), da(0.5, 700), sl(0.65, 0.3, 'thrust', 110), lp(0.75, -560, 200), sl(0.9, 0.4, 'uppercut', 120, { vfx: 'splash', shake: 0.35 })], ult)),
    finisher: { name: 'Hammered', style: 'crush', color: '#fde68a', description: 'Flattened into the sand' },
  }),
  abyss_angler: creature({
    id: 'abyss_angler', name: 'Abyss Angler', title: 'Light in the Deep', role: 'Lure-Light Deep Horror', body: 'angler', identity: 'melee', aquatic: true,
    tier: 'specialist', category: 'magic', personality: 'chaotic', policy: 'duelist',
    about: 'A bloated black fish from water too deep for light, except for the glowing lure on its head. Look at the light. Do not look at the teeth.',
    hp: 720, speed: 220, basic: [20, 100, 1.35], mass: 1.4, scale: 1.08, colors: ['#1c1917', '#020617', '#5eead4', '#99f6e4'], surfaceTexture: 'flayed_flesh',
    chains: [
      [step('Gulp', 'bite', 1.0, 160, -100, 0.08), step('Needle Teeth', 'flurry', 1.0, 140, -100, 0.06, { hitCount: 2, status: 'bleed', statusDuration: 0.6 }), step('Engulf', 'slam', 1.3, 160, -40, 0.18, { status: 'root', statusDuration: 0.5 })],
      [step('Lure Flash', 'burst', 1.0, 140, -100, 0.06, { aoeRadius: 70, status: 'daze', statusDuration: 0.5 }), step('Snap', 'bite', 1.25, 200, -140, 0.12)],
      [step('Fin Slap', 'backhand', 1.0, 200, -120, 0.08), step('Jaw Drop', 'overhead', 1.25, 180, -60, 0.16, { status: 'fear', statusDuration: 0.6 })],
    ],
    specials: [
      reg(move('x_cr_angler_lure', 'The Lure', 'The light sways; the prey drifts toward it, dazed', { cd: 7, dmg: 14, range: [0, 260], color: '#5eead4', status: 'daze', sdur: 1.4 }, 'void_vortex', [pl(0.15, 0.4, 240, { pullStrength: 520, vfx: 'runes' }), ro(0.5, 0.6, 'daze', 120, { vfx: 'runes' })])),
      reg(move('x_cr_angler_gulp', 'Gulp Lunge', 'Lunges with the jaw unhinged and swallows the prey whole for a moment', { cd: 6.5, dmg: 24, range: [40, 220], color: '#99f6e4', status: 'bleed', sdur: 1.2 }, 'vampire_bite', [da(0.04, 560), gr(0.35, 1.0, { radius: 110, lifesteal: 0.3 })])),
      reg(move('x_cr_angler_darkwater', 'Darkwater', 'Douses its lure; in the pitch black only it can see', { cd: 8, dmg: 16, range: [0, 300], color: '#2dd4bf', status: 'blind', sdur: 1.6 }, 'shadow_step', [hz(0.05, 0.4, 'lantern_dark', { atTarget: false, radius: 160, hazardDelay: 0.05, hazardDuration: 1.4 }), bl(0.45, 0.6, 'behind', { slashKind: 'claw' })])),
    ],
    ultimate: reg(move('x_ult_cr_angler_deep_light', 'Deep Light', 'The lure blazes; everything caught in it is pulled into the jaws', { cd: 4, dmg: 40, range: [0, 300], color: '#5eead4', status: 'fear', sdur: 2, timing: U }, 'void_vortex', [ro(0.05, 0.2, 'stun', 200, { vfx: 'runes' }), pl(0.25, 0.3, 300, { pullStrength: 680 }), sl(0.6, 0.5, 'overhead', 130, { vfx: 'madness', shake: 0.4 })], ult)),
    finisher: { name: 'Lured In', style: 'devour', color: '#5eead4', description: 'The light goes out' },
  }),
  faceless_stalker: creature({
    id: 'faceless_stalker', name: 'Faceless Stalker', title: 'Tall Grey Shape', role: 'Faceless Long-Reach Horror', body: 'stalker', identity: 'melee',
    tier: 'specialist', category: 'magic', personality: 'stoic', policy: 'duelist',
    about: 'Far too tall, grey and gaunt, with a smooth blank head split by a single seam. It is always a little closer than the last time you checked.',
    hp: 740, speed: 250, basic: [20, 118, 1.35], mass: 1.1, scale: 1.18, colors: ['#9ca3af', '#111827', '#f5f5f4', '#e5e7eb'], surfaceTexture: 'shadow_mist',
    chains: [
      [step('Long Reach', 'thrust', 1.0, 200, -100, 0.08, { rangeBonus: 30 }), step('Seam Bite', 'bite', 1.15, 170, -120, 0.1, { status: 'fear', statusDuration: 0.6 }), step('Overhead Grasp', 'slam', 1.3, 200, -60, 0.18)],
      [step('Finger Rake', 'claw', 1.0, 160, -100, 0.07, { rangeBonus: 20, status: 'bleed', statusDuration: 0.6 }), step('Backhand', 'backhand', 1.2, 260, -140, 0.14)],
      [step('Tilt', 'counter', 1.0, 180, -100, 0.08), step('Lift and Drop', 'uppercut', 1.3, 160, -380, 0.2)],
    ],
    specials: [
      reg(move('x_cr_stalker_static_step', 'Static Step', 'The air crackles. It is somewhere else, much closer', { cd: 6, dmg: 22, range: [80, 420], color: '#f5f5f4', status: 'fear', sdur: 1.4 }, 'shadow_step', [ro(0.05, 0, 'daze', 50, { vfx: 'lightning' }), bl(0.35, 1.0, 'front', { slashKind: 'thrust', vfx: 'madness' })])),
      reg(move('x_cr_stalker_lift', 'Hoist', 'Lifts the prey by the throat and hangs it there', { cd: 7, dmg: 24, range: [0, 150], color: '#e5e7eb', status: 'tele_hold', sdur: 1 }, 'colossus_throw', [gr(0.1, 0.6, { radius: 140 }), lf(0.5, 0.4, 150, { vy: -620 })])),
      reg(move('x_cr_stalker_unseen', 'Unseen', 'Stands where you cannot see it, then is just there', { cd: 8, dmg: 20, range: [60, 360], color: '#9ca3af', status: 'blind', sdur: 1.2 }, 'shadow_step', [bf(0.02, { stealth: 0.9, vfx: 'smoke' }), bl(0.6, 1.0, 'behind', { slashKind: 'overhead', vfx: 'ink' })])),
    ],
    ultimate: reg(move('x_ult_cr_stalker_haunt', 'Static Haunt', 'The world fills with static; it appears on every side', { cd: 4, dmg: 40, range: [0, 420], color: '#f5f5f4', status: 'fear', sdur: 2.2, timing: U }, 'shadow_step', [hz(0.02, 0.2, 'eclipse_shroud', { atTarget: false, radius: 200, hazardDelay: 0.05, hazardDuration: 1.4 }), bl(0.25, 0.2, 'behind', { slashKind: 'claw' }), bl(0.45, 0.2, 'front', { slashKind: 'thrust' }), bl(0.65, 0.2, 'above', { slashKind: 'overhead' }), gr(0.85, 0.4, { radius: 140 })], ult)),
    finisher: { name: 'Taken', style: 'banish', color: '#f5f5f4', description: 'Only the static remains' },
  }),
  the_shrieker: creature({
    id: 'the_shrieker', name: 'The Shrieker', title: 'Mouth That Screams', role: 'Screaming Stun Horror', body: 'shrieker', identity: 'melee',
    tier: 'specialist', category: 'magic', personality: 'chaotic', policy: 'rushdown',
    about: 'A starved, stooped figure whose jaw hangs down to its chest. When it screams, your legs simply stop working.',
    hp: 700, speed: 270, basic: [20, 92, 1.25], mass: 1.0, scale: 1.05, colors: ['#a8a29e', '#292524', '#fb7185', '#fecdd3'], surfaceTexture: 'flayed_flesh',
    chains: [
      [step('Claw', 'claw', 1.0, 160, -100, 0.07), step('Jaw Snap', 'bite', 1.15, 170, -120, 0.1), step('Point-Blank Scream', 'burst', 1.25, 220, -140, 0.14, { aoeRadius: 70, status: 'daze', statusDuration: 0.6 })],
      [step('Thrash', 'flurry', 0.9, 130, -90, 0.06, { hitCount: 3 }), step('Lunge', 'thrust', 1.2, 240, -120, 0.14, { lungeVx: 240 })],
      [step('Wail Swipe', 'sweep', 1.0, 160, -200, 0.12, { status: 'fear', statusDuration: 0.5 }), step('Head Crack', 'overhead', 1.3, 180, -60, 0.18)],
    ],
    specials: [
      reg(move('x_cr_shrieker_scream', 'Shriek', 'A scream that locks every muscle in reach', { cd: 7, dmg: 16, range: [0, 210], color: '#fb7185', status: 'stun', sdur: 1.1 }, 'nm_screaming_choir', [ro(0.25, 1.0, 'stun', 200, { vfx: 'ring', sfx: 'roar', shake: 0.25 })])),
      reg(move('x_cr_shrieker_lunge', 'Lunging Wail', 'Screams as it throws itself at the prey', { cd: 5.5, dmg: 22, range: [40, 280], color: '#fecdd3', status: 'fear', sdur: 1 }, 'pounce_maul', [lp(0.02, -420, 420), sl(0.5, 1.0, 'claw', 100, { vfx: 'madness' })])),
      reg(move('x_cr_shrieker_sonic_tear', 'Sonic Tear', 'Screams into the floor ahead; the air itself tears', { cd: 6.5, dmg: 20, range: [40, 240], color: '#f43f5e', status: 'daze', sdur: 1 }, 'fear_howl', [hz(0.2, 1.0, 'sonic_cone', { atTarget: false, offsetX: 90, radius: 100, hazardDelay: 0.1, hazardDuration: 0.6 })])),
    ],
    ultimate: reg(move('x_ult_cr_shrieker_death_scream', 'Death Scream', 'Screams until the walls shake, then tears into what is left standing', { cd: 4, dmg: 40, range: [0, 280], color: '#fb7185', status: 'stun', sdur: 1.6, timing: U }, 'nm_screaming_choir', [ro(0.1, 0.4, 'stun', 280, { vfx: 'ring', sfx: 'roar', shake: 0.5 }), da(0.45, 600), cn(0.55, 0.6, 'flurry', 0.5, { vfx: 'madness' })], ult)),
    finisher: { name: 'Screamed Hollow', style: 'shatter', color: '#fb7185', description: 'Ears ringing forever' },
  }),
  // ============================================================ EPIC
  trihorn_charger: creature({
    id: 'trihorn_charger', name: 'Trihorn Charger', title: 'Three-Horned Battering Ram', role: 'Horned Charging Behemoth', body: 'triceratops', identity: 'grappler', locomotion: 'quadruped',
    tier: 'elite', category: 'heavy', personality: 'proud', policy: 'juggernaut',
    about: 'A frilled, three-horned giant that lowers its head and does not stop until something breaks.',
    hp: 1080, speed: 220, basic: [25, 112, 1.5], mass: 2.4, scale: 1.26, colors: ['#a16207', '#422006', '#f5f5f4', '#fde68a'], surfaceTexture: 'weathered_leather',
    chains: [
      [step('Horn Hook', 'uppercut', 1.0, 240, -280, 0.18), step('Frill Bash', 'backhand', 1.15, 300, -160, 0.18, { status: 'daze', statusDuration: 0.5 }), step('Gore', 'thrust', 1.35, 320, -200, 0.26, { status: 'bleed', statusDuration: 1 })],
      [step('Stamp', 'slam', 1.05, 160, -40, 0.16, { status: 'cripple', statusDuration: 0.6 }), step('Head Toss', 'uppercut', 1.3, 220, -420, 0.24)],
      [step('Beak Bite', 'bite', 1.0, 160, -100, 0.08), step('Shoulder Barge', 'thrust', 1.25, 340, -140, 0.2, { lungeVx: 240 })],
    ],
    specials: [
      reg(move('x_cr_trihorn_charge', 'Horn Charge', 'Lowers the horns and charges, carrying the prey into the wall', { cd: 6, dmg: 30, range: [80, 360], color: '#f5f5f4', status: 'bleed', sdur: 1.2 }, 'bull_stampede', [da(0.04, 780), sm(0.6, 1.0, 100, { vfx: 'smoke', shake: 0.4 })], { dash: { vx: 780, particle: 'dust', afterimageRate: 0.08, hitRadius: 60, damageShare: 0.4, carry: true } })),
      reg(move('x_cr_trihorn_gore_toss', 'Gore Toss', 'Hooks the prey on its horns and flings it skyward', { cd: 7, dmg: 28, range: [0, 130], color: '#fde68a', status: 'bleed', sdur: 1.4 }, 'colossus_throw', [gr(0.1, 0.6, { radius: 120 }), lf(0.45, 0.4, 150, { vy: -760, vfx: 'shards' })])),
      reg(move('x_cr_trihorn_frill_flare', 'Frill Flare', 'Rears up and flares the frill with a bellow that shakes nerve', { cd: 8, dmg: 16, range: [0, 240], color: '#facc15', status: 'fear', sdur: 1.4 }, 'fear_howl', [bf(0.02, { unstoppable: 2.5 }), ro(0.2, 1.0, 'fear', 220, { vfx: 'starburst', sfx: 'roar' })])),
    ],
    ultimate: reg(move('x_ult_cr_trihorn_stampede', 'Stampede', 'Charges across the arena three times without slowing', { cd: 4, dmg: 46, range: [0, 520], color: '#f5f5f4', status: 'knockdown', sdur: 1.2, timing: U }, 'bull_stampede', [da(0.05, 820), sm(0.3, 0.3, 120, { vfx: 'smoke', shake: 0.3 }), bl(0.42, 0, 'behind'), da(0.48, 820), sm(0.7, 0.3, 120), bl(0.78, 0, 'behind'), sm(0.92, 0.4, 170, { vfx: 'starburst', shake: 0.45 })], { ultimate: true, dash: { vx: 820, particle: 'dust', afterimageRate: 0.08, hitRadius: 64, damageShare: 0.2 } })),
    finisher: { name: 'Gored', style: 'impale', color: '#f5f5f4', description: 'Lifted on three horns' },
  }),
  river_sailback: creature({
    id: 'river_sailback', name: 'River Sailback', title: 'Shallows Hunter', role: 'Sail-Backed River Predator', body: 'sailback', identity: 'melee', aquatic: true,
    tier: 'elite', category: 'melee', personality: 'feral', policy: 'bruiser',
    about: 'A crocodile-jawed giant with a tall sail on its back that wades the shallows and snatches anything that comes to drink.',
    hp: 1020, speed: 240, basic: [25, 112, 1.4], mass: 2.1, scale: 1.24, colors: ['#3f6212', '#1a2e05', '#f87171', '#fecaca'], surfaceTexture: 'dragon_scales',
    chains: [
      [step('Snout Snap', 'bite', 1.0, 180, -110, 0.1), step('Hook Claw', 'claw', 1.15, 200, -140, 0.12, { status: 'bleed', statusDuration: 0.8 }), step('Croc Roll Bite', 'spin', 1.35, 260, -200, 0.24)],
      [step('Sail Check', 'backhand', 1.05, 280, -150, 0.16), step('Tail Sweep', 'sweep', 1.25, 220, -260, 0.2)],
      [step('Wade Lunge', 'thrust', 1.0, 260, -120, 0.14, { lungeVx: 220 }), step('Jaw Clamp', 'slam', 1.3, 160, -40, 0.18, { status: 'root', statusDuration: 0.6 })],
    ],
    specials: [
      reg(move('x_cr_sailback_snatch', 'Riverbank Snatch', 'Bursts out of the shallows and snaps the prey off its feet', { cd: 6, dmg: 30, range: [60, 320], color: '#fecaca', status: 'bleed', sdur: 1.4 }, 'pounce_maul', [hz(0.0, 0.1, 'waterspout', { atTarget: false, radius: 70, hazardDelay: 0.05, hazardDuration: 0.4 }), lp(0.04, -460, 460, { vfx: 'splash' }), sl(0.55, 0.9, 'thrust', 120, { vfx: 'splash', shake: 0.3 })])),
      reg(move('x_cr_sailback_sail_flare', 'Sail Flare', 'Flushes its sail blood-red and bellows', { cd: 9, dmg: 12, range: [0, 260], color: '#f87171', status: 'fear', sdur: 1.4 }, 'fear_howl', [bf(0.02, { haste: 3 }), ro(0.15, 1.0, 'fear', 230, { vfx: 'embers', sfx: 'roar' })])),
      reg(move('x_cr_sailback_hook_claw', 'Fisher\'s Hook', 'Hooks the prey with a thumb claw and drags it in to the jaws', { cd: 6.5, dmg: 26, range: [0, 220], color: '#ef4444', status: 'bleed', sdur: 1 }, 'chain_hook', [pl(0.15, 0.3, 220, { pullStrength: 600 }), sl(0.5, 0.7, 'claw', 120, { vfx: 'splash' })])),
    ],
    ultimate: reg(move('x_ult_cr_sailback_flood', 'Flood Hunter', 'The river rises; it surges through the flood and drags the prey under', { cd: 4, dmg: 44, range: [0, 380], color: '#f87171', status: 'bleed', sdur: 2, timing: U }, 'kraken_crush', [hz(0.02, 0.2, 'rising_water', { atTarget: false, radius: 180, hazardDelay: 0.05, hazardDuration: 1.4 }), da(0.25, 640), gr(0.5, 0.5, { radius: 130 }), sm(0.85, 0.3, 140, { vfx: 'splash', shake: 0.4 })], ult)),
    finisher: { name: 'Dragged Under', style: 'devour', color: '#f87171', description: 'A swirl, a ripple, nothing' },
  }),
  deepgrasp_squid: creature({
    id: 'deepgrasp_squid', name: 'Deepgrasp Squid', title: 'Arms of the Trench', role: 'Giant Squid Grappler', body: 'squid', identity: 'grappler', aquatic: true,
    tier: 'elite', category: 'heavy', personality: 'stoic', policy: 'tank',
    about: 'A trench squid as long as a boat, with plate-sized eyes and hooked suckers. It wraps, squeezes and drags.',
    hp: 1040, speed: 200, basic: [25, 124, 1.5], mass: 2.0, scale: 1.22, colors: ['#be123c', '#4c0519', '#fda4af', '#ffe4e6'], surfaceTexture: 'flayed_flesh',
    chains: [
      [step('Tentacle Lash', 'sweep', 1.0, 220, -180, 0.14, { rangeBonus: 20 }), step('Sucker Grip', 'claw', 1.1, 120, -80, 0.08, { status: 'root', statusDuration: 0.5 }), step('Beak Bite', 'bite', 1.35, 180, -140, 0.18, { status: 'bleed', statusDuration: 1 })],
      [step('Double Lash', 'flurry', 0.95, 160, -120, 0.08, { hitCount: 2, rangeBonus: 20 }), step('Wrap Slam', 'slam', 1.3, 140, -40, 0.2)],
      [step('Arm Whip', 'backhand', 1.0, 260, -160, 0.14), step('Coil Lift', 'uppercut', 1.3, 160, -400, 0.2)],
    ],
    specials: [
      reg(move('x_cr_squid_embrace', 'Crushing Embrace', 'Wraps the prey in eight arms and squeezes', { cd: 6.5, dmg: 30, range: [0, 160], color: '#fda4af', status: 'root', sdur: 1.4 }, 'kraken_crush', [gr(0.1, 0.5, { radius: 150 }), cn(0.4, 0.5, 'whirl', 0.6, { vfx: 'splash' })])),
      reg(move('x_cr_squid_ink', 'Ink Cloud', 'Blasts a black cloud of ink and lashes out of it', { cd: 8, dmg: 18, range: [0, 220], color: '#1f2937', status: 'blind', sdur: 1.8 }, 'shadow_step', [hz(0.05, 0.4, 'eclipse_shroud', { atTarget: false, radius: 140, hazardDelay: 0.02, hazardDuration: 1.2 }), sl(0.5, 0.6, 'sweep', 150, { offsetX: 0, vfx: 'ink' })])),
      reg(move('x_cr_squid_reach', 'Long Reach', 'Two feeding arms shoot out and haul the prey in', { cd: 6, dmg: 22, range: [0, 280], color: '#fb7185', status: 'cripple', sdur: 1 }, 'chain_hook', [te(0.1, 0.5, { radius: 260, window: 1.0, pullStrength: 420 }), sl(0.6, 0.5, 'thrust', 130, { vfx: 'splash' })])),
    ],
    ultimate: reg(move('x_ult_cr_squid_trench', 'Pull to the Trench', 'Every arm reaches out; everything nearby is hauled in and crushed', { cd: 4, dmg: 44, range: [0, 320], color: '#fda4af', status: 'root', sdur: 2, timing: U }, 'void_vortex', [pl(0.1, 0.2, 320, { pullStrength: 720, vfx: 'splash' }), gr(0.4, 0.4, { radius: 160 }), sm(0.8, 0.4, 170, { vfx: 'splash', shake: 0.45 })], ult)),
    finisher: { name: 'Pulled Down', style: 'devour', color: '#fda4af', description: 'Wrapped and gone' },
  }),
  bog_mother: creature({
    id: 'bog_mother', name: 'Bog Mother', title: 'She Who Waits in the Reeds', role: 'Swamp Horror Grappler', body: 'bog_horror', identity: 'grappler',
    tier: 'elite', category: 'magic', personality: 'stoic', policy: 'tank',
    about: 'A hunched shape of moss, mud and long black hair with two marsh-light eyes. It does not chase. The bog brings you to it.',
    hp: 1060, speed: 190, basic: [24, 110, 1.5], mass: 2.1, scale: 1.24, colors: ['#3f6212', '#1c1917', '#bef264', '#d9f99d'], surfaceTexture: 'flayed_flesh',
    chains: [
      [step('Muck Slap', 'backhand', 1.0, 220, -120, 0.12), step('Root Grip', 'claw', 1.1, 120, -80, 0.08, { status: 'root', statusDuration: 0.6 }), step('Drowning Shove', 'slam', 1.35, 160, -40, 0.2, { status: 'poison', statusDuration: 1 })],
      [step('Hair Lash', 'sweep', 1.0, 180, -200, 0.12, { rangeBonus: 20 }), step('Mud Fist', 'overhead', 1.3, 200, -80, 0.2)],
      [step('Grasp', 'claw', 1.0, 140, -100, 0.08), step('Rot Kiss', 'bite', 1.3, 160, -120, 0.14, { status: 'poison', statusDuration: 1, lifestealRatio: 0.2 })],
    ],
    specials: [
      reg(move('x_cr_bog_mire_grasp', 'Mire Grasp', 'Hands of mud rise from the ground ahead and hold', { cd: 6.5, dmg: 20, range: [0, 240], color: '#bef264', status: 'root', sdur: 1.4 }, 'vine_snare', [hz(0.15, 1.0, 'root_eruption', { atTarget: false, offsetX: 90, radius: 90, hazardDelay: 0.2, hazardDuration: 0.8 })])),
      reg(move('x_cr_bog_drowning_hold', 'Drowning Hold', 'Pulls the prey into its arms and pushes it under', { cd: 7, dmg: 30, range: [0, 140], color: '#84cc16', status: 'poison', sdur: 1.8 }, 'kraken_crush', [gr(0.1, 0.6, { radius: 130, lifesteal: 0.25 }), sm(0.6, 0.4, 100, { vfx: 'smoke' })])),
      reg(move('x_cr_bog_rot_breath', 'Rot Breath', 'Exhales a sweet, sick swamp gas', { cd: 8, dmg: 18, range: [0, 200], color: '#d9f99d', status: 'weakness', sdur: 2 }, 'fear_howl', [ro(0.2, 0.5, 'poison', 180, { vfx: 'smoke' }), hz(0.4, 0.5, 'spore_cloud', { atTarget: false, offsetX: 50, radius: 90, hazardDuration: 1.2 })])),
    ],
    ultimate: reg(move('x_ult_cr_bog_swallowed', 'Swallowed by the Bog', 'The ground turns to sucking mud and pulls everything toward her', { cd: 4, dmg: 44, range: [0, 340], color: '#bef264', status: 'root', sdur: 2.2, timing: U }, 'void_vortex', [hz(0.02, 0.4, 'whirlpool', { atTarget: false, radius: 170, hazardDelay: 0.05, hazardDuration: 1.6 }), pl(0.3, 0.2, 300, { pullStrength: 560 }), gr(0.7, 0.4, { radius: 140 })], ult)),
    finisher: { name: 'Sunk', style: 'erode', color: '#bef264', description: 'Bubbles in the reeds' },
  }),
  skin_mimic: creature({
    id: 'skin_mimic', name: 'Skin Mimic', title: 'Almost a Person', role: 'Shape-Copying Horror', body: 'mimic', identity: 'melee',
    tier: 'elite', category: 'magic', personality: 'chaotic', policy: 'flanker',
    about: 'From a distance it looks like someone you know. Up close the proportions are wrong, the smile is too wide, and the jaw splits open sideways.',
    hp: 990, speed: 260, basic: [24, 100, 1.3], mass: 1.3, scale: 1.12, colors: ['#e0b39b', '#3b0764', '#e879f9', '#f5d0fe'], surfaceTexture: 'flayed_flesh',
    chains: [
      [step('Friendly Hand', 'claw', 1.0, 140, -100, 0.07), step('Split Jaw', 'bite', 1.2, 180, -130, 0.12, { status: 'fear', statusDuration: 0.6 }), step('Wrong Elbow', 'backhand', 1.3, 260, -160, 0.18)],
      [step('Copied Jab', 'thrust', 1.0, 200, -100, 0.08), step('Copied Kick', 'kick', 1.2, 240, -180, 0.16)],
      [step('Lurch', 'flurry', 0.95, 140, -100, 0.06, { hitCount: 3 }), step('Unfold', 'uppercut', 1.3, 180, -380, 0.2)],
    ],
    specials: [
      reg(move('x_cr_mimic_wrong_voice', 'Wrong Voice', 'Calls out in a voice you trust, then is behind you', { cd: 7, dmg: 24, range: [60, 380], color: '#f5d0fe', status: 'fear', sdur: 1.4 }, 'shadow_step', [ro(0.05, 0.2, 'daze', 140, { vfx: 'moths' }), bl(0.4, 0.8, 'behind', { slashKind: 'claw', vfx: 'madness' })])),
      reg(move('x_cr_mimic_split_jaw', 'Split Jaw', 'The face opens down the middle and takes a bite', { cd: 6.5, dmg: 30, range: [0, 140], color: '#e879f9', status: 'bleed', sdur: 1.6 }, 'vampire_bite', [gr(0.15, 1.0, { radius: 120, lifesteal: 0.3, vfx: 'madness' })])),
      reg(move('x_cr_mimic_copy', 'Copycat', 'Watches what you just did and does it back, all wrong', { cd: 8, dmg: 26, range: [0, 400], color: '#d946ef' }, 'shadow_step', [bf(0.02, { vfx: 'moths' }), mi(0.3, 1.0)])),
    ],
    ultimate: reg(move('x_ult_cr_mimic_your_face', 'Wearing Your Face', 'Becomes a perfect copy of the prey for one awful moment, and attacks', { cd: 4, dmg: 44, range: [0, 360], color: '#e879f9', status: 'fear', sdur: 2, timing: U }, 'shadow_step', [mi(0.15, 0.4), bl(0.5, 0.2, 'behind', { slashKind: 'thrust' }), gr(0.75, 0.4, { radius: 130, vfx: 'madness' })], ult)),
    finisher: { name: 'Replaced', style: 'banish', color: '#e879f9', description: 'Someone walks home wearing your face' },
  }),
  // ============================================================ LEGENDARY
  gravejaw_tyrant: creature({
    id: 'gravejaw_tyrant', name: 'Gravejaw Tyrant', title: 'King of Bones', role: 'Apex Tyrant Predator', body: 'tyrant', identity: 'grappler',
    tier: 'elite', category: 'heavy', personality: 'proud', policy: 'juggernaut',
    about: 'Six tons of muscle behind a skull built for one thing: a bite that breaks bone. Its roar empties forests.',
    hp: 1260, speed: 230, basic: [29, 122, 1.45], mass: 2.6, scale: 1.36, colors: ['#57534e', '#1c1917', '#f59e0b', '#fde68a'], surfaceTexture: 'dragon_scales',
    chains: [
      [step('Snap', 'bite', 1.0, 200, -120, 0.12), step('Head Swing', 'backhand', 1.15, 320, -180, 0.2), step('Bone-Crush Bite', 'bite', 1.4, 240, -160, 0.26, { status: 'armor_break', statusDuration: 2 })],
      [step('Stomp', 'slam', 1.05, 180, -40, 0.18, { status: 'cripple', statusDuration: 0.8 }), step('Tail Smash', 'sweep', 1.3, 300, -260, 0.24)],
      [step('Lunge Bite', 'thrust', 1.1, 260, -140, 0.16, { lungeVx: 240 }), step('Shake', 'slam', 1.35, 180, -60, 0.22, { status: 'bleed', statusDuration: 1 })],
    ],
    specials: [
      reg(move('x_cr_tyrant_roar', 'Tyrant Roar', 'A roar so loud it knocks the nerve out of everything in the arena', { cd: 8, dmg: 20, range: [0, 300], color: '#f59e0b', status: 'fear', sdur: 1.8 }, 'fear_howl', [bf(0.02, { unstoppable: 2 }), ro(0.2, 1.0, 'fear', 280, { vfx: 'ring', sfx: 'roar', shake: 0.45 })])),
      reg(move('x_cr_tyrant_seize', 'Seize and Shake', 'Clamps its jaws on the prey and shakes it like a rag', { cd: 7, dmg: 36, range: [0, 150], color: '#fde68a', status: 'bleed', sdur: 1.8 }, 'vampire_bite', [gr(0.1, 0.6, { radius: 140, lifesteal: 0.15 }), cn(0.45, 0.4, 'flurry', 0.5, { vfx: 'shards' })])),
      reg(move('x_cr_tyrant_quake_stomp', 'Quake Stomp', 'Stamps a foot down hard enough to throw everyone off balance', { cd: 6.5, dmg: 26, range: [0, 220], color: '#d97706', status: 'knockdown', sdur: 0.8 }, 'earthshaker', [sm(0.35, 0.6, 160, { vfx: 'smoke', shake: 0.4 }), wv(0.45, 0.4, 'quake', { radius: 200, speed: 520, vfx: 'shards' })])),
    ],
    ultimate: reg(move('x_ult_cr_tyrant_rampage', 'Apex Rampage', 'Charges, snatches the prey in its jaws and slams it into the ground twice', { cd: 4, dmg: 56, range: [0, 420], color: '#f59e0b', status: 'armor_break', sdur: 2.4, timing: U }, 'bull_stampede', [ro(0.02, 0.1, 'fear', 200, { sfx: 'roar' }), da(0.1, 760), gr(0.35, 0.4, { radius: 140 }), sm(0.6, 0.2, 150, { vfx: 'smoke', shake: 0.4 }), sm(0.85, 0.3, 190, { vfx: 'starburst', shake: 0.55 })], { ultimate: true, dash: { vx: 760, particle: 'dust', afterimageRate: 0.08, hitRadius: 64, damageShare: 0.15 } })),
    finisher: { name: 'Devoured', style: 'devour', color: '#f59e0b', description: 'Three bites. Bones and all' },
  }),
  tidewyrm_mosasaur: creature({
    id: 'tidewyrm_mosasaur', name: 'Tidewyrm Mosasaur', title: 'Breaker of Hulls', role: 'Giant Sea Lizard Grappler', body: 'mosasaur', identity: 'grappler', aquatic: true,
    tier: 'elite', category: 'heavy', personality: 'feral', policy: 'bruiser',
    about: 'A sea lizard longer than a whale shark, with flippers like oars and a double row of hooked teeth. It grabs and rolls.',
    hp: 1220, speed: 240, basic: [28, 126, 1.45], mass: 2.5, scale: 1.34, colors: ['#155e75', '#082f49', '#a5f3fc', '#cffafe'], surfaceTexture: 'dragon_scales',
    chains: [
      [step('Hooked Bite', 'bite', 1.0, 200, -120, 0.12, { status: 'bleed', statusDuration: 0.8 }), step('Flipper Slap', 'backhand', 1.15, 300, -160, 0.18), step('Breach Bite', 'uppercut', 1.4, 240, -420, 0.26)],
      [step('Tail Fluke', 'sweep', 1.05, 280, -240, 0.2), step('Jaw Clamp', 'slam', 1.3, 160, -40, 0.2, { status: 'root', statusDuration: 0.6 })],
      [step('Surge', 'thrust', 1.1, 300, -120, 0.18, { lungeVx: 260 }), step('Roll', 'spin', 1.35, 260, -200, 0.24)],
    ],
    specials: [
      reg(move('x_cr_mosa_ambush', 'Breach Ambush', 'Vanishes under the surface and erupts under the prey', { cd: 7, dmg: 34, range: [60, 380], color: '#a5f3fc', status: 'bleed', sdur: 1.6 }, 'shadow_step', [bf(0.02, { stealth: 0.5, vfx: 'splash' }), bl(0.45, 0.3, 'front'), lp(0.5, -620, 80, { vfx: 'splash' }), sl(0.7, 0.7, 'uppercut', 130, { vfx: 'splash', shake: 0.35 })])),
      reg(move('x_cr_mosa_death_roll', 'Death Roll', 'Clamps on and rolls, tearing as it turns', { cd: 7, dmg: 38, range: [0, 150], color: '#cffafe', status: 'hemorrhage', sdur: 1.6 }, 'kraken_crush', [gr(0.1, 0.5, { radius: 140 }), cn(0.4, 0.5, 'aerial_spin', 0.6, { vfx: 'splash' })])),
      reg(move('x_cr_mosa_tidal_slam', 'Tidal Slam', 'Throws its whole length down and sends a wall of water forward', { cd: 6.5, dmg: 28, range: [0, 240], color: '#22d3ee', status: 'knockdown', sdur: 0.8 }, 'launcher_slam', [sm(0.35, 0.5, 150, { vfx: 'splash', shake: 0.4 }), hz(0.45, 0.5, 'waterspout', { atTarget: false, offsetX: 110, radius: 80, hazardDelay: 0.1, hazardDuration: 0.6 })])),
    ],
    ultimate: reg(move('x_ult_cr_mosa_depths', 'Drag to the Depths', 'Opens a whirlpool, hauls the prey in and rolls it to the bottom', { cd: 4, dmg: 54, range: [0, 380], color: '#a5f3fc', status: 'root', sdur: 2.4, timing: U }, 'void_vortex', [hz(0.02, 0.2, 'whirlpool', { atTarget: false, radius: 180, hazardDelay: 0.05, hazardDuration: 1.6 }), pl(0.2, 0.2, 340, { pullStrength: 700 }), gr(0.5, 0.3, { radius: 150 }), cn(0.7, 0.3, 'whirl', 0.5, { vfx: 'splash', shake: 0.4 })], ult)),
    finisher: { name: 'Rolled Under', style: 'devour', color: '#a5f3fc', description: 'The sea closes over' },
  }),
  // ============================================================ MYTHIC (bosses)
  megatooth_leviathan: creature({
    id: 'megatooth_leviathan', name: 'Megatooth Leviathan', title: 'The Jaw Beneath', role: 'Abyssal Shark Boss', body: 'megalodon', identity: 'grappler', aquatic: true,
    tier: 'elite', category: 'heavy', personality: 'feral', policy: 'juggernaut',
    about: 'A shark the size of a ship, its teeth as long as a forearm. The water darkens and goes quiet before it rises.',
    hp: 1720, speed: 230, basic: [33, 132, 1.5], mass: 2.8, scale: 1.46, colors: ['#334155', '#020617', '#f1f5f9', '#cbd5e1'], surfaceTexture: 'dragon_scales',
    chains: [
      [step('Megabite', 'bite', 1.0, 240, -140, 0.16, { status: 'bleed', statusDuration: 1 }), step('Body Ram', 'thrust', 1.15, 360, -160, 0.22), step('Breach Crush', 'uppercut', 1.45, 260, -460, 0.3)],
      [step('Tail Wall', 'sweep', 1.1, 320, -260, 0.24), step('Jaw Trap', 'slam', 1.35, 180, -40, 0.24, { status: 'root', statusDuration: 0.6 })],
      [step('Gill Slam', 'backhand', 1.05, 340, -180, 0.22), step('Shredding Bite', 'flurry', 1.2, 180, -120, 0.12, { hitCount: 3, status: 'hemorrhage', statusDuration: 1 })],
    ],
    specials: [
      reg(move('x_cr_mega_rising_jaw', 'Rising Jaw', 'The water goes dark and still, then the jaws come straight up', { cd: 7, dmg: 44, range: [60, 400], color: '#f1f5f9', status: 'hemorrhage', sdur: 2 }, 'shadow_step', [bf(0.02, { stealth: 0.6, vfx: 'splash' }), bl(0.4, 0, 'front'), hz(0.45, 0.3, 'maw_strike', { atTarget: false, radius: 90, hazardDelay: 0.1, hazardDuration: 0.5 }), lp(0.55, -700, 60, { vfx: 'splash' }), sl(0.75, 0.7, 'uppercut', 150, { vfx: 'splash', shake: 0.5 })])),
      reg(move('x_cr_mega_wake', 'Wake Surge', 'Swims past so fast the wake hits like a wall', { cd: 6.5, dmg: 34, range: [60, 360], color: '#cbd5e1', status: 'knockdown', sdur: 0.8 }, 'bull_stampede', [da(0.04, 800), hz(0.3, 0.5, 'waterspout', { atTarget: false, offsetX: 0, radius: 90, hazardDelay: 0.05, hazardDuration: 0.6 })], { dash: { vx: 800, particle: 'smoke', afterimageRate: 0.06, hitRadius: 70, damageShare: 0.5 } })),
      reg(move('x_cr_mega_frenzy', 'Abyssal Frenzy', 'Smells blood and bites again and again', { cd: 8, dmg: 40, range: [0, 160], color: '#ef4444', status: 'bleed', sdur: 2 }, 'wolf_frenzy', [bf(0.02, { haste: 3, unstoppable: 2 }), gr(0.2, 0.5, { radius: 150, lifesteal: 0.2 }), cn(0.55, 0.5, 'flurry', 0.5, { vfx: 'splash' })])),
    ],
    ultimate: reg(move('x_ult_cr_mega_leviathan_rising', 'Leviathan Rising', 'The whole arena floods; the jaw rises under everything in it', { cd: 4, dmg: 66, range: [0, 600], color: '#f1f5f9', status: 'hemorrhage', sdur: 2.6, timing: U }, 'kraken_crush', [hz(0.02, 0.2, 'rising_water', { atTarget: false, radius: 260, hazardDelay: 0.05, hazardDuration: 1.6 }), pl(0.2, 0.2, 380, { pullStrength: 760 }), lp(0.45, -760, 60, { vfx: 'splash' }), sm(0.7, 0.3, 220, { vfx: 'splash', shake: 0.6 }), gr(0.85, 0.3, { radius: 170 })], ult)),
    finisher: { name: 'Swallowed Whole', style: 'devour', color: '#f1f5f9', description: 'One bite' },
  }),
  endless_night: creature({
    id: 'endless_night', name: 'The Endless Night', title: 'Dark With Hands', role: 'Shadow Titan Boss', body: 'night_titan', identity: 'melee', locomotion: 'hover',
    tier: 'elite', category: 'magic', personality: 'stoic', policy: 'juggernaut',
    about: 'A towering shape of darkness with too many long arms and a ring of cold white eyes. Where it drifts, the lights die.',
    hp: 1680, speed: 210, basic: [32, 134, 1.5], mass: 2.4, scale: 1.48, colors: ['#0f172a', '#000000', '#e2e8f0', '#94a3b8'], surfaceTexture: 'shadow_mist',
    chains: [
      [step('Long Arm', 'thrust', 1.0, 260, -120, 0.16, { rangeBonus: 30 }), step('Grasp', 'claw', 1.15, 160, -100, 0.12, { status: 'root', statusDuration: 0.5 }), step('Crushing Dark', 'overhead', 1.45, 240, -60, 0.28, { status: 'fear', statusDuration: 1 })],
      [step('Many Hands', 'flurry', 1.0, 160, -100, 0.1, { hitCount: 4 }), step('Lift', 'uppercut', 1.35, 180, -460, 0.26)],
      [step('Sweep of Night', 'sweep', 1.05, 280, -240, 0.2, { rangeBonus: 20 }), step('Smother', 'slam', 1.35, 180, -40, 0.22, { status: 'blind', statusDuration: 1 })],
    ],
    specials: [
      reg(move('x_cr_night_hands', 'Hands in the Dark', 'Arms reach out of the shadows and drag the prey close', { cd: 6.5, dmg: 36, range: [0, 300], color: '#e2e8f0', status: 'root', sdur: 1.6 }, 'chain_hook', [te(0.1, 0.4, { radius: 280, window: 1.2, pullStrength: 480 }), gr(0.6, 0.6, { radius: 150 })])),
      reg(move('x_cr_night_eclipse', 'Lights Die', 'Every light nearby goes out; it is everywhere in the dark', { cd: 8, dmg: 34, range: [0, 340], color: '#94a3b8', status: 'blind', sdur: 2 }, 'shadow_step', [hz(0.02, 0.3, 'eclipse_shroud', { atTarget: false, radius: 220, hazardDelay: 0.05, hazardDuration: 1.6 }), bl(0.45, 0.35, 'behind', { slashKind: 'claw' }), bl(0.75, 0.35, 'front', { slashKind: 'overhead', vfx: 'ink' })])),
      reg(move('x_cr_night_terror', 'Night Terror', 'The eyes open all at once', { cd: 8.5, dmg: 28, range: [0, 300], color: '#f8fafc', status: 'stun', sdur: 1.2 }, 'nm_screaming_choir', [ro(0.25, 1.0, 'stun', 280, { vfx: 'glyphs', shake: 0.4 })])),
    ],
    ultimate: reg(move('x_ult_cr_night_long_night', 'The Long Night', 'The arena goes black; it reaches out with every arm at once', { cd: 4, dmg: 64, range: [0, 600], color: '#e2e8f0', status: 'fear', sdur: 2.6, timing: U }, 'void_vortex', [hz(0.02, 0.2, 'eclipse_shroud', { atTarget: false, radius: 300, hazardDelay: 0.05, hazardDuration: 1.8 }), pl(0.2, 0.2, 400, { pullStrength: 700 }), te(0.4, 0.2, { radius: 300, window: 1, pullStrength: 400, allEnemies: true }), sm(0.75, 0.4, 220, { vfx: 'ink', shake: 0.6 })], ult)),
    finisher: { name: 'Endless', style: 'banish', color: '#e2e8f0', description: 'The dark keeps them' },
  }),
};
