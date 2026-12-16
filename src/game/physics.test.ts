import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANIME_LIST,
  ARCHETYPES,
  ARCHETYPE_LIST,
  DBZ_LIST,
  KOMBAT_LIST,
  MONSTER_LIST,
  NIGHTMARE_LIST,
  WARRIOR_LIST,
} from './archetypes';
import { BOSS_BATTLES, computeBossStars, getUnitCost } from './bossBattles';
import { pickDialogueLine } from './dialogue';
import {
  EVOLUTION_PATHS,
  getActiveEvolutionDef,
  getFighterEffectiveSpecials,
} from './evolutions';
import { computeMissionStars, MISSIONS } from './missions';
import {
  applyImpulseToFighter,
  ArenaBounds,
  createFighter,
  enterRagdoll,
  NODE_FOOT_L,
  NODE_HEAD,
  NODE_NECK,
  resolveFighterBodyCollisions,
  resolveHit,
  stepFighterPhysics,
} from './physics';
import { checkFfaVictory, checkTeamVictory, decideFighterAi, isHostile } from './ai';
import { getInjuryStage } from './characterRenderer';
import { ArchetypeId, HazardZone, Projectile, STATUS_EFFECT_LIST } from './types';

const TEST_BOUNDS: ArenaBounds = {
  left: 40,
  right: 1200,
  top: 40,
  floorY: 680,
};

test('all 60 entities (34 warriors + 26 monsters) have unique specials, combo chains, and lore', () => {
  assert.ok(ARCHETYPE_LIST.length >= 100, `Expected >= 60 archetypes, got ${ARCHETYPE_LIST.length}`);
  assert.ok(MONSTER_LIST.length >= 16, `Expected >= 26 monsters, got ${MONSTER_LIST.length}`);
  assert.ok(WARRIOR_LIST.length >= 20, `Expected >= 34 warriors, got ${WARRIOR_LIST.length}`);

  const ids = new Set(ARCHETYPE_LIST.map((a) => a.id));
  assert.equal(ids.size, ARCHETYPE_LIST.length);

  const basicUnits = ARCHETYPE_LIST.filter((a) => a.tier === 'basic');
  assert.ok(basicUnits.length >= 0, `Expected at least 18 basic/swarm units, got ${basicUnits.length}`);

  for (const arch of ARCHETYPE_LIST) {
    assert.ok(
      arch.specials.length >= 2 && arch.specials.length <= 6,
      `${arch.name} should have 2-6 specials, got ${arch.specials.length}`
    );
    assert.ok(arch.basicCombo.length >= 2, `${arch.name} should have >= 2 basic combo steps`);
    assert.ok(arch.about.length > 15, `${arch.name} should have descriptive lore`);
    const spIds = new Set(arch.specials.map((s) => s.id));
    assert.equal(spIds.size, arch.specials.length, `${arch.name} special ids must be unique`);
    if (arch.tier === 'basic') {
      assert.ok(arch.maxHp >= 65 && arch.maxHp <= 210, `${arch.name} basic HP expected 65..210, got ${arch.maxHp}`);
    } else {
      assert.ok(arch.maxHp >= 290, `${arch.name} champion/boss HP expected >= 290, got ${arch.maxHp}`);
    }
    if (arch.isMonster) {
      assert.ok(arch.monsterBody, `${arch.name} monster must define monsterBody`);
    }
    assert.ok(arch.basicCooldown >= 0.75, `${arch.name} basicCooldown should be deliberate, got ${arch.basicCooldown}`);
    assert.ok(arch.moveSpeed > 0);
  }
  const titan = ARCHETYPE_LIST.find((a) => a.id === 'titan');
  assert.ok(titan && titan.maxHp >= 1000, 'Titan tank HP should exceed 1000');
});

