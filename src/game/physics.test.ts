import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCHETYPES,
  ARCHETYPE_LIST,
  MONSTER_LIST,
  NEW_BLOOD_LIST,
  NIGHTMARE_LIST,
  ELDRITCH_LIST,
  WARRIOR_LIST,
} from './archetypes';
import { getChoreography, NATIVE_SPECIAL_STYLES, POSE_LIBRARY, SPECIAL_CHOREOGRAPHY } from './specialChoreography';
import { BOSS_BATTLES, computeBossStars, getUnitCost } from './bossBattles';
import { pickDialogueLine } from './dialogue';
import {
  EVOLUTION_PATHS,
  getActiveEvolutionDef,
  getFighterEffectiveSpecials,
  getSpecialsForStage,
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

test('roster of 40-48 original fighters with unique ids, full combos, 3-4 specials, ultimate and finisher', () => {
  assert.ok(ARCHETYPE_LIST.length >= 40 && ARCHETYPE_LIST.length <= 48, `Expected 40-48 fighters, got ${ARCHETYPE_LIST.length}`);
  assert.ok(MONSTER_LIST.length >= 6, `Expected >= 6 monsters, got ${MONSTER_LIST.length}`);
  assert.ok(WARRIOR_LIST.length >= 12, `Expected >= 12 warriors, got ${WARRIOR_LIST.length}`);
  assert.ok(NEW_BLOOD_LIST.length >= 6 && NEW_BLOOD_LIST.length <= 8, `Expected 6-8 new fighters, got ${NEW_BLOOD_LIST.length}`);

  const ids = new Set(ARCHETYPE_LIST.map((a) => a.id));
  assert.equal(ids.size, ARCHETYPE_LIST.length);
  const names = new Set(ARCHETYPE_LIST.map((a) => a.name));
  assert.equal(names.size, ARCHETYPE_LIST.length, 'Fighter names must be unique');

  for (const arch of ARCHETYPE_LIST) {
    assert.ok(arch.specials.length >= 3 && arch.specials.length <= 4, `${arch.name} should have 3-4 specials, got ${arch.specials.length}`);
    assert.ok(arch.basicCombo.length >= 4 && arch.basicCombo.length <= 5, `${arch.name} should have a 4-5 hit combo`);
    assert.ok(arch.about.length > 15, `${arch.name} should have descriptive lore`);
    assert.ok(arch.ultimate && arch.ultimate.isUltimate, `${arch.name} must define an ultimate`);
    assert.ok(arch.finisher && arch.finisher.name.length > 2, `${arch.name} must define a finisher`);
    assert.ok(/^#[0-9a-f]{6}$/i.test(arch.auraColor), `${arch.name} needs an aura colour`);
    assert.ok(arch.accessories.length >= 2, `${arch.name} should wear at least two accessories`);
    const spIds = new Set(arch.specials.map((s) => s.id));
    assert.equal(spIds.size, arch.specials.length, `${arch.name} special ids must be unique`);
    assert.ok(arch.maxHp >= 290, `${arch.name} HP expected >= 290, got ${arch.maxHp}`);
    if (arch.isMonster) assert.ok(arch.monsterBody, `${arch.name} monster must define monsterBody`);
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
  const red2 = createFighter('rime', 'crimson', 650, 600, -1);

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
  const attacker = createFighter('minotaur', 'crimson', 300, 600, 1);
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
  const ninja = createFighter('umbra', 'crimson', 500, 640, 1);
  ninja.grounded = true;
  const enemy = createFighter('minotaur', 'azure', 720, 640, -1);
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

test('no franchise characters remain and every special style is executable', () => {
  const banned = /^(mk_|dbz_|op_|csm_|opm_|jjk_|guest_)/;
  for (const arch of ARCHETYPE_LIST) {
    assert.ok(!banned.test(arch.id), `Franchise id leaked: ${arch.id}`);
    for (const sp of [...arch.specials, arch.ultimate]) {
      assert.ok(!banned.test(sp.style), `Franchise style leaked: ${sp.style}`);
      assert.ok(
        NATIVE_SPECIAL_STYLES.has(sp.style) || !!getChoreography(sp.style),
        `${arch.name}: style ${sp.style} has neither a bespoke handler nor a choreography`
      );
    }
  }
  assert.equal(STATUS_EFFECT_LIST.length, 32);
  // Choreographies are well formed: sorted beats in [0, 1] and damage shares that add up sensibly
  for (const [style, entry] of Object.entries(SPECIAL_CHOREOGRAPHY)) {
    assert.ok(entry && entry.beats.length > 0, `${style} needs beats`);
    let prev = -1;
    let total = 0;
    for (const beat of entry!.beats) {
      assert.ok(beat.at >= 0 && beat.at <= 1, `${style} beat out of range`);
      assert.ok(beat.at >= prev, `${style} beats must be sorted`);
      prev = beat.at;
      total += beat.damageShare;
    }
    assert.ok(total <= 1.6, `${style} damage shares too high (${total})`);
    assert.ok(POSE_LIBRARY.has(entry!.poseAs), `${style} must borrow a bespoke pose`);
  }
  // Signature kits of the new fighters
  assert.ok(ARCHETYPES.umbra.specials.some((s) => s.style === 'void_clone_tag'));
  assert.ok(ARCHETYPES.umbra.specials.some((s) => s.style === 'umbral_drop'));
  assert.ok(ARCHETYPES.umbra.specials.some((s) => s.style === 'void_portal'));
  assert.ok(ARCHETYPES.harrow.specials.some((s) => s.style === 'chain_hook'));
  assert.ok(ARCHETYPES.rime.specials.some((s) => s.style === 'frost_riposte'));
  assert.ok(ARCHETYPES.zephyra.weaponType === 'steel_fans');
  assert.ok(ARCHETYPES.vharos.maxHp >= 900, 'Vharos is a boss');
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

test('combat mechanics support Guard Crush, Counter-Hit, Air Juggle, Sleep/Mark detonation, and Breaker Blow', () => {
  const attacker = createFighter('harrow', 'crimson', 300, 600, 1);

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
  const juggled = createFighter('zephyra', 'azure', 360, 500, -1);
  juggled.grounded = false;
  const juggleRes = resolveHit(attacker, juggled, 30, 150, -60, 0.2, attacker.x, false);
  assert.equal(juggleRes.airJuggle, 1);
  assert.ok(juggleRes.knockbackY <= -185);

  // Sleep wake-up (1.4x) + Breaker Blow (1.45x)
  const sleeper = createFighter('engineer', 'azure', 360, 600, -1);
  sleeper.statusEffects.sleep = 3.0;
  const wakeRes = resolveHit(attacker, sleeper, 40, 200, -100, 0.3, attacker.x, false, true);
  assert.equal(wakeRes.wokeFromSleep, true);
  assert.equal(wakeRes.breakerBlow, true);
  assert.equal(sleeper.statusEffects.sleep, undefined);
  assert.equal(wakeRes.finalDamage, Math.round(40 * 1.45 * 1.4));

  // Death Mark detonation (1.35x)
  const marked = createFighter('sniper', 'azure', 360, 600, -1);
  marked.statusEffects.mark = 4.0;
  const markRes = resolveHit(attacker, marked, 40, 120, -60, 0.2, attacker.x, false);
  assert.equal(markRes.detonatedMark, true);
  assert.equal(marked.statusEffects.mark, undefined);
  assert.equal(markRes.finalDamage, Math.round(40 * 1.35));
});

test('Nightmare entities have horror specials, custom dialogue, and combat viability', () => {
  assert.ok(NIGHTMARE_LIST.length >= 4 && NIGHTMARE_LIST.length <= 8);
  for (const nm of NIGHTMARE_LIST) {
    assert.equal(nm.isNightmare, true);
    assert.ok(nm.id.startsWith('nm_'), `Nightmare id should start with nm_: ${nm.id}`);
    assert.ok(nm.specials.length >= 3, `${nm.name} must have >= 3 specials`);
    assert.ok(nm.surfaceTexture, `${nm.name} must have a surface texture`);
    const chatLine = pickDialogueLine(nm.id, nm.personality, 'chat', () => 0.25);
    assert.ok(chatLine.length > 2, `${nm.name} missing dialogue`);
  }
  const maw = createFighter('nm_hungry_maw', 'crimson', 400, 620, 1);
  assert.ok(maw.maxHp >= 1000);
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

test('every fighter has a combo sequence and special-style set no other fighter shares', () => {
  const comboSeqs = new Map<string, string>();
  const styleOwner = new Map<string, string>();
  for (const arch of ARCHETYPE_LIST) {
    const seq = arch.basicCombo.map((c) => c.animStyle).join('>');
    assert.ok(!comboSeqs.has(seq), `${arch.name} shares combo sequence ${seq} with ${comboSeqs.get(seq)}`);
    comboSeqs.set(seq, arch.name);
    assert.ok(new Set(arch.basicCombo.map((c) => c.animStyle)).size >= 3, `${arch.name} combo needs >= 3 distinct animStyles`);
    for (const sp of [...arch.specials, arch.ultimate]) {
      assert.ok(!styleOwner.has(sp.style), `${arch.name} reuses style ${sp.style} from ${styleOwner.get(sp.style)}`);
      styleOwner.set(sp.style, arch.name);
    }
  }
});

test('bounded flight drains flightEnergy, auto-lands at 0, and recharges while grounded', () => {
  const flyer = createFighter('gargoyle', 'crimson', 500, 610, 1);
  assert.equal(ARCHETYPES.gargoyle.canFly, true);
  assert.equal(flyer.flightEnergy, 100);

  flyer.isFlying = true;
  flyer.grounded = false;
  flyer.y = 540;

  // Step 5 seconds of continuous flight -> energy drains to 0 and flight ends automatically
  let minEnergy = 100;
  for (let i = 0; i < 300; i++) {
    stepFighterPhysics(flyer, 1 / 60, TEST_BOUNDS, false);
    minEnergy = Math.min(minEnergy, flyer.flightEnergy);
  }
  assert.equal(minEnergy, 0);
  assert.equal(flyer.isFlying, false);

  // Let fighter fall onto floor and stand grounded to recharge
  for (let i = 0; i < 180; i++) {
    stepFighterPhysics(flyer, 1 / 60, TEST_BOUNDS, false);
  }
  assert.equal(flyer.grounded, true);
  assert.ok(flyer.flightEnergy > 50, `Expected grounded flightEnergy to recharge, got ${flyer.flightEnergy}`);

  // AI can make flying decisions
  const rival = createFighter('abyss_demon', 'azure', 860, 610, -1);
  stepFighterPhysics(flyer, 0.016, TEST_BOUNDS, false);
  assert.ok(Number.isFinite(flyer.x) && Number.isFinite(flyer.y));
  const aiCmd = decideFighterAi(rival, [flyer, rival], 1200, () => 0.01);
  assert.equal(typeof aiCmd.wantFly, 'boolean');
});

test('evolutions upgrade a fighter\'s own specials in place and the ultimate is always last', () => {
  for (const arch of ARCHETYPE_LIST) {
    const fighter = createFighter(arch.id, 'crimson', 400, 600, 1);
    const base = getFighterEffectiveSpecials(fighter);
    assert.equal(base.length, arch.specials.length + 1);
    assert.equal(base[base.length - 1].isUltimate, true);
    for (const s of [1, 2, 3] as const) {
      fighter.evolutionStage = s;
      const list = getFighterEffectiveSpecials(fighter);
      assert.equal(list.length, arch.specials.length + 1, `${arch.name} keeps its kit size at stage ${s}`);
      assert.ok(list.filter((sp) => sp.evolved).length >= Math.min(s, arch.specials.length), `${arch.name} stage ${s} should upgrade specials`);
      const activeEvo = getActiveEvolutionDef(arch.id, s);
      assert.ok(activeEvo && activeEvo.stage === s);
      for (const sp of list) assert.ok(arch.specials.some((b) => b.style === sp.style) || sp.isUltimate, 'upgrades keep the original style');
    }
    assert.equal(getSpecialsForStage(arch.id, 0), getSpecialsForStage(arch.id, 0), 'effective specials are cached');
  }
});

test('all >=45 evolution paths define 3 progressive stages and human-speed basic attacks', () => {
  const pathKeys = Object.keys(EVOLUTION_PATHS) as ArchetypeId[];
  assert.equal(pathKeys.length, ARCHETYPE_LIST.length, 'every fighter has an evolution path');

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

test('AI fires the ultimate once the super meter is full and never charges energy', () => {
  for (const id of ['umbra', 'rime', 'ronin', 'vharos'] as ArchetypeId[]) {
    const f = createFighter(id, 'crimson', 350, 640, 1);
    const enemy = createFighter('titan', 'azure', 470, 640, -1);
    f.grounded = true;
    enemy.grounded = true;
    f.specialGlobalCooldown = 0;
    f.specialCooldowns = getFighterEffectiveSpecials(f).map(() => 0);
    f.superMeter = 100;
    const cmd = decideFighterAi(f, [f, enemy], 1200, () => 0.01);
    assert.equal(cmd.wantCharge, false);
    assert.equal(cmd.triggerSpecialIndex, getFighterEffectiveSpecials(f).length - 1, `${id} should unleash its ultimate`);
    f.superMeter = 20;
    const cmd2 = decideFighterAi(f, [f, enemy], 1200, () => 0.01);
    assert.notEqual(cmd2.triggerSpecialIndex, getFighterEffectiveSpecials(f).length - 1, `${id} must not ultimate without meter`);
  }
});

test('Eldritch & Horror group: 10 fighters with signature kits, passives and original-only content', () => {
  const ids: ArchetypeId[] = ['azathoth', 'nyarlathotep', 'cthulhu', 'valak', 'grinmaw', 'hook_abbot', 'somnus', 'mirelle', 'marsh_butcher', 'assimilant'];
  assert.equal(ELDRITCH_LIST.length, 10);
  for (const id of ids) {
    const a = ARCHETYPES[id];
    assert.ok(a && a.isEldritch, `${id} must be in the Eldritch group`);
    assert.ok(!WARRIOR_LIST.includes(a) && !MONSTER_LIST.includes(a), `${id} must not leak into other groups`);
    assert.ok(pickDialogueLine(id, a.personality, 'chat', () => 0.25).length > 2, `${id} needs dialogue`);
    assert.equal(EVOLUTION_PATHS[id].length, 3);
    for (const sp of [...a.specials, a.ultimate]) assert.ok(getChoreography(sp.style), `${id}: ${sp.style} must be choreographed`);
  }
  // Bosses are bigger but still fit the arena
  assert.ok(ARCHETYPES.azathoth.maxHp >= 1100 && ARCHETYPES.cthulhu.maxHp >= 1100);
  assert.ok(ARCHETYPES.azathoth.scale <= 1.55 && ARCHETYPES.cthulhu.scale <= 1.55);
  assert.ok(ARCHETYPES.marsh_butcher.riseAgain && ARCHETYPES.marsh_butcher.relentless);
  assert.ok(getChoreography('mimicry')!.beats.some((b) => b.kind === 'mimic'));
  assert.ok(getChoreography('infest')!.beats.some((b) => b.kind === 'infest'));
  assert.ok(getChoreography('reflection_curse')!.beats.some((b) => b.kind === 'mirror_curse'));
  assert.ok(ARCHETYPES.valak.accessories.includes('twin_dragon_mount') && ARCHETYPES.valak.accessories.includes('angel_wings'));
  // Every eldritch fighter speaks with its own lines in every situation
  for (const id of ids) {
    const a = ARCHETYPES[id];
    for (const kind of ['chat', 'taunt', 'evolve', 'clash'] as const) assert.ok(pickDialogueLine(id, a.personality, kind, () => 0.1).length > 2);
  }
});

test('Marsh Butcher rises once from a lethal blow, and relentless advance soaks damage', () => {
  const butcher = createFighter('marsh_butcher', 'crimson', 400, 620, 1);
  const foe = createFighter('ronin', 'azure', 460, 620, -1);
  const res = resolveHit(foe, butcher, 5000, 200, -100, 0.5, foe.x, true);
  assert.equal(res.killed, false);
  assert.ok(butcher.hp > 0 && butcher.reviveUsed);
  butcher.invulnTimer = 0;
  const res2 = resolveHit(foe, butcher, 5000, 200, -100, 0.5, foe.x, true);
  assert.equal(res2.killed, true);
  const walker = createFighter('marsh_butcher', 'crimson', 400, 620, 1);
  walker.action = 'advance';
  const soak = resolveHit(foe, walker, 100, 200, -100, 0.9, foe.x, true);
  assert.ok(soak.finalDamage <= 70 && soak.ragdollTriggered === false);
});

// ============================ Attack uniqueness ============================
test('no two attacks share the same (style, VFX path, mechanic) signature across the roster', async () => {
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const engineSrc = readFileSync(fileURLToPath(new URL('./engine.ts', import.meta.url)), 'utf8');
  // Native handlers: every case in onSpecialStart owns its own body (no fall-through sharing)
  const startAt = engineSrc.indexOf('private onSpecialStart(');
  const endAt = engineSrc.indexOf('\n  private ', startAt + 10);
  const body = engineSrc.slice(startAt, endAt);
  assert.ok(!/case '[a-z_0-9]+':\s*\n\s*case '/.test(body), 'native special handlers must not fall through to a shared body');
  assert.ok(!/sp\.style === '/.test(body), 'native special handlers must not branch on another style inside a shared body');
  const tickAt = engineSrc.indexOf('private onSpecialTick(');
  const tickBody = engineSrc.slice(tickAt, engineSrc.indexOf('\n  private ', tickAt + 10));
  assert.ok(!/sp\.style === '/.test(tickBody), 'no shared per-tick branch for several styles');

  const beatSig = (b: any) => [b.kind, b.fromSky ? 'sky' : '', b.channel ?? b.projKind ?? b.hazardKind ?? b.slashKind ?? b.blinkMode ?? '', b.style ?? '', b.vfx ?? ''].join(':');
  const beatMech = (b: any) => [b.status, b.homing && 'homing', b.piercing && 'pierce', b.returning && 'return', b.heal && 'heal', b.shield && 'shield', b.haste && 'haste', b.invuln && 'invuln', b.stealth && 'stealth', b.pullStrength && 'pull', b.lifesteal && 'lifesteal'].filter(Boolean).join(',');
  const seenStyle = new Map<string, string>();
  const seenSig = new Map<string, string>();
  const elementOwner = new Map<string, string>();
  for (const arch of ARCHETYPE_LIST) {
    for (const sp of [...arch.specials, arch.ultimate]) {
      const who = `${arch.name} "${sp.name}"`;
      assert.ok(!seenStyle.has(sp.style), `${who} reuses style ${sp.style} from ${seenStyle.get(sp.style)}`);
      seenStyle.set(sp.style, who);
      const ch = getChoreography(sp.style);
      const vfxPath = ch ? `choreo:${ch.signature}` : `native:${sp.style}`;
      const cd = ch?.continuousDash;
      const shape = ch ? ch.beats.map(beatSig).join('>') + (cd ? `|dash:${cd.particle ?? ''}:${cd.carry ? 'carry' : ''}${cd.launch ? 'launch' : ''}${cd.mark ? 'mark' : ''}` : '') : `native:${sp.style}`;
      const mech = [sp.status ?? '', ...(ch ? ch.beats.map(beatMech) : [])].join(',');
      const sig = `${shape}|${mech}`;
      assert.ok(!seenSig.has(sig), `${who} duplicates ${seenSig.get(sig)} (${sig})`);
      seenSig.set(sig, who);
      assert.ok(!seenSig.has(vfxPath) || vfxPath.startsWith('native'), `${who} shares VFX path ${vfxPath}`);
      // Signature VFX elements belong to one fighter only (no recoloured reuse across the roster)
      for (const b of ch?.beats ?? []) {
        const els = [b.projKind && `proj:${b.projKind}`, b.hazardKind && `zone:${b.hazardKind}`, b.channel && `channel:${b.channel}`, b.kind === 'beam' && `beam:${b.style ?? 'plain'}`, b.kind === 'wave' && `wave:${b.style ?? 'quake'}`].filter(Boolean) as string[];
        for (const e of els) {
          const owner = elementOwner.get(e);
          assert.ok(!owner || owner === arch.id, `${who} reuses ${e} owned by ${owner}`);
          elementOwner.set(e, arch.id);
        }
      }
    }
  }

  // Finishers: a unique timed sequence per fighter, built from steps no other fighter uses
  const finSeqs = new Set<string>();
  const stepOwner = new Map<string, string>();
  for (const arch of ARCHETYPE_LIST) {
    const seq = arch.finisher.sequence ?? [];
    assert.ok(seq.length >= 2, `${arch.name} finisher needs a multi-step sequence`);
    const key = seq.map((s) => s.kind).join('>');
    assert.ok(!finSeqs.has(key), `${arch.name} finisher sequence duplicated`);
    finSeqs.add(key);
    for (const st of seq) {
      const owner = stepOwner.get(st.kind);
      assert.ok(!owner || owner === arch.id, `${arch.name} finisher step ${st.kind} belongs to ${owner}`);
      stepOwner.set(st.kind, arch.id);
    }
  }

  // Combo hits: pose + impact + closing flourish + mechanic never repeat
  const comboSigs = new Set<string>();
  const impacts = new Set<string>();
  const finales = new Set<string>();
  for (const arch of ARCHETYPE_LIST) {
    assert.ok(arch.comboKit, `${arch.name} needs a combo kit`);
    assert.ok(!impacts.has(arch.comboKit!.impact), `${arch.name} reuses impact ${arch.comboKit!.impact}`);
    assert.ok(!finales.has(arch.comboKit!.finale), `${arch.name} reuses finale ${arch.comboKit!.finale}`);
    impacts.add(arch.comboKit!.impact);
    finales.add(arch.comboKit!.finale);
    arch.basicCombo.forEach((c, i) => {
      assert.ok(c.pose, `${arch.name} ${c.name} needs a pose`);
      const p = c.pose!;
      for (const v of [p.h, p.r, p.l, p.c, p.a, p.t]) assert.ok(Number.isFinite(v), `${arch.name} ${c.name} pose must be finite`);
      assert.ok(p.t >= 0.6 && p.t <= 1.5 && p.r >= 0.7 && p.r <= 1.4, `${arch.name} ${c.name} pose out of range`);
      const last = i === arch.basicCombo.length - 1;
      const sig = `${c.animStyle}|${p.h},${p.r},${p.l},${p.c},${p.a},${p.t}|${c.fx ?? arch.comboKit!.impact}|${last ? arch.comboKit!.finale : ''}|${c.status ?? ''}|${c.hitCount ?? 1}`;
      assert.ok(!comboSigs.has(sig), `${arch.name} ${c.name} duplicates another combo hit`);
      comboSigs.add(sig);
      // Within a fighter, the bare motion (animStyle + pose) also differs hit to hit
      assert.ok(!comboSigs.has(`${arch.id}|${c.animStyle}|${p.h},${p.r},${p.l},${p.c},${p.a}`), `${arch.name} repeats a hit motion`);
      comboSigs.add(`${arch.id}|${c.animStyle}|${p.h},${p.r},${p.l},${p.c},${p.a}`);
    });
  }
});

test('attack kit: new zones have handlers, channels stop cleanly and kit beats leave no NaN', async () => {
  const { isKitZone } = await import('./kitZones');
  for (const entry of Object.values(SPECIAL_CHOREOGRAPHY)) {
    for (const b of entry!.beats) {
      if (b.kind === 'channel') assert.ok(b.channel && (b.window ?? 0) > 0 && (b.window ?? 0) <= 1.5, 'channel beats need a kind and a bounded window');
      if (b.kind === 'orbit') assert.ok((b.window ?? 0) > 0 && (b.window ?? 0) <= 5, 'orbit beats need a bounded lifetime');
    }
  }
  for (const k of ['sun_column', 'pike_wall', 'fissure', 'labyrinth_wall', 'abyss_eye', 'clock_face', 'laser_trip', 'shock_wave', 'bile_geyser'] as HazardZone['kind'][]) {
    assert.ok(isKitZone(k), `${k} must be handled by the kit`);
  }
  // Balance multipliers stay in a sane band
  const { BALANCE } = await import('./balance');
  for (const [id, b] of Object.entries(BALANCE)) {
    assert.ok(b!.dmg >= 0.45 && b!.dmg <= 2.4 && b!.hp >= 0.55 && b!.hp <= 1.8, `${id} balance multiplier out of band`);
  }
});