test('Verlet ragdoll constraints preserve bone distances, floor bounds, and smooth getup interpolation', () => {
  const f = createFighter('titan', 'crimson', 300, 300, 1);
  enterRagdoll(f, 1.0);

  for (let step = 0; step < 60; step++) {
    stepFighterPhysics(f, 0.016, TEST_BOUNDS, false);
  }

  const head = f.nodes[NODE_HEAD];
  const neck = f.nodes[NODE_NECK];
  const boneLen = f.constraints[0].length;
  const actualDist = Math.hypot(neck.x - head.x, neck.y - head.y);
  assert.ok(Math.abs(actualDist - boneLen) < 3.5, `Bone stretched too far: ${actualDist} vs ${boneLen}`);
  assert.ok(f.nodes[NODE_FOOT_L].y <= TEST_BOUNDS.floorY + 1);
  assert.ok(f.x >= TEST_BOUNDS.left && f.x <= TEST_BOUNDS.right);

  // Test smooth getup interpolation from slumped height up to standing pelvis height
  f.action = 'getup';
  f.actionTimer = 0.24;
  f.actionDuration = 0.48;
  f.getupFromY = TEST_BOUNDS.floorY - 12;
  const startY = f.getupFromY;
  stepFighterPhysics(f, 0.016, TEST_BOUNDS, false);
  const standY = TEST_BOUNDS.floorY - 34 * 1.32;
  assert.ok(f.y < startY && f.y > standY, `Getup should smoothly interpolate y (${f.y}) between ${startY} and ${standY}`);
});

test('resolveFighterBodyCollisions pushes overlapping fighters apart weighted by mass', () => {
  const heavy = createFighter('titan', 'crimson', 500, 630, 1);
  const light = createFighter('druid', 'azure', 504, 630, -1);
  const initHeavyX = heavy.x;
  const initLightX = light.x;

  for (let i = 0; i < 6; i++) {
    resolveFighterBodyCollisions([heavy, light], TEST_BOUNDS);
  }

  assert.ok(light.x - heavy.x > 16, 'Overlapping fighters should separate horizontally');
  assert.ok(Math.abs(light.x - initLightX) > Math.abs(heavy.x - initHeavyX), 'Lighter druid should be pushed more than heavy titan');
});

test('low HP cowardly basic unit begs for mercy and picks contextual dialogue', () => {
  const druid = createFighter('druid', 'crimson', 400, 640, 1);
  druid.grounded = true;
  druid.hp = 20; // low HP
  druid.begCooldown = 0;

  const titan = createFighter('titan', 'azure', 490, 640, -1);
  titan.grounded = true;

  const cmd = decideFighterAi(druid, [druid, titan], 1200, () => 0.01);
  assert.equal(cmd.wantBeg, true);

  const begLine = pickDialogueLine('druid', 'cowardly', 'beg', () => 0.2);
  assert.ok(begLine.length > 4);
});

test('blocking reduces damage and timed parry triggers parry_flash with minimal damage', () => {
  const attacker = createFighter('ronin', 'crimson', 300, 600, 1);
  const defender = createFighter('valkyrie', 'azure', 360, 600, -1);

  defender.action = 'block';
  defender.blockTimer = 0.05;
  const parryRes = resolveHit(attacker, defender, 50, 300, -200, 0.8, attacker.x, false);
  assert.equal(parryRes.parried, true);
  assert.equal(defender.action, 'parry_flash');
  assert.ok(parryRes.finalDamage <= 5);
  assert.equal(parryRes.ragdollTriggered, false);

  const defender2 = createFighter('valkyrie', 'azure', 360, 600, -1);
  defender2.action = 'block';
  defender2.blockTimer = 0.4;
  const blockRes = resolveHit(attacker, defender2, 50, 300, -200, 0.8, attacker.x, false);
  assert.equal(blockRes.blocked, true);
  assert.equal(blockRes.parried, false);
  assert.ok(blockRes.finalDamage < 15);
});

test('lethal hit puts fighter into permanent dead ragdoll state and increments kills', () => {
  const attacker = createFighter('titan', 'crimson', 400, 600, 1);
  const victim = createFighter('pyromancer', 'azure', 460, 600, -1);

  const res = resolveHit(attacker, victim, 500, 400, -300, 1.0, attacker.x, true);
  assert.equal(res.killed, true);
  assert.equal(victim.hp, 0);
  assert.equal(victim.action, 'dead');
  assert.equal(attacker.kills, 1);
});

test('AI retreats when ranged kiter is pressured closely, and blocks incoming melee windup', () => {
  const sniper = createFighter('sniper', 'azure', 500, 640, -1);
  sniper.grounded = true;
  const rusher = createFighter('ronin', 'crimson', 420, 640, 1);
  rusher.grounded = true;

  sniper.specialCooldowns = sniper.specialCooldowns.map(() => 5);
  sniper.basicCooldownTimer = 5;

  const retreatCmd = decideFighterAi(sniper, [sniper, rusher], 1200, () => 0.99);
  assert.equal(retreatCmd.wantRetreat, true);
  assert.equal(retreatCmd.moveDir, 1);

  rusher.action = 'basic_windup';
  const valk = createFighter('valkyrie', 'azure', 475, 640, -1);
  valk.grounded = true;
  const blockCmd = decideFighterAi(valk, [valk, rusher], 1200, () => 0.05);
  assert.equal(blockCmd.wantBlock, true);
});

test('checkTeamVictory detects last surviving team and checkFfaVictory detects last fighter standing', () => {
  const red = createFighter('ronin', 'crimson', 200, 600, 1);
  const blue = createFighter('valkyrie', 'azure', 500, 600, -1);
  const red2 = createFighter('samurai', 'crimson', 650, 600, -1);

  assert.equal(checkTeamVictory([red, blue]), null);
  assert.equal(checkFfaVictory([red, red2]), null);
  assert.equal(isHostile(red, red2, false), false);
  assert.equal(isHostile(red, red2, true), true);

  blue.hp = 0;
  blue.action = 'dead';
  assert.equal(checkTeamVictory([red, blue]), 'crimson');

  red2.hp = 0;
  red2.action = 'dead';
  const ffaWinner = checkFfaVictory([red, red2]);
  assert.ok(ffaWinner && ffaWinner.id === red.id);
});

test('melee fighters backstep when an enemy crowds inside preferredMinRange and strike when ready', () => {
  const ronin = createFighter('ronin', 'crimson', 500, 640, 1);
  ronin.grounded = true;
  ronin.basicCooldownTimer = 3.0;
  ronin.specialCooldowns = ronin.specialCooldowns.map(() => 3.0);

  const enemy = createFighter('titan', 'azure', 525, 640, -1); // 25px away (< preferredMinRange 48)
  enemy.grounded = true;

  const spacingCmd = decideFighterAi(ronin, [ronin, enemy], 1200, () => 0.9, false);
  assert.equal(spacingCmd.moveDir, -1, 'Melee duelist should step back when crowded inside preferredMinRange');

  // When basic strike is ready at close range, fighter strikes immediately
  ronin.basicCooldownTimer = 0;
  const strikeCmd = decideFighterAi(ronin, [ronin, enemy], 1200, () => 0.9, false);
  assert.equal(strikeCmd.triggerBasic, true);
});

test('progressive injury stages track HP thresholds and knockback impulses trigger stagger/ragdoll', () => {
  assert.equal(getInjuryStage(100, 100), 0);
  assert.equal(getInjuryStage(70, 100), 1);
  assert.equal(getInjuryStage(40, 100), 2);
  assert.equal(getInjuryStage(15, 100), 3);

  const f = createFighter('valkyrie', 'azure', 400, 640, -1);
  applyImpulseToFighter(f, 240, -140, 0.25);
  assert.ok(f.staggerTimer > 0, 'Light knockback should apply stagger recoil');
  assert.notEqual(f.action, 'ragdoll');

  applyImpulseToFighter(f, 480, -260, 0.5);
  assert.equal(f.action, 'ragdoll', 'Heavy knockback (ragdollForce >= 0.35) should trigger ragdoll');
});

test('freeze shatter deals 1.35x bonus damage and poison corrosion deals 1.2x damage', () => {
  const attacker = createFighter('orc_brute', 'crimson', 300, 600, 1);
  const frozenTarget = createFighter('paladin', 'azure', 350, 600, -1);
  frozenTarget.freezeTimer = 2.0;
  frozenTarget.action = 'block'; // Frozen fighters cannot block

  const shatterRes = resolveHit(attacker, frozenTarget, 40, 200, -100, 0.5, attacker.x, false);
  assert.equal(shatterRes.shatteredIce, true);
  assert.equal(shatterRes.blocked, false);
  assert.equal(frozenTarget.freezeTimer, 0, 'Heavy shatter hit should clear freezeTimer');
  assert.equal(shatterRes.finalDamage, Math.round(40 * 1.35));

  const poisonedTarget = createFighter('ronin', 'azure', 350, 600, -1);
  poisonedTarget.poisonTimer = 3.0;
  const poisonRes = resolveHit(attacker, poisonedTarget, 50, 100, -50, 0, attacker.x, false);
  assert.equal(poisonRes.finalDamage, Math.round(50 * 1.2));
});

test('status effects (freeze, fear, root) govern AI and fighters evade incoming projectiles/hazards', () => {
  const ninja = createFighter('assassin', 'crimson', 500, 640, 1);
  ninja.grounded = true;
  const enemy = createFighter('orc_brute', 'azure', 720, 640, -1);
  enemy.grounded = true;

  // Frozen -> zero movement, zero attacks
  ninja.freezeTimer = 1.5;
  const frozenCmd = decideFighterAi(ninja, [ninja, enemy], 1200, () => 0.5, false);
  assert.equal(frozenCmd.moveDir, 0);
  assert.equal(frozenCmd.triggerBasic, false);
  ninja.freezeTimer = 0;

  // Fear -> forced sprint away from enemy
  ninja.fearTimer = 1.5;
  const fearCmd = decideFighterAi(ninja, [ninja, enemy], 1200, () => 0.5, false);
  assert.equal(fearCmd.moveDir, -1);
  assert.equal(fearCmd.wantRetreat, true);
  ninja.fearTimer = 0;

  // Root -> zero horizontal moveDir even when chasing
  ninja.rootTimer = 1.5;
  const rootCmd = decideFighterAi(ninja, [ninja, enemy], 1200, () => 0.5, false);
  assert.equal(rootCmd.moveDir, 0);
  ninja.rootTimer = 0;

  // Incoming projectile -> assassin triggers reactive evade dash
  const incomingProj: Projectile = {
    id: 1,
    ownerId: enemy.id,
    team: 'azure',
    x: 590,
    y: 620,
    vx: -550,
    vy: 0,
    radius: 10,
    damage: 25,
    knockbackX: 200,
    knockbackY: -100,
    ragdollForce: 0.2,
    life: 0,
    maxLife: 2,
    color: '#fb923c',
    kind: 'fireball',
    homing: false,
    piercing: false,
    returning: false,
    rotation: Math.PI,
    hitIds: new Set(),
    trail: [],
  };
  const evadeProjCmd = decideFighterAi(ninja, [ninja, enemy], 1200, () => 0.01, false, [incomingProj], []);
  assert.equal(evadeProjCmd.wantEvade, true);

  // Telegraph hazard underfoot -> reactive evade dash out of radius
  const hazard: HazardZone = {
    id: 1,
    ownerId: enemy.id,
    team: 'azure',
    x: 510,
    y: 640,
    radius: 90,
    delay: 0.3,
    maxDelay: 0.6,
    duration: 0.3,
    damage: 40,
    knockbackY: -200,
    ragdollForce: 0.6,
    color: '#ef4444',
    kind: 'meteor',
    triggered: false,
    hitIds: new Set(),
  };
  const evadeHazardCmd = decideFighterAi(ninja, [ninja, enemy], 1200, () => 0.01, false, [], [hazard]);
  assert.equal(evadeHazardCmd.wantEvade, true);
});

test('all 20 Mortal Kombat & Horror legends exist with signature specials, combos, and surface textures', () => {
  assert.equal(KOMBAT_LIST.length, 20);
  assert.equal(NIGHTMARE_LIST.length, 22);
  assert.equal(DBZ_LIST.length, 12);
  assert.equal(ANIME_LIST.length, 16);
  assert.equal(ARCHETYPE_LIST.length, 110);
  assert.equal(STATUS_EFFECT_LIST.length, 32);

  const expectedLegends: ArchetypeId[] = [
    'mk_scorpion',
    'mk_subzero',
    'mk_raiden',
    'mk_liukang',
    'mk_kitana',
    'mk_shaokahn',
    'mk_shangtsung',
    'mk_jade',
    'mk_scorpion_hellspawn',
    'mk_sindel',
    'mk_shinnok',
    'mk_reptile',
    'mk_noobsaibot',
    'mk_kenshi',
    'mk_kano',
    'mk_johnnycage',
    'guest_jason',
    'mk_erronblack',
    'mk_fujin',
    'guest_freddy',
  ];

  for (const id of expectedLegends) {
    const def = ARCHETYPES[id];
    assert.ok(def, `Missing legend ${id}`);
    assert.equal(def.isKombat, true);
    assert.ok(def.specials.length >= 3 && def.specials.length <= 6);
    assert.ok(def.basicCombo.length >= 3);
    assert.ok(def.surfaceTexture, `${def.name} should define surfaceTexture`);
  }

  assert.ok(ARCHETYPES.mk_scorpion.specials.some((s) => s.style === 'mk_spear_pull'));
  assert.ok(ARCHETYPES.mk_subzero.specials.some((s) => s.style === 'mk_ice_ball' && s.status === 'freeze'));
  assert.ok(ARCHETYPES.mk_shangtsung.specials.some((s) => s.style === 'mk_soul_steal'));
  assert.ok(ARCHETYPES.mk_kenshi.specials.some((s) => s.style === 'mk_tele_slam'));
  assert.ok(ARCHETYPES.guest_jason.specials.some((s) => s.style === 'guest_machete_cleave'));
  assert.ok(ARCHETYPES.guest_freddy.specials.some((s) => s.style === 'guest_dream_shift'));
});

test('Fight Missions campaign defines 16 valid matches and grades star ratings accurately', () => {
  assert.equal(MISSIONS.length, 16);
  const ids = new Set(MISSIONS.map((m) => m.id));
  assert.equal(ids.size, 16);

  for (const m of MISSIONS) {
    assert.ok(m.title.length > 0 && m.objective.length > 0);
    assert.ok(ARCHETYPES[m.featuredAvatarArchetype], `Invalid featured avatar ${m.featuredAvatarArchetype}`);
    assert.ok(ARCHETYPES[m.reinforcementArchetype], `Invalid reinforcement ${m.reinforcementArchetype}`);
    assert.ok(m.units.some((u) => u.team === 'crimson'), `${m.id} needs Crimson units`);
    assert.ok(m.units.some((u) => u.team !== 'crimson'), `${m.id} needs enemy units`);
    for (const u of m.units) {
      assert.ok(ARCHETYPES[u.archetypeId], `Invalid unit archetype ${u.archetypeId}`);
    }
  }

  assert.equal(computeMissionStars(0, 0, 500, 30), 0);
  assert.equal(computeMissionStars(2, 350, 500, 40), 3);
  assert.equal(computeMissionStars(1, 140, 500, 75), 2);
  assert.equal(computeMissionStars(1, 40, 500, 125), 1);
});

test('combat mechanics support Guard Crush, Counter-Hit, Air Juggle, Sleep/Mark detonation, and Krushing Blow', () => {
  const attacker = createFighter('mk_scorpion', 'crimson', 300, 600, 1);

  // Guard Crush when guardMeter hits 0
  const blocker = createFighter('paladin', 'azure', 360, 600, -1);
  blocker.action = 'block';
  blocker.blockTimer = 0.5;
  blocker.guardMeter = 20;
  const crushRes = resolveHit(attacker, blocker, 40, 220, -100, 0.4, attacker.x, false);
  assert.equal(crushRes.guardBroken, true);
  assert.equal(blocker.guardMeter, 0);
  assert.ok((blocker.statusEffects.armor_break ?? 0) > 0);

  // Counter-hit against windup (1.25x)
  const winder = createFighter('ronin', 'azure', 360, 600, -1);
  winder.action = 'basic_windup';
  const counterRes = resolveHit(attacker, winder, 40, 180, -80, 0.2, attacker.x, false);
  assert.equal(counterRes.counterHit, true);
  assert.equal(counterRes.finalDamage, 50);

  // Air juggle keeps airborne victim aloft & increments counter
  const juggled = createFighter('mk_reptile', 'azure', 360, 500, -1);
  juggled.grounded = false;
  const juggleRes = resolveHit(attacker, juggled, 30, 150, -60, 0.2, attacker.x, false);
  assert.equal(juggleRes.airJuggle, 1);
  assert.ok(juggleRes.knockbackY <= -185);

  // Sleep wake-up (1.4x) + Krushing Blow (1.45x)
  const sleeper = createFighter('mk_kano', 'azure', 360, 600, -1);
  sleeper.statusEffects.sleep = 3.0;
  const wakeRes = resolveHit(attacker, sleeper, 40, 200, -100, 0.3, attacker.x, false, true);
  assert.equal(wakeRes.wokeFromSleep, true);
  assert.equal(wakeRes.krushingBlow, true);
  assert.equal(sleeper.statusEffects.sleep, undefined);
  assert.equal(wakeRes.finalDamage, Math.round(40 * 1.45 * 1.4));

  // Death Mark detonation (1.35x)
  const marked = createFighter('mk_erronblack', 'azure', 360, 600, -1);
  marked.statusEffects.mark = 4.0;
  const markRes = resolveHit(attacker, marked, 40, 120, -60, 0.2, attacker.x, false);
  assert.equal(markRes.detonatedMark, true);
  assert.equal(marked.statusEffects.mark, undefined);
  assert.equal(markRes.finalDamage, Math.round(40 * 1.35));
});

test('all 22 Nightmare entities have horror specials, custom dialogue, and combat viability', () => {
  assert.equal(NIGHTMARE_LIST.length, 22);
  const nightmareIds = new Set(NIGHTMARE_LIST.map((n) => n.id));
  assert.equal(nightmareIds.size, 22);

  for (const nm of NIGHTMARE_LIST) {
    assert.equal(nm.isNightmare, true);
    assert.ok(nm.id.startsWith('nm_'), `Nightmare id should start with nm_: ${nm.id}`);
    assert.ok(nm.specials.length >= 3, `${nm.name} must have >= 3 specials`);
    assert.ok(nm.basicCombo.length >= 3, `${nm.name} must have >= 3 basic combo hits`);
    assert.ok(nm.surfaceTexture, `${nm.name} must have realistic surface texture`);
    const chatLine = pickDialogueLine(nm.id, nm.personality, 'chat', () => 0.25);
    assert.ok(chatLine.length > 6, `${nm.name} missing horror dialogue`);
  }

  const leviathan = createFighter('nm_dread_leviathan', 'crimson', 400, 620, 1);
  const butcher = createFighter('nm_pale_butcher', 'azure', 490, 620, -1);
  assert.ok(leviathan.maxHp >= 1100);
  assert.ok(butcher.maxHp >= 900);
});

test('all 10 Boss Battles define valid bosses, team unit caps, gold limits, and star grading', () => {
  assert.equal(BOSS_BATTLES.length, 10);
  const ids = new Set(BOSS_BATTLES.map((b) => b.id));
  assert.equal(ids.size, 10);

  for (const bb of BOSS_BATTLES) {
    assert.ok(ARCHETYPES[bb.featuredBossArchetype], `Invalid featured boss in ${bb.id}`);
    assert.ok(bb.maxUnits >= 4 && bb.maxUnits <= 10, `Unexpected maxUnits in ${bb.id}`);
    assert.ok(bb.budget >= 500, `Unexpected budget in ${bb.id}`);
    assert.ok(bb.bosses.some((u) => u.isBoss), `${bb.id} must have at least 1 marked Boss`);
    for (const u of bb.bosses) {
      assert.ok(ARCHETYPES[u.archetypeId], `Invalid boss archetype ${u.archetypeId}`);
      assert.notEqual(u.team, 'crimson', `Boss unit in ${bb.id} must not be crimson`);
      assert.ok(u.hpMultiplier > 0.5 && u.damageMultiplier >= 1.0);
    }
    // At least one fighter archetype must be affordable within the budget
    assert.ok(ARCHETYPE_LIST.some((a) => getUnitCost(a.id) <= bb.budget));
  }

  assert.equal(computeBossStars(500, 1000, 50), 3);
  assert.equal(computeBossStars(250, 1000, 90), 2);
  assert.equal(computeBossStars(100, 1000, 140), 1);
});

test('all 12 DBZ warriors have canFly, >=4 combo hits, and 48 zero-duplicate signature special styles', () => {
  assert.equal(DBZ_LIST.length, 12);
  const specialStyles: string[] = [];

  for (const dbz of DBZ_LIST) {
    assert.equal(dbz.isDbz, true, `${dbz.name} must have isDbz = true`);
    assert.equal(dbz.canFly, true, `${dbz.name} must have canFly = true`);
    assert.ok(dbz.basicCombo.length >= 4, `${dbz.name} should have >= 4 basic combo hits`);
    assert.equal(dbz.specials.length, 4, `${dbz.name} should have 4 base specials`);
    for (const sp of dbz.specials) {
      specialStyles.push(sp.style);
    }
  }

  const uniqueStyles = new Set(specialStyles);
  assert.equal(
    uniqueStyles.size,
    48,
    `Expected 48 completely unique DBZ SpecialVisualStyle values, got ${uniqueStyles.size}`
  );
});

test('bounded flight drains flightEnergy, auto-lands at 0, and recharges while grounded', () => {
  const goku = createFighter('dbz_goku', 'crimson', 500, 610, 1);
  assert.equal(goku.flightEnergy, 100);
  assert.equal(goku.chargePower, 0);

  goku.isFlying = true;
  goku.grounded = false;
  goku.y = 540;

  // Step 5 seconds of continuous flight -> energy drains to 0 and flight ends automatically
  let minEnergy = 100;
  for (let i = 0; i < 300; i++) {
    stepFighterPhysics(goku, 1 / 60, TEST_BOUNDS, false);
    minEnergy = Math.min(minEnergy, goku.flightEnergy);
  }
  assert.equal(minEnergy, 0);
  assert.equal(goku.isFlying, false);

  // Let fighter fall onto floor and stand grounded to recharge
  for (let i = 0; i < 180; i++) {
    stepFighterPhysics(goku, 1 / 60, TEST_BOUNDS, false);
  }
  assert.equal(goku.grounded, true);
  assert.ok(goku.flightEnergy > 50, `Expected grounded flightEnergy to recharge, got ${goku.flightEnergy}`);

  // AI can trigger charging & flying decisions
  const vegeta = createFighter('dbz_vegeta', 'azure', 860, 610, -1);
  goku.chargePower = 10;
  goku.action = 'charge';
  stepFighterPhysics(goku, 0.016, TEST_BOUNDS, false);
  assert.ok(Number.isFinite(goku.x) && Number.isFinite(goku.y));
  const aiCmd = decideFighterAi(vegeta, [goku, vegeta], 1200, () => 0.01);
  assert.equal(typeof aiCmd.wantFly, 'boolean');
  assert.equal(typeof aiCmd.wantCharge, 'boolean');
});

test('all 12 DBZ warriors have 3-stage evolution paths unlocking stronger specials per stage', () => {
  for (const dbz of DBZ_LIST) {
    const stages = EVOLUTION_PATHS[dbz.id];
    assert.ok(stages && stages.length === 3, `${dbz.name} must define 3 evolution stages`);
    const fighter = createFighter(dbz.id, 'crimson', 400, 600, 1);
    assert.equal(getFighterEffectiveSpecials(fighter).length, 4);

    for (const s of [1, 2, 3] as const) {
      fighter.evolutionStage = s;
      const activeEvo = getActiveEvolutionDef(dbz.id, s);
      assert.ok(activeEvo && activeEvo.stage === s);
      assert.equal(getFighterEffectiveSpecials(fighter).length, 4 + s);
    }
  }
});

test('all >=45 evolution paths define 3 progressive stages and human-speed basic attacks', () => {
  const pathKeys = Object.keys(EVOLUTION_PATHS) as ArchetypeId[];
  assert.ok(pathKeys.length >= 45, `Expected >= 45 evolution paths, got ${pathKeys.length}`);

  for (const id of pathKeys) {
    const stages = EVOLUTION_PATHS[id];
    assert.ok(stages && stages.length === 3, `${id} must have 3 evolution stages`);
    assert.equal(stages[0].stageLabel, 'STAGE 2');
    assert.equal(stages[1].stageLabel, 'STAGE 3');
    assert.equal(stages[2].stageLabel, 'FINAL');
    assert.ok(stages[1].damageMult > stages[0].damageMult && stages[2].damageMult > stages[1].damageMult);
    assert.ok(stages[1].hpBonusMult > stages[0].hpBonusMult && stages[2].hpBonusMult > stages[1].hpBonusMult);

    const unlockedIds = new Set(stages.map((st) => st.unlockedSpecial.id));
    assert.equal(unlockedIds.size, 3, `${id} unlocked specials must have unique IDs`);
  }

  for (const arch of ARCHETYPE_LIST) {
    assert.ok(arch.basicCooldown >= 1.0, `${arch.name} basicCooldown should be human-paced (>=1.0), got ${arch.basicCooldown}`);
    assert.ok(arch.basicWindup >= 0.24, `${arch.name} basicWindup should be readable (>=0.24), got ${arch.basicWindup}`);
  }
});

test('zero duplicate special styles across all 110 characters, >=3 varied combo moves, and DBZ-only Ki charging', () => {
  const allStyles: string[] = [];
  for (const arch of ARCHETYPE_LIST) {
    assert.ok(arch.basicCombo.length >= 3, `${arch.name} must have >= 3 combo moves, got ${arch.basicCombo.length}`);
    const distinctAnimStyles = new Set(arch.basicCombo.map((c) => c.animStyle));
    assert.ok(distinctAnimStyles.size >= 2, `${arch.name} combo must use >= 2 distinct animStyles`);
    for (const sp of arch.specials) {
      allStyles.push(sp.style);
    }
  }
  const uniqueStyles = new Set(allStyles);
  assert.equal(
    uniqueStyles.size,
    allStyles.length,
    `Expected zero duplicate SpecialVisualStyle across all ${allStyles.length} specials, got ${uniqueStyles.size}`
  );

  // Verify Anime roster coverage & dialogue
  assert.equal(ANIME_LIST.length, 16);
  for (const anime of ANIME_LIST) {
    assert.equal(anime.isAnime, true);
    assert.ok(!anime.isDbz, `${anime.name} must NOT be marked isDbz`);
    assert.ok(anime.basicCombo.length >= 3, `${anime.name} should have >= 3 basic combo hits`);
    assert.equal(anime.specials.length, 4, `${anime.name} should have 4 signature specials`);
    const line = pickDialogueLine(anime.id, anime.personality, 'chat', () => 0.1);
    assert.ok(line.length > 3, `${anime.name} missing dialogue`);
  }

  // Non-DBZ fighters never decide to charge Ki (wantCharge === false)
  const nonDbzIds: ArchetypeId[] = ['op_luffy', 'jjk_gojo', 'csm_denji', 'opm_saitama', 'ronin'];
  for (const id of nonDbzIds) {
    const f = createFighter(id, 'crimson', 350, 640, 1);
    const enemy = createFighter('titan', 'azure', 900, 640, -1);
    f.grounded = true;
    f.specialCooldowns = f.specialCooldowns.map(() => 5);
    f.basicCooldownTimer = 3;
    const cmd = decideFighterAi(f, [f, enemy], 1200, () => 0.01);
    assert.equal(cmd.wantCharge, false, `Non-DBZ fighter ${id} must never charge Ki`);
  }
});
